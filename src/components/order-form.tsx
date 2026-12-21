"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  PackageOpen,
  PackageX,
  ShieldCheck,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { createOrderAction } from "@/lib/actions/orders";
import { getCategoryLabel } from "@/lib/catalog";
import { getDictionary, formatMessage } from "@/lib/dictionary";
import type { Locale } from "@/lib/locale";
import type { OrderActionState, Product, Store } from "@/lib/types";
import { cn, formatTaka, initials, shortOrderId } from "@/lib/utils";

const INITIAL_STATE: OrderActionState = { status: "idle" };

type OrderFieldKey = "customerName" | "customerPhone" | "quantity" | "address" | "notes";

export function OrderForm({
  locale,
  product,
  store,
}: {
  locale: Locale;
  product: Product;
  store: Store;
}) {
  const t = getDictionary(locale).orderForm;
  const [state, formAction, isPending] = useActionState(createOrderAction, INITIAL_STATE);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  const title = locale === "bn" ? product.title_bn : product.title_en;
  const altTitle = locale === "bn" ? product.title_en : product.title_bn;
  const image = product.images[0];
  const parsedQuantity = Math.min(20, Math.max(1, Number.parseInt(quantity, 10) || 1));
  const total = product.price * parsedQuantity;

  const fieldErrors = state.status === "error" ? (state.fieldErrors ?? {}) : {};

  function serverError(key: string): string | null {
    if (!fieldErrors[key]?.length) return null;
    if (key === "customerName") return t.errors.name;
    if (key === "customerPhone") return t.errors.phone;
    if (key === "quantity") return t.errors.quantity;
    if (key === "address") return t.errors.address;
    if (key === "notes") return t.errors.notes;
    return null;
  }

  function changeQuantity(next: number) {
    setQuantity(String(Math.max(1, Math.min(20, next))));
  }

  // Defensive fallback if the product was removed between page load and submit.
  if (state.status === "error" && state.error === "unavailable") {
    return (
      <section className="card mx-auto flex max-w-xl flex-col items-center px-5 py-10 text-center sm:py-12">
        <span className="grid size-16 place-items-center rounded-3xl bg-clay-50 text-clay-600">
          <PackageX className="size-8" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-xl font-extrabold tracking-tight sm:text-2xl">{t.unavailableTitle}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-ink/60">{t.unavailableBody}</p>
        <Link href={`/s/${store.slug}`} className="btn btn-primary mt-6">
          {t.back}
        </Link>
      </section>
    );
  }

  if (state.status === "success") {
    return (
      <section className="card mx-auto max-w-xl p-6 text-center sm:p-8">
        <span className="mx-auto grid size-20 place-items-center rounded-full bg-leaf-100 text-leaf-700">
          <CheckCircle2 className="size-10" strokeWidth={2.2} aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-2xl font-extrabold tracking-tight sm:text-3xl">{t.successTitle}</h2>
        <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-ink/65">{t.successBody}</p>
        <p className="mt-4 inline-flex items-center rounded-full border border-ink/10 bg-cream-50 px-4 py-2 text-sm font-extrabold text-ink">
          {formatMessage(t.successOrderId, { id: shortOrderId(state.orderId) })}
        </p>

        <div className="mt-6 rounded-2xl border border-leaf-200 bg-leaf-50 p-4 text-left">
          <a
            href={state.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp min-h-13 w-full"
          >
            <WhatsAppIcon className="size-5" />
            {t.successWhatsApp}
          </a>
          <p className="mt-2.5 text-center text-xs leading-relaxed text-leaf-700/80">
            {t.successWhatsAppHint}
          </p>
        </div>

        <Link href={`/s/${store.slug}`} className="btn btn-outline mt-5 w-full">
          {t.successBack}
        </Link>
      </section>
    );
  }

  const hasVisibleFieldError = (
    ["customerName", "customerPhone", "quantity", "address", "notes"] as OrderFieldKey[]
  ).some((key) => Boolean(fieldErrors[key]?.length));
  const showBanner = state.status === "error" && !hasVisibleFieldError;

  return (
    <form action={formAction} noValidate className="grid gap-5 lg:grid-cols-[0.92fr_1.08fr] lg:items-start">
      <input type="hidden" name="productId" value={product.id} />

      {/* Product + quantity summary */}
      <aside className="card overflow-hidden lg:sticky lg:top-6">
        <div className="relative aspect-[4/3] overflow-hidden bg-cream-100">
          {image ? (
            <img src={image} alt={title} className="size-full object-cover" />
          ) : (
            <div className="grid size-full place-items-center text-ink/25">
              <PackageOpen className="size-12" aria-hidden="true" />
            </div>
          )}
          <span className="absolute left-3.5 top-3.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wide text-ink/65 shadow-sm backdrop-blur">
            {getCategoryLabel(product.category, locale)}
          </span>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-xl bg-clay-500 text-[11px] font-extrabold text-white">
              {store.logo_url ? (
                <img src={store.logo_url} alt="" className="size-full object-cover" />
              ) : (
                <span aria-hidden="true">{initials(store.name)}</span>
              )}
            </span>
            <span className="truncate text-sm font-extrabold text-ink/65">{store.name}</span>
          </div>

          <h2
            className="mt-3 text-xl font-extrabold leading-snug tracking-tight text-ink sm:text-2xl"
            lang={locale === "bn" ? "bn" : "en"}
          >
            {title}
          </h2>
          <p className="mt-1 text-sm font-medium text-ink/45" lang={locale === "bn" ? "en" : "bn"}>
            {altTitle}
          </p>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-ink/10 pt-4">
            <span className="text-sm font-semibold text-ink/55">{t.unitPrice}</span>
            <span className="text-base font-extrabold text-ink">{formatTaka(product.price, locale)}</span>
          </div>

          <div className="mt-4 flex flex-col gap-2.5 rounded-2xl bg-cream-50 p-4">
            <label htmlFor="order-quantity" className="text-sm font-bold text-ink">
              {t.quantity}
            </label>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => changeQuantity(parsedQuantity - 1)}
                disabled={parsedQuantity <= 1}
                aria-label={t.decrease}
                className="grid size-12 shrink-0 place-items-center rounded-2xl border border-ink/15 bg-white text-ink transition hover:bg-cream-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="size-5 -rotate-90" strokeWidth={2.6} aria-hidden="true" />
              </button>
              <input
                id="order-quantity"
                name="quantity"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={quantity}
                onChange={(event) => {
                  setQuantity(event.target.value.replace(/\D/g, "").slice(0, 2));
                }}
                onBlur={() => {
                  setQuantity(String(parsedQuantity));
                }}
                className={cn(
                  "field-input min-h-12 min-w-0 flex-1 text-center text-lg font-extrabold tabular-nums",
                  fieldErrors.quantity && "field-input-error",
                )}
                aria-label={t.quantity}
                aria-invalid={Boolean(fieldErrors.quantity)}
              />
              <button
                type="button"
                onClick={() => changeQuantity(parsedQuantity + 1)}
                disabled={parsedQuantity >= 20}
                aria-label={t.increase}
                className="grid size-12 shrink-0 place-items-center rounded-2xl border border-ink/15 bg-white text-ink transition hover:bg-cream-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="size-5 rotate-90" strokeWidth={2.6} aria-hidden="true" />
              </button>
            </div>
            {fieldErrors.quantity && (
              <p className="field-error" role="alert">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {t.errors.quantity}
              </p>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="text-base font-extrabold text-ink">{t.total}</span>
            <span className="text-2xl font-extrabold tracking-tight text-ink">{formatTaka(total, locale)}</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-ink/50">{t.deliveryNote}</p>
        </div>
      </aside>

      {/* Customer details */}
      <section className="card p-5 sm:p-6">
        {showBanner && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold leading-relaxed text-red-800"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{t.errors.generic}</span>
          </div>
        )}

        <div className="space-y-5">
          <div>
            <label htmlFor="order-name" className="field-label">
              {t.nameLabel}
            </label>
            <input
              id="order-name"
              name="customerName"
              type="text"
              autoComplete="name"
              required
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder={t.namePlaceholder}
              className={cn("field-input", fieldErrors.customerName && "field-input-error")}
              aria-invalid={Boolean(fieldErrors.customerName)}
            />
            {serverError("customerName") && (
              <p className="field-error" role="alert">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {serverError("customerName")}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="order-phone" className="field-label">
              {t.phoneLabel}
            </label>
            <input
              id="order-phone"
              name="customerPhone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              value={customerPhone}
              onChange={(event) => setCustomerPhone(event.target.value)}
              placeholder={t.phonePlaceholder}
              className={cn("field-input", fieldErrors.customerPhone && "field-input-error")}
              aria-invalid={Boolean(fieldErrors.customerPhone)}
              aria-describedby="order-phone-hint"
              dir="ltr"
            />
            {serverError("customerPhone") ? (
              <p className="field-error" role="alert">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {serverError("customerPhone")}
              </p>
            ) : (
              <p id="order-phone-hint" className="field-hint">
                {t.phoneHint}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="order-address" className="field-label">
              {t.addressLabel}
            </label>
            <textarea
              id="order-address"
              name="address"
              autoComplete="street-address"
              required
              rows={3}
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder={t.addressPlaceholder}
              className={cn("field-input min-h-24 resize-y py-3 leading-relaxed", fieldErrors.address && "field-input-error")}
              aria-invalid={Boolean(fieldErrors.address)}
            />
            {serverError("address") && (
              <p className="field-error" role="alert">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {serverError("address")}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="order-notes" className="field-label">
              {t.notesLabel} <span className="font-medium text-ink/45">{t.optional}</span>
            </label>
            <textarea
              id="order-notes"
              name="notes"
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder={t.notesPlaceholder}
              className={cn("field-input min-h-20 resize-y py-3 leading-relaxed", fieldErrors.notes && "field-input-error")}
              aria-invalid={Boolean(fieldErrors.notes)}
            />
            {serverError("notes") && (
              <p className="field-error" role="alert">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {serverError("notes")}
              </p>
            )}
          </div>
        </div>

        <button type="submit" disabled={isPending} className="btn btn-primary mt-6 min-h-14 w-full text-base sm:text-lg">
          {isPending ? (
            <>
              <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
              {t.submitting}
            </>
          ) : (
            t.submit
          )}
        </button>

        <p className="mt-3 flex items-start justify-center gap-1.5 text-center text-xs leading-relaxed text-ink/50">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-leaf-600" aria-hidden="true" />
          {t.privacy}
        </p>
      </section>
    </form>
  );
}
