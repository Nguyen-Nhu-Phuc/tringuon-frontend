"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api, ApiError } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import type { Organization } from "@/lib/types";
import { AuthShell } from "@/components/auth-shell";
import { UserAvatar } from "@/components/user-avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { ArrowRight, CheckCircle2, CircleAlert, Users } from "@/components/icons";
import { toast } from "@/components/feedback";
import { cn } from "@/lib/utils";

export default function InviteAcceptPage() {
  const { t } = useTranslation();
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const token = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const setOrganizations = useAuthStore((s) => s.setOrganizations);
  const setCurrentOrgId = useAuthStore((s) => s.setCurrentOrgId);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  const nextPath = `/invite/${params.token}`;
  const loginHref = `/login?next=${encodeURIComponent(nextPath)}`;
  const registerHref = `/register?next=${encodeURIComponent(nextPath)}`;

  async function accept() {
    if (!token) {
      router.push(loginHref);
      return;
    }
    setStatus("loading");
    setMessage("");
    try {
      const result = await api<{ organizationId: string; role: string }>(
        `/invite-links/${params.token}/accept`,
        { method: "POST" },
      );
      const orgs = await api<Organization[]>("/organizations");
      setOrganizations(orgs);
      if (result.organizationId) setCurrentOrgId(result.organizationId);
      await qc.invalidateQueries({ queryKey: ["organizations"] });
      await qc.invalidateQueries({ queryKey: ["members"] });
      setStatus("done");
      setMessage(t("feedback.inviteAcceptOk"));
      toast.success(t("feedback.inviteAcceptOk"));
      setTimeout(() => router.replace("/app"), 800);
    } catch (err) {
      setStatus("error");
      const msg =
        err instanceof ApiError ? err.message : t("feedback.inviteAcceptFail");
      setMessage(msg);
      toast.error(t("feedback.inviteAcceptFail"), msg);
    }
  }

  return (
    <AuthShell
      mode="register"
      title={t("members.inviteTitle")}
      subtitle={t("members.inviteDesc")}
    >
      <div className="space-y-4">
        {!hasHydrated ? (
          <div className="h-[40px] w-full animate-pulse rounded-[8px] bg-surface-warm" />
        ) : token ? (
          <>
            {/* Signed-in account preview card */}
            {user && (
              <div className="flex items-center gap-3 rounded-[10px] border border-border bg-surface-warm px-3.5 py-2.5">
                <UserAvatar
                  name={user.name}
                  avatarUrl={user.avatarUrl}
                  className="h-8 w-8 text-xs"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-heading">
                    {user.name}
                  </p>
                  <p className="truncate text-[11.5px] text-muted">
                    {user.email}
                  </p>
                </div>
              </div>
            )}

            {status === "done" && message && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-[8px] bg-[#dbeddb]/80 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#1e4620] dark:bg-[#1c3829] dark:text-[#a3e0b8]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{message}</span>
              </div>
            )}

            {status === "error" && message && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-[8px] bg-[#ffe2dd]/80 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#6e211d] dark:bg-[#522726] dark:text-[#ffa8a1]"
              >
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{message}</span>
              </div>
            )}

            <Button
              type="button"
              onClick={accept}
              disabled={status === "loading" || status === "done"}
              className="h-[40px] w-full rounded-[8px] text-[14px] font-medium"
            >
              <span>
                {status === "loading"
                  ? t("members.inviteAccepting")
                  : t("members.inviteAcceptCta")}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>

            <p className="text-center text-[12.5px] text-muted">
              <Link
                href="/app"
                className="underline underline-offset-2 transition-colors hover:text-heading"
              >
                {t("landing.enterWorkspace")}
              </Link>
            </p>
          </>
        ) : (
          <>
            {/* Notion callout prompting sign-in before accepting */}
            <div className="flex items-start gap-2.5 rounded-[8px] bg-[#efefed] px-3.5 py-3 text-[12.5px] leading-[1.5] text-foreground dark:bg-[#2b2b2b]">
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden />
              <p>
                {t("members.inviteSignInPrefix")}{" "}
                <strong className="font-semibold text-heading">
                  {t("auth.signIn")}
                </strong>{" "}
                {t("members.inviteSignInSuffix")}
              </p>
            </div>

            <div className="space-y-2.5">
              <Link
                href={loginHref}
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "h-[40px] w-full rounded-[8px] text-[14px] font-medium",
                )}
              >
                {t("auth.signIn")}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>

              <Link
                href={registerHref}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-[40px] w-full rounded-[8px] border-black/[0.15] text-[14px] font-medium dark:border-white/[0.15]",
                )}
              >
                {t("auth.createAccount")}
              </Link>
            </div>
          </>
        )}
      </div>
    </AuthShell>
  );
}
