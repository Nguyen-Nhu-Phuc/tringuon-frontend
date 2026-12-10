"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { toast } from "@/components/feedback";

function GoogleGlyph({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={`${className} shrink-0`} viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.04v3.14C3.05 21.15 7.21 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.02c-.25-.73-.39-1.51-.39-2.32s.14-1.59.39-2.32V6.24H1.04C.38 7.56 0 9.05 0 11.7s.38 4.14 1.04 5.46l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.85 1.04 7.06l3.99 3.14c.98-2.94 3.73-5.45 6.97-5.45Z"
      />
    </svg>
  );
}

export function GoogleAuthButton({
  next,
  link = false,
  variant = "row",
}: {
  next?: string;
  link?: boolean;
  variant?: "row" | "tile";
}) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);

  const availability = useQuery({
    queryKey: ["google-auth-availability"],
    queryFn: () => api<{ available: boolean }>("/auth/oidc/google/availability", { auth: false }),
    retry: false,
  });
  const [unconfigured, setUnconfigured] = useState(false);
  const unavailable = unconfigured || availability.data?.available === false;
  const description = unavailable
    ? t("google.unavailable")
    : availability.isError ? t("google.availabilityFailed") : null;

  async function start() {
    setLoading(true);
    try {
      const path = link
        ? "/auth/oidc/google/link"
        : `/auth/oidc/google/start?next=${encodeURIComponent(next || "/app")}`;
      const { authorizationUrl } = await api<{ authorizationUrl: string }>(path, {
        method: link ? "POST" : "GET",
        auth: link,
      });
      window.location.assign(authorizationUrl);
    } catch (error) {
      if (error instanceof ApiError && error.code === "OIDC_NOT_CONFIGURED") {
        setUnconfigured(true);
      } else {
        toast.error(t("google.failed"));
      }
      setLoading(false);
    }
  }

  if (variant === "tile") {
    return (
      <div>
        <button
          type="button"
          disabled={loading || availability.isPending || unavailable}
          onClick={() => {
            if (availability.isError) void availability.refetch();
            else void start();
          }}
          className="flex w-full flex-col items-center justify-center gap-1.5 rounded-[10px] border border-black/[0.1] bg-surface-elevated px-4 py-3 text-[13px] font-medium text-heading transition-colors hover:bg-[var(--hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-45 dark:border-white/[0.12]"
        >
          <GoogleGlyph className="h-[18px] w-[18px]" />
          <span>
            {loading || availability.isPending
              ? t("common.loading")
              : availability.isError
                ? t("google.retryAvailability")
                : "Google"}
          </span>
        </button>
        {description && (
          <p role="status" className="mt-2 text-center text-[11.5px] leading-relaxed text-muted">
            {description}
          </p>
        )}
      </div>
    );
  }

  return (
    <div>
      <Button
        type="button"
        variant="outline"
        className={
          link
            ? "gap-2"
            : "h-[40px] w-full gap-2 rounded-[8px] border-black/[0.15] bg-surface-elevated text-[14px] font-medium text-heading shadow-[0_1px_2px_rgba(15,15,15,0.05)] hover:bg-[var(--hover)] dark:border-white/[0.15]"
        }
        disabled={loading || availability.isPending || unavailable}
        onClick={() => {
          if (availability.isError) void availability.refetch();
          else void start();
        }}
      >
        <GoogleGlyph />
        {t(loading || availability.isPending
          ? "common.loading"
          : availability.isError ? "google.retryAvailability" : link ? "google.link" : "google.continue")}
      </Button>
      {description && <p role="status" className="mt-2 text-[11.5px] leading-relaxed text-muted">{description}</p>}
    </div>
  );
}
