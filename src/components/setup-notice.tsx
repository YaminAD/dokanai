import { Database, Sparkles } from "lucide-react";
import { getDictionary } from "@/lib/dictionary";
import type { Locale } from "@/lib/locale";

export function SetupNotice({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);

  return (
    <section className="card mx-auto w-full max-w-xl p-6 sm:p-8">
      <div className="grid size-12 place-items-center rounded-2xl bg-honey-100 text-ink">
        <Database className="size-6" aria-hidden="true" />
      </div>
      <p className="eyebrow mt-5">{t.setup.badge}</p>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{t.setup.title}</h1>
      <p className="mt-3 text-base leading-relaxed text-ink/70">{t.setup.body}</p>
      <div className="mt-5 rounded-2xl border border-ink/10 bg-cream-50 p-4 text-sm font-semibold leading-relaxed text-ink/75">
        {t.setup.hint}
      </div>
      <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-leaf-700">
        <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>{t.setup.noteAi}</span>
      </p>
    </section>
  );
}
