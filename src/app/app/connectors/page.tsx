"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { useKnowledgeBases, useOrgId } from "@/lib/hooks";
import { useCanManageKbAdmin } from "@/lib/org-role";
import { confirmDialog, toast } from "@/components/feedback";
import { AppPage } from "@/components/layout/app-page";
import { Plus } from "@/components/icons";

type ConnectorType =
  | "local_folder"
  | "google_drive"
  | "notion"
  | "confluence"
  | "slack_export";

type Connector = {
  id: string;
  name: string;
  type: string;
  status: string;
  knowledgeBaseId: string;
  lastSyncAt?: string | null;
  driveEmail?: string | null;
  driveConnection?: "connected" | "legacy" | "reconnect";
  syncRuns?: Array<{ id: string; status: string; createdAt: string; error?: string | null }>;
};

export default function ConnectorsPage() {
  const { t } = useTranslation();
  const orgId = useOrgId();
  const canManage = useCanManageKbAdmin();
  const { data: kbs } = useKnowledgeBases();
  const [items, setItems] = useState<Connector[]>([]);
  const [name, setName] = useState("Local inbox");
  const [type, setType] = useState<ConnectorType>("local_folder");
  const [kbId, setKbId] = useState("");
  const [folderPath, setFolderPath] = useState("");
  const [folderId, setFolderId] = useState("");
  const [exportPath, setExportPath] = useState("");
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const load = useCallback(async () => {
    if (!orgId || !canManage) return;
    const data = await api<Connector[]>(`/organizations/${orgId}/connectors`, {
      orgId,
    });
    setItems(data);
  }, [orgId, canManage]);

  useEffect(() => {
    void load().catch(() => undefined);
  }, [load]);

  useEffect(() => {
    if (!kbId && kbs?.[0]?.id) setKbId(kbs[0].id);
  }, [kbs, kbId]);

  useEffect(() => {
    const url = new URL(window.location.href);
    const result = url.searchParams.get("drive");
    if (!result) return;
    url.searchParams.delete("drive");
    window.history.replaceState(null, "", url);
    if (result === "connected") toast.success(t("google.driveConnected"));
    else toast.error(t("google.driveFailed"));
  }, [t]);

  async function startDrive(body: { connectorId: string } | {
    name: string; knowledgeBaseId: string; folder: string;
  }) {
    const { authorizationUrl } = await api<{ authorizationUrl: string }>(
      `/organizations/${orgId}/connectors/google-drive/oauth`,
      { method: "POST", orgId, body },
    );
    window.location.assign(authorizationUrl);
  }

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!orgId) return;
    const trimmed = name.trim();
    if (!trimmed || !kbId) return;
    const ok = await confirmDialog({
      title: t("feedback.createConnectorTitle"),
      description: t("feedback.createConnectorDesc", { name: trimmed }),
      confirmLabel: t("common.create"),
    });
    if (!ok) return;
    setLoading(true);
    try {
      if (type === "google_drive") {
        await startDrive({ name: trimmed, knowledgeBaseId: kbId, folder: folderId });
        return;
      }
      const config = type === "local_folder" ? { folderPath } : { exportPath };
      await api(`/organizations/${orgId}/connectors`, {
        method: "POST",
        orgId,
        body: { name: trimmed, type, knowledgeBaseId: kbId, config },
      });
      toast.success(t("connectors.created"));
      setName("");
      setCreateOpen(false);
      await load();
    } catch (err) {
      toast.error(
        t("common.failed"),
        err instanceof ApiError ? err.message : String(err),
      );
    } finally {
      setLoading(false);
    }
  }

  async function updateDrive(connector: Connector, disconnect: boolean) {
    setLoading(true);
    try {
      if (!disconnect) {
        await startDrive({ connectorId: connector.id });
        return;
      }
      await api(`/organizations/${orgId}/connectors/${connector.id}/google-drive/oauth`, {
        method: "DELETE", orgId,
      });
      toast.success(t("google.driveDisconnected"));
      await load();
    } catch (err) {
      toast.error(t("common.failed"), err instanceof ApiError ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  if (!canManage) {
    return (
      <Card className="p-4 text-sm text-foreground/70">{t("connectors.adminOnly")}</Card>
    );
  }

  return (
    <AppPage>
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div className="workspace-page-heading">
          <h1>{t("connectors.title")}</h1>
          <p>{t("connectors.hint")}</p>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={() => setCreateOpen((v) => !v)}
        >
          <Plus className="h-3.5 w-3.5" />
          {createOpen ? t("common.cancel") : t("connectors.add")}
        </Button>
      </header>

      {createOpen && (
      <Card className="space-y-3 p-5">
        <h2 className="text-sm font-semibold text-heading">{t("connectors.add")}</h2>
        <form className="space-y-3" onSubmit={onCreate}>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("connectors.name")}
            required
          />
          <select
            className="h-9 w-full rounded-md border border-border bg-surface-elevated px-3 text-sm text-heading outline-none focus-visible:ring-2 focus-visible:ring-ring"
            value={type}
            onChange={(e) => setType(e.target.value as ConnectorType)}
          >
            <option value="local_folder">{t("connectors.type_local")}</option>
            <option value="google_drive">{t("connectors.type_drive")}</option>
            <option value="notion">{t("connectors.type_notion")}</option>
            <option value="confluence">{t("connectors.type_confluence")}</option>
            <option value="slack_export">{t("connectors.type_slack")}</option>
          </select>
          <select
            className="h-9 w-full rounded-md border border-border bg-surface-elevated px-3 text-sm text-heading outline-none focus-visible:ring-2 focus-visible:ring-ring"
            value={kbId}
            onChange={(e) => setKbId(e.target.value)}
            required
          >
            {(kbs || []).map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </select>
          {type === "local_folder" && (
            <Input
              value={folderPath}
              onChange={(e) => setFolderPath(e.target.value)}
              placeholder={t("connectors.folderPath")}
              required
            />
          )}
          {type === "google_drive" && (
            <Input
              value={folderId}
              onChange={(e) => setFolderId(e.target.value)}
              aria-label={t("google.driveFolder")}
              placeholder={t("google.driveFolder")}
              required
            />
          )}
          {(type === "notion" ||
            type === "confluence" ||
            type === "slack_export") && (
            <Input
              value={exportPath}
              onChange={(e) => setExportPath(e.target.value)}
              placeholder={t("connectors.exportPath")}
              required
            />
          )}
          <Button type="submit" size="sm" disabled={loading || !kbId}>
            {t(type === "google_drive" ? "google.driveConnect" : "connectors.create")}
          </Button>
        </form>
      </Card>
      )}

      <Card className="overflow-hidden p-0">
        <div className="border-b border-border bg-surface-warm/60 px-4 py-3">
          <h2 className="text-sm font-semibold text-heading">{t("connectors.list")}</h2>
        </div>
        <div className="divide-y divide-border">
          {items.length === 0 && (
            <p className="p-6 text-center text-sm text-muted">{t("connectors.empty")}</p>
          )}
          {items.map((c) => (
            <div
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm transition-colors hover:bg-[var(--hover)]"
            >
              <div>
                <p className="font-medium text-heading">
                  {c.name}{" "}
                  <span className="ml-1.5 rounded bg-surface-warm px-1.5 py-0.5 text-[11px] font-medium text-muted border border-border">
                    {c.type} · {c.status}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  KB {c.knowledgeBaseId.slice(0, 8)}… ·{" "}
                  {c.lastSyncAt
                    ? t("connectors.lastSync", { at: c.lastSyncAt })
                    : t("connectors.neverSynced")}
                </p>
                {c.driveConnection && (
                  <p className="text-xs text-muted">
                    {t(`google.driveStatus_${c.driveConnection}`)}
                    {c.driveEmail ? ` · ${c.driveEmail}` : ""}
                  </p>
                )}
                {c.syncRuns?.[0]?.error && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{c.syncRuns[0].error}</p>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {c.driveConnection && (
                  <Button size="sm" variant="outline" disabled={loading}
                    onClick={() => void updateDrive(c, c.driveConnection === "connected")}>
                    {t(c.driveConnection === "connected" ? "google.driveDisconnect" : "google.driveConnect")}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  disabled={c.driveConnection === "reconnect"}
                  onClick={async () => {
                    const ok = await confirmDialog({
                      title: t("feedback.syncConnectorTitle"),
                      description: t("feedback.syncConnectorDesc", {
                        name: c.name,
                      }),
                      confirmLabel: t("connectors.sync"),
                    });
                    if (!ok) return;
                    try {
                      await api(
                        `/organizations/${orgId}/connectors/${c.id}/sync`,
                        { method: "POST", orgId },
                      );
                      toast.success(t("connectors.syncQueued"));
                      await load();
                    } catch (err) {
                      toast.error(
                        t("common.failed"),
                        err instanceof ApiError ? err.message : String(err),
                      );
                    }
                  }}
                >
                  {t("connectors.sync")}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-rose-600 hover:text-rose-700 dark:text-rose-400"
                  onClick={async () => {
                    const ok = await confirmDialog({
                      title: t("feedback.deleteConnectorTitle"),
                      description: t("feedback.deleteConnectorDesc", {
                        name: c.name,
                      }),
                      confirmLabel: t("common.delete"),
                      danger: true,
                    });
                    if (!ok) return;
                    try {
                      await api(`/organizations/${orgId}/connectors/${c.id}`, {
                        method: "DELETE",
                        orgId,
                      });
                      toast.success(t("connectors.deleted"));
                      await load();
                    } catch (err) {
                      toast.error(
                        t("common.failed"),
                        err instanceof ApiError ? err.message : String(err),
                      );
                    }
                  }}
                >
                  {t("common.delete")}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </AppPage>
  );
}
