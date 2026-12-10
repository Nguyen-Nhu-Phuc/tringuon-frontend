"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  CircleHelp,
  MessageSquare,
  Search,
  Sparkles,
} from "@/components/icons";
import { AppPage } from "@/components/layout/app-page";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/feedback";
import {
  useConversations,
  useCreateOrg,
  useKnowledgeBases,
  useMyOrgCreateRequests,
  useOrgId,
  useOrganizations,
} from "@/lib/hooks";
import { useAuthStore } from "@/stores/auth-store";
import { useCanCreateKb } from "@/lib/org-role";
import { cn, formatDate } from "@/lib/utils";

const COVER_TINTS = [
  "bg-[#f1f7fd] dark:bg-[#1a2736]",
  "bg-[#f7f3eb] dark:bg-[#2a241b]",
  "bg-[#eff7f1] dark:bg-[#1a2920]",
  "bg-[#f4f1fb] dark:bg-[#241f31]",
] as const;

export default function DashboardPage() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const orgId = useOrgId();
  const user = useAuthStore((s) => s.user);
  const canCreateKb = useCanCreateKb();
  const orgs = useOrganizations();
  const kbs = useKnowledgeBases();
  const conversations = useConversations();
  const { data: createRequests } = useMyOrgCreateRequests();
  const createOrg = useCreateOrg();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<{ orgId: string | null; text: string }>();
  const ask = draft?.orgId === orgId ? draft.text : "";
  const [selectedKb, setSelectedKb] = useState("");
  const activeKbs = (kbs.data ?? []).filter((kb) => kb.status === "active");
  const targetKb = activeKbs.find((kb) => kb.id === selectedKb) ?? activeKbs[0];
  const recentChats = (conversations.data ?? []).slice(0, 4);
  const pendingRequests =
    createRequests?.filter((r) => r.status === "pending") ?? [];

  const firstName = user?.name?.trim().split(/\s+/).at(-1) || "";
  const isVi = i18n.language?.startsWith("vi");
  const greeting = firstName
    ? isVi
      ? `Xin chào, ${firstName}`
      : `Welcome back, ${firstName}`
    : t("nav.dashboard");

  async function onCreateOrg(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      const result = await createOrg.mutateAsync({
        name: name.trim(),
        slug: slug.trim() || undefined,
      });
      setName("");
      setSlug("");
      toast.success(
        t(
          result.status === "pending"
            ? "feedback.orgCreatePending"
            : "feedback.orgCreateOk",
        ),
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t("dashboard.createOrgFailed");
      setError(message);
    }
  }

  function goAsk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ask.trim() || !targetKb) return;
    const params = new URLSearchParams({ kbId: targetKb.id, q: ask.trim() });
    router.push(`/app/chat?${params}`);
  }

  const quickLinks = [
    {
      href: "/app/knowledge-bases",
      icon: BookOpen,
      tone: "teal",
      title: t("nav.knowledgeBases"),
      detail: t("dashboard.browseCollections"),
    },
    {
      href: "/app/search",
      icon: Search,
      tone: "blue",
      title: t("dashboard.quickSearch"),
      detail: t("dashboard.searchCollections"),
    },
    {
      href: "/app/help",
      icon: CircleHelp,
      tone: "amber",
      title: t("nav.help"),
      detail: t("dashboard.helpDescription"),
    },
  ];

  return (
    <AppPage className="workspace-home space-y-8">
      {/* Notion Home Centered Greeting */}
      <header className="mx-auto max-w-[680px] pt-2 text-center">
        <h1 className="text-[clamp(1.65rem,2.8vw,2.15rem)] font-bold tracking-[-0.03em] text-heading">
          {greeting}
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          {t("dashboard.overviewDescription")}
        </p>
      </header>

      {orgs.isLoading ? (
        <Card role="status" className="mx-auto max-w-[680px]">
          <p className="text-sm text-muted">{t("common.loading")}</p>
        </Card>
      ) : orgs.isError ? (
        <Card className="mx-auto max-w-[680px]">
          <p role="alert" className="mb-3 text-sm">
            {t("dashboard.organizationsLoadFailed")}
          </p>
          <Button variant="outline" size="sm" onClick={() => void orgs.refetch()}>
            {t("common.retry")}
          </Button>
        </Card>
      ) : !orgId ? (
        <Card className="mx-auto max-w-xl space-y-5 p-6">
          <div>
            <h2 className="text-base font-semibold text-heading">
              {t("dashboard.createFirstOrg")}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {t("dashboard.createOrgApprovalHint")}
            </p>
          </div>
          <form onSubmit={onCreateOrg} className="grid gap-3.5 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-medium text-muted">
              <span>{t("dashboard.orgNamePlaceholder")}</span>
              <Input
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                maxLength={120}
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-muted">
              <span>{t("dashboard.slugPlaceholder")}</span>
              <Input
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
              />
            </label>
            {error && (
              <p
                role="alert"
                className="text-xs text-rose-600 dark:text-rose-400 sm:col-span-2"
              >
                {error}
              </p>
            )}
            <Button
              disabled={createOrg.isPending || !name.trim()}
              className="justify-self-start sm:col-span-2"
            >
              {t(
                createOrg.isPending
                  ? "dashboard.creating"
                  : "dashboard.requestOrg",
              )}
            </Button>
          </form>
          {pendingRequests.length > 0 && (
            <ul className="space-y-2 border-t border-border pt-4 text-sm">
              {pendingRequests.map((request) => (
                <li
                  key={request.id}
                  className="flex items-center justify-between gap-3"
                >
                  <span className="text-heading">{request.name}</span>
                  <Badge tone="warn">{t("status.pending")}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : (
        <>
          {/* Centered Notion AI Ask Box */}
          <section
            className="mx-auto w-full max-w-[680px]"
            aria-labelledby="workspace-ai-title"
          >
            <div className="mb-2 flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-1.5">
                <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-[#8942e5]" />
                <h2 id="workspace-ai-title" className="text-xs font-semibold text-muted">
                  {t("dashboard.assistantTitle")}
                </h2>
              </div>
              {activeKbs.length > 0 && (
                <span className="text-[11px] text-muted">
                  {t("kb.countLabel", { count: activeKbs.length })}
                </span>
              )}
            </div>
            {targetKb ? (
              <form onSubmit={goAsk} className="workspace-composer bg-surface-elevated shadow-soft">
                <label htmlFor="workspace-question" className="sr-only">
                  {t("dashboard.questionLabel")}
                </label>
                <textarea
                  id="workspace-question"
                  value={ask}
                  onChange={(event) =>
                    setDraft({ orgId, text: event.target.value })
                  }
                  rows={2}
                  maxLength={8000}
                  placeholder={t("dashboard.askPlaceholder")}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.shiftKey &&
                      !event.nativeEvent.isComposing
                    ) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                />
                <div className="workspace-composer-actions bg-surface-warm/60">
                  <label>
                    <BookOpen
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0"
                    />
                    <span className="sr-only">{t("chat.selectKb")}</span>
                    <select
                      value={targetKb.id}
                      onChange={(event) => setSelectedKb(event.target.value)}
                    >
                      {activeKbs.map((kb) => (
                        <option key={kb.id} value={kb.id}>
                          {kb.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!ask.trim()}
                    className="workspace-ask-button"
                  >
                    {t("dashboard.askCta")}{" "}
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </form>
            ) : (
              <div className="workspace-ai-unavailable">
                <p role={kbs.isError ? "alert" : "status"}>
                  {t(
                    kbs.isLoading
                      ? "common.loading"
                      : kbs.isError
                        ? "dashboard.collectionsLoadFailed"
                        : "dashboard.noCollectionToAsk",
                  )}
                </p>
                {kbs.isError && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void kbs.refetch()}
                  >
                    {t("common.retry")}
                  </Button>
                )}
                {kbs.isSuccess && (
                  <Link
                    href="/app/knowledge-bases"
                    className="workspace-ai-link"
                  >
                    {t("dashboard.openCollections")}{" "}
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            )}
          </section>

          {/* Notion Recently Visited / Knowledge Base Page Cards */}
          <section
            aria-labelledby="workspace-collections-title"
            className="min-w-0"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2
                id="workspace-collections-title"
                className="text-xs font-semibold text-muted"
              >
                {t("nav.knowledgeBases")}
              </h2>
              <Link
                href="/app/knowledge-bases"
                className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "text-xs")}
              >
                {t("dashboard.openCollections")}{" "}
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </div>
            {kbs.isLoading || kbs.isError ? (
              <p
                role={kbs.isError ? "alert" : "status"}
                className="text-sm text-muted"
              >
                {t(
                  kbs.isError
                    ? "dashboard.collectionsLoadFailed"
                    : "common.loading",
                )}
              </p>
            ) : activeKbs.length === 0 ? (
              <Card className="workspace-empty">
                <span className="workspace-action-icon" data-tone="teal">
                  <BookOpen aria-hidden="true" />
                </span>
                <p>{t("dashboard.noActiveCollections")}</p>
                {canCreateKb && (
                  <Link
                    href="/app/knowledge-bases"
                    className="font-medium text-heading underline underline-offset-4"
                  >
                    {t("common.manage")}
                  </Link>
                )}
              </Card>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {activeKbs.slice(0, 6).map((kb, idx) => (
                  <li key={kb.id} className="min-w-0">
                    <Link
                      href={`/app/knowledge-bases/${kb.id}`}
                      className="group block h-full overflow-hidden rounded-xl border border-border bg-surface-elevated transition-colors hover:bg-surface-warm/60"
                    >
                      <div className={cn("h-10 w-full", COVER_TINTS[idx % COVER_TINTS.length])} />
                      <div className="px-4 pb-4">
                        <span className="-mt-4 mb-2 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-elevated text-heading shadow-soft">
                          <BookOpen aria-hidden="true" className="h-4 w-4" />
                        </span>
                        <p className="truncate text-sm font-semibold text-heading group-hover:underline">
                          {kb.name}
                        </p>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                          {kb.description || t("kb.defaultDescription")}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Recent AI Conversations */}
          {recentChats.length > 0 && (
            <section aria-labelledby="workspace-recent-chats-title">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2
                  id="workspace-recent-chats-title"
                  className="text-xs font-semibold text-muted"
                >
                  {t("chat.conversations")}
                </h2>
                <Link
                  href="/app/chat"
                  className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "text-xs")}
                >
                  {t("nav.aiChat")}{" "}
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
              </div>
              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface-elevated">
                {recentChats.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/app/chat?kbId=${encodeURIComponent(c.knowledgeBaseId)}&conversationId=${encodeURIComponent(c.id)}`}
                      className="flex items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-[var(--hover)]"
                    >
                      <MessageSquare className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                      <span className="min-w-0 flex-1 truncate font-medium text-heading">
                        {c.title || t("chat.newConversation")}
                      </span>
                      <span className="shrink-0 text-xs text-muted tabular-nums">
                        {formatDate(c.updatedAt)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Quick Links Strip */}
          <section aria-labelledby="workspace-quick-title">
            <h2
              id="workspace-quick-title"
              className="mb-3 text-xs font-semibold text-muted"
            >
              {t("dashboard.quickActions")}
            </h2>
            <ul className="grid gap-2.5 sm:grid-cols-3">
              {quickLinks.map(({ href, icon: Icon, tone, title, detail }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="flex h-full items-center gap-3 rounded-xl border border-border bg-surface-elevated p-3.5 transition-colors hover:bg-[var(--hover)]"
                  >
                    <span className="workspace-action-icon" data-tone={tone}>
                      <Icon aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-heading">{title}</span>
                      <span className="mt-0.5 block truncate text-xs text-muted">
                        {detail}
                      </span>
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 text-muted"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </AppPage>
  );
}
