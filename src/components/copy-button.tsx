"use client";

import { useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export function CopyButton({
  url,
  copyLabel,
  copiedLabel,
  failedLabel,
  className,
}: {
  url: string;
  copyLabel: string;
  copiedLabel: string;
  failedLabel: string;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function handleCopy() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(url);
      setState("copied");
    } catch {
      setState("failed");
    }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2400);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={cn("btn btn-outline min-h-12", className)}
      aria-live="polite"
    >
      {state === "copied" ? (
        <Check className="size-5 text-leaf-600" aria-hidden="true" />
      ) : (
        <Copy className="size-5" aria-hidden="true" />
      )}
      <span>{state === "copied" ? copiedLabel : state === "failed" ? failedLabel : copyLabel}</span>
    </button>
  );
}
