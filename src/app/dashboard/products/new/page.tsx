import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProductForm } from "@/components/product-form";
import { getAiUsage } from "@/lib/ai/usage";
import { getAuthUser } from "@/lib/auth";
import { getMyStore } from "@/lib/data";
import { getDictionary } from "@/lib/dictionary";
import { getLocale } from "@/lib/i18n";

export const metadata: Metadata = { title: "Add a product" };

export default async function NewProductPage() {
  const user = await getAuthUser();
  if (!user) redirect("/login?next=/dashboard/products/new");
  const store = await getMyStore();
  if (!store) redirect("/onboarding");

  const locale = await getLocale();
  const t = getDictionary(locale);
  const aiUsage = await getAiUsage();

  return (
    <div className="space-y-5 sm:space-y-6">
      <header>
        <p className="eyebrow">{t.productForm.newEyebrow}</p>
        <h1 className="mt-1.5 text-[1.75rem] font-extrabold leading-tight tracking-tight sm:text-4xl">
          {t.productForm.newTitle}
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink/60">
          {t.productForm.newSubtitle}
        </p>
      </header>

      <ProductForm locale={locale} userId={user.id} aiUsage={aiUsage} />
    </div>
  );
}
