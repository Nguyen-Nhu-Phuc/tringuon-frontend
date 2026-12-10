"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { BrandMark } from "@/components/brand-mark";
import { CircleHelp } from "@/components/icons";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { APP_NAME } from "@/lib/brand";

function WorkspaceSkeletonBackdrop() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 flex overflow-hidden select-none bg-[#ececea] dark:bg-[#141414]"
      aria-hidden="true"
    >
      {/* Dimmed Notion sidebar skeleton */}
      <aside className="hidden w-60 shrink-0 flex-col gap-3 border-r border-black/[0.06] bg-[#e3e3e0] p-4 dark:border-white/[0.06] dark:bg-[#1a1a1a] md:flex">
        <div className="mb-3 flex items-center gap-2.5">
          <span className="h-6 w-6 rounded-full bg-black/[0.12] dark:bg-white/[0.1]" />
          <span className="h-3 w-28 rounded bg-black/[0.1] dark:bg-white/[0.08]" />
        </div>
        {[72, 58, 64, 52, 80, 62, 70].map((w, i) => (
          <div key={i} className="flex items-center gap-2.5 px-1 py-1">
            <span className="h-3.5 w-3.5 rounded bg-black/[0.08] dark:bg-white/[0.07]" />
            <span
              className="h-2.5 rounded bg-black/[0.08] dark:bg-white/[0.07]"
              style={{ width: `${w}%` }}
            />
          </div>
        ))}
      </aside>

      {/* Dimmed Notion page skeleton */}
      <div className="flex flex-1 flex-col bg-[#e9e9e7] dark:bg-[#181818]">
        {/* Soft slate-blue cover strip matching Notion signup screenshot */}
        <div className="h-48 w-full bg-[#b7c7d6] dark:bg-[#23313f]" />
        <div className="mx-auto w-full max-w-[780px] px-10">
          <div className="-mt-11 mb-6 h-20 w-20 rounded-full bg-[#cfcfcc] dark:bg-[#2a2a2a]" />
          <div className="h-7 w-72 rounded-md bg-black/[0.1] dark:bg-white/[0.08]" />
          <div className="mt-3 h-4 w-96 rounded bg-black/[0.07] dark:bg-white/[0.06]" />
          <div className="mt-8 space-y-3">
            <div className="h-4 w-44 rounded bg-black/[0.07] dark:bg-white/[0.06]" />
            <div className="h-4 w-full rounded bg-black/[0.05] dark:bg-white/[0.05]" />
            <div className="h-32 w-full rounded-xl border border-black/[0.07] bg-black/[0.03] dark:border-white/[0.07] dark:bg-white/[0.03]" />
          </div>
        </div>
      </div>

      {/* Subtle dimming scrim */}
      <div className="absolute inset-0 bg-black/[0.08] dark:bg-black/[0.35]" />
    </div>
  );
}

export function AuthShell({
  title,
  subtitle,
  mode = "login",
  children,
}: {
  title: string;
  subtitle: string;
  mode?: "login" | "register";
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  const isRegister = mode === "register";

  const content = (
    <>
      <div className="mb-6 flex flex-col items-center text-center">
        <Link
          href="/"
          aria-label={APP_NAME}
          className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-[10px] transition-transform duration-150 hover:scale-[1.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <BrandMark />
        </Link>
        <h1 className="max-w-[300px] text-[22px] font-bold leading-[1.28] tracking-[-0.025em] text-heading">
          {title}
        </h1>
        <p className="mt-0.5 max-w-[300px] text-[22px] font-bold leading-[1.28] tracking-[-0.025em] text-[#8a8986] dark:text-[#9b9a97]">
          {subtitle}
        </p>
      </div>
      {children}
    </>
  );

  return (
    <div
      className={
        isRegister
          ? "relative flex min-h-[100dvh] items-center justify-center px-4 py-8 text-foreground"
          : "relative flex min-h-[100dvh] flex-col bg-background text-foreground"
      }
    >
      {isRegister && <WorkspaceSkeletonBackdrop />}

      {/* Subtle corner controls so user can still switch VI/EN & Light/Dark */}
      <div className="fixed right-4 top-4 z-20 flex items-center gap-1">
        <LanguageSwitcher className="border-transparent bg-background/80 backdrop-blur-sm" />
        <ThemeToggle className="bg-background/80 backdrop-blur-sm" />
      </div>

      {isRegister ? (
        <main className="page-enter relative z-10 w-full max-w-[460px] rounded-[16px] bg-background px-7 py-8 shadow-[0_24px_64px_rgba(0,0,0,0.18)] ring-1 ring-black/[0.06] dark:bg-[#202020] dark:ring-white/[0.08] sm:px-12 sm:py-10">
          <div className="mx-auto w-full max-w-[340px]">{content}</div>
        </main>
      ) : (
        <main className="flex flex-1 items-center justify-center px-5 py-12">
          <div className="page-enter w-full max-w-[356px]">{content}</div>
        </main>
      )}

      {/* Subtle bottom-right help/home button matching Notion */}
      <Link
        href="/"
        aria-label={t("landing.backHome")}
        title={t("landing.backHome")}
        className="fixed bottom-4 right-4 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background/90 text-muted shadow-soft transition-colors hover:text-heading"
      >
        <CircleHelp className="h-4 w-4" />
      </Link>
    </div>
  );
}
