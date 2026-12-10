"use client";

import { cn } from "@/lib/utils";

/** Notion-inspired crisp isometric page-cube emblem for TriNguồn. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-full w-full", className)}
      aria-hidden
    >
      <rect
        x="4"
        y="4"
        width="56"
        height="56"
        rx="13"
        className="fill-white dark:fill-[#252525]"
      />
      <rect
        x="5.5"
        y="5.5"
        width="53"
        height="53"
        rx="11.5"
        stroke="currentColor"
        strokeOpacity="0.16"
        strokeWidth="2.5"
      />
      {/* Isometric page / book cube */}
      <path
        d="M17 20.5L31 14L47 21V43.5L33 50L17 43V20.5Z"
        className="fill-white stroke-[#191919] dark:fill-[#1f1f1f] dark:stroke-[#f3f3f1]"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M17 20.5L33 27.5L47 21"
        className="stroke-[#191919] dark:stroke-[#f3f3f1]"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M33 27.5V50"
        className="stroke-[#191919] dark:stroke-[#f3f3f1]"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Crisp knowledge lines inside the front face */}
      <path
        d="M22.5 31.5L28 34M22.5 37.5L28 40"
        stroke="var(--theme-primary)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Subtle accent sparkle dot */}
      <circle cx="40.5" cy="34.5" r="3" fill="var(--theme-secondary)" />
    </svg>
  );
}
