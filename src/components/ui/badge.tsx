import { cn } from "@/lib/utils";

export function Badge({
  className,
  children,
  tone = "default",
}: {
  className?: string;
  children: React.ReactNode;
  tone?: "default" | "success" | "warn" | "danger" | "info";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded px-2 py-0.5 text-[11px] font-medium leading-4",
        tone === "default" &&
          "bg-[#f1f1ef] text-[#37352f] dark:bg-[#2f2f2f] dark:text-[#d4d4d2]",
        tone === "success" &&
          "bg-[#dbeddb] text-[#1e4620] dark:bg-[#1c3829] dark:text-[#a3e0b8]",
        tone === "warn" &&
          "bg-[#fdecc8] text-[#5c3b00] dark:bg-[#402c1b] dark:text-[#f5d08a]",
        tone === "danger" &&
          "bg-[#ffe2dd] text-[#6e211d] dark:bg-[#522726] dark:text-[#ffa8a1]",
        tone === "info" && "accent-soft",
        className,
      )}
    >
      {children}
    </span>
  );
}
