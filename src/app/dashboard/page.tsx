import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  ExternalLink,
  Package,
  Plus,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { buildDashboardStats, getMyStore, getStoreOrders, getStoreProducts } from "@/lib/data";
import { getDictionary, formatMessage } from "@/lib/dictionary";
import { getLocale } from "@/lib/i18n";
import {
  catalogUrl,
  cn,
  formatDate,
  formatNumber,
  formatTaka,
  formatWeekday,
  shortOrderId,
} from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const store = await getMyStore();
  if (!store) redirect("/onboarding");

  const locale = await getLocale();
  const t = getDictionary(locale);
  const [products, orders] = await Promise.all([
    getStoreProducts(store.id),
    getStoreOrders(store.id),
  ]);
  const stats = buildDashboardStats(products, orders);
  const recentOrders = orders.slice(0, 5);
  const maxDaily = Math.max(1, ...stats.daily.map((day) => day.count));
  const absoluteCatalogUrl = catalogUrl(store.slug);
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `${locale === "bn" ? "আমার দোকান ঘুরে দেখুন" : "Visit my shop"}: ${absoluteCatalogUrl}`,
  )}`;

  const statCards = [
    {
      label: t.dashboard.statProducts,
      value: stats.totalProducts,
      hint: formatMessage(t.dashboard.statProductsHint, { active: formatNumber(stats.activeProducts, locale) }),
      icon: Package,
      iconClass: "bg-honey-100 text-[#8a5a12]",
    },
    {
      label: t.dashboard.statNew,
      value: stats.newOrders,
      hint: t.dashboard.statNewHint,
      icon: BellRing,
      iconClass: "bg-clay-100 text-clay-700",
    },
    {
      label: t.dashboard.statConfirmed,
      value: stats.confirmedOrders,
      hint: t.dashboard.statConfirmedHint,
      icon: CheckCircle2,
      iconClass: "bg-leaf-100 text-leaf-700",
    },
    {
      label: t.dashboard.statDelivered,
      value: stats.deliveredOrders,
      hint: t.dashboard.statDeliveredHint,
      icon: Truck,
      iconClass: "bg-ink text-cream-50",
    },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      <header>
        <p className="eyebrow">{t.dashboard.eyebrow}</p>
        <h1 className="mt-1.5 text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">
          {t.dashboard.title}
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink/60">{t.dashboard.subtitle}</p>
      </header>

      {stats.totalProducts === 0 && (
        <section className="relative overflow-hidden rounded-3xl border border-clay-200/70 bg-gradient-to-br from-clay-50 via-cream-50 to-honey-100 p-5 sm:p-6">
          <div
            className="pointer-events-none absolute -right-8 -top-10 size-40 rounded-full bg-honey-200/50 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-clay-500 text-white shadow-[0_12px_24px_-12px_rgba(185,68,34,0.95)]">
                <Sparkles className="size-6" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">{t.dashboard.firstTitle}</h2>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-ink/65">{t.dashboard.firstBody}</p>
              </div>
            </div>
            <Link href="/dashboard/products/new" className="btn btn-primary shrink-0">
              <Plus className="size-5" strokeWidth={2.6} aria-hidden="true" />
              {t.dashboard.firstCta}
            </Link>
          </div>
        </section>
      )}

      {/* Shop link */}
      <section className="relative overflow-hidden rounded-3xl bg-leaf-800 p-5 text-cream-50 shadow-warm sm:p-6">
        <div
          className="pointer-events-none absolute -right-16 -top-24 size-64 rounded-full bg-leaf-600/70 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-1/3 size-56 rounded-full bg-honey-400/15 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-honey-200">
              <ShoppingBag className="size-4" aria-hidden="true" />
              {t.dashboard.shareLabel}
            </p>
            <div className="mt-3 inline-flex max-w-full items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5">
              <span className="truncate text-sm font-bold sm:text-base" dir="ltr">
                {absoluteCatalogUrl.replace(/^https?:\/\//, "")}
              </span>
              <ExternalLink className="size-3.5 shrink-0 text-cream-50/60" aria-hidden="true" />
            </div>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-cream-50/70">{t.dashboard.shareHint}</p>
          </div>

          <div className="flex flex-wrap gap-2.5 xl:max-w-md xl:justify-end">
            <CopyButton
              url={absoluteCatalogUrl}
              copyLabel={t.dashboard.copy}
              copiedLabel={t.dashboard.copied}
              failedLabel={t.dashboard.copyFailed}
            />
            <Link
              href={`/s/${store.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn border border-white/20 bg-white/10 text-cream-50 hover:bg-white/15"
            >
              <ExternalLink className="size-5" aria-hidden="true" />
              {t.dashboard.viewCatalog}
            </Link>
            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn border border-white/20 bg-white/10 text-cream-50 hover:bg-white/15 focus-visible:ring-cream-50/30"
            >
              <WhatsAppIcon className="size-5" />
              {t.dashboard.shareWhatsApp}
            </a>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-label={t.dashboard.eyebrow}>
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.label} className="card p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[13px] font-bold leading-tight text-ink/55 sm:text-sm">{card.label}</p>
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", card.iconClass)}>
                  <Icon className="size-[18px]" strokeWidth={2.3} aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                {formatNumber(card.value, locale)}
              </p>
              <p className="mt-1 text-xs leading-snug text-ink/45">{card.hint}</p>
            </article>
          );
        })}
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.02fr_0.98fr]">
        {/* Daily orders chart */}
        <section className="card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">{t.dashboard.chartTitle}</h2>
              <p className="mt-1 text-sm font-medium text-ink/50">
                {formatMessage(t.dashboard.chartHint, { today: formatNumber(stats.todayOrders, locale) })}
              </p>
            </div>
          </div>

          <div className="mt-6 flex h-44 items-stretch gap-1.5 sm:gap-2.5">
            {stats.daily.map((day) => {
              const weekday = formatWeekday(day.key, locale);
              const heightPercent = day.count > 0 ? Math.max(10, Math.round((day.count / maxDaily) * 100)) : 0;
              return (
                <div
                  key={day.key}
                  role="img"
                  aria-label={formatMessage(t.dashboard.chartBarLabel, {
                    day: weekday,
                    count: formatNumber(day.count, locale),
                  })}
                  className="flex min-w-0 flex-1 flex-col items-center"
                >
                  <span
                    className={cn(
                      "mb-1.5 text-xs font-extrabold tabular-nums",
                      day.isToday ? "text-leaf-700" : "text-ink/50",
                    )}
                    aria-hidden="true"
                  >
                    {formatNumber(day.count, locale)}
                  </span>
                  <div className="flex w-full flex-1 items-end justify-center" aria-hidden="true">
                    {day.count > 0 ? (
                      <div
                        className={cn(
                          "w-full max-w-9 rounded-t-xl transition-[height] duration-500",
                          day.isToday
                            ? "bg-gradient-to-t from-leaf-700 to-leaf-500"
                            : "bg-gradient-to-t from-clay-600 to-clay-400",
                        )}
                        style={{ height: `${heightPercent}%` }}
                      />
                    ) : (
                      <div className="h-1.5 w-full max-w-9 rounded-full bg-cream-200" />
                    )}
                  </div>
                  <span
                    className={cn(
                      "mt-2 rounded-full px-2 py-1 text-[11px] font-bold leading-none",
                      day.isToday ? "bg-leaf-100 text-leaf-700" : "text-ink/45",
                    )}
                    aria-hidden="true"
                  >
                    {weekday}
                  </span>
                </div>
              );
            })}
          </div>

          {orders.length === 0 && (
            <p className="mt-4 rounded-2xl bg-cream-100/80 px-4 py-3 text-sm leading-relaxed text-ink/60">
              {t.dashboard.chartEmpty}
            </p>
          )}
        </section>

        {/* Recent orders */}
        <section className="card p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">{t.dashboard.recentTitle}</h2>
              <p className="mt-1 text-sm font-medium text-ink/50">{t.dashboard.recentHint}</p>
            </div>
            {orders.length > 0 && (
              <Link
                href="/dashboard/orders"
                className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-xl px-2 text-sm font-extrabold text-clay-600 transition hover:bg-clay-50"
              >
                {t.dashboard.viewAllOrders}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            )}
          </div>

          {recentOrders.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-ink/15 bg-cream-50/70 px-4 py-7 text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-cream-100 text-ink/40">
                <ShoppingBag className="size-6" aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-base font-extrabold">{t.dashboard.noOrdersTitle}</h3>
              <p className="mx-auto mt-1.5 max-w-xs text-sm leading-relaxed text-ink/55">
                {t.dashboard.noOrdersBody}
              </p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-ink/5">
              {recentOrders.map((order) => {
                const product = order.product;
                const title = product
                  ? locale === "bn"
                    ? product.title_bn
                    : product.title_en
                  : t.orders.productRemoved;
                const image = product?.images?.[0];
                return (
                  <li key={order.id} className="flex items-start gap-3 py-3.5 first:pt-1 last:pb-0">
                    <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-cream-100 text-ink/30">
                      {image ? (
                        <img src={image} alt="" className="size-full object-cover" />
                      ) : (
                        <Package className="size-5" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate text-sm font-extrabold text-ink">{order.customer_name}</p>
                        <p className="shrink-0 text-sm font-extrabold tabular-nums text-ink">
                          {product ? formatTaka(product.price * order.quantity, locale) : t.common.dash}
                        </p>
                      </div>
                      <p className="mt-0.5 truncate text-[13px] font-medium text-ink/55">
                        {title} × {formatNumber(order.quantity, locale)}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <OrderStatusBadge status={order.status} locale={locale} />
                        <span className="text-[11px] font-semibold text-ink/40">
                          {shortOrderId(order.id)} · {formatDate(order.created_at, locale)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
