import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { APP_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";

export function BrandLogo({
  compact = false,
  href = "/app",
  className,
}: {
  compact?: boolean;
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex h-8 min-w-0 items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        compact ? "justify-center" : "gap-2",
        className,
      )}
      aria-label={APP_NAME}
    >
      <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-[7px] transition-transform duration-150 group-hover:scale-[1.03]">
        <BrandMark />
      </span>
      {!compact ? (
        <span className="truncate text-[14px] font-semibold tracking-[-0.015em] text-heading">
          {APP_NAME}
        </span>
      ) : null}
    </Link>
  );
}
