import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, PackageX } from "lucide-react";
import { LanguageToggle } from "@/components/language-toggle";
import { Logo } from "@/components/logo";
import { OrderForm } from "@/components/order-form";
import { getPublicProduct } from "@/lib/data";
import { getDictionary } from "@/lib/dictionary";
import { getLocale } from "@/lib/i18n";

type OrderPageProps = { params: Promise<{ productId: string }> };

export async function generateMetadata({ params }: OrderPageProps): Promise<Metadata> {
  const { productId } = await params;
  const data = await getPublicProduct(productId);
  if (!data) return { title: "Order" };
  return {
    title: `Order: ${data.product.title_en}`,
    description: `Place an order with ${data.store.name}.`,
  };
}

export default async function OrderPage({ params }: OrderPageProps) {
  const { productId } = await params;
  const locale = await getLocale();
  const t = getDictionary(locale).orderForm;
  const data = await getPublicProduct(productId);

  return (
    <div className="relative min-h-screen overflow-hidden bg-cream-50">
      <div
        className="pointer-events-none absolute -left-24 top-16 size-80 rounded-full bg-honey-200/40 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-24 bottom-10 size-96 rounded-full bg-clay-100/60 blur-3xl"
        aria-hidden="true"
      />

      <header className="relative z-10">
        <div className="container-page flex h-16 items-center justify-between gap-2">
          <Logo />
          <LanguageToggle locale={locale} compact />
        </div>
      </header>

      <main className="container-page relative z-10 pb-16 pt-2 sm:pt-4">
        {!data ? (
          <section className="card mx-auto mt-6 flex max-w-xl flex-col items-center px-5 py-10 text-center sm:py-12">
            <span className="grid size-16 place-items-center rounded-3xl bg-clay-50 text-clay-600">
              <PackageX className="size-8" aria-hidden="true" />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">{t.unavailableTitle}</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-ink/60">{t.unavailableBody}</p>
            <Link href="/" className="btn btn-primary mt-6">
              {t.unavailableCta}
            </Link>
          </section>
        ) : (
          <div className="mx-auto max-w-4xl">
            <Link
              href={`/s/${data.store.slug}`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl pr-2 text-sm font-extrabold text-ink/55 transition hover:text-ink"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              {t.back}
            </Link>

            <div className="mb-5 mt-3">
              <p className="eyebrow">{t.eyebrow}</p>
              <h1 className="mt-1.5 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                {t.title}
              </h1>
              <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink/60">{t.subtitle}</p>
            </div>

            <OrderForm locale={locale} product={data.product} store={data.store} />
          </div>
        )}
      </main>
    </div>
  );
}
