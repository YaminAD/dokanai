import { getDictionary } from "@/lib/dictionary";
import type { Locale } from "@/lib/locale";
import type { OrderStatus, ProductStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const ORDER_STYLES: Record<OrderStatus, string> = {
  new: "border-honey-300/70 bg-honey-100 text-[#7a4a08]",
  confirmed: "border-leaf-300/70 bg-leaf-100 text-leaf-700",
  delivered: "border-ink bg-ink text-cream-50",
};

export function OrderStatusBadge({
  status,
  locale,
  className,
}: {
  status: OrderStatus;
  locale: Locale;
  className?: string;
}) {
  const t = getDictionary(locale).orders;
  const label = status === "new" ? t.statusNew : status === "confirmed" ? t.statusConfirmed : t.statusDelivered;
  return (
    <span className={cn("badge", ORDER_STYLES[status], className)}>
      <span
        className={cn(
          "size-1.5 rounded-full",
          status === "new" ? "bg-honey-500" : status === "confirmed" ? "bg-leaf-500" : "bg-cream-50/80",
        )}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}

export function ProductStatusBadge({
  status,
  locale,
  className,
}: {
  status: ProductStatus;
  locale: Locale;
  className?: string;
}) {
  const t = getDictionary(locale).products;
  const active = status === "active";
  return (
    <span
      className={cn(
        "badge",
        active
          ? "border-leaf-300/70 bg-leaf-100 text-leaf-700"
          : "border-ink/10 bg-cream-100 text-ink/60",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", active ? "bg-leaf-500" : "bg-ink/35")} aria-hidden="true" />
      {active ? t.statusActive : t.statusDraft}
    </span>
  );
}
