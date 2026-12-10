"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { api, ApiError, refreshAccessToken } from "@/lib/api";
import { safeNextPath, useAuthStore } from "@/stores/auth-store";
import type { Organization, User } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { AuthShell } from "@/components/auth-shell";
import { toast } from "@/components/feedback";

function LoginForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = useAuthStore((s) => s.accessToken);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const setSession = useAuthStore((s) => s.setSession);
  const setOrganizations = useAuthStore((s) => s.setOrganizations);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const googleStatus = searchParams.get("google");
  const completingGoogle = useRef(false);

  useEffect(() => {
    if (!hasHydrated || googleStatus !== "complete" || completingGoogle.current) return;
    completingGoogle.current = true;
    void (async () => {
      try {
        useAuthStore.getState().clearSession();
        if (!await refreshAccessToken()) throw new Error("Missing Google session");
        setOrganizations(await api<Organization[]>("/organizations"));
        router.replace(safeNextPath(searchParams.get("next")));
      } catch {
        useAuthStore.getState().clearSession();
        router.replace("/login?google=failed");
      }
    })();
  }, [googleStatus, hasHydrated, router, searchParams, setOrganizations]);

  useEffect(() => {
    if (!hasHydrated || !token || googleStatus === "complete") return;
    router.replace(safeNextPath(searchParams.get("next")));
  }, [hasHydrated, token, router, searchParams, googleStatus]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const data = await api<{ accessToken: string; user: User }>("/auth/login", {
        method: "POST",
        body: { email, password },
        auth: false,
      });
      setSession(data.accessToken, data.user);
      const orgs = await api<Organization[]>("/organizations");
      setOrganizations(orgs);
      toast.success(t("feedback.loginOk"));
      router.replace(safeNextPath(searchParams.get("next")));
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t("auth.loginFailed");
      setError(msg);
      toast.error(t("auth.loginFailed"), msg);
    } finally {
      setLoading(false);
    }
  }

  if (googleStatus === "complete") {
    return <AuthShell title={t("google.continue")} subtitle={t("common.loading")}>{null}</AuthShell>;
  }

  return (
    <AuthShell
      mode="login"
      title={t("auth.notionTagline")}
      subtitle={t("auth.signInSubtitle")}
    >
      {(googleStatus === "failed" || googleStatus === "link-required") && (
        <p role="alert" className="mb-4 text-center text-xs text-rose-600 dark:text-rose-400">
          {t(googleStatus === "link-required" ? "google.linkRequired" : "google.failed")}
        </p>
      )}
      <form onSubmit={onSubmit} className="space-y-3.5">
        <div>
          <label className="mb-1.5 block text-[12px] font-normal text-muted">
            {t("common.email")}
          </label>
          <Input
            type="email"
            required
            className="h-[40px] rounded-[8px] border-black/[0.16] bg-background px-3 text-[14px] focus-visible:border-accent-600 dark:border-white/[0.16] dark:bg-[#252525]"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("auth.emailPlaceholder")}
          />
          <p className="mt-1.5 text-[11.5px] leading-[1.45] text-muted">
            {t("auth.loginEmailHint")}
          </p>
        </div>
        <div>
          <label className="mb-1.5 block text-[12px] font-normal text-muted">
            {t("common.password")}
          </label>
          <PasswordInput
            required
            className="h-[40px] rounded-[8px] border-black/[0.16] bg-background px-3 text-[14px] focus-visible:border-accent-600 dark:border-white/[0.16] dark:bg-[#252525]"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
          />
        </div>
        {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        <Button
          className="mt-1 h-[40px] w-full rounded-[8px] text-[14px] font-medium"
          disabled={loading}
        >
          {loading ? t("auth.signingIn") : t("auth.continue")}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-[12px] text-muted">
        <span className="h-px flex-1 bg-border" />
        <span>{t("auth.orContinueWith")}</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <GoogleAuthButton variant="tile" next={searchParams.get("next") || undefined} />

      <p className="mt-6 text-center text-[13px] text-muted">
        {t("auth.newUserPrompt")}{" "}
        <Link
          href="/register"
          className="text-muted underline underline-offset-2 transition-colors hover:text-heading"
        >
          {t("auth.register")}
        </Link>
      </p>
    </AuthShell>
  );
}

export default function LoginPage() {
  const { t } = useTranslation();
  return (
    <Suspense
      fallback={
        <div className="app-canvas flex min-h-screen items-center justify-center text-sm text-muted">
          {t("common.loading")}
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
