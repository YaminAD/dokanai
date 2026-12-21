"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ImagePlus,
  Loader2,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/whatsapp-icon";
import { createStoreAction } from "@/lib/actions/store";
import { getDictionary, formatMessage } from "@/lib/dictionary";
import type { Locale } from "@/lib/locale";
import { UploadError, uploadStoreLogo } from "@/lib/upload";
import { cn, initials, makeSlugCandidate, slugify } from "@/lib/utils";

type FieldErrors = Partial<Record<"name" | "slug" | "whatsapp", string>>;

export function OnboardingForm({ locale, userId }: { locale: Locale; userId: string }) {
  const router = useRouter();
  const t = getDictionary(locale);
  const logoInput = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [whatsapp, setWhatsapp] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const previewSlug = slug.trim() || "your-shop";
  const previewName = name.trim() || (locale === "bn" ? "আপনার দোকান" : "Your shop");

  function clearFieldError(key: keyof FieldErrors) {
    setFieldErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function handleNameChange(value: string) {
    setName(value);
    clearFieldError("name");
    if (!slugTouched) {
      const candidate = slugify(value);
      setSlug(candidate.length >= 3 ? candidate : "");
    }
  }

  function handleNameBlur() {
    if (!slugTouched && !slug && name.trim().length >= 2) {
      setSlug(makeSlugCandidate(name));
    }
  }

  function handleSlugChange(value: string) {
    setSlugTouched(true);
    clearFieldError("slug");
    setSlug(
      value
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, "")
        .replace(/-{2,}/g, "-")
        .slice(0, 40),
    );
  }

  async function handleLogoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setLogoError(null);
    setLogoUploading(true);
    try {
      const url = await uploadStoreLogo(file, userId);
      setLogoUrl(url);
    } catch (uploadError) {
      if (uploadError instanceof UploadError && uploadError.code === "notImage") {
        setLogoError(t.onboarding.errors.notImage);
      } else if (uploadError instanceof UploadError && uploadError.code === "tooLarge") {
        setLogoError(t.onboarding.errors.tooLarge);
      } else {
        setLogoError(t.onboarding.errors.logo);
      }
    } finally {
      setLogoUploading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || logoUploading) return;

    setError(null);
    setFieldErrors({});
    const finalSlug = slug.trim().toLowerCase() || makeSlugCandidate(name);
    if (!slug.trim()) setSlug(finalSlug);

    setPending(true);
    try {
      const result = await createStoreAction({
        name,
        slug: finalSlug,
        whatsappNumber: whatsapp,
        logoUrl: logoUrl ?? null,
      });

      if (result.ok) {
        router.replace("/dashboard");
        router.refresh();
        return;
      }

      if (result.error === "unauthorized") {
        router.replace("/login?next=/onboarding");
        return;
      }

      if (result.error === "slug_taken" || result.fieldErrors?.slug?.includes("slug_taken")) {
        setFieldErrors({ slug: t.onboarding.errors.slugTaken });
        return;
      }

      if (result.error === "validation") {
        const nextErrors: FieldErrors = {};
        if (result.fieldErrors?.name) nextErrors.name = t.onboarding.errors.name;
        if (result.fieldErrors?.whatsappNumber) nextErrors.whatsapp = t.onboarding.errors.whatsapp;
        if (result.fieldErrors?.slug) nextErrors.slug = t.onboarding.errors.slug;
        setFieldErrors(nextErrors);
        if (Object.keys(nextErrors).length === 0) setError(t.onboarding.errors.generic);
        return;
      }

      setError(t.onboarding.errors.generic);
    } catch {
      setError(t.onboarding.errors.generic);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
      <form onSubmit={handleSubmit} noValidate className="card p-5 sm:p-7">
        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold leading-relaxed text-red-800"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-5">
          <div>
            <label htmlFor="store-name" className="field-label">
              {t.onboarding.nameLabel}
            </label>
            <input
              id="store-name"
              name="name"
              type="text"
              autoComplete="organization"
              required
              maxLength={60}
              value={name}
              onChange={(event) => handleNameChange(event.target.value)}
              onBlur={handleNameBlur}
              placeholder={t.onboarding.namePlaceholder}
              className={cn("field-input", fieldErrors.name && "field-input-error")}
              aria-invalid={Boolean(fieldErrors.name)}
            />
            {fieldErrors.name ? (
              <p className="field-error" role="alert">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {fieldErrors.name}
              </p>
            ) : (
              <p className="field-hint">{t.onboarding.nameHint}</p>
            )}
          </div>

          <div>
            <label htmlFor="store-slug" className="field-label">
              {t.onboarding.slugLabel}
            </label>
            <div
              className={cn(
                "flex min-h-[52px] items-center overflow-hidden rounded-2xl border bg-white transition focus-within:border-clay-500 focus-within:ring-4 focus-within:ring-clay-500/15",
                fieldErrors.slug ? "border-red-500" : "border-ink/15",
              )}
            >
              <span className="flex h-full items-center border-r border-ink/10 bg-cream-100 px-3.5 text-sm font-bold text-ink/55" dir="ltr">
                /s/
              </span>
              <input
                id="store-slug"
                name="slug"
                type="text"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={40}
                value={slug}
                onChange={(event) => handleSlugChange(event.target.value)}
                placeholder="your-shop"
                className="min-h-[50px] min-w-0 flex-1 bg-transparent px-3 text-base font-semibold text-ink outline-none placeholder:font-normal placeholder:text-ink/35"
                dir="ltr"
                aria-describedby="store-slug-hint"
                aria-invalid={Boolean(fieldErrors.slug)}
              />
            </div>
            {fieldErrors.slug ? (
              <p className="field-error" role="alert">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {fieldErrors.slug}
              </p>
            ) : (
              <p id="store-slug-hint" className="field-hint">
                {t.onboarding.slugHint}
              </p>
            )}
            <p className="mt-2 rounded-xl bg-cream-100/80 px-3 py-2 text-sm font-semibold text-ink/70" dir="ltr">
              {formatMessage(t.onboarding.slugPreview, { slug: previewSlug })}
            </p>
          </div>

          <div>
            <label htmlFor="store-whatsapp" className="field-label">
              {t.onboarding.whatsappLabel}
            </label>
            <input
              id="store-whatsapp"
              name="whatsappNumber"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              value={whatsapp}
              onChange={(event) => {
                setWhatsapp(event.target.value);
                clearFieldError("whatsapp");
              }}
              placeholder={t.onboarding.whatsappPlaceholder}
              className={cn("field-input", fieldErrors.whatsapp && "field-input-error")}
              aria-invalid={Boolean(fieldErrors.whatsapp)}
              aria-describedby="store-whatsapp-hint"
              dir="ltr"
            />
            {fieldErrors.whatsapp ? (
              <p className="field-error" role="alert">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {fieldErrors.whatsapp}
              </p>
            ) : (
              <p id="store-whatsapp-hint" className="field-hint">
                {t.onboarding.whatsappHint}
              </p>
            )}
          </div>

          <div>
            <span className="field-label">
              {t.onboarding.logoLabel} <span className="font-medium text-ink/45">{t.common.optional}</span>
            </span>
            <div className="flex items-center gap-4">
              <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl border border-ink/10 bg-cream-100 text-2xl font-extrabold text-clay-600">
                {logoUrl ? (
                  <img src={logoUrl} alt="" className="size-full object-cover" />
                ) : (
                  <span aria-hidden="true">{initials(name) || <ImagePlus className="size-7 text-ink/35" />}</span>
                )}
              </div>
              <div className="min-w-0">
                <input
                  ref={logoInput}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handleLogoChange}
                  aria-label={t.onboarding.uploadLogo}
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => logoInput.current?.click()}
                    disabled={logoUploading}
                    className="btn btn-soft min-h-11 px-4 text-sm"
                  >
                    {logoUploading ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload className="size-4" aria-hidden="true" />
                    )}
                    {logoUploading
                      ? t.onboarding.uploadingLogo
                      : logoUrl
                        ? t.onboarding.changeLogo
                        : t.onboarding.uploadLogo}
                  </button>
                  {logoUrl && !logoUploading && (
                    <button
                      type="button"
                      onClick={() => setLogoUrl(null)}
                      className="btn btn-ghost min-h-11 px-3 text-sm"
                    >
                      <X className="size-4" aria-hidden="true" />
                      {t.onboarding.removeLogo}
                    </button>
                  )}
                </div>
                <p className="field-hint">{t.onboarding.logoHint}</p>
                {logoError && (
                  <p className="field-error" role="alert">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    {logoError}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={pending || logoUploading}
          className="btn btn-primary mt-7 min-h-13 w-full text-base sm:text-lg"
        >
          {pending ? (
            <Loader2 className="size-5 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="size-5" aria-hidden="true" />
          )}
          {pending ? t.onboarding.submitting : t.onboarding.submit}
        </button>
      </form>

      {/* Live preview */}
      <aside className="lg:sticky lg:top-6">
        <div className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-ink/45">
          <ShieldCheck className="size-4 text-leaf-600" aria-hidden="true" />
          {t.onboarding.previewLabel}
        </div>
        <div className="overflow-hidden rounded-[2rem] border border-ink/10 bg-white shadow-warm">
          <div className="relative bg-gradient-to-br from-honey-100 via-cream-100 to-clay-100 px-5 pb-10 pt-6">
            <div
              className="pointer-events-none absolute -right-8 -top-10 size-36 rounded-full bg-white/40 blur-2xl"
              aria-hidden="true"
            />
            <div className="relative flex items-center gap-3">
              <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-2xl border-2 border-white bg-clay-500 text-xl font-extrabold text-white shadow-sm">
                {logoUrl ? (
                  <img src={logoUrl} alt="" className="size-full object-cover" />
                ) : (
                  <span aria-hidden="true">{initials(previewName)}</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-ink/45">
                  {t.onboarding.previewLabel}
                </p>
                <p className="truncate text-lg font-extrabold tracking-tight text-ink">{previewName}</p>
                <p className="truncate text-xs font-semibold text-ink/50" dir="ltr">
                  /s/{previewSlug}
                </p>
              </div>
            </div>
          </div>

          <div className="-mt-5 px-4 pb-5 sm:px-5">
            <div className="rounded-2xl border border-ink/10 bg-white p-4 shadow-card">
              <p className="text-xs font-bold text-ink/45">{t.onboarding.previewHeading}</p>
              <div className="mt-3 flex items-center gap-3 rounded-xl bg-cream-50 p-2.5">
                <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-cream-200/70 text-ink/30">
                  <ImagePlus className="size-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="h-2.5 w-4/5 rounded-full bg-cream-200" />
                  <div className="mt-2 h-2.5 w-1/2 rounded-full bg-cream-100" />
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold text-ink">৳850</span>
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-leaf-600 px-3 py-2 text-xs font-extrabold text-white">
                  <WhatsAppIcon className="size-3.5" />
                  {t.onboarding.previewWhatsApp}
                </span>
              </div>
            </div>
            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-ink/50">
              <MessageCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              {t.onboarding.subtitle}
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
