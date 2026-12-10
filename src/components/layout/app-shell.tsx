"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  BarChart3,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  LayoutDashboard,
  LogOut,
  Menu,
  MoreHorizontal,
  PanelLeft,
  PanelLeftClose,
  FolderTree,
  Plus,
  Search,
  Settings,
  Shield,
  Sparkles,
  Users,
  UserRound,
  X,
} from "@/components/icons";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useAuthStore, hasMinRole } from "@/stores/auth-store";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand-logo";
import { BrandMark } from "@/components/brand-mark";
import { LanguageSwitcher } from "@/components/language-switcher";
import { NotificationsBell } from "@/components/notifications-bell";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserAvatar } from "@/components/user-avatar";
import { CommandPalette } from "@/components/layout/command-palette";
import { useKnowledgeBases, useMe, useOrganizations } from "@/lib/hooks";
import { useCurrentOrgRole } from "@/lib/org-role";
import { Badge } from "@/components/ui/badge";
import { confirmDialog, toast } from "@/components/feedback";
import { labelRole } from "@/lib/i18n-labels";

const SIDEBAR_KEY = "akb-sidebar-open";

type NavItem = {
  href: string;
  label: string;
  short: string;
  icon: React.ComponentType<{ className?: string }>;
  minRole?: "admin";
  group: "workspace" | "organization" | "support";
  accent?: boolean;
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const orgs = useAuthStore((s) => s.organizations);
  const currentOrgId = useAuthStore((s) => s.currentOrgId);
  const setCurrentOrgId = useAuthStore((s) => s.setCurrentOrgId);
  const setUser = useAuthStore((s) => s.setUser);
  const clearSession = useAuthStore((s) => s.clearSession);
  const { data: me } = useMe();
  const orgRole = useCurrentOrgRole();
  useOrganizations();
  const { data: kbs } = useKnowledgeBases();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarReady, setSidebarReady] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const [kbTreeOpen, setKbTreeOpen] = useState(true);
  const [cmdOpen, setCmdOpen] = useState(false);
  const mobileDialog = useRef<HTMLDialogElement>(null);
  const userMenuTrigger = useRef<HTMLButtonElement>(null);

  const activeKbs = useMemo(
    () => (kbs ?? []).filter((kb) => kb.status === "active"),
    [kbs],
  );

  // Detect active KB detail route for live breadcrumb
  const activeKbFromPath = useMemo(() => {
    const match = pathname.match(/^\/app\/knowledge-bases\/([^/]+)/);
    if (!match) return null;
    return (kbs ?? []).find((kb) => kb.id === match[1]) ?? null;
  }, [kbs, pathname]);

  useEffect(() => {
    if (!me) return;
    if (
      me.id !== user?.id ||
      me.name !== user?.name ||
      me.avatarUrl !== user?.avatarUrl ||
      me.email !== user?.email
    ) {
      setUser(me);
    }
  }, [me, user?.id, user?.name, user?.avatarUrl, user?.email, setUser]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SIDEBAR_KEY);
      if (raw === "0") setSidebarOpen(false);
      if (raw === "1") setSidebarOpen(true);
    } catch {
      // ignore
    }
    setSidebarReady(true);
  }, []);

  // Global Cmd+K / Ctrl+K shortcut for Notion Quick Find
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const prevHtml = html.style.overflow;
    const prevBody = document.body.style.overflow;
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prevHtml;
      document.body.style.overflow = prevBody;
    };
  }, []);

  useEffect(() => {
    setMobileNavOpen(false);
    setUserMenuOpen(false);
    setOrgMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.("[data-user-menu]");
      if (!el) setUserMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setUserMenuOpen(false);
        userMenuTrigger.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [userMenuOpen]);

  useEffect(() => {
    if (!orgMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.("[data-org-menu]");
      if (!el) setOrgMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOrgMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [orgMenuOpen]);

  useEffect(() => {
    const dialog = mobileDialog.current;
    if (!dialog) return;
    if (mobileNavOpen && !dialog.open) dialog.showModal();
    if (!mobileNavOpen && dialog.open) dialog.close();
  }, [mobileNavOpen]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    function closeOnDesktop() {
      if (desktop.matches) {
        setMobileNavOpen(false);
        setUserMenuOpen(false);
      }
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  function toggleSidebar() {
    setSidebarOpen((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  }

  const collapsed = !sidebarOpen;
  const currentOrg = orgs.find((o) => o.id === currentOrgId);
  const items: NavItem[] = [
    {
      href: "/app",
      label: t("nav.dashboard"),
      short: t("nav.dashboard"),
      icon: LayoutDashboard,
      group: "workspace",
    },
    {
      href: "/app/chat",
      label: t("nav.aiChat"),
      short: t("nav.ai"),
      icon: Sparkles,
      group: "workspace",
      accent: true,
    },
    {
      href: "/app/knowledge-bases",
      label: t("nav.knowledgeBases"),
      short: t("nav.knowledge"),
      icon: BookOpen,
      group: "workspace",
    },
    {
      href: "/app/search",
      label: t("nav.search"),
      short: t("nav.search"),
      icon: Search,
      group: "workspace",
    },
    {
      href: "/app/bots",
      label: t("nav.bots"),
      short: t("nav.bots"),
      icon: Bot,
      group: "workspace",
    },
    {
      href: "/app/people",
      label: t("nav.people"),
      short: t("nav.people"),
      icon: UserRound,
      group: "organization",
    },
    {
      href: "/app/members",
      label: t("nav.members"),
      short: t("nav.members"),
      icon: Users,
      group: "organization",
    },
    {
      href: "/app/analytics",
      label: t("nav.analytics"),
      short: t("nav.analytics"),
      icon: BarChart3,
      minRole: "admin",
      group: "organization",
    },
    {
      href: "/app/connectors",
      label: t("nav.connectors"),
      short: t("nav.connectors"),
      icon: FolderTree,
      minRole: "admin",
      group: "organization",
    },
    {
      href: "/app/settings",
      label: t("nav.settings"),
      short: t("nav.settings"),
      icon: Settings,
      group: "support",
    },
    {
      href: "/app/help",
      label: t("nav.help"),
      short: t("nav.guide"),
      icon: CircleHelp,
      group: "support",
    },
    ...(me?.isPlatformAdmin
      ? [
          {
            href: "/app/super-admin",
            label: t("nav.superAdmin"),
            short: t("nav.superAdminShort"),
            icon: Shield,
            group: "support",
          } satisfies NavItem,
        ]
      : []),
  ];
  const visibleItems = items.filter(
    (item) => !item.minRole || hasMinRole(orgRole, item.minRole),
  );
  const groups = [
    { id: "workspace", label: t("nav.workspace") },
    { id: "organization", label: t("dashboard.organizations") },
    { id: "support", label: t("nav.preferences") },
  ];
  function isActive(href: string) {
    return (
      pathname === href || (href !== "/app" && pathname.startsWith(`${href}/`))
    );
  }
  const currentSection = visibleItems.find((item) => isActive(item.href));
  const mobilePrimary = [
    "/app",
    "/app/knowledge-bases",
    "/app/chat",
    "/app/search",
  ].flatMap((href) => visibleItems.filter((item) => item.href === href));
  const moreActive = currentSection && !mobilePrimary.includes(currentSection);

  async function logout() {
    const ok = await confirmDialog({
      title: t("feedback.logoutTitle"),
      description: t("feedback.logoutDesc"),
      confirmLabel: t("common.logout"),
      danger: true,
    });
    if (!ok) return;
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    clearSession();
    toast.info(t("feedback.logoutOk"));
    if (typeof window !== "undefined") {
      window.location.assign(`${window.location.origin}/login`);
      return;
    }
    router.replace("/login");
  }

  function renderNavLinks(opts: {
    collapsed?: boolean;
    onNavigate?: () => void;
  }) {
    return (
      <>
        {/* Notion Quick Find Button at top of sidebar */}
        <div className="mb-2">
          <button
            type="button"
            onClick={() => {
              opts.onNavigate?.();
              setCmdOpen(true);
            }}
            title={opts.collapsed ? `${t("dashboard.quickSearch")} (⌘K)` : undefined}
            className={cn(
              "workspace-nav-link w-full",
              opts.collapsed ? "justify-center px-1.5" : "gap-2.5 px-2.5",
            )}
          >
            <Search className="h-[15px] w-[15px] shrink-0 text-muted" aria-hidden />
            {!opts.collapsed && (
              <>
                <span className="min-w-0 flex-1 truncate text-left">
                  {t("dashboard.quickSearch")}
                </span>
                <kbd className="rounded border border-border bg-surface-elevated px-1 py-0.5 font-mono text-[10px] leading-none text-muted">
                  ⌘K
                </kbd>
              </>
            )}
          </button>
        </div>

        {groups.map((group) => (
          <div
            key={group.id}
            className="workspace-nav-group"
            role="group"
            aria-label={group.label}
          >
            {!opts.collapsed && (
              <p className="workspace-nav-label">{group.label}</p>
            )}
            {visibleItems
              .filter((item) => item.group === group.id)
              .map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    aria-label={item.label}
                    data-active={active}
                    title={opts.collapsed ? item.label : undefined}
                    onClick={opts.onNavigate}
                    className={cn(
                      "nav-item workspace-nav-link",
                      opts.collapsed ? "justify-center px-1.5" : "gap-2.5 px-2.5",
                    )}
                  >
                    <Icon
                      aria-hidden="true"
                      className={cn(
                        "h-[15px] w-[15px] shrink-0",
                        item.accent
                          ? "text-[#8942e5]"
                          : active
                            ? "text-heading"
                            : "text-muted",
                      )}
                    />
                    {!opts.collapsed && (
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    )}
                  </Link>
                );
              })}

            {/* Notion Live Knowledge Bases Tree directly under Workspace group */}
            {group.id === "workspace" && !opts.collapsed && activeKbs.length > 0 && (
              <div className="mt-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setKbTreeOpen((v) => !v)}
                  className="flex w-full items-center gap-1 rounded px-2 py-1 text-left text-[11px] font-semibold text-muted hover:bg-[var(--hover)] hover:text-heading"
                >
                  {kbTreeOpen ? (
                    <ChevronDown className="h-3 w-3 shrink-0" />
                  ) : (
                    <ChevronRight className="h-3 w-3 shrink-0" />
                  )}
                  <span className="truncate">{t("dashboard.knowledgeBases")}</span>
                  <span className="ml-auto font-mono text-[10px] opacity-70">
                    {activeKbs.length}
                  </span>
                </button>
                {kbTreeOpen && (
                  <ul className="mt-0.5 space-y-px pl-2">
                    {activeKbs.slice(0, 8).map((kb) => {
                      const kbHref = `/app/knowledge-bases/${kb.id}`;
                      const kbActive = pathname === kbHref;
                      return (
                        <li key={kb.id}>
                          <Link
                            href={kbHref}
                            data-active={kbActive}
                            onClick={opts.onNavigate}
                            className="workspace-nav-link gap-2 px-2 text-[13px]"
                          >
                            <BookOpen
                              aria-hidden="true"
                              className="h-3.5 w-3.5 shrink-0 text-muted"
                            />
                            <span className="min-w-0 flex-1 truncate">{kb.name}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>
        ))}
      </>
    );
  }

  function renderOrgSwitcher(compact = false) {
    if (compact) {
      return (
        <Link
          href="/app"
          className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-[var(--hover)]"
          title={currentOrg?.name || t("common.noOrganization")}
        >
          <span className="h-5 w-5 overflow-hidden rounded">
            <BrandMark />
          </span>
        </Link>
      );
    }

    const orgInitial = (currentOrg?.name || "T").slice(0, 1).toUpperCase();

    return (
      <div data-org-menu className="relative min-w-0 flex-1">
        <button
          type="button"
          aria-expanded={orgMenuOpen}
          aria-haspopup="listbox"
          onClick={() => setOrgMenuOpen((v) => !v)}
          className="flex h-8 w-full min-w-0 items-center gap-2 rounded-md px-1.5 text-left transition-colors hover:bg-[var(--hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-heading text-[11px] font-bold text-background">
            {orgInitial}
          </span>
          <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-heading">
            {currentOrg?.name || t("common.noOrganization")}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "h-3.5 w-3.5 shrink-0 text-muted transition-transform duration-150",
              orgMenuOpen && "rotate-180",
            )}
          />
        </button>

        {orgMenuOpen && (
          <div
            role="listbox"
            aria-label={t("dashboard.currentOrg")}
            className="absolute left-0 top-full z-[70] mt-1 w-64 overflow-hidden rounded-xl border border-border bg-surface-elevated p-1.5 shadow-popover"
          >
            <div className="px-2 py-1.5 text-[11px] font-medium text-muted">
              {t("dashboard.organizations")}
            </div>
            {orgs.length === 0 ? (
              <p className="px-2 py-2 text-xs text-muted">
                {t("common.noOrganization")}
              </p>
            ) : (
              <div className="max-h-56 space-y-0.5 overflow-y-auto">
                {orgs.map((org) => {
                  const selected = org.id === currentOrgId;
                  return (
                    <button
                      key={org.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        setCurrentOrgId(org.id);
                        setOrgMenuOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors",
                        selected
                          ? "bg-[var(--hover-strong)] font-semibold text-heading"
                          : "text-foreground hover:bg-[var(--hover)]",
                      )}
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-border bg-surface-warm text-[10px] font-bold text-heading">
                        {org.name.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{org.name}</span>
                      {org.role && (
                        <span className="text-[10px] text-muted">
                          {labelRole(t, org.role)}
                        </span>
                      )}
                      {selected && <Check className="h-3.5 w-3.5 shrink-0 text-heading" />}
                    </button>
                  );
                })}
              </div>
            )}
            <div className="mt-1 border-t border-border pt-1">
              <Link
                href="/app/settings"
                onClick={() => setOrgMenuOpen(false)}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-muted hover:bg-[var(--hover)] hover:text-heading"
              >
                <Plus className="h-3.5 w-3.5" />
                {t("settings.createOrg")}
              </Link>
            </div>
          </div>
        )}
      </div>
    );
  }

  function renderUserCard(compact = false, mobile = false) {
    const logoutItem = (
      <button
        type="button"
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-rose-600 hover:bg-[var(--hover)] dark:text-rose-400"
        onClick={() => {
          setUserMenuOpen(false);
          void logout();
        }}
      >
        <LogOut className="h-3.5 w-3.5 shrink-0" />
        {t("common.logout")}
      </button>
    );

    if (compact) {
      return (
        <div data-user-menu className="relative flex justify-center">
          <button
            type="button"
            title={user?.name || t("common.logout")}
            ref={mobileNavOpen === mobile ? userMenuTrigger : undefined}
            aria-expanded={userMenuOpen}
            aria-controls={
              mobile ? "mobile-account-actions" : "account-actions"
            }
            onClick={() => setUserMenuOpen((v) => !v)}
            className="rounded-full ring-offset-2 hover:ring-2 hover:ring-border"
          >
            <UserAvatar name={user?.name} avatarUrl={user?.avatarUrl} className="h-7 w-7 text-[10px]" />
          </button>
          {userMenuOpen ? (
            <div
              id={mobile ? "mobile-account-actions" : "account-actions"}
              className="absolute bottom-0 left-full z-[60] ml-2.5 w-52 overflow-hidden rounded-xl border border-border bg-surface-elevated shadow-popover"
            >
              <div className="border-b border-border px-3 py-2">
                <p className="truncate text-[12px] font-semibold text-heading">
                  {user?.name}
                </p>
                <p className="truncate text-[11px] text-muted">{user?.email}</p>
              </div>
              {logoutItem}
            </div>
          ) : null}
        </div>
      );
    }

    return (
      <div data-user-menu className="relative">
        <button
          type="button"
          ref={mobileNavOpen === mobile ? userMenuTrigger : undefined}
          aria-expanded={userMenuOpen}
          aria-controls={mobile ? "mobile-account-actions" : "account-actions"}
          onClick={() => setUserMenuOpen((v) => !v)}
          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-[var(--hover)]"
        >
          <UserAvatar name={user?.name} avatarUrl={user?.avatarUrl} className="h-6 w-6 text-[10px]" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12.5px] font-medium text-heading">
              {user?.name}
            </span>
            <span className="block truncate text-[11px] text-muted">
              {user?.email}
            </span>
          </span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 shrink-0 text-muted transition-transform duration-150",
              userMenuOpen && "rotate-180",
            )}
          />
        </button>
        {userMenuOpen ? (
          <div
            id={mobile ? "mobile-account-actions" : "account-actions"}
            className="absolute bottom-full left-0 right-0 z-[60] mb-1.5 overflow-hidden rounded-xl border border-border bg-surface-elevated shadow-popover"
          >
            <Link
              href="/app/settings"
              onClick={() => setUserMenuOpen(false)}
              className="flex w-full items-center gap-2 border-b border-border px-3 py-2 text-left text-[13px] text-heading hover:bg-[var(--hover)]"
            >
              <Settings className="h-3.5 w-3.5 shrink-0 text-muted" />
              {t("nav.settings")}
            </Link>
            {logoutItem}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <>
      <a href="#workspace-content" className="workspace-skip-link">
        {t("nav.skipContent")}
      </a>
      <div className="app-canvas fixed inset-0 z-[1] overflow-hidden pt-[var(--safe-top)] text-foreground">
        <div className="flex h-full w-full min-w-0">
          {/* Desktop Notion Sidebar */}
          <aside
            className={cn(
              "hidden h-full shrink-0 flex-col self-stretch workspace-sidebar border-r border-border transition-[width] duration-200 md:flex",
              !collapsed
                ? "w-[var(--app-sidebar-w)]"
                : "w-[var(--app-sidebar-w-collapsed)]",
              !sidebarReady && "invisible",
            )}
          >
            {/* Sidebar Workspace Header */}
            <div
              className={cn(
                "flex h-[var(--app-topbar-h)] shrink-0 items-center gap-1 px-2",
                collapsed && "justify-center px-1.5",
              )}
            >
              {renderOrgSwitcher(collapsed)}
              {!collapsed && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0 text-muted"
                  onClick={toggleSidebar}
                  aria-expanded={sidebarOpen}
                  aria-controls="desktop-workspace-nav"
                  aria-label={t("nav.collapseSidebar")}
                  title={t("nav.collapseSidebar")}
                >
                  <PanelLeftClose className="h-4 w-4" />
                </Button>
              )}
            </div>

            <nav
              id="desktop-workspace-nav"
              aria-label={t("nav.workspace")}
              className={cn(
                "notion-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain",
                sidebarOpen ? "px-2 py-1.5" : "px-1.5 py-2",
              )}
            >
              {renderNavLinks({ collapsed: !sidebarOpen })}
            </nav>

            <div className="relative z-20 mt-auto shrink-0 overflow-visible border-t border-border p-2">
              {renderUserCard(collapsed)}
            </div>
          </aside>

          {/* Main Reading Canvas */}
          <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background">
            <header className="flex h-[var(--app-topbar-h)] shrink-0 items-center justify-between gap-2 border-b border-border/70 bg-background px-3 sm:px-4">
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0 md:hidden"
                  onClick={() => setMobileNavOpen(true)}
                  aria-label={t("nav.openMenu")}
                  aria-expanded={mobileNavOpen}
                  aria-haspopup="dialog"
                  aria-controls="mobile-workspace-nav"
                >
                  <Menu className="h-4 w-4" />
                </Button>
                {collapsed && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="hidden h-7 w-7 shrink-0 md:inline-flex"
                    onClick={toggleSidebar}
                    aria-expanded={sidebarOpen}
                    aria-controls="desktop-workspace-nav"
                    aria-label={t("nav.expandSidebar")}
                    title={t("nav.expandSidebar")}
                  >
                    <PanelLeft className="h-4 w-4" />
                  </Button>
                )}

                {/* Notion Live Breadcrumb */}
                <div className="flex min-w-0 items-center gap-1.5 text-[13.5px]">
                  <span className="hidden max-w-[160px] truncate text-muted sm:inline">
                    {currentOrg?.name || t("common.noOrganization")}
                  </span>
                  {orgRole && (
                    <Badge tone="default" className="hidden lg:inline-flex">
                      {labelRole(t, orgRole)}
                    </Badge>
                  )}
                  {currentSection && (
                    <>
                      <span className="hidden text-muted/60 sm:inline">/</span>
                      <Link
                        href={currentSection.href}
                        className={cn(
                          "inline-flex min-w-0 items-center gap-1.5 rounded px-1 py-0.5 hover:bg-[var(--hover)]",
                          activeKbFromPath
                            ? "text-muted"
                            : "font-medium text-heading",
                        )}
                      >
                        <currentSection.icon className="h-3.5 w-3.5 shrink-0 text-muted" />
                        <span className="truncate">{currentSection.label}</span>
                      </Link>
                    </>
                  )}
                  {activeKbFromPath && (
                    <>
                      <span className="text-muted/60">/</span>
                      <span className="truncate font-medium text-heading">
                        {activeKbFromPath.name}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="hidden h-7 gap-1.5 px-2 text-xs text-muted sm:inline-flex"
                  onClick={() => setCmdOpen(true)}
                  aria-label={t("dashboard.quickSearch")}
                >
                  <Search className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">
                    {t("dashboard.quickSearch")}
                  </span>
                  <kbd className="hidden rounded border border-border bg-surface-warm px-1 font-mono text-[10px] md:inline">
                    ⌘K
                  </kbd>
                </Button>
                <NotificationsBell />
                <LanguageSwitcher className="border-transparent bg-transparent" />
                <ThemeToggle />
              </div>
            </header>

            <main
              id="workspace-content"
              tabIndex={-1}
              className={cn(
                "notion-scroll min-h-0 w-full flex-1 overscroll-contain px-[var(--app-main-pad-x)]",
                pathname.startsWith("/app/chat")
                  ? "flex flex-col overflow-hidden pb-[calc(var(--mobile-nav-h)+var(--safe-bottom)+0.25rem)] pt-2 md:pb-3 md:pt-3"
                  : "page-enter overflow-y-auto pb-[calc(var(--mobile-nav-h)+var(--safe-bottom)+1rem)] pt-5 md:pb-10 md:pt-8",
              )}
            >
              {children}
            </main>
          </div>
        </div>
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />

      <dialog
        ref={mobileDialog}
        id="mobile-workspace-nav"
        aria-label={t("nav.workspace")}
        className="workspace-mobile-drawer"
        onCancel={() => setMobileNavOpen(false)}
        onClose={() => setMobileNavOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setMobileNavOpen(false);
        }}
      >
        <div className="workspace-sidebar flex h-full flex-col pt-[var(--safe-top)]">
          <div className="flex h-[var(--app-topbar-h)] shrink-0 items-center justify-between gap-2 border-b border-border px-3">
            <BrandLogo className="min-w-0" />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => setMobileNavOpen(false)}
              aria-label={t("nav.closeMenu")}
              autoFocus
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </Button>
          </div>
          <div className="border-b border-border px-2.5 py-2">
            {renderOrgSwitcher(false)}
          </div>
          <nav
            aria-label={t("nav.workspace")}
            className="notion-scroll min-h-0 flex-1 overflow-y-auto px-2 py-2"
          >
            {renderNavLinks({ onNavigate: () => setMobileNavOpen(false) })}
          </nav>
          <div className="relative shrink-0 border-t border-border p-2 pb-[max(0.5rem,var(--safe-bottom))]">
            {renderUserCard(false, true)}
          </div>
        </div>
      </dialog>

      {/* Mobile bottom nav */}
      <nav
        aria-label={t("nav.quickNavigation")}
        className="safe-bottom-nav fixed inset-x-0 bottom-0 z-20 flex border-t border-border bg-background md:hidden"
      >
        {mobilePrimary.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              data-active={active}
              className="workspace-mobile-tab"
            >
              <span className="workspace-mobile-tab-icon">
                <Icon aria-hidden="true" className="h-[18px] w-[18px]" />
              </span>
              <span className="max-w-full truncate leading-none">
                {item.short}
              </span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-haspopup="dialog"
          aria-controls="mobile-workspace-nav"
          aria-expanded={mobileNavOpen}
          data-active={Boolean(moreActive || mobileNavOpen)}
          className="workspace-mobile-tab"
        >
          <span className="workspace-mobile-tab-icon">
            <MoreHorizontal aria-hidden="true" className="h-[18px] w-[18px]" />
          </span>
          <span className="leading-none">{t("nav.more")}</span>
        </button>
      </nav>
    </>
  );
}
