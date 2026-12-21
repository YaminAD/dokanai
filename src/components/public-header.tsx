import Link from "next/link";
import { LanguageToggle } from "@/components/language-toggle";
import { Logo } from "@/components/logo";
import { getAuthUser } from "@/lib/auth";
import { getDictionary } from "@/lib/dictionary";
import type { Locale } from "@/lib/locale";

export async function PublicHeader({ locale }: { locale: Locale }) {
  const user = await getAuthUser();
  const t = getDictionary(locale);

  return (
    <header className="relative z-20">
      <div className="container-page flex h-[72px] items-center justify-between gap-1.5">
        <Logo />
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <LanguageToggle locale={locale} compact />
          {user ? (
            <Link href="/dashboard" className="btn btn-dark min-h-11 px-3.5 text-sm sm:px-5 sm:text-base">
              {t.header.dashboard}
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden min-h-11 items-center px-3 text-sm font-bold text-ink/70 transition hover:text-ink sm:inline-flex"
              >
                {t.header.login}
              </Link>
              <Link
                href="/signup"
                className="btn btn-primary min-h-11 px-3.5 text-sm sm:px-5 sm:text-base"
              >
                {t.header.signupShort}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
