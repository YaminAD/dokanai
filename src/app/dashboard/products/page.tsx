import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, Download, Package, Pencil, Plus, Sparkles } from "lucide-react";
import { DeleteProductButton } from "@/components/delete-product-button";
import { ProductStatusBadge } from "@/components/order-status-badge";
import { getCategoryLabel } from "@/lib/catalog";
import { getMyStore, getStoreProducts } from "@/lib/data";
import { getDictionary } from "@/lib/dictionary";
import { getLocale } from "@/lib/i18n";
import { formatNumber, formatTaka } from "@/lib/utils";

export const metadata: Metadata = { title: "Products" };

type ProductSearchParams = {
  created?: string;
  updated?: string;
  draft?: string;
  deleted?: string;
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<ProductSearchParams>;
}) {
  const store = await getMyStore();
  if (!store) redirect("/onboarding");

  const locale = await getLocale();
  const t = getDictionary(locale);
  const params = await searchParams;
  const products = await getStoreProducts(store.id);

  const toast = params.deleted
    ? t.products.toastDeleted
    : params.updated
      ? t.products.toastUpdated
      : params.created
        ? t.products.toastCreated
        : params.draft
          ? t.products.toastDraft
          : null;

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">{t.products.eyebrow}</p>
          <h1 className="mt-1.5 text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">
            {t.products.title}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink/60">
            {t.products.subtitle.replace("{count}", formatNumber(products.length, locale))}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/dashboard/products/export"
            download
            className="btn btn-soft min-h-11 shrink-0 px-3.5 text-sm"
          >
            <Download className="size-4" aria-hidden="true" />
            {t.products.exportCsv}
          </a>
          {products.length > 0 && (
            <Link href="/dashboard/products/new" className="btn btn-primary shrink-0">
              <Plus className="size-5" strokeWidth={2.6} aria-hidden="true" />
              {t.products.add}
            </Link>
          )}
        </div>
      </header>

      {toast && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-leaf-200 bg-leaf-50 px-4 py-3 text-sm font-semibold leading-relaxed text-leaf-700"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {products.length === 0 ? (
        <section className="card flex flex-col items-center px-5 py-12 text-center sm:py-16">
          <span className="relative grid size-18 place-items-center rounded-3xl bg-clay-50 text-clay-600">
            <Package className="size-9" aria-hidden="true" />
            <span className="absolute -right-1.5 -top-1.5 grid size-7 place-items-center rounded-full bg-honey-300 text-ink shadow-sm">
              <Sparkles className="size-4" aria-hidden="true" />
            </span>
          </span>
          <h2 className="mt-4 text-xl font-extrabold tracking-tight sm:text-2xl">{t.products.emptyTitle}</h2>
          <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-ink/60">{t.products.emptyBody}</p>
          <Link href="/dashboard/products/new" className="btn btn-primary mt-6 min-h-13 px-6 text-base">
            <Sparkles className="size-5" aria-hidden="true" />
            {t.products.emptyCta}
          </Link>
        </section>
      ) : (
        <>
          {/* Mobile cards */}
          <div className="space-y-3 lg:hidden">
            {products.map((product) => {
              const image = product.images[0];
              return (
                <article key={product.id} className="card p-4">
                  <div className="flex items-start gap-3.5">
                    <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-cream-100 text-ink/30">
                      {image ? (
                        <img src={image} alt="" className="size-full object-cover" />
                      ) : (
                        <Package className="size-7" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-extrabold leading-snug text-ink">{product.title_en}</p>
                      <p className="mt-0.5 text-sm font-medium leading-snug text-ink/50" lang="bn">
                        {product.title_bn}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                        <span className="text-base font-extrabold text-ink">{formatTaka(product.price, locale)}</span>
                        <span className="text-xs font-semibold text-ink/40">
                          {getCategoryLabel(product.category, locale)}
                        </span>
                      </div>
                      <div className="mt-2">
                        <ProductStatusBadge status={product.status} locale={locale} />
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Link
                      href={`/dashboard/products/${product.id}/edit`}
                      className="btn btn-soft min-h-11 px-3 text-sm"
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                      {t.products.edit}
                    </Link>
                    <DeleteProductButton
                      productId={product.id}
                      productTitle={product.title_en}
                      locale={locale}
                      className="min-h-11 w-full border border-ink/10 bg-white"
                    />
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop table */}
          <section className="card hidden overflow-hidden lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead>
                  <tr className="bg-cream-100/70 text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                    <th scope="col" className="px-5 py-4">{t.products.tableProduct}</th>
                    <th scope="col" className="px-4 py-4">{t.products.tablePrice}</th>
                    <th scope="col" className="px-4 py-4">{t.products.tableCategory}</th>
                    <th scope="col" className="px-4 py-4">{t.products.tableStatus}</th>
                    <th scope="col" className="px-5 py-4 text-right">{t.products.tableActions}</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => {
                    const image = product.images[0];
                    return (
                      <tr key={product.id} className="border-t border-ink/5 align-middle">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3.5">
                            <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-cream-100 text-ink/30">
                              {image ? (
                                <img src={image} alt="" className="size-full object-cover" />
                              ) : (
                                <Package className="size-6" aria-hidden="true" />
                              )}
                            </div>
                            <div className="min-w-0 max-w-[300px]">
                              <p className="truncate text-sm font-extrabold text-ink">{product.title_en}</p>
                              <p className="mt-0.5 truncate text-[13px] font-medium text-ink/50" lang="bn">
                                {product.title_bn}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-sm font-extrabold tabular-nums text-ink">
                          {formatTaka(product.price, locale)}
                        </td>
                        <td className="px-4 py-4 text-sm font-semibold text-ink/60">
                          {getCategoryLabel(product.category, locale)}
                        </td>
                        <td className="px-4 py-4">
                          <ProductStatusBadge status={product.status} locale={locale} />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              href={`/dashboard/products/${product.id}/edit`}
                              className="btn btn-soft min-h-11 px-3.5 text-sm"
                            >
                              <Pencil className="size-4" aria-hidden="true" />
                              {t.products.edit}
                            </Link>
                            <DeleteProductButton
                              productId={product.id}
                              productTitle={product.title_en}
                              locale={locale}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
