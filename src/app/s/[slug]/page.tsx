import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, PackageOpen } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { LanguageToggle } from "@/components/language-toggle";
import { Logo } from "@/components/logo";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { getCategoryLabel } from "@/lib/catalog";
import { getCatalogBySlug } from "@/lib/data";
import { getDictionary, formatMessage } from "@/lib/dictionary";
import { getLocale } from "@/lib/i18n";
import {
  bdPhoneDigits,
  buildCatalogOrderMessage,
  buildWhatsAppUrl,
  catalogUrl,
  formatNumber,
  formatTaka,
  initials,
  orderFormUrl,
} from "@/lib/utils";

type CatalogPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: CatalogPageProps): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await getCatalogBySlug(slug);
  if (!catalog) return { title: "Shop" };
  return {
    title: catalog.store.name,
    description: `Browse products from ${catalog.store.name} and order on WhatsApp.`,
  };
}

export default async function CatalogPage({ params }: CatalogPageProps) {
  const { slug } = await params;
  const locale = await getLocale();
  const t = getDictionary(locale);
  const catalog = await getCatalogBySlug(slug);
  if (!catalog) notFound();

  const { store, products } = catalog;
  const absoluteUrl = catalogUrl(store.slug);
  const waNumber = bdPhoneDigits(store.whatsapp_number) ?? store.whatsapp_number;
  const chatMessage =
    locale === "bn"
      ? `আসসালামু আলাইকুম! ${store.name} সম্পর্কে জানতে চাই।`
      : `Assalamu Alaikum! I have a question about ${store.name}.`;
  const chatUrl = buildWhatsAppUrl(waNumber, chatMessage);

  return (
    <div className="min-h-screen bg-cream-50">
      <div className="relative overflow-hidden bg-gradient-to-br from-honey-100 via-cream-100 to-clay-100">
        <div
          className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-white/45 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full bg-honey-200/60 blur-3xl"
          aria-hidden="true"
        />

        <div className="container-page relative">
          <div className="flex h-16 items-center justify-between gap-2">
            <Logo />
            <LanguageToggle locale={locale} compact />
          </div>

          <div className="mx-auto max-w-5xl pb-16 pt-5 sm:pb-20 sm:pt-8">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-5">
              <div className="grid size-18 shrink-0 place-items-center overflow-hidden rounded-3xl border-4 border-white bg-clay-500 text-2xl font-extrabold text-white shadow-card sm:size-22">
                {store.logo_url ? (
                  <img src={store.logo_url} alt={`${store.name} logo`} className="size-full object-cover" />
                ) : (
                  <span aria-hidden="true">{initials(store.name)}</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-clay-700">
                  {t.catalog.eyebrow}
                </p>
                <h1 className="mt-1 text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-5xl">
                  {store.name}
                </h1>
                <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink/65 sm:text-base">
                  {t.catalog.intro}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-6 sm:pl-0">
              <span className="inline-flex min-h-10 items-center rounded-full border border-white/70 bg-white/60 px-3.5 text-sm font-extrabold text-ink/70 backdrop-blur">
                {formatMessage(t.catalog.productCount, { count: formatNumber(products.length, locale) })}
              </span>
              <CopyButton
                url={absoluteUrl}
                copyLabel={t.catalog.share}
                copiedLabel={t.catalog.copied}
                failedLabel={t.catalog.copyFailed}
                className="min-h-11 border-white/70 bg-white/80 backdrop-blur"
              />
              <a
                href={chatUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp min-h-11 px-4 text-sm"
              >
                <WhatsAppIcon className="size-4" />
                {t.catalog.chatSeller}
              </a>
            </div>
          </div>
        </div>
      </div>

      <main className="container-page relative -mt-8 pb-14 sm:-mt-10 sm:pb-20">
        {products.length === 0 ? (
          <section className="card mx-auto flex max-w-xl flex-col items-center px-5 py-12 text-center sm:py-14">
            <span className="grid size-16 place-items-center rounded-3xl bg-clay-50 text-clay-600">
              <PackageOpen className="size-8" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-xl font-extrabold tracking-tight sm:text-2xl">{t.catalog.emptyTitle}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink/60">{t.catalog.emptyBody}</p>
            <a
              href={chatUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp mt-6 w-full sm:w-auto"
            >
              <WhatsAppIcon className="size-5" />
              {t.catalog.emptyCta}
            </a>
          </section>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product, index) => {
              const primaryTitle = locale === "bn" ? product.title_bn : product.title_en;
              const secondaryTitle = locale === "bn" ? product.title_en : product.title_bn;
              const image = product.images[0];
              const orderUrl = orderFormUrl(product.id);
              const message = buildCatalogOrderMessage({
                productTitle: primaryTitle,
                price: product.price,
                orderUrl,
                locale,
              });
              const whatsappUrl = buildWhatsAppUrl(waNumber, message);

              return (
                <article
                  key={product.id}
                  className="flex min-w-0 flex-col overflow-hidden rounded-[1.5rem] border border-ink/10 bg-white shadow-card sm:rounded-3xl"
                >
                  <div className="relative aspect-square overflow-hidden bg-cream-100">
                    {image ? (
                      <img
                        src={image}
                        alt={primaryTitle}
                        loading={index < 2 ? "eager" : "lazy"}
                        decoding="async"
                        className="size-full object-cover transition duration-500 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="grid size-full place-items-center text-ink/25">
                        <PackageOpen className="size-10" aria-hidden="true" />
                      </div>
                    )}
                    <span className="absolute left-2.5 top-2.5 max-w-[calc(100%-1.25rem)] truncate rounded-full bg-white/95 px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-ink/65 shadow-sm backdrop-blur sm:left-3 sm:top-3 sm:text-[11px]">
                      {getCategoryLabel(product.category, locale)}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-3 sm:p-4">
                    <h2
                      className="line-clamp-2 text-[15px] font-extrabold leading-snug tracking-tight text-ink sm:text-lg"
                      lang={locale === "bn" ? "bn" : "en"}
                    >
                      {primaryTitle}
                    </h2>
                    <p
                      className="mt-1 line-clamp-1 text-xs font-medium text-ink/45 sm:text-[13px]"
                      lang={locale === "bn" ? "en" : "bn"}
                    >
                      {secondaryTitle}
                    </p>

                    {product.tags.length > 0 && (
                      <div className="mt-2.5 hidden flex-wrap gap-1.5 sm:flex">
                        {product.tags.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="max-w-full truncate rounded-full bg-cream-50 px-2 py-1 text-[11px] font-semibold text-ink/50"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <p className="mt-3 text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                      {formatTaka(product.price, locale)}
                    </p>

                    <div className="mt-auto pt-3">
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-whatsapp min-h-12 w-full gap-1.5 px-2 py-2.5 text-[13px] leading-tight sm:gap-2 sm:px-4 sm:text-[15px]"
                      >
                        <WhatsAppIcon className="size-4 shrink-0 sm:size-5" />
                        <span>{t.catalog.orderWhatsApp}</span>
                      </a>
                      <Link
                        href={`/order/${product.id}`}
                        className="mt-1.5 inline-flex min-h-10 w-full items-center justify-center gap-1 rounded-xl px-2 py-2 text-center text-[11px] font-extrabold leading-tight text-clay-700 underline-offset-4 transition hover:bg-clay-50 hover:underline sm:text-xs"
                      >
                        {t.catalog.orderForm}
                        <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="mt-10 rounded-3xl border border-ink/10 bg-white/70 px-5 py-6 text-center sm:mt-14 sm:px-8">
          <p className="text-base font-extrabold text-ink">{t.catalog.whatsappHint}</p>
          <a
            href={chatUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline mt-3 min-h-12"
          >
            <WhatsAppIcon className="size-5 text-leaf-600" />
            {t.catalog.chatSeller}
          </a>
          <p className="mt-4 text-xs leading-relaxed text-ink/45">
            {formatMessage(t.catalog.footer, { store: store.name })}
          </p>
        </div>
      </main>
    </div>
  );
}
