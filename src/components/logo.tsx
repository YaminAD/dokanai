import Link from "next/link";
import { Store } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({
  href = "/",
  tone = "light",
  className,
}: {
  href?: string;
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-label="DokanAI"
      className={cn("inline-flex shrink-0 items-center gap-2", className)}
    >
      <span className="grid size-9 place-items-center rounded-2xl bg-clay-500 text-white shadow-[0_10px_22px_-12px_rgba(185,68,34,0.95)] sm:size-10">
        <Store className="size-5" strokeWidth={2.4} aria-hidden="true" />
      </span>
      <span
        className={cn(
          "hidden text-lg font-extrabold tracking-tight min-[350px]:inline sm:text-xl",
          tone === "dark" ? "text-cream-50" : "text-ink",
        )}
      >
        Dokan<span className={tone === "dark" ? "text-honey-300" : "text-clay-500"}>AI</span>
      </span>
    </Link>
  );
}
