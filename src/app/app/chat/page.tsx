"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import Link from "next/link";
import {
  Bot,
  BookOpen,
  Copy,
  MessageSquare,
  Send,
  Sparkles,
  X,
  FileText,
  Plus,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Upload,
} from "@/components/icons";
import { Card } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  useConversations,
  useKnowledgeBases,
  useMessages,
  useOrgId,
} from "@/lib/hooks";
import { streamChat } from "@/lib/chat-sse";
import { api } from "@/lib/api";
import { useCanWriteDocs } from "@/lib/org-role";
import { confirmDialog, toast } from "@/components/feedback";
import type { Citation, Message } from "@/lib/types";

function chatStatusLabel(t: (key: string) => string, stage: string) {
  switch (stage) {
    case "starting":
      return t("chat.statusStarting");
    case "retrieving":
      return t("chat.statusRetrieving");
    case "generating":
      return t("chat.statusGenerating");
    case "researching":
      return t("chat.statusResearching");
    default:
      return stage;
  }
}

function ChatPageInner() {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const orgId = useOrgId();
  const canWrite = useCanWriteDocs();
  const qc = useQueryClient();
  const { data: kbs } = useKnowledgeBases();
  const { data: conversations } = useConversations();
  const activeKbs = useMemo(
    () => (kbs || []).filter((k) => k.status === "active"),
    [kbs],
  );
  const [kbId, setKbId] = useState(searchParams.get("kbId") || "");
  const [botId] = useState(searchParams.get("botId") || "");
  const [conversationId, setConversationId] = useState<string | null>(
    searchParams.get("conversationId") || null,
  );
  const [input, setInput] = useState(searchParams.get("q") || "");
  const [streaming, setStreaming] = useState(false);
  const [status, setStatus] = useState("");
  const [draftAnswer, setDraftAnswer] = useState("");
  const [draftCitations, setDraftCitations] = useState<Citation[]>([]);
  const [research, setResearch] = useState(false);
  const [rewrite, setRewrite] = useState(false);
  const [error, setError] = useState("");
  const [pendingUser, setPendingUser] = useState<Message | null>(null);
  const [openedSources, setOpenedSources] = useState<{
    items: Citation[];
    retrieved: boolean;
  } | null>(null);
  const [retrievedSources, setRetrievedSources] = useState<Citation[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const messagesPaneRef = useRef<HTMLDivElement>(null);
  const autoSent = useRef(false);
  const keepAtEnd = useRef(true);
  const activeRequest = useRef<AbortController | null>(null);
  useEffect(() => () => activeRequest.current?.abort(), []);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const historyDialog = useRef<HTMLDialogElement>(null);
  const sourcesDialog = useRef<HTMLDialogElement>(null);
  const currentKb = activeKbs.find((kb) => kb.id === kbId);
  const activeConversation = conversations?.find(
    (conversation) => conversation.id === conversationId,
  );

  function clearConversation() {
    setConversationId(null);
    setPendingUser(null);
    setDraftAnswer("");
    setDraftCitations([]);
    setError("");
    setRetrievedSources([]);
    keepAtEnd.current = true;
  }

  useEffect(() => {
    const dialog = historyDialog.current;
    if (historyOpen && !dialog?.open) dialog?.showModal();
    if (!historyOpen && dialog?.open) dialog.close();
  }, [historyOpen]);

  useEffect(() => {
    const dialog = sourcesDialog.current;
    if (openedSources && !dialog?.open) dialog?.showModal();
    if (!openedSources && dialog?.open) dialog.close();
  }, [openedSources]);

  const { data: messages, isLoading: messagesLoading } =
    useMessages(conversationId);
  const filteredConversations = useMemo(
    () =>
      (conversations || []).filter((c) => !kbId || c.knowledgeBaseId === kbId),
    [conversations, kbId],
  );
  useEffect(() => {
    if (!kbs || currentKb) return;
    setKbId(activeKbs[0]?.id || "");
    clearConversation();
  }, [activeKbs, currentKb, kbs]);

  useEffect(() => {
    const pane = messagesPaneRef.current;
    if (pane && keepAtEnd.current) pane.scrollTop = pane.scrollHeight;
  }, [messages, draftAnswer, pendingUser, status]);

  async function send(override?: string) {
    const question = (override ?? input).trim();
    if (!orgId || !kbId || !currentKb || !question || activeRequest.current)
      return;
    const controller = new AbortController();
    activeRequest.current = controller;
    keepAtEnd.current = true;
    setStreaming(true);
    setError("");
    setStatus("starting");
    setDraftAnswer("");
    setDraftCitations([]);
    setRetrievedSources([]);
    setInput("");
    setPendingUser({
      id: `pending-user-${Date.now()}`,
      role: "user",
      content: question,
      createdAt: new Date().toISOString(),
    });
    let completedConversationId: string | undefined;
    try {
      await streamChat({
        orgId,
        kbId,
        message: question,
        signal: controller.signal,
        conversationId,
        botId: botId || undefined,
        research,
        rewrite,
        handlers: {
          onConversationCreated: (id) => setConversationId(id),
          onStatus: (stage) => setStatus(stage),
          onDelta: (text) => setDraftAnswer((prev) => prev + text),
          onSources: (sources) => {
            setRetrievedSources(sources);
            if (!sources.length) sourcesDialog.current?.close();
          },
          onCitations: (cites) => setDraftCitations(cites),
          onCompleted: (payload) => {
            completedConversationId = payload.conversationId;
            setConversationId(payload.conversationId);
          },
          onError: (message) => {
            setError(message);
            toast.error(t("feedback.chatFail"), message);
            setPendingUser(null);
            setDraftAnswer("");
            setDraftCitations([]);
            setInput((draft) => draft || question);
          },
        },
      });
      if (completedConversationId && !controller.signal.aborted) {
        await Promise.all([
          qc.invalidateQueries({ queryKey: ["conversations", orgId] }),
          qc.invalidateQueries({
            queryKey: ["messages", orgId, completedConversationId],
          }),
        ]);
        setDraftAnswer("");
        setDraftCitations([]);
        setPendingUser(null);
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      const msg = err instanceof Error ? err.message : t("feedback.chatFail");
      setError(msg);
      toast.error(t("feedback.chatFail"), msg);
      setInput((draft) => draft || question);
      setPendingUser(null);
      setDraftAnswer("");
      setDraftCitations([]);
    } finally {
      activeRequest.current = null;
      setStreaming(false);
      setStatus("");
    }
  }

  useEffect(() => {
    const q = searchParams.get("q");
    if (!q || autoSent.current || !currentKb || !orgId || streaming) return;
    autoSent.current = true;
    void send(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentKb, orgId]);

  async function feedback(messageId: string, rating: "positive" | "negative") {
    if (!orgId) return;
    try {
      await api(`/organizations/${orgId}/messages/${messageId}/feedback`, {
        method: "POST",
        orgId,
        body: { rating },
      });
      await qc.invalidateQueries({
        queryKey: ["messages", orgId, conversationId],
      });
      toast.success(t("feedback.feedbackOk"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("common.failed");
      setError(msg);
      toast.error(t("common.failed"), msg);
    }
  }

  async function deleteConversation(id: string) {
    if (!orgId) return;
    const ok = await confirmDialog({
      title: t("feedback.deleteConversationTitle"),
      description: t("feedback.deleteConversationDesc"),
      confirmLabel: t("common.delete"),
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/organizations/${orgId}/conversations/${id}`, {
        method: "DELETE",
        orgId,
      });
      if (conversationId === id) {
        setConversationId(null);
        setDraftAnswer("");
        setDraftCitations([]);
        setPendingUser(null);
        setError("");
      }
      await qc.invalidateQueries({ queryKey: ["conversations", orgId] });
      await qc.invalidateQueries({ queryKey: ["messages", orgId, id] });
      toast.success(t("feedback.deleteOk"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("feedback.deleteFail");
      setError(msg);
      toast.error(t("feedback.deleteFail"), msg);
    }
  }

  const hiddenReplies = messages?.filter((message) => message.sourcesUnavailable)
    .map((message) => message.id).join(",") || "";
  useEffect(() => {
    if (!hiddenReplies) return;
    setRetrievedSources([]);
    setDraftCitations([]);
    sourcesDialog.current?.close();
    setOpenedSources(null);
  }, [hiddenReplies]);

  const liveMessages: Message[] = [
    ...(messages || []),
    ...(pendingUser ? [pendingUser] : []),
    ...(streaming && (draftAnswer || status)
      ? [
          {
            id: "draft",
            role: "assistant" as const,
            content:
              draftAnswer || (status ? `… ${chatStatusLabel(t, status)}` : ""),
            createdAt: new Date().toISOString(),
            citations: draftCitations,
          },
        ]
      : []),
  ];

  const latestCitations =
    draftCitations.length > 0
      ? draftCitations
      : messages?.filter((m) => m.role === "assistant").at(-1)?.citations || [];

  const topSources =
    retrievedSources.length && (streaming || error || !latestCitations.length)
      ? { items: retrievedSources, retrieved: true }
      : { items: latestCitations, retrieved: false };

  function newChat() {
    clearConversation();
    setInput("");
    setHistoryOpen(false);
  }

  const history = (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={newChat}
        disabled={streaming || !currentKb}
        className="w-full justify-start"
      >
        <Plus aria-hidden="true" className="h-3.5 w-3.5" />{" "}
        {t("chat.newConversation")}
      </Button>
      <h2 className="mt-5 px-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
        {t("chat.conversations")}
      </h2>
      <div className="mt-2 min-h-0 flex-1 space-y-1 overflow-y-auto">
        {!filteredConversations.length && (
          <p className="px-1 py-2 text-sm text-muted">
            {t("chat.historyEmpty")}
          </p>
        )}
        {filteredConversations.map((item) => (
          <div
            key={item.id}
            className="chat-history-row group"
            data-active={conversationId === item.id}
          >
            <button
              type="button"
              aria-pressed={conversationId === item.id}
              disabled={streaming}
              onClick={() => {
                keepAtEnd.current = true;
                setConversationId(item.id);
                setRetrievedSources([]);
                setError("");
                setHistoryOpen(false);
              }}
              className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-2 text-left text-[13px]"
            >
              <MessageSquare aria-hidden="true" className="h-3.5 w-3.5 shrink-0 opacity-75" />
              <span className="truncate">
                {item.title || t("chat.newConversation")}
              </span>
            </button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0 text-muted opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
              aria-label={`${t("common.delete")} ${item.title || t("chat.newConversation")}`}
              disabled={streaming}
              onClick={() => {
                historyDialog.current?.close();
                void deleteConversation(item.id);
              }}
            >
              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
            </Button>
          </div>
        ))}
      </div>
    </>
  );

  const prompts = [
    t("chat.promptSummary"),
    t("chat.promptChecklist"),
    t("chat.promptSources"),
  ];

  return (
    <div className="chat-workspace">
      <aside
        aria-label={t("chat.conversations")}
        className="chat-history-panel"
      >
        {history}
      </aside>

      <section className="chat-conversation" aria-labelledby="chat-heading">
        <header className="chat-conversation-header">
          <div className="flex min-w-0 items-center gap-2">
            <span className="workspace-ai-icon !mb-0 hidden h-7 w-7 sm:inline-flex">
              <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <h1
                id="chat-heading"
                className="truncate text-sm font-semibold text-heading"
              >
                {t("nav.aiChat")}
              </h1>
              {activeConversation?.title && (
                <p className="truncate text-[11px] text-muted">
                  {activeConversation.title}
                </p>
              )}
            </div>
          </div>
          <div className="chat-header-actions">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="lg:hidden"
              aria-haspopup="dialog"
              aria-controls="chat-history-sheet"
              onClick={() => setHistoryOpen(true)}
            >
              <MessageSquare aria-hidden="true" className="h-4 w-4" />{" "}
              {t("chat.conversations")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-haspopup="dialog"
              aria-controls="chat-sources-sheet"
              onClick={() => setOpenedSources(topSources)}
            >
              <FileText aria-hidden="true" className="h-4 w-4" />{" "}
              {t("chat.sources")}
              {topSources.items.length > 0 && (
                <span className="chat-source-number">
                  {topSources.items.length}
                </span>
              )}
            </Button>
          </div>
        </header>

        <div
          ref={messagesPaneRef}
          className="chat-transcript"
          onScroll={(event) => {
            const pane = event.currentTarget;
            keepAtEnd.current =
              pane.scrollHeight - pane.scrollTop - pane.clientHeight < 100;
          }}
        >
          <div className="chat-transcript-inner">
            {messagesLoading && !pendingUser ? (
              <p role="status" className="py-6 text-center text-sm text-muted">
                {t("chat.loading")}
              </p>
            ) : !liveMessages.length ? (
              <div className="chat-welcome">
                <span className="chat-welcome-icon">
                  <Sparkles aria-hidden="true" />
                </span>
                <h2>{t(currentKb ? "chat.welcomeTitle" : "chat.selectKb")}</h2>
                <p>
                  {currentKb
                    ? t("chat.welcomeDescription", {
                        collection: currentKb.name,
                      })
                    : t("chat.noCollection")}
                </p>
                {currentKb ? (
                  <ul className="chat-prompts">
                    {prompts.map((prompt) => (
                      <li key={prompt}>
                        <button
                          type="button"
                          onClick={() => {
                            setInput(prompt);
                            inputRef.current?.focus();
                          }}
                        >
                          <MessageSquare
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0"
                          />{" "}
                          {prompt}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : canWrite ? (
                  <Link
                    href="/app/knowledge-bases"
                    className={buttonVariants({ variant: "outline" })}
                  >
                    <Upload aria-hidden="true" className="h-4 w-4" />{" "}
                    {t("nav.knowledgeBases")}
                  </Link>
                ) : null}
              </div>
            ) : (
              liveMessages.map((message) => {
                const isUser = message.role === "user";
                const citations = message.citations ?? [];
                return (
                  <article
                    key={message.id}
                    className="chat-turn"
                    data-role={message.role}
                  >
                    {!isUser && (
                      <span className="chat-assistant-avatar">
                        <Bot aria-hidden="true" className="h-5 w-5" />
                      </span>
                    )}
                    <div className="chat-turn-body">
                      <p className="chat-turn-label">
                        {t(isUser ? "chat.you" : "chat.title")}
                      </p>
                      <div className="chat-turn-content">{message.sourcesUnavailable ? t("chat.historyUnavailable") : message.content}</div>
                      {!isUser && citations.length > 0 && (
                        <div
                          className="mt-2 flex flex-wrap gap-1.5"
                          aria-label={t("chat.sources")}
                        >
                          {citations.slice(0, 3).map((citation, index) => (
                            <button
                              key={`${citation.chunkId}-${index}`}
                              type="button"
                              className="cite-chip max-w-full"
                              onClick={() =>
                                setOpenedSources({
                                  items: citations,
                                  retrieved: false,
                                })
                              }
                            >
                              [{index + 1}]{" "}
                              {typeof citation.metadata?.documentTitle ===
                              "string"
                                ? citation.metadata.documentTitle
                                : t("chat.sourceIndex", { index: index + 1 })}
                            </button>
                          ))}
                        </div>
                      )}
                      {!isUser &&
                        !message.sourcesUnavailable &&
                        (citations.length > 0 || message.id !== "draft") && (
                          <div className="chat-message-actions">
                            {citations.length > 0 && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  setOpenedSources({
                                    items: citations,
                                    retrieved: false,
                                  })
                                }
                              >
                                <FileText
                                  aria-hidden="true"
                                  className="h-4 w-4"
                                />{" "}
                                {t("chat.viewSources")}{" "}
                                <span className="chat-source-number">
                                  {citations.length}
                                </span>
                              </Button>
                            )}
                            {message.id !== "draft" && (
                              <>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  aria-label="Copy"
                                  title="Copy"
                                  onClick={() => {
                                    void navigator.clipboard
                                      ?.writeText(message.content)
                                      .then(() => toast.success(t("common.saved")));
                                  }}
                                >
                                  <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  aria-label={t("chat.helpful")}
                                  aria-pressed={
                                    message.feedback?.rating === "positive"
                                  }
                                  onClick={() =>
                                    void feedback(message.id, "positive")
                                  }
                                >
                                  <ThumbsUp
                                    aria-hidden="true"
                                    className="h-3.5 w-3.5"
                                  />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  aria-label={t("chat.unhelpful")}
                                  aria-pressed={
                                    message.feedback?.rating === "negative"
                                  }
                                  onClick={() =>
                                    void feedback(message.id, "negative")
                                  }
                                >
                                  <ThumbsDown
                                    aria-hidden="true"
                                    className="h-3.5 w-3.5"
                                  />
                                </Button>
                              </>
                            )}
                          </div>
                        )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>

        <form
          className="chat-composer-area"
          onSubmit={(event) => {
            event.preventDefault();
            void send();
          }}
        >
          {error && (
            <p
              role="alert"
              className="chat-composer-note text-rose-700 dark:text-rose-300"
            >
              {error}
            </p>
          )}
          <div className="chat-composer">
            <label htmlFor="chat-question" className="sr-only">
              {t("chat.placeholder")}
            </label>
            <textarea
              id="chat-question"
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={t("chat.placeholder")}
              maxLength={8000}
              rows={2}
              disabled={!currentKb}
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
            <div className="chat-composer-toolbar">
              <label className="chat-collection-select">
                <BookOpen aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span className="sr-only">{t("chat.selectKb")}</span>
                <select
                  value={kbId}
                  disabled={streaming || !activeKbs.length}
                  onChange={(event) => {
                    clearConversation();
                    setKbId(event.target.value);
                  }}
                >
                  {!activeKbs.length && (
                    <option value="">{t("chat.selectKb")}</option>
                  )}
                  {activeKbs.map((kb) => (
                    <option key={kb.id} value={kb.id}>
                      {kb.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="chat-composer-buttons">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-pressed={rewrite}
                  disabled={streaming}
                  onClick={() => setRewrite((value) => !value)}
                >
                  {t("chat.rewrite")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-pressed={research}
                  disabled={streaming}
                  onClick={() => setResearch((value) => !value)}
                >
                  {t("chat.research")}
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  className="chat-send"
                  aria-label={t("chat.send")}
                  disabled={!currentKb || streaming || !input.trim()}
                >
                  <Send aria-hidden="true" className="h-4 w-4" />
                  <span className="hidden sm:inline">{t("chat.send")}</span>
                </Button>
              </div>
            </div>
          </div>
          {streaming && status && (
            <p role="status" className="chat-composer-note">
              {chatStatusLabel(t, status)}
            </p>
          )}
        </form>
      </section>

      <dialog
        ref={historyDialog}
        id="chat-history-sheet"
        className="chat-sheet chat-history-sheet"
        aria-label={t("chat.conversations")}
        onClose={() => setHistoryOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="chat-sheet-inner">
          <header>
            <h2>{t("chat.conversations")}</h2>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              autoFocus
              aria-label={t("nav.closeMenu")}
              onClick={() => historyDialog.current?.close()}
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </Button>
          </header>
          <div className="chat-sheet-history">{history}</div>
        </div>
      </dialog>

      <dialog
        ref={sourcesDialog}
        id="chat-sources-sheet"
        className="chat-sheet"
        aria-label={t("chat.sources")}
        onClose={() => setOpenedSources(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="chat-sheet-inner">
          <header>
            <h2>
              {t(
                openedSources?.retrieved
                  ? "chat.retrievedSources"
                  : "chat.sources",
              )}
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              autoFocus
              aria-label={t("nav.closeMenu")}
              onClick={() => sourcesDialog.current?.close()}
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </Button>
          </header>
          <div className="chat-sheet-sources">
            {!openedSources?.items.length ? (
              <p className="text-sm text-muted">{t("chat.sourcesEmpty")}</p>
            ) : (
              <ol className="space-y-3">
                {openedSources.items.map((citation, index) => (
                  <li
                    key={`${citation.chunkId}-${index}`}
                    className="chat-source-card"
                  >
                    <span
                      className="chat-source-number"
                      aria-label={t("chat.sourceIndex", { index: index + 1 })}
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      {typeof citation.metadata?.documentTitle === "string" && (
                        <p className="mb-1 font-semibold">
                          {citation.metadata.documentTitle}
                        </p>
                      )}
                      <p>{citation.snippet}</p>
                      {kbId && (
                        <Link
                          href={`/app/knowledge-bases/${kbId}?documentId=${encodeURIComponent(citation.documentId)}&versionId=${encodeURIComponent(citation.documentVersionId)}&chunkId=${encodeURIComponent(citation.chunkId)}`}
                          className="mt-2 inline-flex text-sm font-semibold underline underline-offset-4"
                        >
                          {t("chat.openSource")}
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}

function ChatFallback() {
  const { t } = useTranslation();
  return (
    <Card>
      <p className="text-sm text-muted">{t("chat.loading")}</p>
    </Card>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<ChatFallback />}>
      <ChatWorkspace />
    </Suspense>
  );
}

function ChatWorkspace() {
  const orgId = useOrgId();
  return <ChatPageInner key={orgId ?? "no-organization"} />;
}
