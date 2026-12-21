import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { LanguageToggle } from "@/components/language-toggle";
import { Logo } from "@/components/logo";
import { OnboardingForm } from "@/components/onboarding-form";
import { signOutAction } from "@/lib/actions/auth";
import { getAuthUser } from "@/lib/auth";
import { getMyStore } from "@/lib/data";
import { getDictionary } from "@/lib/dictionary";
import { getLocale } from "@/lib/i18n";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Set up your shop" };

export default async function OnboardingPage() {
  if (!isSupabaseConfigured()) redirect("/login");

  const user = await getAuthUser();
  if (!user) redirect("/login?next=/onboarding");

  const store = await getMyStore();
  if (store) redirect("/dashboard");

  const locale = await getLocale();
  const t = getDictionary(locale);

  return (
    <div className="relative min-h-screen overflow-hidden bg-cream-50">
      <div
        className="pointer-events-none absolute -left-28 top-10 size-80 rounded-full bg-honey-200/45 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-24 top-72 size-96 rounded-full bg-clay-100/70 blur-3xl"
        aria-hidden="true"
      />

      <header className="relative z-10">
        <div className="container-page flex h-[72px] items-center justify-between gap-2">
          <Logo href="/dashboard" />
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <LanguageToggle locale={locale} compact />
            <form action={signOutAction}>
              <button
                type="submit"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-ink/10 bg-white/85 px-3 text-xs font-extrabold text-ink/65 transition hover:bg-white hover:text-ink sm:text-sm"
              >
                <LogOut className="size-4" aria-hidden="true" />
                <span className="hidden min-[380px]:inline">{t.nav.logout}</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="container-page relative z-10 pb-16 pt-3 sm:pt-5">
        <div className="mb-7 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-clay-50 px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-clay-700">
            {t.onboarding.eyebrow}
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">{t.onboarding.title}</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink/65 sm:text-base">{t.onboarding.subtitle}</p>
        </div>

        <OnboardingForm locale={locale} userId={user.id} />
      </main>
    </div>
  );
}
