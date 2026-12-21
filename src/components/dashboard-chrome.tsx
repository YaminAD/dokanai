"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Package,
  Plus,
} from "lucide-react";
import { LanguageToggle } from "@/components/language-toggle";
import { Logo } from "@/components/logo";
import { signOutAction } from "@/lib/actions/auth";
import { getDictionary } from "@/lib/dictionary";
import type { Locale } from "@/lib/locale";
import type { AuthClaimsUser, Store } from "@/lib/types";
import { cn, initials } from "@/lib/utils";

export function DashboardChrome({
  locale,
  user,
  store,
  children,
}: {
  locale: Locale;
  user: AuthClaimsUser;
  store: Store;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const t = getDictionary(locale);

  const links = [
    {
      href: "/dashboard",
      label: t.nav.overview,
      icon: LayoutDashboard,
      active: pathname === "/dashboard",
    },
    {
      href: "/dashboard/products",
      label: t.nav.products,
      icon: Package,
      active: pathname.startsWith("/dashboard/products"),
    },
    {
      href: "/dashboard/orders",
      label: t.nav.orders,
      icon: ClipboardList,
      active: pathname.startsWith("/dashboard/orders"),
    },
  ];

  return (
    <div className="min-h-screen bg-cream-50">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-ink/10 bg-white/85 px-5 py-6 backdrop-blur lg:flex">
        <Logo href="/dashboard" />

        <div className="mt-7 flex items-center gap-3 rounded-2xl border border-ink/10 bg-cream-50 p-3">
          <div className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-clay-500 text-sm font-extrabold text-white">
            {store.logo_url ? (
              <img src={store.logo_url} alt="" className="size-full object-cover" />
            ) : (
              <span aria-hidden="true">{initials(store.name)}</span>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-ink/40">
              {t.nav.storeLabel}
            </p>
            <p className="truncate text-sm font-extrabold text-ink">{store.name}</p>
          </div>
        </div>

        <nav className="mt-6 space-y-1.5" aria-label={t.nav.menu}>
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={link.active ? "page" : undefined}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-2xl px-4 text-[15px] font-bold transition",
                  link.active
                    ? "bg-cream-100 text-ink shadow-[inset_0_0_0_1px_rgba(42,28,21,0.06)]"
                    : "text-ink/60 hover:bg-cream-50 hover:text-ink",
                )}
              >
                <Icon
                  className={cn("size-5 shrink-0", link.active ? "text-clay-600" : "text-ink/45")}
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <Link href="/dashboard/products/new" className="btn btn-primary mt-5 w-full">
          <Plus className="size-5" strokeWidth={2.6} aria-hidden="true" />
          {t.nav.addProduct}
        </Link>

        <Link
          href={`/s/${store.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-outline mt-3 w-full text-sm"
        >
          <ExternalLink className="size-4" aria-hidden="true" />
          {t.nav.viewStore}
        </Link>

        <div className="mt-auto space-y-3 border-t border-ink/10 pt-5">
          <div className="flex items-center justify-between gap-2">
            <span className="min-w-0 truncate text-xs font-semibold text-ink/50">
              {user.email ?? user.fullName ?? ""}
            </span>
            <LanguageToggle locale={locale} compact />
          </div>
          <form action={signOutAction}>
            <button type="submit" className="btn btn-ghost min-h-11 w-full justify-start px-3 text-sm">
              <LogOut className="size-4" aria-hidden="true" />
              {t.nav.logout}
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-col lg:pl-72">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-20 border-b border-ink/5 bg-cream-50/90 backdrop-blur lg:hidden">
          <div className="flex h-16 items-center justify-between gap-1.5 px-4">
            <Logo href="/dashboard" />
            <div className="flex items-center gap-1.5">
              <LanguageToggle locale={locale} compact />
              <form action={signOutAction}>
                <button
                  type="submit"
                  aria-label={t.nav.logout}
                  className="grid size-10 place-items-center rounded-full border border-ink/10 bg-white/85 text-ink/60 transition hover:bg-white hover:text-ink"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                </button>
              </form>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8">
          <div className="mx-auto w-full max-w-5xl">{children}</div>
        </main>

        {/* Mobile bottom navigation */}
        <nav
          aria-label={t.nav.menu}
          className="fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-white/95 px-2 pb-[max(0.45rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-14px_34px_-26px_rgba(42,28,21,0.5)] backdrop-blur lg:hidden"
        >
          <div className="mx-auto grid max-w-md grid-cols-4 items-end">
            {links.slice(0, 2).map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={link.active ? "page" : undefined}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-extrabold transition",
                    link.active ? "text-clay-600" : "text-ink/45",
                  )}
                >
                  <Icon className="size-[22px]" strokeWidth={2.3} aria-hidden="true" />
                  {link.label}
                </Link>
              );
            })}

            <Link
              href="/dashboard/products/new"
              aria-current={pathname === "/dashboard/products/new" ? "page" : undefined}
              className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-extrabold text-clay-700"
            >
              <span className="-mt-6 grid size-13 place-items-center rounded-2xl border-4 border-cream-50 bg-clay-500 text-white shadow-[0_12px_24px_-12px_rgba(185,68,34,0.95)]">
                <Plus className="size-6" strokeWidth={2.8} aria-hidden="true" />
              </span>
              <span>{t.nav.addShort}</span>
            </Link>

            {links.slice(2).map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={link.active ? "page" : undefined}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-extrabold transition",
                    link.active ? "text-clay-600" : "text-ink/45",
                  )}
                >
                  <Icon className="size-[22px]" strokeWidth={2.3} aria-hidden="true" />
                  {link.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
