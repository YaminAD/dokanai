"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { updateOrderStatusAction } from "@/lib/actions/orders";
import { getDictionary } from "@/lib/dictionary";
import type { Locale } from "@/lib/locale";
import type { OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS: OrderStatus[] = ["new", "confirmed", "delivered"];

const STATUS_STYLES: Record<OrderStatus, string> = {
  new: "border-honey-300 bg-honey-100 text-[#7a4a08]",
  confirmed: "border-leaf-300 bg-leaf-100 text-leaf-700",
  delivered: "border-ink bg-ink text-cream-50",
};

export function OrderStatusSelect({
  orderId,
  initialStatus,
  locale,
  className,
}: {
  orderId: string;
  initialStatus: OrderStatus;
  locale: Locale;
  className?: string;
}) {
  const router = useRouter();
  const t = getDictionary(locale).orders;
  const [status, setStatus] = useState<OrderStatus>(initialStatus);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const savedStatus = useRef<OrderStatus>(initialStatus);

  function handleChange(next: OrderStatus) {
    if (next === status || pending) return;
    setError(null);
    setStatus(next);
    startTransition(async () => {
      try {
        const result = await updateOrderStatusAction({ orderId, status: next });
        if (!result.ok) {
          setStatus(savedStatus.current);
          setError(t.updateError);
          return;
        }
        savedStatus.current = next;
        router.refresh();
      } catch {
        setStatus(savedStatus.current);
        setError(t.updateError);
      }
    });
  }

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="relative">
        <label htmlFor={`order-status-${orderId}`} className="sr-only">
          {t.statusLabel}
        </label>
        <select
          id={`order-status-${orderId}`}
          value={status}
          onChange={(event) => handleChange(event.target.value as OrderStatus)}
          disabled={pending}
          className={cn(
            "min-h-11 w-full cursor-pointer rounded-xl border-2 px-3 py-2 pr-8 text-sm font-extrabold outline-none transition focus:ring-4 focus:ring-clay-500/20 disabled:cursor-wait disabled:opacity-70",
            STATUS_STYLES[status],
          )}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option} value={option} className="bg-white font-semibold text-ink">
              {option === "new" ? t.statusNew : option === "confirmed" ? t.statusConfirmed : t.statusDelivered}
            </option>
          ))}
        </select>
        {pending && (
          <Loader2
            className="pointer-events-none absolute right-8 top-1/2 size-4 -translate-y-1/2 animate-spin opacity-70"
            aria-hidden="true"
          />
        )}
      </div>
      {error && (
        <p role="alert" className="text-xs font-semibold leading-snug text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
