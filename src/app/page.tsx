import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  LayoutDashboard,
  MessageCircle,
  Share2,
  Sparkles,
  Tag,
} from "lucide-react";
import { PublicHeader } from "@/components/public-header";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { getCategoryLabel } from "@/lib/catalog";
import { getDictionary } from "@/lib/dictionary";
import { getLocale } from "@/lib/i18n";
import { formatTaka } from "@/lib/utils";

export default async function LandingPage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const year = new Date().getFullYear();

  const previewTitle = locale === "bn" ? t.home.previewProduct : t.home.previewProduct;
  const altTitle = locale === "bn" ? "Handwoven Jute Tote Bag" : "হাতে বোনা পাটের টোট ব্যাগ";
  const previewTags =
    locale === "bn"
      ? ["পাটের ব্যাগ", "tote bag", "handmade", "eco friendly"]
      : ["jute bag", "tote bag", "handmade", "eco friendly"];

  const steps = [
    { tag: t.home.step1Tag, title: t.home.step1Title, body: t.home.step1Body, icon: Camera, tone: "bg-honey-100 text-[#8a5a12]" },
    { tag: t.home.step2Tag, title: t.home.step2Title, body: t.home.step2Body, icon: Sparkles, tone: "bg-clay-100 text-clay-700" },
    { tag: t.home.step3Tag, title: t.home.step3Title, body: t.home.step3Body, icon: MessageCircle, tone: "bg-leaf-100 text-leaf-700" },
  ];

  const features = [
    { title: t.home.feature1Title, body: t.home.feature1Body, icon: Share2 },
    { title: t.home.feature2Title, body: t.home.feature2Body, icon: LayoutDashboard },
    { title: t.home.feature3Title, body: t.home.feature3Body, icon: Tag },
  ];

  return (
    <div className="min-h-screen overflow-hidden bg-cream-50">
      <PublicHeader locale={locale} />

      <main>
        {/* Hero */}
        <section className="relative">
          <div
            className="pointer-events-none absolute -left-28 top-10 -z-0 size-80 rounded-full bg-honey-200/45 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -right-24 top-40 -z-0 size-96 rounded-full bg-clay-100/70 blur-3xl"
            aria-hidden="true"
          />

          <div className="container-page relative grid gap-12 pb-16 pt-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-10 lg:pb-24 lg:pt-14">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-clay-200/80 bg-clay-50 px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-clay-700 sm:text-xs">
                <Sparkles className="size-4" aria-hidden="true" />
                {t.home.eyebrow}
              </span>

              <h1 className="mt-5 text-[2.55rem] font-extrabold leading-[1.08] tracking-[-0.035em] text-ink sm:text-6xl lg:text-[4.2rem]">
                {t.home.headline}
                <span className="mt-1 block text-clay-500">{t.home.headlineAccent}</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-ink/70 sm:text-lg">
                {t.home.subtitle}
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link href="/signup" className="btn btn-primary min-h-14 px-6 text-base sm:text-lg">
                  {t.home.ctaPrimary}
                  <ArrowRight className="size-5" aria-hidden="true" />
                </Link>
                <Link href="#how-it-works" className="btn btn-outline min-h-14 px-6 text-base">
                  {t.home.ctaSecondary}
                </Link>
              </div>

              <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2.5 text-sm font-semibold text-ink/65">
                {[t.home.trust1, t.home.trust2, t.home.trust3].map((item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <span className="grid size-5 place-items-center rounded-full bg-leaf-100 text-leaf-700">
                      <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Product preview card */}
            <div className="relative mx-auto w-full max-w-[360px] sm:max-w-[400px] lg:max-w-[420px]">
              <div
                className="absolute -inset-4 -rotate-3 rounded-[2.5rem] bg-gradient-to-br from-honey-200 via-cream-200 to-clay-200"
                aria-hidden="true"
              />
              <div
                className="absolute -bottom-6 -right-4 z-10 hidden rotate-6 rounded-2xl border border-ink/10 bg-leaf-600 px-4 py-3 text-sm font-extrabold text-white shadow-warm sm:block"
                aria-hidden="true"
              >
                {locale === "bn" ? "৬টি ট্যাগ যোগ হয়েছে" : "6 tags added"}
              </div>

              <div className="relative overflow-hidden rounded-[2rem] border border-ink/10 bg-white shadow-warm">
                <div className="relative aspect-[4/3] overflow-hidden bg-cream-100">
                  <img
                    src="/demo/jute-tote.svg"
                    alt={previewTitle}
                    className="size-full object-cover"
                  />
                  <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-extrabold text-clay-700 shadow-sm backdrop-blur">
                    <Sparkles className="size-3.5" aria-hidden="true" />
                    {t.home.previewBadge}
                  </span>
                </div>

                <div className="p-5 sm:p-6">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink/45">
                    {getCategoryLabel("handicraft", locale)}
                  </p>
                  <h2 className="mt-1.5 text-xl font-extrabold leading-snug tracking-tight text-ink sm:text-[1.4rem]">
                    {previewTitle}
                  </h2>
                  <p className="mt-1 text-sm font-medium text-ink/50">{altTitle}</p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {previewTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-ink/10 bg-cream-50 px-2.5 py-1 text-xs font-semibold text-ink/65"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>

                  <div className="mt-5 flex items-end justify-between gap-3 rounded-2xl bg-cream-100/80 px-4 py-3">
                    <div>
                      <p className="text-xs font-semibold text-ink/55">{t.home.previewPrice}</p>
                      <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-ink">
                        {t.home.previewRange}
                      </p>
                    </div>
                    <span className="rounded-xl bg-white px-2.5 py-1.5 text-xs font-extrabold text-leaf-700 shadow-sm">
                      {formatTaka(850, locale)}
                    </span>
                  </div>

                  <div
                    className="btn btn-whatsapp mt-4 w-full"
                    aria-hidden="true"
                  >
                    <WhatsAppIcon className="size-5" />
                    {t.home.previewButton}
                  </div>
                  <p className="mt-3 text-center text-xs leading-relaxed text-ink/50">
                    {t.home.previewNote}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Three steps */}
        <section id="how-it-works" className="scroll-mt-4 border-y border-ink/5 bg-cream-100/70 py-16 sm:py-20">
          <div className="container-page">
            <div className="mx-auto max-w-2xl text-center">
              <p className="eyebrow">{t.home.stepsEyebrow}</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{t.home.stepsTitle}</h2>
              <p className="mt-3 text-base leading-relaxed text-ink/65">{t.home.stepsSubtitle}</p>
            </div>

            <div className="relative mt-10 grid gap-4 md:grid-cols-3 md:gap-5">
              <div
                className="absolute left-[16%] right-[16%] top-9 hidden border-t-2 border-dashed border-clay-200 md:block"
                aria-hidden="true"
              />
              {steps.map((step) => {
                const Icon = step.icon;
                return (
                  <article key={step.tag} className="card relative p-6">
                    <div className="flex items-center justify-between">
                      <span className={`grid size-12 place-items-center rounded-2xl ${step.tone}`}>
                        <Icon className="size-6" strokeWidth={2.2} aria-hidden="true" />
                      </span>
                      <span className="rounded-full bg-cream-100 px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider text-ink/55">
                        {step.tag}
                      </span>
                    </div>
                    <h3 className="mt-5 text-xl font-extrabold tracking-tight">{step.title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-ink/65">{step.body}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Feature strip */}
        <section className="py-16 sm:py-20">
          <div className="container-page">
            <div className="mx-auto max-w-2xl text-center">
              <p className="eyebrow">{t.home.featuresEyebrow}</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{t.home.featuresTitle}</h2>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-3 md:gap-5">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article key={feature.title} className="rounded-3xl border border-ink/10 bg-white/70 p-6">
                    <span className="grid size-11 place-items-center rounded-2xl bg-cream-100 text-clay-600">
                      <Icon className="size-5" strokeWidth={2.2} aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-lg font-extrabold tracking-tight">{feature.title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-ink/65">{feature.body}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="pb-16 sm:pb-20">
          <div className="container-page">
            <div className="relative overflow-hidden rounded-[2.25rem] bg-leaf-800 px-6 py-12 text-center text-cream-50 shadow-warm sm:px-12 sm:py-16">
              <div
                className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-leaf-600/70 blur-3xl"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute -bottom-24 -left-10 size-64 rounded-full bg-honey-400/20 blur-3xl"
                aria-hidden="true"
              />
              <div className="relative mx-auto max-w-2xl">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-honey-200">
                  <Sparkles className="size-4" aria-hidden="true" />
                  DokanAI
                </span>
                <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                  {t.home.finalTitle}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-cream-50/75 sm:text-lg">{t.home.finalBody}</p>
                <Link
                  href="/signup"
                  className="btn mt-7 min-h-14 bg-cream-50 px-7 text-base text-ink hover:bg-honey-100 focus-visible:ring-cream-50/40 sm:text-lg"
                >
                  {t.home.finalCta}
                  <ArrowRight className="size-5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-ink/10 py-8">
        <div className="container-page flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <div>
            <p className="text-sm font-bold text-ink">{t.home.footerTagline}</p>
            <p className="mt-1 text-xs text-ink/50">{t.home.footerRights.replace("{year}", String(year))}</p>
          </div>
          <nav className="flex items-center gap-4 text-sm font-bold text-ink/65">
            <Link href="#how-it-works" className="hover:text-ink">
              {t.home.ctaSecondary}
            </Link>
            <Link href="/login" className="hover:text-ink">
              {t.home.footerLogin}
            </Link>
            <Link href="/signup" className="hover:text-ink">
              {t.header.signupShort}
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
