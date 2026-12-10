"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check } from "@/components/icons";
import { useThemePrefs } from "@/components/theme-prefs-provider";
import {
  THEME_PRESETS,
  type AccentPresetId,
} from "@/lib/theme-prefs";
import { cn } from "@/lib/utils";

const PRESET_IDS = Object.keys(THEME_PRESETS) as AccentPresetId[];

export function ThemeAccentPicker({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const { prefs, colors, setAccentPreset } = useThemePrefs();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.("[data-accent-picker]");
      if (!el) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div data-accent-picker className={cn("relative", className)}>
      <button
        type="button"
        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface-elevated px-2 text-heading transition-colors hover:bg-[var(--hover)]"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={t("settings.accentColor")}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="flex h-4 w-4 overflow-hidden rounded-full ring-1 ring-border" aria-hidden>
          <span className="h-full w-1/3" style={{ backgroundColor: colors.primary }} />
          <span className="h-full w-1/3" style={{ backgroundColor: colors.secondary }} />
          <span className="h-full w-1/3" style={{ backgroundColor: colors.tertiary }} />
        </span>
        <span className="hidden text-xs font-medium sm:inline">{t("settings.accentColor")}</span>
      </button>

      {open ? (
        <div
          role="listbox"
          aria-label={t("settings.accentColor")}
          className="absolute right-0 z-50 mt-2 w-[18rem] rounded-xl border border-border bg-surface-elevated p-2 shadow-popover"
        >
          <p className="px-1.5 pb-2 text-[11px] font-semibold text-muted">
            {t("settings.accentColor")}
          </p>
          <div className="grid grid-cols-2 gap-1">
            {PRESET_IDS.map((id) => {
              const preset = THEME_PRESETS[id];
              const active = prefs.accentId === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  title={t(preset.labelKey)}
                  onClick={() => {
                    setAccentPreset(id);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors",
                    active
                      ? "bg-[var(--hover-strong)] text-heading font-semibold"
                      : "hover:bg-[var(--hover)] text-foreground",
                  )}
                >
                  <span className="grid h-5 w-5 shrink-0 grid-cols-3 gap-px overflow-hidden rounded border border-border">
                    <span style={{ backgroundColor: preset.colors.primary }} />
                    <span style={{ backgroundColor: preset.colors.secondary }} />
                    <span style={{ backgroundColor: preset.colors.tertiary }} />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-xs">
                    {t(preset.labelKey)}
                  </span>
                  {active ? <Check className="h-3.5 w-3.5 shrink-0 text-heading" /> : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
