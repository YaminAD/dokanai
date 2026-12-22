import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Download, MapPin, Package, Phone, ShoppingBag, StickyNote } from "lucide-react";
import { OrderStatusSelect } from "@/components/order-status-select";
import { getMyStore, getStoreOrders } from "@/lib/data";
import { getDictionary } from "@/lib/dictionary";
import { getLocale } from "@/lib/i18n";
import { cn, formatDate, formatNumber, formatTaka, shortOrderId, truncate } from "@/lib/utils";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage() {
  const store = await getMyStore();
  if (!store) redirect("/onboarding");

  const locale = await getLocale();
  const t = getDictionary(locale);
  const orders = await getStoreOrders(store.id);

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">{t.orders.eyebrow}</p>
          <h1 className="mt-1.5 text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">
            {t.orders.title}
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink/60">{t.orders.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/dashboard/orders/export"
            download
            className="btn btn-soft min-h-11 shrink-0 px-3.5 text-sm"
          >
            <Download className="size-4" aria-hidden="true" />
            {t.orders.exportCsv}
          </a>
        </div>
      </header>

      {orders.length === 0 ? (
        <section className="card flex flex-col items-center px-5 py-12 text-center sm:py-16">
          <span className="grid size-16 place-items-center rounded-3xl bg-clay-50 text-clay-600">
            <ShoppingBag className="size-8" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-extrabold tracking-tight">{t.orders.emptyTitle}</h2>
          <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-ink/60">{t.orders.emptyBody}</p>
          <Link
            href={`/s/${store.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary mt-6"
          >
            {t.orders.emptyCta}
          </Link>
          <p className="mt-3 text-xs text-ink/45" dir="ltr">
            /s/{store.slug}
          </p>
        </section>
      ) : (
        <>
          {/* Mobile cards */}
          <div className="space-y-3 lg:hidden">
            {orders.map((order) => {
              const product = order.product;
              const title = product
                ? locale === "bn"
                  ? product.title_bn
                  : product.title_en
                : t.orders.productRemoved;
              const image = product?.images?.[0];
              const total = product ? product.price * order.quantity : null;
              return (
                <article key={order.id} className="card p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-extrabold text-ink">{shortOrderId(order.id)}</span>
                    <span className="text-xs font-semibold text-ink/45">
                      {formatDate(order.created_at, locale, true)}
                    </span>
                  </div>

                  <div className="mt-3 flex items-start gap-3">
                    <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-cream-100 text-ink/30">
                      {image ? (
                        <img src={image} alt="" className="size-full object-cover" />
                      ) : (
                        <Package className="size-6" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-extrabold leading-snug text-ink">{title}</p>
                      <p className="mt-1 text-sm font-medium text-ink/55">
                        {formatNumber(order.quantity, locale)} ×{" "}
                        {product ? formatTaka(product.price, locale) : t.common.dash}
                      </p>
                      <p className="mt-1.5 text-base font-extrabold text-ink">
                        {total === null ? t.common.dash : formatTaka(total, locale)}
                      </p>
                    </div>
                  </div>

                  <dl className="mt-4 space-y-2 rounded-2xl bg-cream-50 p-3.5 text-sm">
                    <div className="flex items-start gap-2.5">
                      <dt className="sr-only">{t.orders.tableCustomer}</dt>
                      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg bg-white text-ink/45">
                        <Phone className="size-3.5" aria-hidden="true" />
                      </span>
                      <dd className="min-w-0">
                        <p className="font-extrabold text-ink">{order.customer_name}</p>
                        <a
                          href={`tel:${order.customer_phone}`}
                          className="mt-0.5 inline-block font-semibold text-clay-700 underline-offset-2 hover:underline"
                          dir="ltr"
                        >
                          {order.customer_phone}
                        </a>
                      </dd>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <dt className="sr-only">{t.orders.addressLabel}</dt>
                      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg bg-white text-ink/45">
                        <MapPin className="size-3.5" aria-hidden="true" />
                      </span>
                      <dd className="min-w-0 leading-relaxed text-ink/70">{order.address}</dd>
                    </div>
                    {order.notes && (
                      <div className="flex items-start gap-2.5">
                        <dt className="sr-only">{t.orders.notesLabel}</dt>
                        <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg bg-white text-ink/45">
                          <StickyNote className="size-3.5" aria-hidden="true" />
                        </span>
                        <dd className="min-w-0 leading-relaxed text-ink/60">{order.notes}</dd>
                      </div>
                    )}
                  </dl>

                  <div className="mt-4">
                    <OrderStatusSelect orderId={order.id} initialStatus={order.status} locale={locale} className="w-full" />
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop table */}
          <section className="card hidden overflow-hidden lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] border-collapse text-left">
                <thead>
                  <tr className="bg-cream-100/70 text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                    <th scope="col" className="px-5 py-4">{t.orders.tableOrder}</th>
                    <th scope="col" className="px-4 py-4">{t.orders.tableCustomer}</th>
                    <th scope="col" className="px-4 py-4">{t.orders.tableProduct}</th>
                    <th scope="col" className="px-4 py-4 text-right">{t.orders.tableTotal}</th>
                    <th scope="col" className="px-5 py-4">{t.orders.tableStatus}</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const product = order.product;
                    const title = product
                      ? locale === "bn"
                        ? product.title_bn
                        : product.title_en
                      : t.orders.productRemoved;
                    const image = product?.images?.[0];
                    const total = product ? product.price * order.quantity : null;
                    return (
                      <tr key={order.id} className="border-t border-ink/5 align-top">
                        <td className="px-5 py-4">
                          <p className="text-sm font-extrabold text-ink">{shortOrderId(order.id)}</p>
                          <p className="mt-1 whitespace-nowrap text-xs font-semibold text-ink/45">
                            {formatDate(order.created_at, locale, true)}
                          </p>
                        </td>
                        <td className="max-w-[230px] px-4 py-4">
                          <p className="text-sm font-extrabold text-ink">{order.customer_name}</p>
                          <a
                            href={`tel:${order.customer_phone}`}
                            className="mt-0.5 inline-block text-sm font-semibold text-clay-700 underline-offset-2 hover:underline"
                            dir="ltr"
                          >
                            {order.customer_phone}
                          </a>
                          <p className="mt-1.5 text-[13px] leading-relaxed text-ink/60">{order.address}</p>
                          {order.notes && (
                            <p className="mt-1.5 flex items-start gap-1.5 text-[13px] leading-relaxed text-ink/50">
                              <StickyNote className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                              <span>{truncate(order.notes, 120)}</span>
                            </p>
                          )}
                        </td>
                        <td className="max-w-[250px] px-4 py-4">
                          <div className="flex items-start gap-3">
                            <div className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-cream-100 text-ink/30">
                              {image ? (
                                <img src={image} alt="" className="size-full object-cover" />
                              ) : (
                                <Package className="size-5" aria-hidden="true" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-extrabold leading-snug text-ink">{title}</p>
                              <p className="mt-1 text-xs font-semibold text-ink/50">
                                {formatNumber(order.quantity, locale)} ×{" "}
                                {product ? formatTaka(product.price, locale) : t.common.dash}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-right">
                          <p className="text-sm font-extrabold tabular-nums text-ink">
                            {total === null ? t.common.dash : formatTaka(total, locale)}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <OrderStatusSelect
                            orderId={order.id}
                            initialStatus={order.status}
                            locale={locale}
                            className={cn("w-[150px]")}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="border-t border-ink/5 bg-cream-50/60 px-5 py-3 text-xs text-ink/45">
              {t.orders.totalNote}
            </p>
          </section>
        </>
      )}
    </div>
  );
}
