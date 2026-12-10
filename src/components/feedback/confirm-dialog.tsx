"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useConfirmStore } from "@/components/feedback/confirm-store";

export function ConfirmDialogHost() {
  const { t } = useTranslation();
  const open = useConfirmStore((s) => s.open);
  const options = useConfirmStore((s) => s.options);
  const close = useConfirmStore((s) => s.close);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    confirmRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  if (!mounted || !open || !options) return null;

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label={t("feedback.cancel")}
        onClick={() => close(false)}
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby={options.description ? "confirm-desc" : undefined}
        className="relative z-[1] w-full max-w-sm rounded-xl border border-border bg-surface-elevated p-5 shadow-popover"
      >
        <h2
          id="confirm-title"
          className="text-base font-semibold tracking-tight text-heading"
        >
          {options.title}
        </h2>
        {options.description && (
          <p id="confirm-desc" className="mt-1.5 text-sm leading-relaxed text-muted">
            {options.description}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => close(false)}>
            {options.cancelLabel || t("feedback.cancel")}
          </Button>
          <Button
            ref={confirmRef}
            type="button"
            size="sm"
            variant={options.danger ? "danger" : "default"}
            onClick={() => close(true)}
          >
            {options.confirmLabel || t("feedback.confirm")}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
