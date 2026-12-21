import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";
import { AuthForm } from "@/components/auth-form";
import { LanguageToggle } from "@/components/language-toggle";
import { Logo } from "@/components/logo";
import { SetupNotice } from "@/components/setup-notice";
import { getAuthUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionary";
import { getLocale } from "@/lib/i18n";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { safeNextPath } from "@/lib/utils";

export const metadata: Metadata = { title: "Log in" };

type LoginSearchParams = { next?: string; error?: string };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const params = await searchParams;
  const next = safeNextPath(params.next, "/dashboard");
  const configured = isSupabaseConfigured();

  if (configured) {
    const user = await getAuthUser();
    if (user) redirect(next.startsWith("/onboarding") ? "/onboarding" : "/dashboard");
  }

  const initialError =
    params.error === "auth"
      ? t.auth.errors.callbackFailed
      : params.error === "config"
        ? t.auth.errors.generic
        : null;

  return (
    <div className="relative min-h-screen overflow-hidden bg-cream-50">
      <div
        className="pointer-events-none absolute -left-24 top-24 size-80 rounded-full bg-honey-200/45 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-24 bottom-10 size-96 rounded-full bg-clay-100/70 blur-3xl"
        aria-hidden="true"
      />

      <header className="relative z-10">
        <div className="container-page flex h-[72px] items-center justify-between">
          <Logo />
          <LanguageToggle locale={locale} compact />
        </div>
      </header>

      <main className="container-page relative z-10 flex justify-center pb-16 pt-3 sm:pt-7">
        <div className="w-full max-w-md">
          {!configured ? (
            <SetupNotice locale={locale} />
          ) : (
            <>
              <div className="mb-6 text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-clay-50 px-3 py-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-clay-700">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                  {t.auth.loginEyebrow}
                </span>
                <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-[2.1rem]">
                  {t.auth.loginTitle}
                </h1>
                <p className="mt-2 text-[15px] leading-relaxed text-ink/60">{t.auth.loginSubtitle}</p>
              </div>
              <div className="card p-5 sm:p-7">
                <AuthForm mode="login" locale={locale} next={next} initialError={initialError} />
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
