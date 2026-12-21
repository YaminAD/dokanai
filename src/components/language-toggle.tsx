"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Globe, Loader2 } from "lucide-react";
import { getDictionary } from "@/lib/dictionary";
import { writeLocaleCookie } from "@/lib/locale-client";
import type { Locale } from "@/lib/locale";
import { cn } from "@/lib/utils";

const OPTIONS: Array<{ value: Locale; label: string }> = [
  { value: "en", label: "EN" },
  { value: "bn", label: "বাংলা" },
];

export function LanguageToggle({
  locale,
  tone = "light",
  compact = false,
  className,
}: {
  locale: Locale;
  tone?: "light" | "dark";
  compact?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const t = getDictionary(locale);

  function changeLocale(next: Locale) {
    if (next === locale || pending) return;
    writeLocaleCookie(next);
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <div
      role="group"
      aria-label={t.language.label}
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border p-1",
        tone === "dark"
          ? "border-white/15 bg-white/10"
          : "border-ink/10 bg-white/85 shadow-[0_6px_16px_-12px_rgba(42,28,21,0.5)]",
        className,
      )}
    >
      {!compact && (
        <Globe
          className={cn("ml-1.5 mr-0.5 size-4", tone === "dark" ? "text-cream-50/70" : "text-ink/45")}
          aria-hidden="true"
        />
      )}
      {OPTIONS.map((option) => {
        const active = locale === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => changeLocale(option.value)}
            aria-pressed={active}
            className={cn(
              "inline-flex min-h-9 items-center justify-center rounded-full px-2.5 text-sm font-extrabold transition sm:min-h-10 sm:px-3",
              active
                ? tone === "dark"
                  ? "bg-cream-50 text-ink"
                  : "bg-ink text-cream-50"
                : tone === "dark"
                  ? "text-cream-50/70 hover:text-cream-50"
                  : "text-ink/50 hover:text-ink",
            )}
          >
            {option.label}
          </button>
        );
      })}
      {pending && (
        <Loader2
          className={cn(
            "mr-1.5 size-4 animate-spin",
            tone === "dark" ? "text-cream-50/75" : "text-ink/50",
          )}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
