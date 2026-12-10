"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { setAppLocale } from "@/i18n/config";
import { DEFAULT_LOCALE, type AppLocale } from "@/i18n/locale";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { i18n, t } = useTranslation();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const current = (
    !mounted
      ? DEFAULT_LOCALE
      : i18n.language?.startsWith("vi")
        ? "vi"
        : "en"
  ) as AppLocale;

  function select(locale: AppLocale) {
    if (locale === current) return;
    void setAppLocale(locale);
  }

  return (
    <div
      role="group"
      aria-label={t("common.language")}
      className={cn(
        "inline-flex h-8 items-center rounded-md border border-border bg-surface-elevated p-0.5",
        className,
      )}
    >
      <button
        type="button"
        aria-pressed={current === "vi"}
        onClick={() => select("vi")}
        className={cn(
          "inline-flex h-6 min-w-[2rem] items-center justify-center rounded px-2 text-[11px] font-semibold tracking-wide transition-colors",
          current === "vi"
            ? "bg-heading text-background"
            : "text-muted hover:text-heading",
        )}
      >
        VI
      </button>
      <button
        type="button"
        aria-pressed={current === "en"}
        onClick={() => select("en")}
        className={cn(
          "inline-flex h-6 min-w-[2rem] items-center justify-center rounded px-2 text-[11px] font-semibold tracking-wide transition-colors",
          current === "en"
            ? "bg-heading text-background"
            : "text-muted hover:text-heading",
        )}
      >
        EN
      </button>
    </div>
  );
}
