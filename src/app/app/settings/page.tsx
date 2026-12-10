"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { ThemeCustomizer } from "@/components/theme-customizer";
import { UserAvatar } from "@/components/user-avatar";
import { confirmDialog, toast } from "@/components/feedback";
import { api, ApiError } from "@/lib/api";
import {
  isCloudinaryConfigured,
  uploadImageToCloudinary,
} from "@/lib/cloudinary";
import { useAuthStore } from "@/stores/auth-store";
import {
  useCreateOrg,
  useMe,
  useMyOrgCreateRequests,
  useOrgId,
  useOrganizations,
} from "@/lib/hooks";
import type { Organization, User } from "@/lib/types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { hasMinRole } from "@/stores/auth-store";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { AppPage } from "@/components/layout/app-page";
import { cn } from "@/lib/utils";

type SettingsTab = "account" | "appearance" | "organization" | "ai";

function validPassword(value: string) {
  return value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value);
}

export default function SettingsPage() {
  const { t } = useTranslation();
  const { data: me } = useMe();
  const googleLink = useQuery({
    queryKey: ["google-link", me?.id],
    queryFn: () => api<{ linked: boolean; email: string | null }>("/auth/oidc/google/link"),
    enabled: !!me,
    retry: false,
  });
  useEffect(() => {
    const url = new URL(window.location.href);
    const result = url.searchParams.get("google");
    if (!result) return;
    url.searchParams.delete("google");
    window.history.replaceState(null, "", url);
    if (result === "linked") toast.success(t("google.linked"));
    else toast.error(t("google.linkFailed"));
  }, [t]);
  const orgId = useOrgId();
  const qc = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  const orgs = useAuthStore((s) => s.organizations);
  const setOrganizations = useAuthStore((s) => s.setOrganizations);
  const setCurrentOrgId = useAuthStore((s) => s.setCurrentOrgId);
  const [name, setName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [orgName, setOrgName] = useState("");
  const [orgSlug, setOrgSlug] = useState("");
  const [renameOrg, setRenameOrg] = useState("");
  const [allowMemberCreateKb, setAllowMemberCreateKb] = useState(false);
  const [embeddingProvider, setEmbeddingProvider] = useState("mock");
  const [llmProvider, setLlmProvider] = useState("mock");
  const [aclMode, setAclMode] = useState("org_wide");
  const [dlpEnabled, setDlpEnabled] = useState(true);
  const [retentionDays, setRetentionDays] = useState("0");
  const [aiQuota, setAiQuota] = useState("0");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<SettingsTab>("account");
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const createOrg = useCreateOrg();
  const { data: createRequests } = useMyOrgCreateRequests();
  useOrganizations();

  const currentOrg = orgs.find((o) => o.id === orgId);
  const pendingOrgRequests = (createRequests || []).filter(
    (r) => r.status === "pending",
  );
  const canRenameOrg = hasMinRole(currentOrg?.role, "admin");
  const canDeleteOrg = hasMinRole(currentOrg?.role, "owner");
  const providerOptions = ["mock", "openai", "gemini"] as const;
  const cloudinaryReady = isCloudinaryConfigured();

  useEffect(() => {
    if (me?.name) setName(me.name);
    setAvatarUrl(me?.avatarUrl ?? null);
  }, [me?.name, me?.avatarUrl]);

  useEffect(() => {
    if (currentOrg?.name) setRenameOrg(currentOrg.name);
    setAllowMemberCreateKb(
      currentOrg?.settings?.allow_member_create_kb === true,
    );
    const emb = currentOrg?.settings?.embedding_provider;
    const llm = currentOrg?.settings?.llm_provider;
    setEmbeddingProvider(
      emb === "openai" || emb === "gemini" || emb === "mock" ? String(emb) : "mock",
    );
    setLlmProvider(
      llm === "openai" || llm === "gemini" || llm === "mock" ? String(llm) : "mock",
    );
    const acl = currentOrg?.settings?.acl_mode;
    setAclMode(acl === "restricted" ? "restricted" : "org_wide");
    setDlpEnabled(currentOrg?.settings?.dlp_enabled !== false);
    setRetentionDays(String(currentOrg?.settings?.retention_days ?? 0));
    setAiQuota(String(currentOrg?.settings?.ai_monthly_quota ?? 0));
  }, [
    currentOrg?.name,
    currentOrg?.settings?.allow_member_create_kb,
    currentOrg?.settings?.embedding_provider,
    currentOrg?.settings?.llm_provider,
    currentOrg?.settings?.acl_mode,
    currentOrg?.settings?.dlp_enabled,
    currentOrg?.settings?.retention_days,
    currentOrg?.settings?.ai_monthly_quota,
  ]);

  async function patchOrgSettings(settings: Record<string, unknown>) {
    if (!orgId) return;
    const updated = await api<Organization>(`/organizations/${orgId}`, {
      method: "PATCH",
      orgId,
      body: { settings },
    });
    setOrganizations(
      orgs.map((o) =>
        o.id === updated.id ? { ...o, settings: updated.settings } : o,
      ),
    );
    await qc.invalidateQueries({ queryKey: ["organizations"] });
  }

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    const ok = await confirmDialog({
      title: t("feedback.saveProfileTitle"),
      description: t("feedback.saveProfileDesc"),
      confirmLabel: t("settings.saveProfile"),
    });
    if (!ok) return;
    setError("");
    setMessage("");
    try {
      const user = await api<User>("/users/me", {
        method: "PATCH",
        body: { name },
      });
      setUser(user);
      setAvatarUrl(user.avatarUrl ?? null);
      setMessage(t("settings.profileUpdated"));
      toast.success(t("feedback.profileOk"));
      await qc.invalidateQueries({ queryKey: ["me"] });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t("common.failed");
      setError(msg);
      toast.error(t("common.failed"), msg);
    }
  }

  async function persistAvatar(nextUrl: string | null) {
    const user = await api<User>("/users/me", {
      method: "PATCH",
      body: { avatarUrl: nextUrl },
    });
    setUser(user);
    setAvatarUrl(user.avatarUrl ?? null);
    await qc.invalidateQueries({ queryKey: ["me"] });
    return user;
  }

  async function onAvatarSelected(file: File | null) {
    if (!file) return;
    setError("");
    setMessage("");
    if (!cloudinaryReady) {
      const msg = t("settings.avatarMissingConfig");
      setError(msg);
      toast.error(msg);
      return;
    }
    if (!file.type.startsWith("image/")) {
      const msg = t("settings.avatarInvalidType");
      setError(msg);
      toast.warn(msg);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      const msg = t("settings.avatarTooLarge");
      setError(msg);
      toast.warn(msg);
      return;
    }
    setAvatarBusy(true);
    try {
      const uploaded = await uploadImageToCloudinary(file, {
        folder: "trin-nguon/avatars",
      });
      await persistAvatar(uploaded.secure_url);
      setMessage(t("feedback.avatarOk"));
      toast.success(t("feedback.avatarOk"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("common.failed");
      setError(msg);
      toast.error(t("common.failed"), msg);
    } finally {
      setAvatarBusy(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  }

  async function removeAvatar() {
    const ok = await confirmDialog({
      title: t("feedback.removeAvatarTitle"),
      description: t("feedback.removeAvatarDesc"),
      confirmLabel: t("settings.avatarRemove"),
      danger: true,
    });
    if (!ok) return;
    setError("");
    setMessage("");
    setAvatarBusy(true);
    try {
      await persistAvatar(null);
      setMessage(t("feedback.avatarRemoved"));
      toast.success(t("feedback.avatarRemoved"));
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t("common.failed");
      setError(msg);
      toast.error(t("common.failed"), msg);
    } finally {
      setAvatarBusy(false);
    }
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    if (!validPassword(newPassword)) {
      setError(t("auth.passwordHint"));
      toast.warn(t("auth.passwordHint"));
      return;
    }
    const ok = await confirmDialog({
      title: t("feedback.changePasswordTitle"),
      description: t("feedback.changePasswordDesc"),
      confirmLabel: t("settings.updatePassword"),
    });
    if (!ok) return;
    try {
      await api("/users/me/password", {
        method: "PATCH",
        body: { currentPassword, newPassword },
      });
      setCurrentPassword("");
      setNewPassword("");
      setMessage(t("settings.passwordUpdated"));
      toast.success(t("feedback.passwordOk"));
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t("common.failed");
      setError(msg);
      toast.error(t("common.failed"), msg);
    }
  }

  async function createOrgSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const slug = orgSlug.trim().toLowerCase();
      const result = await createOrg.mutateAsync({
        name: orgName,
        ...(slug ? { slug } : {}),
      });
      setOrgName("");
      setOrgSlug("");
      if (result.status === "pending") {
        setMessage(t("feedback.orgCreatePending"));
        toast.success(t("feedback.orgCreatePending"));
      } else {
        setMessage(t("feedback.orgCreateOk"));
        toast.success(t("feedback.orgCreateOk"));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("common.failed");
      setError(msg);
      toast.error(t("common.failed"), msg);
    }
  }

  const settingsTabs: Array<{ id: SettingsTab; label: string }> = [
    { id: "account", label: t("settings.profile") },
    { id: "appearance", label: t("settings.appearance") },
    { id: "organization", label: t("dashboard.organizations") },
    ...(orgId && canRenameOrg
      ? [{ id: "ai" as const, label: t("settings.aiProviders") }]
      : []),
  ];

  return (
    <AppPage wide>
      <header className="workspace-page-heading border-b border-border pb-4">
        <h1>{t("settings.title")}</h1>
        <p>{t("settings.subtitle")}</p>
      </header>

      {message && <p className="text-sm text-emerald-600 dark:text-emerald-400">{message}</p>}
      {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

      <div className="grid gap-6 md:grid-cols-[210px_minmax(0,1fr)]">
        {/* Notion Settings Left Navigation */}
        <nav
          aria-label={t("settings.title")}
          className="flex gap-1 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0"
        >
          {settingsTabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "shrink-0 rounded-md px-3 py-1.5 text-left text-[13.5px] font-medium transition-colors",
                  active
                    ? "bg-[var(--hover-strong)] font-semibold text-heading"
                    : "text-muted hover:bg-[var(--hover)] hover:text-heading",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="min-w-0 max-w-2xl space-y-5">
      {activeTab === "appearance" && <ThemeCustomizer />}

      {activeTab === "account" && (
        <>
      <Card className="space-y-3">
        <h3 className="font-medium">{t("google.account")}</h3>
        {googleLink.data?.linked ? (
          <p className="text-sm text-muted">{googleLink.data.email || t("google.linked")}</p>
        ) : googleLink.isError ? (
          <p className="text-sm text-muted">{t("google.failed")}</p>
        ) : googleLink.data ? (
          <GoogleAuthButton link />
        ) : null}
      </Card>

      <Card>
        <h3 className="font-medium">{t("settings.profile")}</h3>
        <p className="mt-1 text-xs text-foreground/75">{t("settings.avatarHint")}</p>

        <div className="mt-4 flex flex-wrap items-center gap-4">
          <UserAvatar
            name={name || me?.name}
            avatarUrl={avatarUrl}
            className="h-16 w-16 text-base"
          />
          <div className="min-w-0 space-y-2">
            <p className="text-sm font-medium">{t("settings.avatar")}</p>
            <div className="flex flex-wrap gap-2">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void onAvatarSelected(e.target.files?.[0] || null)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={avatarBusy || !cloudinaryReady}
                onClick={() => avatarInputRef.current?.click()}
              >
                {avatarBusy
                  ? t("settings.avatarUploading")
                  : avatarUrl
                    ? t("settings.avatarChange")
                    : t("settings.avatarUpload")}
              </Button>
              {avatarUrl ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={avatarBusy}
                  onClick={() => void removeAvatar()}
                >
                  {t("settings.avatarRemove")}
                </Button>
              ) : null}
            </div>
            {!cloudinaryReady ? (
              <p className="text-xs text-amber-700 dark:text-amber-300">
                {t("settings.avatarMissingConfig")}
              </p>
            ) : null}
          </div>
        </div>

        <form onSubmit={saveProfile} className="mt-5 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">
              {t("settings.email")}
            </label>
            <Input value={me?.email || ""} disabled />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted">
              {t("settings.displayName")}
            </label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <Button type="submit">{t("settings.saveProfile")}</Button>
        </form>
      </Card>

      <Card>
        <h3 className="font-medium">{t("settings.changePassword")}</h3>
        <p className="mt-1 text-xs text-foreground/75">{t("auth.passwordHint")}</p>
        <form onSubmit={changePassword} className="mt-4 space-y-3">
          <PasswordInput
            placeholder={t("settings.currentPasswordPlaceholder")}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
          <PasswordInput
            placeholder={t("settings.newPasswordPlaceholder")}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
          />
          <Button type="submit">{t("settings.updatePassword")}</Button>
        </form>
      </Card>
        </>
      )}

      {activeTab === "organization" && (
        <>
      <Card>
        <h3 className="font-medium">{t("settings.createOrg")}</h3>
        <p className="mt-1 text-xs text-foreground/75">
          {t("settings.createOrgApprovalHint")}
        </p>
        <form onSubmit={createOrgSubmit} className="mt-4 space-y-3">
          <Input
            placeholder={t("settings.orgNamePlaceholder")}
            value={orgName}
            onChange={(e) => setOrgName(e.target.value)}
            required
            minLength={2}
          />
          <Input
            placeholder={t("settings.orgSlugPlaceholder")}
            value={orgSlug}
            onChange={(e) => setOrgSlug(e.target.value)}
            pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
          />
          <Button type="submit" disabled={createOrg.isPending}>
            {t("settings.requestOrg")}
          </Button>
        </form>
        {pendingOrgRequests.length > 0 && (
          <ul className="mt-4 space-y-2 border-t border-border/70 pt-4 text-sm">
            {pendingOrgRequests.map((r) => (
              <li key={r.id} className="flex justify-between gap-2">
                <span>
                  {r.name}{" "}
                  <span className="text-foreground/60">({r.slug})</span>
                </span>
                <span className="text-amber-700 dark:text-amber-300">
                  {t("status.pending")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {orgId && (
        <Card>
          <h3 className="font-medium">{t("settings.currentOrg")}</h3>
          <p className="mt-1 text-xs text-foreground/75">
            {t("settings.orgMetaHint", {
              slug: currentOrg?.slug || "—",
              role: currentOrg?.role
                ? t(`roles.${currentOrg.role}`)
                : "—",
            })}
          </p>
          <form
            className="mt-4 flex flex-wrap gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!canRenameOrg) return;
              const ok = await confirmDialog({
                title: t("feedback.renameOrgTitle"),
                description: t("feedback.renameOrgDesc"),
                confirmLabel: t("settings.renameOrg"),
              });
              if (!ok) return;
              setError("");
              setMessage("");
              try {
                const updated = await api<Organization>(
                  `/organizations/${orgId}`,
                  { method: "PATCH", orgId, body: { name: renameOrg } },
                );
                setOrganizations(
                  orgs.map((o) =>
                    o.id === updated.id ? { ...o, name: updated.name } : o,
                  ),
                );
                await qc.invalidateQueries({ queryKey: ["organizations"] });
                setMessage(t("feedback.orgRenameOk"));
                toast.success(t("feedback.orgRenameOk"));
              } catch (err) {
                const msg =
                  err instanceof ApiError ? err.message : t("common.failed");
                setError(msg);
                toast.error(t("common.failed"), msg);
              }
            }}
          >
            <Input
              value={renameOrg}
              onChange={(e) => setRenameOrg(e.target.value)}
              required
              minLength={2}
              className="min-w-[200px] flex-1"
              disabled={!canRenameOrg}
            />
            {canRenameOrg && (
              <Button type="submit">{t("settings.renameOrg")}</Button>
            )}
            {canDeleteOrg && (
              <Button
                type="button"
                variant="danger"
                onClick={async () => {
                  const ok = await confirmDialog({
                    title: t("feedback.deleteOrgTitle"),
                    description: t("feedback.deleteOrgDesc"),
                    confirmLabel: t("common.delete"),
                    danger: true,
                  });
                  if (!ok) return;
                  setError("");
                  try {
                    await api(`/organizations/${orgId}`, {
                      method: "DELETE",
                      orgId,
                    });
                    const next = orgs.filter((o) => o.id !== orgId);
                    setOrganizations(next);
                    setCurrentOrgId(next[0]?.id ?? null);
                    await qc.invalidateQueries({ queryKey: ["organizations"] });
                    setMessage(t("feedback.orgDeleteOk"));
                    toast.success(t("feedback.orgDeleteOk"));
                  } catch (err) {
                    const msg =
                      err instanceof ApiError
                        ? err.message
                        : t("feedback.deleteFail");
                    setError(msg);
                    toast.error(t("feedback.deleteFail"), msg);
                  }
                }}
              >
                {t("common.delete")}
              </Button>
            )}
          </form>

          {canRenameOrg && (
            <label className="mt-4 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={allowMemberCreateKb}
                onChange={async (e) => {
                  const next = e.target.checked;
                  const ok = await confirmDialog({
                    title: t("feedback.orgSettingTitle"),
                    description: t("feedback.orgSettingDesc"),
                    confirmLabel: t("feedback.confirm"),
                  });
                  if (!ok) {
                    e.target.checked = !next;
                    return;
                  }
                  setAllowMemberCreateKb(next);
                  setError("");
                  setMessage("");
                  try {
                    await patchOrgSettings({ allow_member_create_kb: next });
                    setMessage(t("feedback.orgSettingsOk"));
                    toast.success(t("feedback.orgSettingsOk"));
                  } catch (err) {
                    setAllowMemberCreateKb(!next);
                    const msg =
                      err instanceof ApiError
                        ? err.message
                        : t("common.failed");
                    setError(msg);
                    toast.error(t("common.failed"), msg);
                  }
                }}
              />
              {t("settings.allowMemberCreateKb")}
            </label>
          )}
        </Card>
      )}
        </>
      )}

      {activeTab === "ai" && orgId && canRenameOrg && (
        <Card className="space-y-4 p-5">
          <div>
            <h2 className="font-medium">{t("settings.aiProviders")}</h2>
            <p className="mt-1 text-sm text-foreground/70">
              {t("settings.aiProvidersHint")}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-1 block text-foreground/80">
                {t("settings.embeddingProvider")}
              </span>
              <select
                className="h-9 w-full rounded-md border border-border bg-surface-elevated px-3 text-sm text-heading outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={embeddingProvider}
                onChange={async (e) => {
                  const next = e.target.value;
                  const prev = embeddingProvider;
                  const ok = await confirmDialog({
                    title: t("feedback.orgSettingTitle"),
                    description: t("feedback.orgSettingDesc"),
                    confirmLabel: t("feedback.confirm"),
                  });
                  if (!ok) {
                    e.target.value = prev;
                    return;
                  }
                  setEmbeddingProvider(next);
                  setError("");
                  try {
                    await patchOrgSettings({ embedding_provider: next });
                    setMessage(t("settings.aiSaved"));
                    toast.success(t("settings.aiSaved"));
                  } catch (err) {
                    setEmbeddingProvider(prev);
                    const msg =
                      err instanceof ApiError
                        ? err.message
                        : t("common.failed");
                    setError(msg);
                    toast.error(t("common.failed"), msg);
                  }
                }}
              >
                {providerOptions.map((p) => (
                  <option key={p} value={p}>
                    {t(`settings.provider_${p}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="mb-1 block text-foreground/80">
                {t("settings.llmProvider")}
              </span>
              <select
                className="h-9 w-full rounded-md border border-border bg-surface-elevated px-3 text-sm text-heading outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={llmProvider}
                onChange={async (e) => {
                  const next = e.target.value;
                  const prev = llmProvider;
                  const ok = await confirmDialog({
                    title: t("feedback.orgSettingTitle"),
                    description: t("feedback.orgSettingDesc"),
                    confirmLabel: t("feedback.confirm"),
                  });
                  if (!ok) {
                    e.target.value = prev;
                    return;
                  }
                  setLlmProvider(next);
                  setError("");
                  try {
                    await patchOrgSettings({ llm_provider: next });
                    setMessage(t("settings.aiSaved"));
                    toast.success(t("settings.aiSaved"));
                  } catch (err) {
                    setLlmProvider(prev);
                    const msg =
                      err instanceof ApiError
                        ? err.message
                        : t("common.failed");
                    setError(msg);
                    toast.error(t("common.failed"), msg);
                  }
                }}
              >
                {providerOptions.map((p) => (
                  <option key={p} value={p}>
                    {t(`settings.provider_${p}`)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="rounded-lg border border-border bg-surface-warm px-3 py-2.5 text-xs">
            <p className="font-medium text-heading">{t("settings.ocrCapability")}</p>
            <p className="mt-0.5 text-muted">{t("settings.ocrHint")}</p>
          </div>
          <label className="block text-sm">
            <span className="mb-1 block text-xs font-medium text-muted">
              {t("settings.aclMode")}
            </span>
            <select
              className="h-9 w-full rounded-md border border-border bg-surface-elevated px-3 text-sm text-heading outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={aclMode}
              onChange={async (e) => {
                const next = e.target.value;
                const prev = aclMode;
                const ok = await confirmDialog({
                  title: t("feedback.orgSettingTitle"),
                  description: t("feedback.orgSettingDesc"),
                  confirmLabel: t("feedback.confirm"),
                });
                if (!ok) {
                  e.target.value = prev;
                  return;
                }
                setAclMode(next);
                try {
                  await patchOrgSettings({ acl_mode: next });
                  toast.success(t("settings.aclSaved"));
                } catch (err) {
                  setAclMode(prev);
                  toast.error(
                    t("common.failed"),
                    err instanceof ApiError ? err.message : t("common.failed"),
                  );
                }
              }}
            >
              <option value="org_wide">{t("settings.acl_org_wide")}</option>
              <option value="restricted">{t("settings.acl_restricted")}</option>
            </select>
            <p className="mt-1 text-xs text-foreground/65">
              {t("settings.aclHint")}
            </p>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={dlpEnabled}
              onChange={async (e) => {
                const next = e.target.checked;
                const prev = dlpEnabled;
                const ok = await confirmDialog({
                  title: t("feedback.orgSettingTitle"),
                  description: t("feedback.orgSettingDesc"),
                  confirmLabel: t("feedback.confirm"),
                });
                if (!ok) {
                  e.target.checked = prev;
                  return;
                }
                setDlpEnabled(next);
                try {
                  await patchOrgSettings({ dlp_enabled: next });
                  toast.success(t("settings.dlpSaved"));
                } catch (err) {
                  setDlpEnabled(prev);
                  toast.error(
                    t("common.failed"),
                    err instanceof ApiError ? err.message : t("common.failed"),
                  );
                }
              }}
            />
            {t("settings.dlpEnabled")}
          </label>
          <div className="space-y-2 text-sm">
            <label className="block text-foreground/80" htmlFor="retention-days">
              {t("settings.retentionDays")}
            </label>
            <Input
              id="retention-days"
              type="number"
              min={0}
              max={3650}
              value={retentionDays}
              onChange={(e) => setRetentionDays(e.target.value)}
            />
            <p className="text-muted">
              {currentOrg?.settings?.retention_enabled === true
                ? t("settings.retentionActive", { days: currentOrg.settings.retention_days })
                : t("settings.retentionInactive")}
            </p>
            <Button
              type="button"
              variant="secondary"
              onClick={async () => {
                const days = Number(retentionDays);
                if (!Number.isInteger(days) || days < 0 || days > 3650) {
                  toast.error(t("common.failed"), t("settings.retentionInvalid"));
                  return;
                }
                if (days > 0 && !await confirmDialog({
                  title: t("settings.retentionDays"),
                  description: t("settings.retentionConfirm", { days }),
                  confirmLabel: t("common.save"),
                })) return;
                try {
                  await patchOrgSettings({ retention_days: days, retention_enabled: days > 0 });
                  toast.success(t("settings.retentionSaved"));
                } catch (err) {
                  toast.error(t("common.failed"), err instanceof ApiError ? err.message : t("common.failed"));
                }
              }}
            >
              {t("common.save")}
            </Button>
          </div>
          <label className="block text-sm">
            <span className="mb-1 block text-foreground/80">
              {t("settings.aiQuota")}
            </span>
            <Input
              type="number"
              min={0}
              value={aiQuota}
              onChange={(e) => setAiQuota(e.target.value)}
              onBlur={async () => {
                try {
                  await patchOrgSettings({
                    ai_monthly_quota: Number(aiQuota) || 0,
                  });
                  toast.success(t("settings.quotaSaved"));
                } catch (err) {
                  toast.error(
                    t("common.failed"),
                    err instanceof ApiError ? err.message : t("common.failed"),
                  );
                }
              }}
            />
          </label>
          <p className="text-xs text-amber-700 dark:text-amber-300">
            {t("settings.aiNote")}
          </p>
        </Card>
      )}
        </div>
      </div>
    </AppPage>
  );
}
