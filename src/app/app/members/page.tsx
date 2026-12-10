"use client";

import { FormEvent, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  useMembers,
  useOrgId,
  useRemoveMember,
  useUpdateMemberRole,
} from "@/lib/hooks";
import { api, ApiError } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import type { InviteLinkCreated, OrgRole } from "@/lib/types";
import { useAuthStore } from "@/stores/auth-store";
import { useCanManageMembers } from "@/lib/org-role";
import { confirmDialog, toast } from "@/components/feedback";
import { labelRole } from "@/lib/i18n-labels";
import { MembersRoleTree } from "@/components/members/members-role-tree";
import { UserAvatar } from "@/components/user-avatar";
import { AppPage } from "@/components/layout/app-page";
import { Check, Copy } from "@/components/icons";

const ASSIGNABLE_ROLES: OrgRole[] = ["admin", "member", "viewer"];

export default function MembersPage() {
  const { t } = useTranslation();
  const orgId = useOrgId();
  const qc = useQueryClient();
  const me = useAuthStore((s) => s.user);
  const setOrganizations = useAuthStore((s) => s.setOrganizations);
  const orgs = useAuthStore((s) => s.organizations);
  const currentOrg = orgs.find((o) => o.id === orgId);
  const canManage = useCanManageMembers();
  const { data: members, isLoading } = useMembers();

  const updateRole = useUpdateMemberRole();
  const removeMember = useRemoveMember();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<OrgRole>("member");
  const [inviteUrl, setInviteUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  async function addMember(e: FormEvent) {
    e.preventDefault();
    if (!orgId) return;
    const ok = await confirmDialog({
      title: t("feedback.addMemberTitle"),
      description: t("feedback.addMemberDesc", {
        email,
        role: labelRole(t, role),
      }),
      confirmLabel: t("members.addCta"),
    });
    if (!ok) return;
    setError("");
    try {
      await api(`/organizations/${orgId}/members`, {
        method: "POST",
        orgId,
        body: { email, role },
      });
      setEmail("");
      await qc.invalidateQueries({ queryKey: ["members", orgId] });
      toast.success(t("feedback.memberAddOk"));
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t("common.failed");
      setError(msg);
      toast.error(t("common.failed"), msg);
    }
  }

  async function createInviteLink() {
    if (!orgId) return;
    const ok = await confirmDialog({
      title: t("feedback.inviteLinkTitle"),
      description: t("feedback.inviteLinkDesc", {
        role: labelRole(t, role),
      }),
      confirmLabel: t("members.inviteLink"),
    });
    if (!ok) return;
    setError("");
    try {
      const data = await api<InviteLinkCreated>(
        `/organizations/${orgId}/invite-links`,
        {
          method: "POST",
          orgId,
          body: { role, expiresInDays: 7 },
        },
      );
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      setInviteUrl(`${origin}/invite/${data.token}`);
      toast.success(t("feedback.inviteOk"));
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t("common.failed");
      setError(msg);
      toast.error(t("common.failed"), msg);
    }
  }

  return (
    <AppPage wide>
      <header className="workspace-page-heading border-b border-border pb-4">
        <h1>{t("members.title")}</h1>
        <p>{t("members.subtitle")}</p>
      </header>

      {error && (
        <Card>
          <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
        </Card>
      )}

      {canManage ? (
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-heading">{t("members.addMember")}</h3>
          <form onSubmit={addMember} className="mt-3.5 grid gap-2.5 md:grid-cols-4">
            <Input
              type="email"
              placeholder={t("members.emailPlaceholder")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <select
              className="h-9 rounded-md border border-border bg-surface-elevated px-3 text-sm text-heading outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={role}
              onChange={(e) => setRole(e.target.value as OrgRole)}
            >
              {ASSIGNABLE_ROLES.map((r) => (
                <option key={r} value={r}>
                  {labelRole(t, r)}
                </option>
              ))}
            </select>
            <Button type="submit">{t("members.addCta")}</Button>
            <Button type="button" variant="outline" onClick={createInviteLink}>
              {t("members.inviteLink")}
            </Button>
          </form>
          {inviteUrl && (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-warm p-2">
              <code className="min-w-0 flex-1 break-all px-1.5 font-mono text-xs text-heading">
                {inviteUrl}
              </code>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  void navigator.clipboard?.writeText(inviteUrl).then(() => {
                    setCopied(true);
                    toast.success(t("common.saved"));
                    window.setTimeout(() => setCopied(false), 2000);
                  });
                }}
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copied ? t("common.saved") : "Copy"}</span>
              </Button>
            </div>
          )}
        </Card>
      ) : (
        <Card>
          <p className="text-sm text-muted">{t("members.manageForbidden")}</p>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(260px,310px)_1fr]">
        <Card className="p-4">
          {isLoading ? (
            <p className="text-sm text-muted">{t("members.loading")}</p>
          ) : (
            <MembersRoleTree
              orgName={currentOrg?.name}
              members={members ?? []}
              currentUserId={me?.id}
            />
          )}
        </Card>

        <Card className="overflow-hidden p-0">
          <div className="border-b border-border bg-surface-warm/60 px-4 py-3">
            <h3 className="text-sm font-semibold text-heading">{t("members.listTitle")}</h3>
          </div>
          {isLoading ? (
            <p className="p-4 text-sm text-muted">{t("members.loading")}</p>
          ) : (
            <div className="table-scroll">
              <table className="w-full text-left text-[13.5px]">
                <thead className="border-b border-border bg-surface-warm/40 text-xs font-medium text-muted">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">{t("common.name")}</th>
                    <th className="px-3 py-2.5 font-medium">{t("common.email")}</th>
                    <th className="px-3 py-2.5 font-medium">{t("members.role")}</th>
                    <th className="px-3 py-2.5 font-medium">{t("members.joined")}</th>
                    <th className="px-4 py-2.5 text-right font-medium">{t("common.actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {members?.map((m) => {
                    const isSelf = m.user.id === me?.id;
                    const isOwner = m.role === "owner";
                    return (
                      <tr
                        key={m.id}
                        className="transition-colors hover:bg-[var(--hover)]"
                      >
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <UserAvatar
                              name={m.user.name}
                              avatarUrl={m.user.avatarUrl}
                              className="h-7 w-7 text-[10px]"
                            />
                            <span className="font-medium text-heading">{m.user.name}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-muted">{m.user.email}</td>
                        <td className="px-3 py-2.5">
                          {isOwner || isSelf || !canManage ? (
                            <Badge>{labelRole(t, m.role)}</Badge>
                          ) : (
                            <select
                              className="h-7 rounded border border-border bg-surface-elevated px-2 text-xs text-heading outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              value={m.role}
                            disabled={updateRole.isPending}
                            onChange={(e) => {
                              const nextRole = e.target.value as OrgRole;
                              const prevRole = m.role;
                              if (nextRole === prevRole) return;
                              void (async () => {
                                const ok = await confirmDialog({
                                  title: t("feedback.roleChangeTitle"),
                                  description: t("feedback.roleChangeDesc", {
                                    name: m.user.name,
                                    from: labelRole(t, prevRole),
                                    to: labelRole(t, nextRole),
                                  }),
                                  confirmLabel: t("feedback.confirm"),
                                });
                                if (!ok) {
                                  e.target.value = prevRole;
                                  return;
                                }
                                updateRole.mutate(
                                  { userId: m.user.id, role: nextRole },
                                  {
                                    onSuccess: () => {
                                      toast.success(t("feedback.roleOk"));
                                      if (m.user.id === me?.id && orgId) {
                                        setOrganizations(
                                          orgs.map((o) =>
                                            o.id === orgId
                                              ? { ...o, role: nextRole }
                                              : o,
                                          ),
                                        );
                                      }
                                    },
                                    onError: (err) => {
                                      e.target.value = prevRole;
                                      const msg =
                                        err instanceof Error
                                          ? err.message
                                          : t("common.failed");
                                      setError(msg);
                                      toast.error(t("common.failed"), msg);
                                    },
                                  },
                                );
                              })();
                            }}
                          >
                            {ASSIGNABLE_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {labelRole(t, r)}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-muted tabular-nums">
                        {formatDate(m.joinedAt)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {canManage && !isOwner && !isSelf && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-rose-600 hover:text-rose-700 dark:text-rose-400"
                            disabled={removeMember.isPending}
                            onClick={async () => {
                              const ok = await confirmDialog({
                                title: t("feedback.memberRemoveTitle"),
                                description: `${t("feedback.memberRemoveDesc")} (${m.user.email})`,
                                confirmLabel: t("common.delete"),
                                danger: true,
                              });
                              if (!ok) return;
                              removeMember.mutate(m.user.id, {
                                onSuccess: () =>
                                  toast.success(t("feedback.memberRemoveOk")),
                                onError: (err) => {
                                  const msg =
                                    err instanceof Error
                                      ? err.message
                                      : t("common.failed");
                                  setError(msg);
                                  toast.error(t("common.failed"), msg);
                                },
                              });
                            }}
                          >
                            {t("members.remove")}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          )}
        </Card>
      </div>
    </AppPage>
  );
}
