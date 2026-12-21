import Link from "next/link";
import { Home } from "lucide-react";
import { Logo } from "@/components/logo";
import { getDictionary } from "@/lib/dictionary";
import { getLocale } from "@/lib/i18n";

export default async function NotFound() {
  const locale = await getLocale();
  const t = getDictionary(locale);

  return (
    <div className="flex min-h-screen flex-col bg-cream-50">
      <header className="container-page flex h-[72px] items-center">
        <Logo />
      </header>
      <main className="container-page flex flex-1 items-center justify-center pb-20">
        <div className="card w-full max-w-lg p-8 text-center">
          <p className="text-7xl font-extrabold tracking-tighter text-clay-500">404</p>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">{t.notFound.title}</h1>
          <p className="mt-3 text-base leading-relaxed text-ink/65">{t.notFound.body}</p>
          <Link href="/" className="btn btn-primary mt-6">
            <Home className="size-5" aria-hidden="true" />
            {t.notFound.cta}
          </Link>
        </div>
      </main>
    </div>
  );
}
