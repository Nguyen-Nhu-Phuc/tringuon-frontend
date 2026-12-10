"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  BarChart3,
  BookOpen,
  Bot,
  CircleHelp,
  FolderTree,
  LayoutDashboard,
  MessageSquare,
  Search,
  Settings,
  Shield,
  Sparkles,
  UserRound,
  Users,
  X,
} from "@/components/icons";
import { useKnowledgeBases, useMe } from "@/lib/hooks";
import { useCurrentOrgRole } from "@/lib/org-role";
import { hasMinRole } from "@/stores/auth-store";
import { cn } from "@/lib/utils";

type CommandItem = {
  id: string;
  label: string;
  sublabel?: string;
  href: string;
  group: "pages" | "knowledge";
  icon: React.ComponentType<{ className?: string }>;
};

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const orgRole = useCurrentOrgRole();
  const { data: me } = useMe();
  const { data: kbs } = useKnowledgeBases();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const pages: CommandItem[] = [
      { id: "home", label: t("nav.dashboard"), href: "/app", group: "pages", icon: LayoutDashboard },
      { id: "chat", label: t("nav.aiChat"), href: "/app/chat", group: "pages", icon: Sparkles },
      { id: "kb", label: t("nav.knowledgeBases"), href: "/app/knowledge-bases", group: "pages", icon: BookOpen },
      { id: "search", label: t("nav.search"), href: "/app/search", group: "pages", icon: Search },
      { id: "bots", label: t("nav.bots"), href: "/app/bots", group: "pages", icon: Bot },
      { id: "people", label: t("nav.people"), href: "/app/people", group: "pages", icon: UserRound },
      { id: "members", label: t("nav.members"), href: "/app/members", group: "pages", icon: Users },
      ...(hasMinRole(orgRole, "admin")
        ? [
            { id: "analytics", label: t("nav.analytics"), href: "/app/analytics", group: "pages" as const, icon: BarChart3 },
            { id: "connectors", label: t("nav.connectors"), href: "/app/connectors", group: "pages" as const, icon: FolderTree },
          ]
        : []),
      { id: "settings", label: t("nav.settings"), href: "/app/settings", group: "pages", icon: Settings },
      { id: "help", label: t("nav.help"), href: "/app/help", group: "pages", icon: CircleHelp },
      ...(me?.isPlatformAdmin
        ? [{ id: "super", label: t("nav.superAdmin"), href: "/app/super-admin", group: "pages" as const, icon: Shield }]
        : []),
    ];

    const kbItems: CommandItem[] = (kbs ?? [])
      .filter((k) => k.status === "active")
      .map((k) => ({
        id: `kb-${k.id}`,
        label: k.name,
        sublabel: k.description || t("nav.knowledgeBases"),
        href: `/app/knowledge-bases/${k.id}`,
        group: "knowledge",
        icon: BookOpen,
      }));

    const q = query.trim().toLowerCase();
    const all = [...kbItems, ...pages];
    if (!q) return all;
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.sublabel?.toLowerCase().includes(q) ?? false),
    );
  }, [kbs, me?.isPlatformAdmin, orgRole, query, t]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  function navigate(href: string) {
    onClose();
    router.push(href);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = items[activeIndex];
      if (target) {
        navigate(target.href);
      } else if (query.trim()) {
        navigate(`/app/search`);
      }
    }
  }

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[150] flex items-start justify-center px-4 pt-[12vh]"
      onKeyDown={onKeyDown}
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label={t("common.close")}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("dashboard.quickSearch")}
        className="relative z-[1] w-full max-w-[560px] overflow-hidden rounded-xl border border-border bg-surface-elevated shadow-popover"
      >
        <div className="flex items-center gap-2.5 border-b border-border px-3.5 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search.placeholder")}
            className="h-8 min-w-0 flex-1 bg-transparent text-sm text-heading outline-none placeholder:text-muted"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="rounded p-1 text-muted hover:bg-[var(--hover)] hover:text-heading"
              aria-label={t("common.close")}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd className="hidden rounded border border-border bg-surface-warm px-1.5 py-0.5 font-mono text-[10px] text-muted sm:inline">
            ESC
          </kbd>
        </div>

        <div className="max-h-[min(56vh,400px)] overflow-y-auto p-1.5">
          {items.length === 0 ? (
            <div className="px-3 py-8 text-center">
              <p className="text-sm text-muted">{t("kb.noMatch")}</p>
              {query.trim() && (
                <button
                  type="button"
                  onClick={() => navigate(`/app/chat?q=${encodeURIComponent(query.trim())}`)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-warm px-3 py-1.5 text-xs font-medium text-heading hover:bg-[var(--hover)]"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  {t("dashboard.askCta")}: &ldquo;{query.trim()}&rdquo;
                </button>
              )}
            </div>
          ) : (
            <ul role="listbox">
              {items.map((item, idx) => {
                const Icon = item.icon;
                const active = idx === activeIndex;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => navigate(item.href)}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13.5px] transition-colors",
                        active
                          ? "bg-[var(--hover-strong)] text-heading"
                          : "text-foreground hover:bg-[var(--hover)]",
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          item.id === "chat" ? "text-[#8942e5]" : "text-muted",
                        )}
                      />
                      <span className="min-w-0 flex-1 truncate font-medium">
                        {item.label}
                      </span>
                      {item.sublabel && (
                        <span className="hidden max-w-[180px] truncate text-xs text-muted sm:inline">
                          {item.sublabel}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-surface-warm/70 px-3.5 py-2 text-[11px] text-muted">
          <span>↑↓ {t("nav.workspace")} · ↵ {t("kb.open")}</span>
          <span>⌘K</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
