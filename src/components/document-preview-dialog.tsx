"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { SideSheet } from "@/components/side-sheet";
import { useDocumentChunks } from "@/lib/hooks";

export type DocumentPreviewPayload = {
  url: string;
  filename: string;
  mimeType?: string;
};

function isText(mime: string, filename: string) {
  return mime.startsWith("text/") || mime === "application/json" ||
    /\.(md|markdown|txt|csv|json)$/i.test(filename);
}

export function DocumentPreviewDialog({
  docId,
  versionId,
  title,
  payload,
  failed,
  onClose,
}: {
  docId: string;
  versionId?: string;
  title: string;
  payload?: DocumentPreviewPayload;
  failed: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState<string | null>(null);
  const [fileError, setFileError] = useState(false);
  const mime = payload?.mimeType?.split(";")[0].trim().toLowerCase() ?? "";
  const showImage = mime.startsWith("image/");
  const showPdf = mime === "application/pdf";
  const textUrl = payload && isText(mime, payload.filename) ? payload.url : null;
  const useExtractedText = Boolean(
    payload && (fileError || (!showImage && !showPdf && !textUrl)),
  );
  const extracted = useDocumentChunks(
    useExtractedText ? docId : null,
    undefined,
    versionId,
  );

  useEffect(() => {
    if (!textUrl) return;
    const controller = new AbortController();
    void fetch(textUrl, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error("Preview request failed");
        const body = await res.text();
        if (!controller.signal.aborted) setText(body);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFileError(true);
      });
    return () => controller.abort();
  }, [textUrl]);

  const loading = !failed && (
    !payload ||
    (useExtractedText ? extracted.isPending : Boolean(textUrl && text === null))
  );
  const previewText = useExtractedText
    ? extracted.data?.map((chunk) => chunk.content).join("\n\n")
    : text;

  return (
    <SideSheet
      open
      onClose={onClose}
      title={title}
      subtitle={payload?.filename}
      wide
      headerActions={payload && (
        <a
          href={payload.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-7 items-center rounded-md border border-border bg-surface-elevated px-2.5 text-xs font-medium text-heading hover:bg-[var(--hover)]"
        >
          {t("kb.openExternal")}
        </a>
      )}
    >
      <div className="h-full min-h-0 bg-surface-warm/60 p-4 sm:p-6">
        {loading ? (
          <p role="status" className="p-6 text-center text-sm text-muted">
            {t("common.loading")}
          </p>
        ) : payload && !fileError && showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={payload.url}
            alt={title}
            onError={() => setFileError(true)}
            className="mx-auto max-h-[calc(100dvh-8rem)] max-w-full rounded-lg object-contain"
          />
        ) : payload && showPdf ? (
          <iframe
            title={title}
            src={payload.url}
            className="h-[calc(100dvh-8rem)] w-full rounded-lg border border-border bg-white"
          />
        ) : previewText ? (
          <>
            {useExtractedText && (
              <p className="mb-2 text-xs text-muted">{t("kb.previewExtracted")}</p>
            )}
            <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-xl border border-border bg-surface p-4 font-mono text-[13px] leading-relaxed text-foreground">
              {previewText}
            </pre>
          </>
        ) : (
          <p role="status" className="p-6 text-center text-sm text-muted">
            {t(failed ? "kb.viewFail" : "kb.previewUnsupported")}
          </p>
        )}
      </div>
    </SideSheet>
  );
}
