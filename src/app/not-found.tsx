"use client";

import { useTranslation } from "react-i18next";
import { BackLink } from "@/components/back-link";

export default function NotFound() {
  const { t } = useTranslation();

  return (
    <div className="app-canvas flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="font-mono text-xs font-semibold text-muted">404</p>
      <h1 className="text-2xl font-bold tracking-tight text-heading">
        {t("common.notFoundTitle", { defaultValue: "Page not found" })}
      </h1>
      <p className="max-w-md text-sm text-muted">
        {t("common.notFoundDesc", {
          defaultValue:
            "The page you are looking for does not exist or has been moved.",
        })}
      </p>
      <BackLink
        href="/"
        label={t("landing.backHome")}
        className="mt-2 rounded-md border border-border bg-surface-elevated px-4 text-heading hover:bg-[var(--hover)]"
      />
    </div>
  );
}
