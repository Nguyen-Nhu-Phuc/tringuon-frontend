"use client";

import { takeCharacters } from "@/lib/text";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { BackLink } from "@/components/back-link";
import {
  DocumentPreviewDialog,
  type DocumentPreviewPayload,
} from "@/components/document-preview-dialog";
import {
  BookOpen,
  Eye,
  FileText,
  ListDetails,
  Plus,
  RotateCcw,
  Search,
  Shield,
  ShieldCheck,
  ShieldOff,
  Trash2,
  Upload,
} from "@/components/icons";
import { FileDropzone, FileDropzoneCompact } from "@/components/file-dropzone";
import { SideSheet } from "@/components/side-sheet";
import { Card } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  useDeleteKb,
  useDocumentChunks,
  useDocumentJobs,
  useDocumentVersions,
  useDocuments,
  useKnowledgeBases,
  useMe,
  useOrgId,
  useUpdateKb,
} from "@/lib/hooks";
import { cn, formatBytes, formatDate } from "@/lib/utils";
import { uploadDocument } from "@/lib/upload";
import { api, ApiError } from "@/lib/api";
import { useCanManageKbAdmin, useCanWriteDocs } from "@/lib/org-role";
import { confirmDialog, toast } from "@/components/feedback";
import { labelStatus } from "@/lib/i18n-labels";

type AclRow = {
  id: string;
  principalType: string;
  principalId: string;
  permission: string;
};

function statusTone(status: string) {
  if (status === "ready" || status === "succeeded") return "success" as const;
  if (status === "failed") return "danger" as const;
  if (
    status === "processing" ||
    status === "pending" ||
    status === "queued" ||
    status === "running"
  ) {
    return "warn" as const;
  }
  return "default" as const;
}

export default function KnowledgeBaseDetailPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useParams<{ kbId: string }>();
  const kbId = params.kbId;
  const orgId = useOrgId();
  const { data: me } = useMe();
  const canWrite = useCanWriteDocs();
  const canAcl = useCanManageKbAdmin();
  const canAdmin = canAcl;
  const qc = useQueryClient();
  const updateKb = useUpdateKb();
  const deleteKb = useDeleteKb();
  const { data: kbs, isError: kbsError, error: kbsErr } = useKnowledgeBases();
  const {
    data: docs,
    isLoading,
    isError: docsError,
    error: docsErr,
  } = useDocuments(kbId);
  const kb = useMemo(() => kbs?.find((k) => k.id === kbId), [kbs, kbId]);
  const kbActive = kb?.status === "active";
  const canMutate = canWrite && kbActive;
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [docQuery, setDocQuery] = useState("");
  const [activePanel, setActivePanel] = useState<"none" | "upload" | "note" | "acl">("none");
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [sourceVersion, setSourceVersion] = useState<string | null>(null);
  const [sourceChunk, setSourceChunk] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [preview, setPreview] = useState<{
    docId: string;
    versionId?: string;
    title: string;
  } | null>(null);
  const previewFile = useQuery({
    queryKey: ["document-preview", orgId, preview?.docId, preview?.versionId],
    queryFn: () => {
      const qs = preview?.versionId
        ? `?versionId=${encodeURIComponent(preview.versionId)}`
        : "";
      return api<DocumentPreviewPayload>(
        `/organizations/${orgId}/documents/${preview?.docId}/download-url${qs}`,
        { orgId },
      );
    },
    enabled: Boolean(orgId && preview),
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const [expandedChunks, setExpandedChunks] = useState<Record<string, boolean>>(
    {},
  );
  const [showAllChunks, setShowAllChunks] = useState(false);
  const [kbAcls, setKbAcls] = useState<AclRow[]>([]);
  const [aclType, setAclType] = useState<"user" | "role">("role");
  const [aclPrincipal, setAclPrincipal] = useState("viewer");
  const selectedDoc = docs?.find((d) => d.id === selectedDocId) ?? null;
  const { data: versions } = useDocumentVersions(selectedDocId);
  const { data: jobs } = useDocumentJobs(selectedDocId);
  const { data: chunks } = useDocumentChunks(
    selectedDocId,
    selectedDoc?.status,
    sourceVersion,
  );

  const openedSource = useRef("");
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("documentId");
    const key = `${orgId}/${kbId}/${requested}`;
    if (!requested || !docs || openedSource.current === key) return;
    openedSource.current = key;
    if (docs.some((doc) => doc.id === requested)) {
      setSourceVersion(params.get("versionId"));
      setSourceChunk(params.get("chunkId"));
      setSelectedDocId(requested);
      setDetailsOpen(true);
    } else {
      toast.error(t("chat.sourceUnavailable"));
    }
  }, [docs, kbId, orgId, t]);

  useEffect(() => {
    if (sourceChunk && chunks?.some((chunk) => chunk.id === sourceChunk)) {
      document.getElementById(`chunk-${sourceChunk}`)?.scrollIntoView({ block: "nearest" });
    }
  }, [chunks, sourceChunk]);

  useEffect(() => {
    setExpandedChunks({});
    setShowAllChunks(false);
  }, [selectedDocId]);

  useEffect(() => {
    if (!orgId || !kbId || !canAcl) return;
    void api<AclRow[]>(`/organizations/${orgId}/knowledge-bases/${kbId}/acls`, {
      orgId,
    })
      .then(setKbAcls)
      .catch(() => setKbAcls([]));
  }, [orgId, kbId, canAcl]);

  async function onUpload(
    files: FileList | File[] | null,
    documentId?: string,
  ) {
    if (!files || !("length" in files) || !files.length || !orgId || !canMutate)
      return;
    setUploading(true);
    setError("");
    try {
      for (const file of Array.from(files)) {
        await uploadDocument({ orgId, kbId, file, documentId });
      }
      await qc.invalidateQueries({ queryKey: ["documents", orgId, kbId] });
      if (documentId) {
        await qc.invalidateQueries({
          queryKey: ["document-versions", orgId, documentId],
        });
        await qc.invalidateQueries({
          queryKey: ["document-jobs", orgId, documentId],
        });
        await qc.invalidateQueries({
          queryKey: ["document-chunks", orgId, documentId],
        });
      }
      toast.success(t("feedback.uploadOk"), t("feedback.uploadOkDesc"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("feedback.uploadFail");
      setError(msg);
      toast.error(t("feedback.uploadFail"), msg);
    } finally {
      setUploading(false);
    }
  }

  async function reprocess(docId: string) {
    if (!orgId || !canMutate) return;
    const ok = await confirmDialog({
      title: t("feedback.reprocessTitle"),
      description: t("feedback.reprocessDesc"),
      confirmLabel: t("feedback.confirm"),
    });
    if (!ok) return;
    try {
      await api(`/organizations/${orgId}/documents/${docId}/reprocess`, {
        method: "POST",
        orgId,
      });
      await qc.invalidateQueries({ queryKey: ["documents", orgId, kbId] });
      await qc.invalidateQueries({ queryKey: ["document-jobs", orgId, docId] });
      await qc.invalidateQueries({
        queryKey: ["document-chunks", orgId, docId],
      });
      toast.success(t("feedback.reprocessOk"));
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t("feedback.reprocessFail");
      setError(msg);
      toast.error(t("feedback.reprocessFail"), msg);
    }
  }

  async function removeDoc(docId: string) {
    if (!orgId || !canMutate) return;
    const ok = await confirmDialog({
      title: t("feedback.deleteDocTitle"),
      description: t("feedback.deleteDocDesc"),
      confirmLabel: t("common.delete"),
      danger: true,
    });
    if (!ok) return;
    try {
      await api(`/organizations/${orgId}/documents/${docId}`, {
        method: "DELETE",
        orgId,
      });
      if (selectedDocId === docId) {
        setSelectedDocId(null);
        setDetailsOpen(false);
      }
      await qc.invalidateQueries({ queryKey: ["documents", orgId, kbId] });
      toast.success(t("feedback.deleteOk"));
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t("feedback.deleteFail");
      setError(msg);
      toast.error(t("feedback.deleteFail"), msg);
    }
  }

  function viewDocument(docId: string, versionId?: string) {
    const doc = docs?.find((item) => item.id === docId);
    setPreview({
      docId,
      versionId: versionId ?? doc?.currentVersion?.id,
      title: doc?.title || t("kb.viewDoc"),
    });
  }

  function openDetails(docId: string) {
    setSourceVersion(null);
    setSourceChunk(null);
    setSelectedDocId(docId);
    setDetailsOpen(true);
  }

  function closeDetails() {
    setDetailsOpen(false);
    setSelectedDocId(null);
  }

  async function activateVersion(docId: string, versionId: string) {
    if (!orgId || !canMutate) return;
    try {
      await api(
        `/organizations/${orgId}/documents/${docId}/versions/${versionId}/activate`,
        { method: "POST", orgId },
      );
      await qc.invalidateQueries({ queryKey: ["documents", orgId, kbId] });
      await qc.invalidateQueries({
        queryKey: ["document-versions", orgId, docId],
      });
      await qc.invalidateQueries({
        queryKey: ["document-chunks", orgId, docId],
      });
      toast.success(t("common.updated"));
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t("common.failed");
      setError(msg);
      toast.error(t("common.failed"), msg);
    }
  }

  async function retryJob(jobId: string, docId: string) {
    if (!orgId || !canMutate) return;
    try {
      await api(`/organizations/${orgId}/jobs/${jobId}/retry`, {
        method: "POST",
        orgId,
      });
      await qc.invalidateQueries({ queryKey: ["documents", orgId, kbId] });
      await qc.invalidateQueries({ queryKey: ["document-jobs", orgId, docId] });
      toast.success(t("feedback.reprocessOk"));
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t("common.failed");
      setError(msg);
      toast.error(t("common.failed"), msg);
    }
  }

  const filteredDocs = useMemo(() => {
    const q = docQuery.trim().toLowerCase();
    const list = docs ?? [];
    if (!q) return list;
    return list.filter((d) => d.title.toLowerCase().includes(q));
  }, [docQuery, docs]);

  const showUpload = activePanel === "upload" || (canMutate && !isLoading && (docs?.length ?? 0) === 0 && activePanel === "none");

  return (
    <div className="mx-auto w-full max-w-[1160px] space-y-6 pb-8">
      {/* Notion Page Cover + Overlapping Icon Header */}
      <div className="overflow-hidden rounded-xl border border-border bg-surface-elevated">
        <div className="h-16 w-full bg-[#f1f7fd] dark:bg-[#1a2736]" />
        <div className="px-5 pb-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex items-end gap-3">
              <span className="-mt-6 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-elevated text-heading shadow-soft">
                <BookOpen className="h-6 w-6" />
              </span>
              <BackLink href="/app/knowledge-bases" className="mb-0.5 text-xs" />
            </div>
            <div className="flex flex-wrap items-center gap-1.5 pt-3">
              <Link
                href={`/app/chat?kbId=${kbId}`}
                className={cn(buttonVariants({ size: "sm" }))}
              >
                {t("chat.openChat")}
              </Link>
              <Link
                href={`/app/search?kbId=${kbId}`}
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                {t("nav.search")}
              </Link>
              {canAdmin && kb && (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={updateKb.isPending}
                    onClick={async () => {
                      const archiving = kb.status === "active";
                      const ok = await confirmDialog({
                        title: archiving
                          ? t("feedback.archiveKbTitle")
                          : t("feedback.restoreKbTitle"),
                        description: archiving
                          ? t("feedback.archiveKbDesc")
                          : undefined,
                        confirmLabel: archiving
                          ? t("kb.archive")
                          : t("kb.restore"),
                      });
                      if (!ok) return;
                      try {
                        await updateKb.mutateAsync({
                          kbId,
                          status: archiving ? "archived" : "active",
                        });
                        toast.success(
                          archiving
                            ? t("feedback.archiveOk")
                            : t("feedback.restoreOk"),
                        );
                      } catch (err) {
                        toast.error(
                          t("common.failed"),
                          err instanceof ApiError ? err.message : t("common.failed"),
                        );
                      }
                    }}
                  >
                    {kb.status === "active" ? t("kb.archive") : t("kb.restore")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    disabled={deleteKb.isPending}
                    onClick={async () => {
                      const ok = await confirmDialog({
                        title: t("feedback.deleteKbTitle"),
                        description: t("feedback.deleteKbDesc"),
                        confirmLabel: t("common.delete"),
                        danger: true,
                      });
                      if (!ok) return;
                      try {
                        await deleteKb.mutateAsync(kbId);
                        toast.success(t("feedback.deleteOk"));
                        router.push("/app/knowledge-bases");
                      } catch (err) {
                        toast.error(
                          t("feedback.deleteFail"),
                          err instanceof ApiError
                            ? err.message
                            : t("feedback.deleteFail"),
                        );
                      }
                    }}
                  >
                    {t("kb.deleteKb")}
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-heading sm:text-3xl">
              {kb?.name || t("kb.defaultName")}
            </h1>
            {kb && (
              <Badge tone={kb.status === "active" ? "success" : "warn"}>
                {labelStatus(t, kb.status)}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted">
            {kb?.description || t("kb.defaultDescription")}
          </p>
        </div>
      </div>

      {(kbsError || docsError) && (
        <Card>
          <p className="text-sm text-rose-600">
            {(kbsErr as Error)?.message ||
              (docsErr as Error)?.message ||
              t("kb.loadFailed")}
          </p>
        </Card>
      )}

      {!kbActive && kb && (
        <Card>
          <p className="text-sm text-amber-700 dark:text-amber-300">
            {t("kb.archivedBanner")}
          </p>
        </Card>
      )}

      {/* Notion Database Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {canMutate && (
            <>
              <Button
                type="button"
                size="sm"
                variant={showUpload ? "default" : "outline"}
                onClick={() =>
                  setActivePanel((p) => (p === "upload" ? "none" : "upload"))
                }
              >
                <Upload className="h-3.5 w-3.5" />
                {t("kb.uploadTitle")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={activePanel === "note" ? "default" : "outline"}
                onClick={() =>
                  setActivePanel((p) => (p === "note" ? "none" : "note"))
                }
              >
                <Plus className="h-3.5 w-3.5" />
                {t("kb.noteTitle")}
              </Button>
            </>
          )}
          {canAcl && (
            <Button
              type="button"
              size="sm"
              variant={activePanel === "acl" ? "default" : "outline"}
              onClick={() =>
                setActivePanel((p) => (p === "acl" ? "none" : "acl"))
              }
            >
              <Shield className="h-3.5 w-3.5" />
              {t("acl.title")}
              {kbAcls.length > 0 && (
                <span className="ml-0.5 rounded bg-surface-warm px-1 text-[10px] text-heading">
                  {kbAcls.length}
                </span>
              )}
            </Button>
          )}
        </div>

        {(docs?.length ?? 0) > 0 && (
          <label className="relative block w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <Input
              value={docQuery}
              onChange={(e) => setDocQuery(e.target.value)}
              placeholder={t("kb.searchPlaceholder")}
              className="h-8 pl-8 text-xs"
            />
          </label>
        )}
      </div>

      {canMutate ? (
        <>
        {showUpload && (
          <Card className="space-y-3 p-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-heading">{t("kb.uploadTitle")}</h3>
                <p className="mt-0.5 text-xs text-muted">{t("kb.uploadHere")}</p>
              </div>
              <p className="max-w-md text-right text-[11px] text-amber-700 dark:text-amber-300">
                {t("kb.uploadTip")}
              </p>
            </div>
            <FileDropzone
              disabled={!orgId}
              uploading={uploading}
              onFiles={(files) => void onUpload(files)}
            />
          </Card>
        )}
        {activePanel === "note" && (
          <Card className="space-y-2.5 p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-heading">{t("kb.noteTitle")}</h3>
                <p className="text-xs text-muted">{t("kb.noteHint")}</p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setActivePanel("none")}
              >
                {t("common.close")}
              </Button>
            </div>
            <Input
              id="note-title"
              placeholder={t("kb.noteTitlePlaceholder")}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                const title = (e.target as HTMLInputElement).value.trim();
                const contentEl = document.getElementById(
                  "note-content",
                ) as HTMLTextAreaElement | null;
                const content = contentEl?.value || "";
                if (!title || !orgId) return;
                void (async () => {
                  const ok = await confirmDialog({
                    title: t("feedback.createNoteTitle"),
                    description: t("feedback.createNoteDesc", { name: title }),
                    confirmLabel: t("common.create"),
                  });
                  if (!ok) return;
                  try {
                    await api(`/organizations/${orgId}/knowledge-bases/${kbId}/notes`, {
                      method: "POST",
                      orgId,
                      body: { title, content },
                    });
                    (e.target as HTMLInputElement).value = "";
                    if (contentEl) contentEl.value = "";
                    setActivePanel("none");
                    toast.success(t("kb.noteCreated"));
                    await qc.invalidateQueries({ queryKey: ["documents", orgId, kbId] });
                  } catch (err) {
                    toast.error(
                      t("common.failed"),
                      err instanceof ApiError ? err.message : String(err),
                    );
                  }
                })();
              }}
            />
            <textarea
              id="note-content"
              className="min-h-[84px] w-full rounded-md border border-border bg-surface-elevated px-3 py-2 text-sm text-heading outline-none placeholder:text-muted focus-visible:border-accent-600 focus-visible:ring-2 focus-visible:ring-ring"
              placeholder={t("kb.noteContentPlaceholder")}
            />
          </Card>
        )}
        </>
      ) : (
        <Card className="p-3.5">
          <p className="text-xs text-muted">
            {canWrite ? t("kb.archivedNoUpload") : t("kb.viewerNoUpload")}
          </p>
        </Card>
      )}

      {error && (
        <Card>
          <p className="text-sm text-rose-600">{error}</p>
        </Card>
      )}

      <Card className="overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-border bg-surface-warm/60 px-4 py-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-heading">
            <FileText className="h-4 w-4 text-muted" aria-hidden />
            {t("kb.documentsTitle")}
          </h3>
          {docs && (
            <span className="text-xs text-muted tabular-nums">
              {filteredDocs.length}
              {docQuery.trim() ? ` / ${docs.length}` : ""}
            </span>
          )}
        </div>
        {isLoading ? (
          <p className="p-4 text-sm text-muted">{t("common.loading")}</p>
        ) : filteredDocs.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted">
            {docQuery.trim() ? t("kb.noMatch") : t("kb.documentsEmpty")}
          </p>
        ) : (
          <div className="table-scroll">
            <table className="w-full text-left text-[13.5px]">
              <thead className="border-b border-border bg-surface-warm/40 text-xs font-medium text-muted">
                <tr className="divide-x divide-border">
                  <th className="px-4 py-2 font-medium">{t("kb.colTitle")}</th>
                  <th className="px-3 py-2 font-medium">{t("kb.colStatus")}</th>
                  <th className="px-3 py-2 font-medium">{t("kb.colTrust")}</th>
                  <th className="px-3 py-2 font-medium">{t("kb.colParse")}</th>
                  <th className="px-3 py-2 font-medium">{t("kb.colSize")}</th>
                  <th className="px-3 py-2 font-medium">{t("kb.colUpdated")}</th>
                  <th className="px-4 py-2 font-medium">{t("common.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredDocs.map((doc) => {
                  const busy = ["pending", "processing"].includes(doc.status);
                  return (
                    <tr
                      key={doc.id}
                      className={cn(
                        "divide-x divide-border transition-colors hover:bg-[var(--hover)]",
                        selectedDocId === doc.id && "bg-accent-soft/35",
                      )}
                    >
                      <td className="px-4 py-2.5 font-medium text-heading">
                        {doc.title}
                        {doc.kind === "note" ? (
                          <span className="ml-2 rounded bg-surface-warm px-1.5 py-0.5 text-[11px] font-normal text-muted border border-border">
                            note
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge tone={statusTone(doc.status)}>
                          {doc.status === "ready" ? t(`kb.index_${doc.currentVersion?.embeddingStatus ?? "pending"}`) : labelStatus(t, doc.status)}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge
                          tone={
                            doc.trustStatus === "verified"
                              ? "success"
                              : doc.trustStatus === "rejected"
                                ? "danger"
                                : "default"
                          }
                        >
                          {t(`kb.trust_${doc.trustStatus || "unverified"}`)}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge tone={statusTone(doc.currentVersion?.parseStatus || "")}>
                          {labelStatus(t, doc.currentVersion?.parseStatus)}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-muted tabular-nums">
                        {doc.currentVersion
                          ? formatBytes(doc.currentVersion.byteSize)
                          : "—"}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-muted tabular-nums">
                        {formatDate(doc.updatedAt)}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-nowrap items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            disabled={!doc.currentVersion}
                            title={t("kb.viewDoc")}
                            aria-label={t("kb.viewDoc")}
                            onClick={() => void viewDocument(doc.id)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            title={t("kb.details")}
                            aria-label={t("kb.details")}
                            aria-pressed={
                              detailsOpen && selectedDocId === doc.id
                            }
                            onClick={() => openDetails(doc.id)}
                          >
                            <ListDetails className="h-3.5 w-3.5" />
                          </Button>
                          {canMutate && (
                            <>
                              {(canAdmin || (me && doc.ownerUserId === me.id)) && doc.currentVersion?.parseStatus === "succeeded" && (doc.trustStatus !== "verified" ? (
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7"
                                  title={t("kb.verify")}
                                  aria-label={t("kb.verify")}
                                  onClick={async () => {
                                    const ok = await confirmDialog({
                                      title: t("feedback.verifyDocTitle"),
                                      description: t("feedback.verifyDocDesc"),
                                      confirmLabel: t("kb.verify"),
                                    });
                                    if (!ok) return;
                                    try {
                                      await api(
                                        `/organizations/${orgId}/documents/${doc.id}/governance`,
                                        {
                                          method: "PATCH",
                                          orgId,
                                          body: { verify: true, versionId: doc.currentVersionId },
                                        },
                                      );
                                      toast.success(t("kb.verifiedOk"));
                                      await qc.invalidateQueries({
                                        queryKey: ["documents", orgId, kbId],
                                      });
                                    } catch (err) {
                                      toast.error(
                                        t("common.failed"),
                                        err instanceof ApiError
                                          ? err.message
                                          : String(err),
                                      );
                                    }
                                  }}
                                >
                                  <ShieldCheck className="h-4 w-4" />
                                </Button>
                              ) : (
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7"
                                  title={t("kb.unverify")}
                                  aria-label={t("kb.unverify")}
                                  onClick={async () => {
                                    const ok = await confirmDialog({
                                      title: t("feedback.unverifyDocTitle"),
                                      description: t("feedback.unverifyDocDesc"),
                                      confirmLabel: t("kb.unverify"),
                                      danger: true,
                                    });
                                    if (!ok) return;
                                    try {
                                      await api(
                                        `/organizations/${orgId}/documents/${doc.id}/governance`,
                                        {
                                          method: "PATCH",
                                          orgId,
                                          body: { verify: false, versionId: doc.currentVersionId },
                                        },
                                      );
                                      toast.success(t("kb.unverifiedOk"));
                                      await qc.invalidateQueries({
                                        queryKey: ["documents", orgId, kbId],
                                      });
                                    } catch (err) {
                                      toast.error(
                                        t("common.failed"),
                                        err instanceof ApiError
                                          ? err.message
                                          : String(err),
                                      );
                                    }
                                  }}
                                >
                                  <ShieldOff className="h-4 w-4" />
                                </Button>
                              ))}
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7"
                                disabled={busy}
                                title={t("kb.reprocess")}
                                aria-label={t("kb.reprocess")}
                                onClick={() => reprocess(doc.id)}
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7 text-rose-600 hover:text-rose-700 dark:text-rose-400"
                                disabled={busy}
                                title={t("common.delete")}
                                aria-label={t("common.delete")}
                                onClick={() => removeDoc(doc.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          )}
                        </div>
                        {doc.status === "failed" && (
                          <p className="mt-1 max-w-md text-xs text-rose-600">
                            {t("kb.failedHint")}
                            {doc.currentVersion?.errorMessage
                              ? ` (${doc.currentVersion.errorMessage})`
                              : ""}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {preview && (
        <DocumentPreviewDialog
          key={`${preview.docId}/${preview.versionId ?? ""}`}
          docId={preview.docId}
          versionId={preview.versionId}
          title={preview.title}
          payload={previewFile.data}
          failed={previewFile.isError}
          onClose={() => setPreview(null)}
        />
      )}

      <SideSheet
        open={Boolean(detailsOpen && selectedDocId && !preview)}
        onClose={closeDetails}
        title={t("kb.detailsDialogTitle")}
        subtitle={selectedDoc?.title || selectedDocId || undefined}
        wide
      >
        <div className="space-y-4 p-4 sm:p-5">
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-medium">{t("kb.versionsTitle")}</h3>
              {canMutate && selectedDocId ? (
                <FileDropzoneCompact
                  label={t("kb.newVersion")}
                  disabled={uploading}
                  uploading={uploading}
                  onFiles={(files) => void onUpload(files, selectedDocId)}
                />
              ) : null}
            </div>
            <ul className="space-y-2 text-sm">
              {(versions || []).map((v) => (
                <li
                  key={v.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-warm/50 px-3 py-2"
                >
                  <div>
                    <p className="font-medium text-heading">
                      v{v.versionNumber}{" "}
                      <Badge tone={statusTone(v.parseStatus)}>
                        {labelStatus(t, v.parseStatus)}
                      </Badge>
                      {v.parseStatus === "succeeded" && (
                        <span className="ml-2 text-xs text-muted">{t(`kb.index_${v.embeddingStatus ?? "pending"}`)}</span>
                      )}
                    </p>
                    <p className="text-xs text-muted">
                      {formatBytes(v.byteSize)} · {formatDate(v.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Button
                      size="icon"
                      variant="outline"
                      className="h-8 w-8"
                      title={t("kb.viewDoc")}
                      aria-label={t("kb.viewDoc")}
                      onClick={() => {
                        if (!selectedDocId) return;
                        void viewDocument(selectedDocId, v.id);
                      }}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    {canMutate && v.embeddingStatus === "failed" && (
                      <Button size="sm" variant="outline" onClick={async () => {
                        try {
                          await api(`/organizations/${orgId}/documents/${selectedDocId}/versions/${v.id}/retry-embedding`, { method: "POST", orgId });
                          await qc.invalidateQueries({ queryKey: ["document-versions", orgId, selectedDocId] });
                          await qc.invalidateQueries({ queryKey: ["documents", orgId, kbId] });
                        } catch (error) {
                          toast.error(t("common.failed"), error instanceof Error ? error.message : String(error));
                        }
                      }}>
                        {t("kb.retryEmbedding")}
                      </Button>
                    )}
                    {canMutate &&
                      v.parseStatus === "succeeded" &&
                      selectedDoc?.currentVersionId !== v.id && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            if (!selectedDocId) return;
                            void activateVersion(selectedDocId, v.id);
                          }}
                        >
                          {t("kb.activateVersion")}
                        </Button>
                      )}
                  </div>
                </li>
              ))}
              {(versions?.length ?? 0) === 0 && (
                <li className="text-muted">{t("kb.versionsEmpty")}</li>
              )}
            </ul>
          </Card>

          <Card>
            <h3 className="mb-3 font-medium text-heading">{t("kb.jobsTitle")}</h3>
            <ul className="space-y-2 text-sm">
              {(jobs || []).map((j) => (
                <li
                  key={j.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-warm/50 px-3 py-2"
                >
                  <div>
                    <p className="font-medium">
                      <Badge tone={statusTone(j.status)}>
                        {labelStatus(t, j.status)}
                      </Badge>{" "}
                      <span className="text-xs text-muted">
                        {t("kb.attempts", { count: j.attempts })}
                      </span>
                    </p>
                    {j.errorMessage && (
                      <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{j.errorMessage}</p>
                    )}
                  </div>
                  {canMutate && j.status === "failed" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (!selectedDocId) return;
                        void retryJob(j.id, selectedDocId);
                      }}
                    >
                      {t("kb.retryJob")}
                    </Button>
                  )}
                </li>
              ))}
              {(jobs?.length ?? 0) === 0 && (
                <li className="text-muted">{t("kb.jobsEmpty")}</li>
              )}
            </ul>
          </Card>

          <Card className="lg:col-span-2">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-medium">
                {t("kb.chunksTitle", { count: chunks?.length ?? 0 })}
              </h3>
              {(chunks?.length ?? 0) > 20 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setShowAllChunks((v) => !v)}
                >
                  {showAllChunks
                    ? t("kb.chunksShowLess")
                    : t("kb.chunksShowAll", { count: chunks?.length ?? 0 })}
                </Button>
              )}
            </div>
            {sourceVersion && (
              <p className="mb-2 text-sm text-muted">
                {t("kb.citedVersion")} {versions?.find((version) => version.id === sourceVersion)?.versionNumber ?? ""}
              </p>
            )}
            {sourceChunk && chunks && !chunks.some((chunk) => chunk.id === sourceChunk) && (
              <p className="mb-2 text-sm text-muted">{t("kb.citedChunkUnavailable")}</p>
            )}
            <div className="max-h-[28rem] space-y-2 overflow-y-auto text-sm">
              {(chunks || [])
                .slice(0, showAllChunks || sourceChunk ? undefined : 20)
                .map((c) => {
                  const open = c.id === sourceChunk || !!expandedChunks[c.id];
                  const long = c.content.length > 600;
                  return (
                    <div
                      key={c.id}
                      id={`chunk-${c.id}`}
                      className={
                        c.id === sourceChunk
                          ? "rounded-lg border border-accent-600 bg-accent-soft/45 px-3 py-2"
                          : "rounded-lg border border-border bg-surface-warm/40 px-3 py-2"
                      }
                    >
                      <p className="text-xs text-muted">
                        #{c.chunkIndex} ·{" "}
                        {typeof c.metadata.page === "number" && `${t("kb.sourcePage")} ${c.metadata.page} · `}
                        {typeof c.metadata.heading === "string" && `${c.metadata.heading} · `}
                        {t("kb.tokens", { count: c.tokenCount })} ·{" "}
                        {t("kb.chars", { count: c.content.length })}
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-foreground">
                        {open || !long
                          ? c.content
                          : `${takeCharacters(c.content, 600)}…`}
                      </p>
                      {long && c.id !== sourceChunk && (
                        <button
                          type="button"
                          className="mt-1 text-xs font-medium text-accent-600 underline-offset-2 hover:underline dark:text-accent-400"
                          onClick={() =>
                            setExpandedChunks((prev) => ({
                              ...prev,
                              [c.id]: !prev[c.id],
                            }))
                          }
                        >
                          {open ? t("kb.chunkCollapse") : t("kb.chunkExpand")}
                        </button>
                      )}
                    </div>
                  );
                })}
              {(chunks?.length ?? 0) === 0 && (
                <p className="text-muted">{t("kb.chunksEmpty")}</p>
              )}
            </div>
          </Card>
        </div>
        </div>
      </SideSheet>

      {canAcl && activePanel === "acl" && (
        <Card className="mt-4 space-y-5 p-5">
          <div>
            <h3 className="text-base font-medium text-foreground">
              {t("acl.title")}
            </h3>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
              {t("acl.hint")}
            </p>
          </div>

          <form
            className="grid gap-3 sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:items-end"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!orgId) return;
              const principal = aclPrincipal.trim();
              if (!principal) return;
              const ok = await confirmDialog({
                title: t("feedback.addAclTitle"),
                description: t("feedback.addAclDesc"),
                confirmLabel: t("acl.add"),
              });
              if (!ok) return;
              try {
                await api(
                  `/organizations/${orgId}/knowledge-bases/${kbId}/acls`,
                  {
                    method: "POST",
                    orgId,
                    body: {
                      principalType: aclType,
                      principalId: principal,
                      permission: "read",
                    },
                  },
                );
                const rows = await api<AclRow[]>(
                  `/organizations/${orgId}/knowledge-bases/${kbId}/acls`,
                  { orgId },
                );
                setKbAcls(rows);
                toast.success(t("acl.saved"));
              } catch (err) {
                toast.error(
                  t("common.failed"),
                  err instanceof ApiError ? err.message : String(err),
                );
              }
            }}
          >
            <label className="block min-w-0">
              <span className="mb-1.5 block text-xs font-medium text-muted">
                {t("acl.principalType")}
              </span>
              <select
                className="flex h-9 w-full rounded-md border border-border bg-surface-elevated px-3 text-sm text-heading outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={aclType}
                onChange={(e) => {
                  const next = e.target.value as "user" | "role";
                  setAclType(next);
                  setAclPrincipal(next === "role" ? "viewer" : "");
                }}
              >
                <option value="role">{t("acl.typeRole")}</option>
                <option value="user">{t("acl.typeUser")}</option>
              </select>
            </label>

            <label className="block min-w-0">
              <span className="mb-1.5 block text-xs font-medium text-muted">
                {aclType === "role"
                  ? t("acl.roleLabel")
                  : t("acl.userIdLabel")}
              </span>
              {aclType === "role" ? (
                <select
                  className="flex h-9 w-full rounded-md border border-border bg-surface-elevated px-3 text-sm text-heading outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  value={aclPrincipal}
                  onChange={(e) => setAclPrincipal(e.target.value)}
                  required
                >
                  <option value="viewer">viewer</option>
                  <option value="member">member</option>
                </select>
              ) : (
                <Input
                  value={aclPrincipal}
                  onChange={(e) => setAclPrincipal(e.target.value)}
                  placeholder={t("acl.userIdPlaceholder")}
                  required
                />
              )}
            </label>

            <Button type="submit" size="default" className="w-full sm:w-auto sm:px-5">
              {t("acl.add")}
            </Button>
          </form>

          <div className="border-t border-border pt-4">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
              {t("acl.listTitle")}
            </p>
            {kbAcls.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted">
                {t("acl.empty")}
              </p>
            ) : (
              <ul className="space-y-2">
                {kbAcls.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-elevated px-3.5 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {a.principalType === "role"
                          ? t("acl.rowRole", { id: a.principalId })
                          : t("acl.rowUser", { id: a.principalId })}
                      </p>
                      <p className="text-xs text-muted">
                        {t("acl.permission")}: {a.permission}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="shrink-0"
                      onClick={async () => {
                        if (!orgId) return;
                        const ok = await confirmDialog({
                          title: t("feedback.removeAclTitle"),
                          description: t("feedback.removeAclDesc"),
                          confirmLabel: t("common.delete"),
                          danger: true,
                        });
                        if (!ok) return;
                        try {
                          await api(
                            `/organizations/${orgId}/knowledge-bases/${kbId}/acls/${a.id}`,
                            { method: "DELETE", orgId },
                          );
                          setKbAcls((prev) =>
                            prev.filter((x) => x.id !== a.id),
                          );
                          toast.success(t("feedback.deleteOk"));
                        } catch (err) {
                          toast.error(
                            t("feedback.deleteFail"),
                            err instanceof ApiError
                              ? err.message
                              : String(err),
                          );
                        }
                      }}
                    >
                      {t("common.delete")}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
