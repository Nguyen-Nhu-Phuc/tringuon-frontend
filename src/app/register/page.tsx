"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api, ApiError } from "@/lib/api";
import { safeNextPath, useAuthStore } from "@/stores/auth-store";
import type { Organization, User } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { AuthShell } from "@/components/auth-shell";
import { toast } from "@/components/feedback";

function RegisterForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get("next"));
  const token = useAuthStore((s) => s.accessToken);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const setSession = useAuthStore((s) => s.setSession);
  const setOrganizations = useAuthStore((s) => s.setOrganizations);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (hasHydrated && token) router.replace(nextPath);
  }, [hasHydrated, token, router, nextPath]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    if (
      password.length < 8 ||
      !/[A-Za-z]/.test(password) ||
      !/\d/.test(password)
    ) {
      setError(t("auth.passwordRule"));
      toast.warn(t("auth.passwordRule"));
      setLoading(false);
      return;
    }
    try {
      const data = await api<{ accessToken: string; user: User }>("/auth/register", {
        method: "POST",
        body: { name, email, password },
        auth: false,
      });
      setSession(data.accessToken, data.user);
      const orgs = await api<Organization[]>("/organizations");
      setOrganizations(orgs);
      toast.success(t("feedback.registerOk"));
      router.replace(nextPath);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : t("auth.registrationFailed");
      setError(msg);
      toast.error(t("auth.registrationFailed"), msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      mode="register"
      title={t("auth.registerTagline")}
      subtitle={t("auth.registerSubtitle")}
    >
      <form onSubmit={onSubmit} className="space-y-3">
        <div>
          <label className="mb-1 block text-[12px] font-normal text-muted">
            {t("common.name")}
          </label>
          <Input
            required
            className="h-[40px] rounded-[8px] border-black/[0.16] bg-background px-3 text-[14px] focus-visible:border-accent-600 dark:border-white/[0.16] dark:bg-[#252525]"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div>
          <label className="mb-1 block text-[12px] font-normal text-muted">
            {t("auth.workEmail")}
          </label>
          <Input
            type="email"
            required
            className="h-[40px] rounded-[8px] border-black/[0.16] bg-background px-3 text-[14px] focus-visible:border-accent-600 dark:border-white/[0.16] dark:bg-[#252525]"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("auth.emailPlaceholder")}
          />
        </div>
        <div>
          <label className="mb-1 block text-[12px] font-normal text-muted">
            {t("common.password")}
          </label>
          <PasswordInput
            required
            minLength={8}
            className="h-[40px] rounded-[8px] border-black/[0.16] bg-background px-3 text-[14px] focus-visible:border-accent-600 dark:border-white/[0.16] dark:bg-[#252525]"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("auth.passwordHint")}
            autoComplete="new-password"
          />
        </div>

        {/* Signature Notion work-email tip callout */}
        <div className="rounded-[8px] bg-[#efefed] px-3.5 py-2.5 text-[12px] leading-[1.5] text-foreground dark:bg-[#2b2b2b]">
          <strong className="font-semibold text-heading">
            {t("auth.registerTipLabel")}
          </strong>{" "}
          {t("auth.registerTipBody")}
        </div>

        {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        <Button
          className="h-[40px] w-full rounded-[8px] text-[14px] font-medium"
          disabled={loading}
        >
          {loading ? t("auth.creating") : t("auth.continue")}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-[12px] text-muted">
        <span className="h-px flex-1 bg-border" />
        <span>{t("auth.orContinueWith")}</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <GoogleAuthButton variant="tile" next={searchParams.get("next") || undefined} />

      <p className="mt-5 text-center text-[13px] text-muted">
        {t("auth.alreadyHaveAccount")}{" "}
        <Link
          href={searchParams.get("next") ? `/login?next=${encodeURIComponent(searchParams.get("next")!)}` : "/login"}
          className="text-muted underline underline-offset-2 transition-colors hover:text-heading"
        >
          {t("auth.signIn")}
        </Link>
      </p>

      <p className="mt-4 text-center text-[11px] leading-relaxed text-muted">
        {t("auth.termsNotice")}
      </p>
    </AuthShell>
  );
}

export default function RegisterPage() {
  const { t } = useTranslation();
  return (
    <Suspense
      fallback={
        <div className="app-canvas flex min-h-screen items-center justify-center text-sm text-muted">
          {t("common.loading")}
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
