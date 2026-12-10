"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { BrandLogo } from "@/components/brand-logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeAccentPicker } from "@/components/theme-accent-picker";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  HeroProductStage,
  NotionHeroArt,
} from "@/components/landing/hero-artwork";
import {
  ArrowRight,
  Bot,
  Check,
  ChevronDown,
  FileText,
  Menu,
  Search,
  Sparkles,
  Upload,
  Users,
  X,
} from "@/components/icons";
import { useAuthStore } from "@/stores/auth-store";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "#product", key: "landing.navProduct", chevron: true },
  { href: "#flow", key: "landing.navFlow", chevron: false },
  { href: "#access", key: "landing.navAccess", chevron: true },
] as const;

const shell = "mx-auto w-full max-w-[1220px] px-5 sm:px-8";

export function LandingPage() {
  const { t } = useTranslation();
  const token = useAuthStore((s) => s.accessToken);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeRole, setActiveRole] = useState(0);
  const signedIn = Boolean(hasHydrated && token);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 6);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const trusts = [
    { title: t("landing.trust1Title"), body: t("landing.trust1Body") },
    { title: t("landing.trust2Title"), body: t("landing.trust2Body") },
    { title: t("landing.trust3Title"), body: t("landing.trust3Body") },
    { title: t("landing.trust4Title"), body: t("landing.trust4Body") },
  ];

  const steps = [
    { title: t("landing.step1Title"), body: t("landing.step1Body") },
    { title: t("landing.step2Title"), body: t("landing.step2Body") },
    { title: t("landing.step3Title"), body: t("landing.step3Body") },
  ];

  const roles = [
    {
      title: t("landing.roleOwnerTitle"),
      body: t("landing.roleOwnerBody"),
      badge: "bg-[#f1f1ef] text-[#37352f] dark:bg-[#2f2f2f] dark:text-[#d4d4d2]",
    },
    {
      title: t("landing.roleAdminTitle"),
      body: t("landing.roleAdminBody"),
      badge: "bg-[#d3e5ef] text-[#184566] dark:bg-[#1d3549] dark:text-[#99ccff]",
    },
    {
      title: t("landing.roleMemberTitle"),
      body: t("landing.roleMemberBody"),
      badge: "bg-[#dbeddb] text-[#1e4620] dark:bg-[#1c3829] dark:text-[#a3e0b8]",
    },
    {
      title: t("landing.roleViewerTitle"),
      body: t("landing.roleViewerBody"),
      badge: "bg-[#fdecc8] text-[#5c3b00] dark:bg-[#402c1b] dark:text-[#f5d08a]",
    },
  ];

  const moreFeatures = [
    {
      label: t("landing.featurePeopleTitle"),
      body: t("landing.featurePeopleBody"),
      icon: Users,
    },
    {
      label: t("landing.featureConnectTitle"),
      body: t("landing.featureConnectBody"),
      icon: Upload,
    },
    {
      label: t("landing.featureInsightTitle"),
      body: t("landing.featureInsightBody"),
      icon: Sparkles,
    },
  ];

  return (
    <div className="relative min-h-[100dvh] overflow-x-hidden bg-background text-foreground">
      {/* Notion.com full-width sticky white navigation bar */}
      <header
        className={cn(
          "sticky top-0 z-40 border-b bg-background/95 backdrop-blur-sm transition-colors",
          scrolled ? "border-border" : "border-transparent",
        )}
      >
        <div className="mx-auto flex h-[62px] w-full max-w-[1440px] items-center gap-3 px-4 sm:px-6">
          <BrandLogo href="/" />
          <nav className="ml-4 hidden items-center gap-0.5 lg:flex" aria-label={t("landing.navProduct")}>
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-[14.5px] font-medium text-heading transition-colors hover:bg-[var(--hover)]"
              >
                {t(item.key)}
                {item.chevron && <ChevronDown className="h-3.5 w-3.5 text-muted" />}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <LanguageSwitcher className="hidden border-transparent bg-transparent sm:inline-flex" />
            <ThemeToggle />
            {!signedIn ? (
              <>
                <span className="mx-1 hidden h-4 w-px bg-border md:block" aria-hidden />
                <Link
                  href="/login"
                  className="hidden rounded-md px-3 py-1.5 text-[14.5px] font-medium text-heading transition-colors hover:bg-[var(--hover)] md:inline-flex"
                >
                  {t("landing.signIn")}
                </Link>
              </>
            ) : null}
            <Link
              href={signedIn ? "/app" : "/register"}
              className="notion-btn-primary inline-flex h-[34px] items-center rounded-[6px] px-3.5 text-[14px]"
            >
              {signedIn ? t("landing.enterWorkspace") : t("landing.getStarted")}
            </Link>
            <button
              type="button"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-surface-elevated text-heading lg:hidden"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? t("landing.closeMenu") : t("landing.openMenu")}
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
        {menuOpen ? (
          <div className="border-t border-border bg-background px-5 py-3 lg:hidden">
            <nav className="flex flex-col gap-0.5">
              {NAV.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="rounded-md px-2.5 py-2 text-[14px] font-medium text-heading hover:bg-[var(--hover)]"
                  onClick={() => setMenuOpen(false)}
                >
                  {t(item.key)}
                </a>
              ))}
              {!signedIn && (
                <Link
                  href="/login"
                  className="rounded-md px-2.5 py-2 text-[14px] font-medium text-heading hover:bg-[var(--hover)]"
                  onClick={() => setMenuOpen(false)}
                >
                  {t("landing.signIn")}
                </Link>
              )}
            </nav>
            <div className="mt-3 flex items-center gap-2 sm:hidden">
              <LanguageSwitcher />
            </div>
          </div>
        ) : null}
      </header>

      <main>
        {/* Notion.com 2-Column Split Hero */}
        <section className="px-5 pb-14 pt-8 sm:pt-12">
          <div className={cn(shell, "grid items-center gap-10 lg:grid-cols-[1.06fr_0.94fr]")}>
            <div className="text-left">
              <h1 className="text-[clamp(2.65rem,5vw,4.15rem)] font-bold leading-[1.04] tracking-[-0.04em] text-heading">
                {t("landing.titleLead")}{" "}
                <span className="block text-heading">{t("landing.titleAccent")}</span>
              </h1>
              <p className="mt-4 max-w-[31rem] text-[18px] font-medium leading-[1.5] text-foreground/85 sm:text-[20px]">
                {t("landing.subtitle")}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {signedIn ? (
                  <Link
                    href="/app"
                    className="notion-btn-blue inline-flex h-[44px] items-center justify-center gap-2 rounded-[6px] px-5 text-[15px]"
                  >
                    {t("landing.enterWorkspace")}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/register"
                      className="notion-btn-blue inline-flex h-[44px] items-center justify-center gap-2 rounded-[6px] px-5 text-[15px]"
                    >
                      {t("landing.primaryCta")}
                    </Link>
                    <Link
                      href="/login"
                      className="inline-flex h-[44px] items-center justify-center rounded-[6px] bg-accent-soft px-5 text-[15px] font-semibold text-accent-soft-fg transition-opacity hover:opacity-90"
                    >
                      {t("landing.secondaryCta")}
                    </Link>
                  </>
                )}
              </div>

              {/* Monochrome Trusted Capabilities Row */}
              <div className="mt-9">
                <p className="text-[12.5px] font-medium text-muted">
                  {t("landing.proofLabel")}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-semibold text-heading/75">
                  {trusts.map((item) => (
                    <span key={item.title} className="inline-flex items-center gap-1.5">
                      <Check className="h-3.5 w-3.5 text-muted" />
                      {item.title}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <NotionHeroArt />
            </div>
          </div>

          {/* Full-Width Interactive Notion Product Stage */}
          <HeroProductStage />
        </section>

        {/* Classic Notion Editorial Serif Pull-Quote */}
        <section className="px-5 py-12 sm:py-16">
          <div className="mx-auto max-w-[740px] text-center">
            <blockquote className="font-serif text-[24px] leading-[1.35] tracking-[-0.015em] text-heading sm:text-[32px]">
              “{t("landing.featuresSubtitle")}”
            </blockquote>
            <p className="mt-3 text-sm font-medium text-muted">
              {t("landing.eyebrow")} · {t("nav.appName")}
            </p>
          </div>
        </section>

        {/* Asymmetrical Notion Warm-Cream Bento Grid (#product) */}
        <section id="product" className="scroll-mt-20 px-5 py-14 sm:py-20">
          <div className={shell}>
            <div className="max-w-[680px]">
              <h2 className="text-[clamp(2rem,4.2vw,3.15rem)] font-bold leading-[1.06] tracking-[-0.035em] text-heading">
                {t("landing.featuresTitle")}
              </h2>
            </div>

            <div className="mt-10 grid gap-5 lg:grid-cols-2">
              {/* Top span-2 bento */}
              <article className="overflow-hidden rounded-[20px] bg-surface-warm p-6 sm:p-10 lg:col-span-2">
                <div className="grid gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:items-center">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded bg-[#8942e5]/12 px-2 py-0.5 text-xs font-semibold text-[#8942e5]">
                      <Sparkles className="h-3 w-3" />
                      {t("landing.featureChatLabel")}
                    </span>
                    <h3 className="mt-3 text-2xl font-bold tracking-[-0.025em] text-heading sm:text-[28px]">
                      {t("landing.featureChatTitle")}
                    </h3>
                    <p className="mt-2.5 text-[15.5px] leading-relaxed text-muted">
                      {t("landing.featureChatBody")}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-surface-elevated p-5 shadow-soft">
                    <div className="flex items-center gap-2 text-xs font-semibold text-muted">
                      <Bot className="h-4 w-4 text-heading" />
                      {t("landing.mockKb")}
                    </div>
                    <p className="mt-3 rounded-lg border border-border bg-surface-warm px-3.5 py-2.5 text-sm font-medium text-heading">
                      {t("landing.mockQuestion")}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-foreground">
                      {t("landing.mockAnswer")}
                    </p>
                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      <span className="cite-chip">
                        <FileText className="h-3 w-3 text-muted" />
                        {t("landing.mockCite1")}
                      </span>
                      <span className="cite-chip">
                        <FileText className="h-3 w-3 text-muted" />
                        {t("landing.mockCite2")}
                      </span>
                    </div>
                  </div>
                </div>
              </article>

              {/* Left bento */}
              <article className="flex flex-col justify-between overflow-hidden rounded-[20px] bg-surface-warm p-6 sm:p-9">
                <div>
                  <p className="text-xs font-semibold text-muted">{t("landing.featureSearchLabel")}</p>
                  <h3 className="mt-2 text-xl font-bold tracking-[-0.025em] text-heading sm:text-2xl">
                    {t("landing.featureSearchTitle")}
                  </h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">
                    {t("landing.featureSearchBody")}
                  </p>
                </div>
                <div className="mt-7 rounded-xl border border-border bg-surface-elevated p-4 shadow-soft">
                  <div className="flex h-9 items-center gap-2 rounded-md border border-border bg-surface-warm px-3 text-xs text-heading">
                    <Search className="h-3.5 w-3.5 text-muted" />
                    <span className="truncate">{t("landing.mockQuestion")}</span>
                  </div>
                  <ul className="mt-2.5 divide-y divide-border rounded-lg border border-border bg-surface-elevated">
                    {[t("landing.mockCite1"), t("landing.mockCite2")].map((label) => (
                      <li key={label} className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-heading">
                        <FileText className="h-3.5 w-3.5 text-muted" />
                        <span className="truncate">{label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>

              {/* Right bento */}
              <article className="flex flex-col justify-between overflow-hidden rounded-[20px] bg-surface-warm p-6 sm:p-9">
                <div>
                  <p className="text-xs font-semibold text-muted">{t("landing.featureKbLabel")}</p>
                  <h3 className="mt-2 text-xl font-bold tracking-[-0.025em] text-heading sm:text-2xl">
                    {t("landing.featureKbTitle")}
                  </h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted">
                    {t("landing.featureKbBody")}
                  </p>
                </div>
                <div className="mt-7 grid gap-2.5 sm:grid-cols-2">
                  {[t("landing.mockKb"), t("nav.knowledgeBases")].map((name) => (
                    <div
                      key={name}
                      className="rounded-xl border border-border bg-surface-elevated p-4 shadow-soft"
                    >
                      <p className="text-sm font-semibold text-heading">{name}</p>
                      <p className="mt-2.5 inline-flex items-center gap-1 rounded bg-[#dbeddb] px-2 py-0.5 text-[11px] font-medium text-[#1e4620] dark:bg-[#1c3829] dark:text-[#a3e0b8]">
                        <Check className="h-3 w-3" />
                        {t("landing.mockReady")}
                      </p>
                    </div>
                  ))}
                </div>
              </article>
            </div>

            {/* 3-Column Secondary Capabilities */}
            <ul className="mt-10 grid gap-6 border-t border-border pt-10 md:grid-cols-3">
              {moreFeatures.map((item) => (
                <li key={item.label} className="space-y-2">
                  <item.icon className="h-5 w-5 text-heading" />
                  <p className="text-[16px] font-bold tracking-tight text-heading">{item.label}</p>
                  <p className="text-[14.5px] leading-relaxed text-muted">{item.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Workflow Band (#flow) */}
        <section id="flow" className="scroll-mt-20 border-y border-border bg-surface-warm px-5 py-16 sm:py-24">
          <div className={shell}>
            <div className="max-w-[640px]">
              <h2 className="text-[clamp(1.85rem,3.6vw,2.75rem)] font-bold tracking-[-0.035em] text-heading">
                {t("landing.flowTitle")}
              </h2>
              <p className="mt-3 text-[17px] leading-relaxed text-muted">
                {t("landing.flowSubtitle")}
              </p>
            </div>
            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {steps.map((step, index) => (
                <li
                  key={step.title}
                  className="rounded-2xl border border-border bg-surface-elevated p-6"
                >
                  <span className="font-mono text-xs font-semibold text-muted">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-3 text-[16px] font-bold tracking-tight text-heading">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Notion "Built for every team/role" Interactive Switcher (#access) */}
        <section id="access" className="scroll-mt-20 px-5 py-16 sm:py-24">
          <div className={shell}>
            <div className="max-w-[640px]">
              <h2 className="text-[clamp(1.85rem,3.6vw,2.75rem)] font-bold tracking-[-0.035em] text-heading">
                {t("landing.rolesTitle")}
              </h2>
              <p className="mt-3 text-[17px] leading-relaxed text-muted">
                {t("landing.rolesSubtitle")}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap gap-2">
              {roles.map((role, idx) => (
                <button
                  key={role.title}
                  type="button"
                  onClick={() => setActiveRole(idx)}
                  className={cn(
                    "inline-flex h-9 items-center rounded-full border px-4 text-sm font-medium transition-colors",
                    activeRole === idx
                      ? "border-heading/20 bg-surface-warm text-heading font-semibold"
                      : "border-transparent text-muted hover:bg-[var(--hover)] hover:text-heading",
                  )}
                >
                  {role.title}
                </button>
              ))}
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {roles.map((role, idx) => (
                <div
                  key={role.title}
                  onClick={() => setActiveRole(idx)}
                  className={cn(
                    "cursor-pointer rounded-2xl border p-5 transition-colors",
                    activeRole === idx
                      ? "border-heading/25 bg-surface-warm"
                      : "border-border bg-surface-elevated hover:bg-surface-warm/50",
                  )}
                >
                  <span className={cn("inline-flex rounded px-2 py-0.5 text-xs font-semibold", role.badge)}>
                    {role.title}
                  </span>
                  <p className="mt-3 text-[14.5px] leading-relaxed text-muted">{role.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Notion.com Bottom CTA */}
        <section className="px-5 pb-20 pt-2 text-center">
          <div className={cn(shell, "border-t border-border pt-16")}>
            <h2 className="mx-auto max-w-2xl text-[clamp(2rem,4vw,3rem)] font-bold leading-[1.08] tracking-[-0.035em] text-heading">
              {t("landing.ctaTitle")}
            </h2>
            <p className="mx-auto mt-3.5 max-w-lg text-[16px] leading-relaxed text-muted">
              {t("landing.ctaSubtitle")}
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href={signedIn ? "/app" : "/register"}
                className="notion-btn-blue inline-flex h-[44px] min-w-[180px] items-center justify-center gap-2 rounded-[6px] px-6 text-[15px]"
              >
                {signedIn ? t("landing.enterWorkspace") : t("landing.primaryCta")}
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!signedIn ? (
                <Link
                  href="/login"
                  className="inline-flex h-[44px] min-w-[140px] items-center justify-center rounded-[6px] bg-accent-soft px-5 text-[15px] font-semibold text-accent-soft-fg transition-opacity hover:opacity-90"
                >
                  {t("landing.secondaryCta")}
                </Link>
              ) : null}
            </div>
            <p className="mt-4 text-xs text-muted">{t("landing.ctaNote")}</p>
          </div>
        </section>
      </main>

      {/* Notion.com 4-Column White Sitemap Footer */}
      <footer className="border-t border-border bg-background py-14 text-muted">
        <div className={cn(shell, "grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]")}>
          <div>
            <BrandLogo href="/" />
            <p className="mt-3 max-w-xs text-sm leading-relaxed">{t("landing.footerNote")}</p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <LanguageSwitcher />
              <ThemeAccentPicker />
            </div>
          </div>

          <div className="space-y-2.5 text-sm">
            <p className="font-semibold text-heading">{t("landing.navProduct")}</p>
            <ul className="space-y-2">
              <li>
                <a href="#product" className="hover:text-heading hover:underline underline-offset-4">
                  {t("nav.aiChat")}
                </a>
              </li>
              <li>
                <a href="#product" className="hover:text-heading hover:underline underline-offset-4">
                  {t("nav.knowledgeBases")}
                </a>
              </li>
              <li>
                <a href="#product" className="hover:text-heading hover:underline underline-offset-4">
                  {t("nav.search")}
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <p className="font-semibold text-heading">{t("landing.navFlow")}</p>
            <ul className="space-y-2">
              <li>
                <a href="#flow" className="hover:text-heading hover:underline underline-offset-4">
                  {t("landing.flowTitle")}
                </a>
              </li>
              <li>
                <a href="#access" className="hover:text-heading hover:underline underline-offset-4">
                  {t("landing.rolesTitle")}
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <p className="font-semibold text-heading">{t("nav.workspace")}</p>
            <ul className="space-y-2">
              <li>
                <Link href="/login" className="hover:text-heading hover:underline underline-offset-4">
                  {t("landing.signIn")}
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-heading hover:underline underline-offset-4">
                  {t("landing.getStarted")}
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
