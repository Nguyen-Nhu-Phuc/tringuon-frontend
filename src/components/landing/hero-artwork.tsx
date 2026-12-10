"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  BookOpen,
  Check,
  FileText,
  Search,
  Shield,
  Sparkles,
  Users,
} from "@/components/icons";
import { cn } from "@/lib/utils";

/** Expressive Notion-style black-and-white editorial ink illustration for the split hero. */
export function NotionHeroArt() {
  return (
    <div className="relative mx-auto w-full max-w-[520px] select-none" aria-hidden="true">
      <svg
        viewBox="0 0 520 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-auto w-full text-heading"
      >
        {/* Subtle warm paper desk backdrop */}
        <rect
          x="32"
          y="46"
          width="456"
          height="268"
          rx="20"
          className="fill-surface-warm"
        />

        {/* Floating Notion Page Card (top-left) */}
        <g>
          <rect
            x="52"
            y="26"
            width="164"
            height="122"
            rx="12"
            className="fill-surface-elevated stroke-current"
            strokeWidth="2.2"
          />
          <path d="M52 50h164" stroke="currentColor" strokeOpacity="0.16" strokeWidth="2" />
          <circle cx="67" cy="38" r="3" fill="currentColor" fillOpacity="0.3" />
          <circle cx="78" cy="38" r="3" fill="currentColor" fillOpacity="0.3" />
          <rect x="68" y="64" width="32" height="10" rx="3" fill="var(--accent)" fillOpacity="0.18" />
          <path d="M68 88h92M68 104h122M68 120h76" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </g>

        {/* Floating Notion AI Sparkle Card (top-right) */}
        <g>
          <rect
            x="330"
            y="34"
            width="148"
            height="108"
            rx="12"
            className="fill-surface-elevated stroke-current"
            strokeWidth="2.2"
          />
          <path
            d="M362 60l3.2 9.8L375 73l-9.8 3.2L362 86l-3.2-9.8L349 73l9.8-3.2L362 60z"
            fill="var(--theme-secondary)"
          />
          <path d="M388 68h68M388 82h54" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="348" y="102" width="112" height="22" rx="6" className="fill-surface-warm stroke-current" strokeWidth="1.6" strokeOpacity="0.3" />
          <circle cx="362" cy="113" r="4" fill="#165fa7" />
          <path d="M372 113h72" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
        </g>

        {/* Center-left Notion-style sketched person with glasses & document */}
        <g>
          {/* Head */}
          <circle cx="152" cy="196" r="28" className="fill-surface-elevated stroke-current" strokeWidth="2.6" />
          {/* Hair swoosh */}
          <path
            d="M126 190c4-22 26-30 46-18 6 4 10 11 10 18-10-8-22-12-34-10-9 1-16 5-22 10z"
            fill="currentColor"
          />
          {/* Glasses */}
          <rect x="135" y="191" width="13" height="10" rx="3" stroke="currentColor" strokeWidth="2" />
          <rect x="155" y="191" width="13" height="10" rx="3" stroke="currentColor" strokeWidth="2" />
          <path d="M148 196h7" stroke="currentColor" strokeWidth="2" />
          {/* Smile */}
          <path d="M145 209c4 4 10 4 14 0" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          {/* Shoulders / sweater */}
          <path
            d="M104 304c4-42 20-62 48-62s44 20 48 62"
            className="fill-surface-elevated stroke-current"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Collar accent */}
          <path d="M138 244l14 14 14-14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        {/* Center Notion-style sketched person holding magnifying glass / knowledge */}
        <g>
          <circle cx="272" cy="184" r="30" className="fill-surface-elevated stroke-current" strokeWidth="2.6" />
          {/* Curly top hair */}
          <path
            d="M244 176c2-18 16-28 32-26 14 1 25 11 26 26-7-7-17-10-29-10-12 0-21 4-29 10z"
            fill="currentColor"
          />
          <circle cx="261" cy="184" r="2.4" fill="currentColor" />
          <circle cx="283" cy="184" r="2.4" fill="currentColor" />
          <path d="M265 197c4.5 4.2 10.5 4.2 15 0" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path
            d="M220 304c5-46 22-68 52-68s47 22 52 68"
            className="fill-surface-elevated stroke-current"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Open notebook in front */}
          <path
            d="M236 270h72v34h-72v-34z"
            className="fill-surface-warm stroke-current"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M272 270v34" stroke="currentColor" strokeWidth="2" />
          <path d="M246 282h18M246 291h14M282 282h18M282 291h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </g>

        {/* Right Notion-style sketched person with verified citation check */}
        <g>
          <circle cx="388" cy="198" r="27" className="fill-surface-elevated stroke-current" strokeWidth="2.6" />
          <path
            d="M362 192c2-18 15-26 28-26 14 0 25 9 25 26-9-6-18-9-27-9-10 0-18 3-26 9z"
            fill="currentColor"
          />
          <circle cx="379" cy="198" r="2.2" fill="currentColor" />
          <circle cx="397" cy="198" r="2.2" fill="currentColor" />
          <path d="M382 210c3.5 3.5 9.5 3.5 13 0" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path
            d="M342 304c4-40 18-60 46-60s42 20 46 60"
            className="fill-surface-elevated stroke-current"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Verified badge floating near shoulder */}
          <circle cx="432" cy="242" r="18" fill="var(--accent-700)" />
          <path
            d="M424 242l5.5 5.5 11-11.5"
            stroke="#ffffff"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Crisp baseline desk rule */}
        <path d="M56 304h408" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    </div>
  );
}

type StageTab = "ai" | "wiki" | "search" | "access";

export function HeroProductStage() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<StageTab>("ai");

  const tabs: Array<{
    id: StageTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "ai", label: t("nav.aiChat"), icon: Sparkles },
    { id: "wiki", label: t("nav.knowledgeBases"), icon: BookOpen },
    { id: "search", label: t("nav.search"), icon: Search },
    { id: "access", label: t("nav.members"), icon: Shield },
  ];

  return (
    <div className="relative mx-auto mt-10 max-w-[1200px]">
      {/* Elevated Full-Width Notion Desktop Window */}
      <div className="overflow-hidden rounded-[16px] border border-black/[0.1] bg-background text-left shadow-[0_24px_64px_-20px_rgba(15,15,15,0.14)] dark:border-white/[0.1] dark:shadow-[0_24px_64px_-20px_rgba(0,0,0,0.6)]">
        {/* Authentic Notion Top Window Breadcrumb Bar */}
        <div className="flex h-11 items-center gap-2 border-b border-border bg-background px-4">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]/75" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]/75" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]/75" />
          </div>
          <div className="ml-3 flex items-center gap-1.5 text-xs text-muted">
            <BookOpen className="h-3.5 w-3.5" />
            <span className="font-medium text-heading">{t("landing.mockKb")}</span>
            <span>/</span>
            <span className="truncate">{tabs.find((x) => x.id === tab)?.label}</span>
          </div>
          <span className="ml-auto inline-flex items-center gap-1 rounded bg-[#dbeddb] px-2 py-0.5 text-[11px] font-medium text-[#1e4620] dark:bg-[#1c3829] dark:text-[#a3e0b8]">
            <Check className="h-3 w-3" />
            {t("landing.mockReady")}
          </span>
        </div>

        <div className="grid min-h-[410px] md:grid-cols-[232px_1fr]">
          {/* Authentic #F7F7F5 Notion Left Sidebar */}
          <aside className="hidden flex-col border-r border-border bg-surface p-2.5 md:flex">
            <div className="mb-2 flex items-center gap-2 rounded-md px-2 py-1.5">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-heading text-[11px] font-bold text-background">
                T
              </span>
              <span className="truncate text-[13px] font-semibold text-heading">
                {t("landing.mockKb")}
              </span>
            </div>

            <div className="space-y-0.5">
              {tabs.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors",
                      active
                        ? "bg-[var(--hover-strong)] font-semibold text-heading"
                        : "text-muted hover:bg-[var(--hover)] hover:text-heading",
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        item.id === "ai" && active ? "text-[#8942e5]" : "",
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <p className="mt-5 px-2 text-[11px] font-semibold text-muted">
              {t("landing.mockSources")}
            </p>
            <div className="mt-1 space-y-0.5 text-[12.5px] text-muted">
              <div className="flex items-center gap-2 rounded-md px-2 py-1">
                <FileText className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t("landing.mockCite1")}</span>
              </div>
              <div className="flex items-center gap-2 rounded-md px-2 py-1">
                <FileText className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t("landing.mockCite2")}</span>
              </div>
            </div>
          </aside>

          {/* Main Notion Document Canvas */}
          <div className="flex flex-col bg-background">
            {/* Subtle Notion Cover Strip */}
            <div className="h-14 w-full bg-[#f1f7fd] dark:bg-[#1a2736]" />

            <div className="flex-1 px-6 pb-8 sm:px-10">
              <div className="-mt-6 mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface-elevated text-heading shadow-soft">
                {tab === "ai" ? (
                  <Sparkles className="h-5 w-5 text-[#8942e5]" />
                ) : tab === "wiki" ? (
                  <BookOpen className="h-5 w-5" />
                ) : tab === "search" ? (
                  <Search className="h-5 w-5" />
                ) : (
                  <Shield className="h-5 w-5" />
                )}
              </div>

              {tab === "ai" && (
                <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
                  <div className="space-y-4">
                    <h3 className="text-2xl font-bold tracking-tight text-heading">
                      {t("landing.featureChatTitle")}
                    </h3>
                    <div className="rounded-lg border border-border bg-surface-warm px-4 py-2.5 text-sm font-medium text-heading">
                      {t("landing.mockQuestion")}
                    </div>
                    <div className="space-y-3 text-[15px] leading-relaxed text-foreground">
                      <p>{t("landing.mockAnswer")}</p>
                      <div className="flex flex-wrap gap-1.5">
                        <span className="cite-chip">
                          <span className="font-semibold">[1]</span>
                          {t("landing.mockCite1")}
                        </span>
                        <span className="cite-chip">
                          <span className="font-semibold">[2]</span>
                          {t("landing.mockCite2")}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-surface-warm/70 p-4">
                    <p className="mb-3 text-xs font-semibold text-muted">
                      {t("landing.mockSources")}
                    </p>
                    <div className="space-y-2.5">
                      {[
                        { label: t("landing.mockCite1"), score: "94%" },
                        { label: t("landing.mockCite2"), score: "88%" },
                      ].map((s) => (
                        <div key={s.label} className="rounded-lg border border-border bg-surface-elevated p-3">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="truncate font-medium text-heading">{s.label}</span>
                            <span className="font-mono font-semibold text-accent">{s.score}</span>
                          </div>
                          <div className="mt-2 h-1 overflow-hidden rounded-full bg-border">
                            <div className="h-full rounded-full bg-accent-700" style={{ width: s.score }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === "wiki" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-2xl font-bold tracking-tight text-heading">
                        {t("landing.mockKb")}
                      </h3>
                      <p className="mt-1 text-sm text-muted">{t("landing.featureKbBody")}</p>
                    </div>
                  </div>
                  <div className="overflow-hidden rounded-lg border border-border">
                    <table className="w-full text-left text-[13.5px]">
                      <thead className="border-b border-border bg-surface-warm text-xs text-muted">
                        <tr className="divide-x divide-border">
                          <th className="px-3.5 py-2 font-medium">{t("common.document")}</th>
                          <th className="px-3.5 py-2 font-medium">{t("common.status")}</th>
                          <th className="px-3.5 py-2 font-medium">{t("common.updatedAt")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {[t("landing.mockCite1"), t("landing.mockCite2")].map((doc, i) => (
                          <tr key={doc} className="divide-x divide-border hover:bg-[var(--hover)]">
                            <td className="px-3.5 py-2.5 font-medium text-heading">
                              <span className="inline-flex items-center gap-2">
                                <FileText className="h-3.5 w-3.5 text-muted" />
                                {doc}
                              </span>
                            </td>
                            <td className="px-3.5 py-2.5">
                              <span className="rounded bg-[#dbeddb] px-1.5 py-0.5 text-[11px] font-medium text-[#1e4620] dark:bg-[#1c3829] dark:text-[#a3e0b8]">
                                {t("landing.mockReady")}
                              </span>
                            </td>
                            <td className="px-3.5 py-2.5 text-xs text-muted">
                              {i === 0 ? "2m" : "1h"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {tab === "search" && (
                <div className="space-y-4">
                  <h3 className="text-2xl font-bold tracking-tight text-heading">
                    {t("landing.featureSearchTitle")}
                  </h3>
                  <div className="flex h-10 items-center gap-2.5 rounded-lg border border-border bg-surface-warm px-3.5 text-sm text-heading">
                    <Search className="h-4 w-4 text-muted" />
                    <span className="truncate">{t("landing.mockQuestion")}</span>
                  </div>
                  <div className="divide-y divide-border overflow-hidden rounded-lg border border-border">
                    {[
                      { title: t("landing.mockCite1"), excerpt: t("landing.mockAnswer") },
                      { title: t("landing.mockCite2"), excerpt: t("landing.featureSearchBody") },
                    ].map((hit) => (
                      <div key={hit.title} className="p-3.5 hover:bg-[var(--hover)]">
                        <p className="flex items-center gap-2 text-sm font-semibold text-heading">
                          <FileText className="h-3.5 w-3.5 text-muted" />
                          {hit.title}
                        </p>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                          {hit.excerpt}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === "access" && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-muted" />
                    <h3 className="text-2xl font-bold tracking-tight text-heading">
                      {t("landing.rolesTitle")}
                    </h3>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {[
                      { title: t("landing.roleOwnerTitle"), body: t("landing.roleOwnerBody"), tone: "bg-[#f1f1ef] text-[#37352f] dark:bg-[#2f2f2f] dark:text-[#d4d4d2]" },
                      { title: t("landing.roleAdminTitle"), body: t("landing.roleAdminBody"), tone: "bg-[#d3e5ef] text-[#184566] dark:bg-[#1d3549] dark:text-[#99ccff]" },
                      { title: t("landing.roleMemberTitle"), body: t("landing.roleMemberBody"), tone: "bg-[#dbeddb] text-[#1e4620] dark:bg-[#1c3829] dark:text-[#a3e0b8]" },
                      { title: t("landing.roleViewerTitle"), body: t("landing.roleViewerBody"), tone: "bg-[#fdecc8] text-[#5c3b00] dark:bg-[#402c1b] dark:text-[#f5d08a]" },
                    ].map((r) => (
                      <div key={r.title} className="rounded-lg border border-border bg-surface-warm/60 p-3.5">
                        <span className={cn("inline-flex rounded px-2 py-0.5 text-[11px] font-semibold", r.tone)}>
                          {r.title}
                        </span>
                        <p className="mt-2 text-xs leading-relaxed text-muted">{r.body}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Notion.com Carousel Tabs Below the Product Window */}
      <div
        role="tablist"
        aria-label={t("landing.navProduct")}
        className="mx-auto mt-6 flex flex-wrap items-center justify-center gap-2"
      >
        {tabs.map((item) => {
          const active = tab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-full border px-4 text-[13.5px] font-medium transition-colors",
                active
                  ? "border-heading/20 bg-surface-warm text-heading font-semibold"
                  : "border-transparent text-muted hover:bg-[var(--hover)] hover:text-heading",
              )}
            >
              <Icon
                className={cn(
                  "h-3.5 w-3.5",
                  active && item.id === "ai" ? "text-[#8942e5]" : "",
                )}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
