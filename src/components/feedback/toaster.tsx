"use client";

import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, CircleAlert, Info, TriangleAlert, X } from "@/components/icons";
import { cn } from "@/lib/utils";
import { useToastStore, type ToastTone } from "@/components/feedback/toast-store";

const ICONS: Record<ToastTone, typeof Info> = {
  success: CheckCircle2,
  error: CircleAlert,
  info: Info,
  warn: TriangleAlert,
};

export function Toaster() {
  const { t } = useTranslation();
  const items = useToastStore((s) => s.items);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-20 z-[80] flex flex-col items-end gap-2 px-4 md:bottom-5 md:right-5 md:left-auto md:w-[360px]"
      aria-live="polite"
    >
      {items.map((item) => (
        <ToastCard
          key={item.id}
          item={item}
          dismissLabel={t("common.dismiss")}
          onDismiss={() => dismiss(item.id)}
        />
      ))}
    </div>
  );
}

function ToastCard({
  item,
  dismissLabel,
  onDismiss,
}: {
  item: { id: string; tone: ToastTone; title: string; description?: string; durationMs: number };
  dismissLabel: string;
  onDismiss: () => void;
}) {
  const Icon = ICONS[item.tone];

  useEffect(() => {
    const timer = window.setTimeout(onDismiss, item.durationMs);
    return () => window.clearTimeout(timer);
  }, [item.durationMs, onDismiss]);

  return (
    <div
      role="status"
      className={cn(
        "pointer-events-auto flex w-full items-start gap-2.5 rounded-lg border px-3.5 py-2.5 shadow-popover animate-[fade-up_0.2s_ease-out]",
        item.tone === "success" &&
          "border-emerald-300/60 bg-surface-elevated text-heading dark:border-emerald-700/60",
        item.tone === "error" &&
          "border-rose-300/60 bg-surface-elevated text-heading dark:border-rose-700/60",
        item.tone === "warn" &&
          "border-amber-300/60 bg-surface-elevated text-heading dark:border-amber-700/60",
        item.tone === "info" &&
          "border-border bg-surface-elevated text-heading",
      )}
    >
      <Icon
        className={cn(
          "mt-0.5 h-4 w-4 shrink-0",
          item.tone === "success" && "text-emerald-600 dark:text-emerald-400",
          item.tone === "error" && "text-rose-600 dark:text-rose-400",
          item.tone === "warn" && "text-amber-600 dark:text-amber-400",
          item.tone === "info" && "text-accent-600 dark:text-accent-400",
        )}
      />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold leading-snug">{item.title}</p>
        {item.description && (
          <p className="mt-0.5 text-xs leading-relaxed text-muted">{item.description}</p>
        )}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="rounded p-0.5 text-muted hover:bg-[var(--hover)] hover:text-heading"
        aria-label={dismissLabel}
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
