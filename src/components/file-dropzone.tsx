"use client";

import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { CloudUpload, FileText, Upload } from "@/components/icons";
import { cn } from "@/lib/utils";

const ACCEPT =
  ".pdf,.docx,.xlsx,.txt,.md,.markdown,.png,.jpg,.jpeg,.webp,.tif,.tiff,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/plain,text/markdown,image/*";

const FORMAT_CHIPS = ["PDF", "DOCX", "XLSX", "TXT", "MD", "IMG"] as const;

export function FileDropzone({
  disabled,
  uploading,
  onFiles,
  className,
}: {
  disabled?: boolean;
  uploading?: boolean;
  onFiles: (files: FileList | File[]) => void;
  className?: string;
}) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);

  const blocked = disabled || uploading;

  const takeFiles = useCallback(
    (list: FileList | File[] | null) => {
      if (!list || blocked) return;
      const files = Array.from(list);
      if (!files.length) return;
      onFiles(files);
    },
    [blocked, onFiles],
  );

  return (
    <div className={cn("relative", className)}>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPT}
        className="sr-only"
        disabled={blocked}
        onChange={(e) => {
          takeFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <button
        type="button"
        disabled={blocked}
        onClick={() => inputRef.current?.click()}
        onDragEnter={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (blocked) return;
          dragDepth.current += 1;
          setDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (dragDepth.current === 0) setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          dragDepth.current = 0;
          setDragging(false);
          takeFiles(e.dataTransfer.files);
        }}
        className={cn(
          "group relative flex w-full flex-col items-center rounded-xl border border-dashed px-5 py-7 text-center transition-colors duration-150 sm:py-8",
          "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
          blocked && "cursor-not-allowed opacity-60",
          !blocked && "cursor-pointer",
          dragging
            ? "border-accent-600 bg-accent-soft/50"
            : "border-border bg-surface-warm/70 hover:border-foreground/30 hover:bg-surface-warm",
        )}
      >
        <span
          className={cn(
            "mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface-elevated text-heading transition-transform duration-150",
            dragging && "scale-105",
            uploading && "animate-pulse",
          )}
        >
          {uploading ? (
            <Upload className="h-5 w-5" />
          ) : (
            <CloudUpload className="h-5 w-5" />
          )}
        </span>

        <p className="text-sm font-semibold text-heading">
          {uploading ? t("kb.uploading") : t("kb.uploadDropTitle")}
        </p>
        {!uploading ? (
          <p className="mt-1 text-xs text-muted">
            {t("kb.uploadDropSubtitle")}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
          {FORMAT_CHIPS.map((chip) => (
            <span
              key={chip}
              className="inline-flex items-center gap-1 rounded bg-surface-elevated border border-border px-1.5 py-0.5 text-[10px] font-medium text-muted"
            >
              <FileText className="h-2.5 w-2.5" aria-hidden />
              {chip}
            </span>
          ))}
        </div>

        <p className="mt-2.5 text-[11px] text-muted">{t("kb.uploadMaxSize")}</p>

        {!uploading ? (
          <span className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface-elevated px-3 text-xs font-medium text-heading transition-colors group-hover:bg-[var(--hover)]">
            <Upload className="h-3.5 w-3.5" />
            {t("kb.uploadBrowse")}
          </span>
        ) : (
          <div className="mt-4 h-1.5 w-36 overflow-hidden rounded-full bg-border">
            <div className="upload-bar h-full w-1/2 rounded-full bg-[var(--theme-primary)]" />
          </div>
        )}
      </button>
    </div>
  );
}

/** Compact drop target for version upload inside sheets. */
export function FileDropzoneCompact({
  disabled,
  uploading,
  onFiles,
  label,
}: {
  disabled?: boolean;
  uploading?: boolean;
  onFiles: (files: FileList | File[]) => void;
  label: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const blocked = disabled || uploading;

  return (
    <label
      className={cn(
        "inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-elevated px-2.5 py-1 text-xs font-medium text-heading hover:bg-[var(--hover)]",
        blocked && "pointer-events-none opacity-50",
      )}
    >
      <Upload className="h-3.5 w-3.5" />
      <span>{uploading ? "…" : label}</span>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept={ACCEPT}
        disabled={blocked}
        onChange={(e) => {
          if (e.target.files?.length) onFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </label>
  );
}
