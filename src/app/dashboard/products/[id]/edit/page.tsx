import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ProductForm } from "@/components/product-form";
import { getAiUsage } from "@/lib/ai/usage";
import { getAuthUser } from "@/lib/auth";
import { getMyStore, getProductForEdit } from "@/lib/data";
import { getDictionary } from "@/lib/dictionary";
import { getLocale } from "@/lib/i18n";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getAuthUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/dashboard/products/${id}/edit`)}`);

  const store = await getMyStore();
  if (!store) redirect("/onboarding");

  const product = await getProductForEdit(store.id, id);
  if (!product) notFound();

  const locale = await getLocale();
  const t = getDictionary(locale);
  const aiUsage = await getAiUsage();

  return (
    <div className="space-y-5 sm:space-y-6">
      <header>
        <Link
          href="/dashboard/products"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl pr-2 text-sm font-extrabold text-ink/55 transition hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {t.products.backToProducts}
        </Link>
        <p className="eyebrow mt-3">{t.products.editEyebrow}</p>
        <h1 className="mt-1.5 text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">
          {t.products.editTitle}
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink/60">
          {t.products.editSubtitle}
        </p>
      </header>

      <ProductForm key={product.id} locale={locale} userId={user.id} product={product} aiUsage={aiUsage} />
    </div>
  );
}
