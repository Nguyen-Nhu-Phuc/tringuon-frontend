"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { useOrgId } from "@/lib/hooks";
import { useCanManageKbAdmin } from "@/lib/org-role";
import { confirmDialog, toast } from "@/components/feedback";
import { AppPage } from "@/components/layout/app-page";

type Entity = {
  id: string;
  name: string;
  type: string;
  _count?: { links: number };
  links?: Array<{
    document?: { id: string; title: string; knowledgeBaseId: string } | null;
  }>;
};

export default function PeoplePage() {
  const { t } = useTranslation();
  const orgId = useOrgId();
  const canAdmin = useCanManageKbAdmin();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Entity[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (query = "") => {
    if (!orgId) return;
    const data = await api<Entity[]>(
      `/organizations/${orgId}/entities${query ? `?q=${encodeURIComponent(query)}` : "?type=person"}`,
      { orgId },
    );
    setItems(data);
  }, [orgId]);

  useEffect(() => {
    void load().catch(() => undefined);
  }, [load]);

  return (
    <AppPage>
      <header className="workspace-page-heading border-b border-border pb-4">
        <h1>{t("people.title")}</h1>
        <p>{t("people.hint")}</p>
      </header>

      <Card className="flex flex-wrap gap-2 p-3.5">
        <Input
          className="min-w-[200px] flex-1"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("people.search")}
          onKeyDown={(e) => e.key === "Enter" && void load()}
        />
        <Button variant="outline" size="sm" className="h-9" onClick={() => void load()}>
          {t("common.search")}
        </Button>
        {canAdmin && (
          <Button
            size="sm"
            className="h-9"
            disabled={busy}
            onClick={async () => {
              if (!orgId) return;
              const ok = await confirmDialog({
                title: t("feedback.rebuildPeopleTitle"),
                description: t("feedback.rebuildPeopleDesc"),
                confirmLabel: t("people.rebuild"),
              });
              if (!ok) return;
              setBusy(true);
              try {
                const res = await api<{ people: number; links: number }>(
                  `/organizations/${orgId}/entities/rebuild`,
                  { method: "POST", orgId },
                );
                toast.success(
                  t("people.rebuilt", {
                    people: res.people,
                    links: res.links,
                  }),
                );
                await load("");
              } catch (err) {
                toast.error(
                  t("common.failed"),
                  err instanceof ApiError ? err.message : String(err),
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            {t("people.rebuild")}
          </Button>
        )}
      </Card>

      <Card className="overflow-hidden p-0">
        {items.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted">{t("people.empty")}</p>
        ) : (
          <div className="divide-y divide-border">
            {items.map((e) => (
              <div key={e.id} className="px-4 py-3 text-sm transition-colors hover:bg-[var(--hover)]">
                <p className="font-medium text-heading">
                  {e.name}{" "}
                  <span className="ml-1.5 rounded bg-surface-warm px-1.5 py-0.5 text-[11px] font-medium text-muted border border-border">
                    {e.type}
                    {e._count ? ` · ${e._count.links} links` : ""}
                  </span>
                </p>
                {e.links?.length ? (
                  <ul className="mt-1.5 list-disc pl-5 text-xs text-muted">
                    {e.links.map((l, i) =>
                      l.document ? (
                        <li key={i}>{l.document.title}</li>
                      ) : null,
                    )}
                  </ul>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Card>
    </AppPage>
  );
}
