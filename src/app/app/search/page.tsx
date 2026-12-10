"use client";

import { takeCharacters } from "@/lib/text";
import Link from "next/link";
import { type FormEvent, Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  BookOpen,
  FileText,
  MessageSquare,
  Search as SearchIcon,
} from "@/components/icons";
import { Card } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useKnowledgeBases, useOrgId, useSearch } from "@/lib/hooks";
import { ApiError } from "@/lib/api";
import { AppPage } from "@/components/layout/app-page";

function SearchPageInner() {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const orgId = useOrgId();
  const kbs = useKnowledgeBases();
  const activeKbs = (kbs.data ?? []).filter((kb) => kb.status === "active");
  const [selectedKb, setSelectedKb] = useState(searchParams.get("kbId") ?? "");
  const [query, setQuery] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const kb = activeKbs.find((item) => item.id === selectedKb) ?? activeKbs[0];

  return (
    <AppPage className="workspace-home">
      <header className="workspace-page-heading">
        <h1>{t("search.title")}</h1>
        <p>{t("search.subtitle")}</p>
      </header>
      {kbs.isLoading ? (
        <SearchFallback />
      ) : kbs.isError ? (
        <Card className="workspace-empty">
          <p role="alert">{t("dashboard.collectionsLoadFailed")}</p>
          <Button variant="outline" onClick={() => void kbs.refetch()}>
            {t("common.retry")}
          </Button>
        </Card>
      ) : !kb ? (
        <Card className="workspace-empty">
          <span className="workspace-action-icon" data-tone="teal">
            <BookOpen aria-hidden="true" />
          </span>
          <p>
            {t(orgId ? "dashboard.noActiveCollections" : "kb.selectOrgFirst")}
          </p>
        </Card>
      ) : (
        <SearchCollection
          kbId={kb.id}
          activeKbs={activeKbs}
          onSelectKb={setSelectedKb}
          query={query}
          onQueryChange={setQuery}
          verifiedOnly={verifiedOnly}
          onVerifiedChange={setVerifiedOnly}
        />
      )}
    </AppPage>
  );
}

function SearchCollection({
  kbId,
  activeKbs,
  onSelectKb,
  query,
  onQueryChange,
  verifiedOnly,
  onVerifiedChange,
}: {
  kbId: string;
  activeKbs: Array<{ id: string; name: string }>;
  onSelectKb: (id: string) => void;
  query: string;
  onQueryChange: (value: string) => void;
  verifiedOnly: boolean;
  onVerifiedChange: (value: boolean) => void;
}) {
  const { t } = useTranslation();
  const search = useSearch(kbId);
  const resetSearch = search.reset;
  useEffect(() => resetSearch(), [kbId, resetSearch]);
  const results = search.data?.results ?? [];
  const submittedQuery =
    typeof search.variables === "string"
      ? search.variables
      : search.variables?.query;

  function onSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim() && !search.isPending)
      search.mutate({ query: query.trim(), verifiedOnly });
  }

  return (
    <>
      <Card className="p-4">
        <form
          onSubmit={onSearch}
          className="space-y-3"
          aria-label={t("search.title")}
        >
          <label htmlFor="document-search-query" className="block">
            <span className="mb-1 block text-xs font-medium text-muted">
              {t("search.queryLabel")}
            </span>
            <span className="relative block">
              <SearchIcon
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              />
              <Input
                id="document-search-query"
                className="h-10 pl-9"
                value={query}
                maxLength={2000}
                onChange={(event) => onQueryChange(event.target.value)}
                placeholder={t("search.placeholder")}
                required
              />
            </span>
          </label>
          <div className="flex flex-wrap items-end gap-3">
            <label className="min-w-0 flex-1 basis-44 text-xs font-medium text-muted">
              <span className="mb-1 block">{t("nav.knowledgeBases")}</span>
              <select
                value={kbId}
                onChange={(event) => onSelectKb(event.target.value)}
                className="h-9 w-full min-w-0 rounded-md border border-border bg-surface-elevated px-3 text-sm text-heading outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {activeKbs.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3 self-end sm:justify-end">
              <label className="inline-flex min-h-9 items-center gap-2 text-xs font-medium text-muted">
                <input
                  className="h-3.5 w-3.5 accent-[var(--accent)]"
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={(event) => onVerifiedChange(event.target.checked)}
                />
                {t("search.verifiedOnly")}
              </label>
              <Button
                type="submit"
                size="sm"
                disabled={search.isPending || !query.trim()}
              >
                <SearchIcon aria-hidden="true" className="h-3.5 w-3.5" />
                {t(search.isPending ? "search.loading" : "search.submit")}
              </Button>
            </div>
          </div>
        </form>
      </Card>

      <section
        aria-label={t("search.topResults")}
        aria-busy={search.isPending}
        className="space-y-4"
      >
        {search.isPending ? (
          <SearchFallback />
        ) : search.isError ? (
          <Card className="workspace-empty" role="alert">
            {search.error instanceof ApiError
              ? search.error.message
              : t("feedback.searchFail")}
          </Card>
        ) : results.length ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">
                <span role="status">
                  {t("search.resultsCount", { count: results.length })}
                </span>
              </h2>
              <Link
                href={`/app/chat?${new URLSearchParams({ kbId, q: submittedQuery ?? "" })}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <MessageSquare aria-hidden="true" className="h-4 w-4" />{" "}
                {t("search.askInstead")}
              </Link>
            </div>
            <ol className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface-elevated">
              {results.map((hit) => (
                <li key={hit.chunkId}>
                  <article className="p-4 transition-colors hover:bg-surface-warm/60">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="workspace-action-icon" data-tone="blue">
                        <FileText aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="break-words text-sm font-semibold text-heading">
                          {hit.title || t("search.untitledDocument")}
                        </h3>
                        <p className="mt-1 break-words text-[13.5px] leading-relaxed text-muted">
                          {takeCharacters(hit.content, 420)}
                          {hit.content.length > 420 ? "…" : ""}
                        </p>
                      </div>
                    </div>
                  </article>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <Card className="workspace-empty">
            <span className="workspace-action-icon" data-tone="blue">
              <SearchIcon aria-hidden="true" />
            </span>
            <p role="status">
              {submittedQuery
                ? t("search.noMatches", { query: submittedQuery })
                : t("search.initial")}
            </p>
          </Card>
        )}
      </section>
    </>
  );
}

function SearchFallback() {
  const { t } = useTranslation();
  return (
    <Card className="workspace-empty">
      <p role="status">{t("search.loading")}</p>
    </Card>
  );
}

function SearchWorkspace() {
  const orgId = useOrgId();
  return <SearchPageInner key={orgId ?? "no-organization"} />;
}

export default function SearchPage() {
  return (
    <Suspense fallback={<SearchFallback />}>
      <SearchWorkspace />
    </Suspense>
  );
}
