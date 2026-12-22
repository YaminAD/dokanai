"use client";

import { useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Camera,
  Check,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import type { GenerationMeta } from "@/lib/ai/schema";
import { generateListingAction } from "@/lib/actions/generate";
import { saveProductAction } from "@/lib/actions/products";
import {
  CATEGORY_OPTIONS,
  CONDITION_VALUES,
  isCategory,
  type Category,
  type Condition,
} from "@/lib/catalog";
import { getDictionary, formatMessage } from "@/lib/dictionary";
import type { Locale } from "@/lib/locale";
import type { AiUsage, Product, ProductStatus } from "@/lib/types";
import { UploadError, uploadProductPhoto } from "@/lib/upload";
import { cn, formatDate, formatNumber, formatTaka } from "@/lib/utils";

type FieldErrors = Record<string, string[] | undefined>;
type PhotoErrorCode = "tooMany" | "notImage" | "tooLarge" | "uploadFailed";
type FieldErrorKey =
  | "titleEn"
  | "titleBn"
  | "descriptionEn"
  | "descriptionBn"
  | "price"
  | "category"
  | "tags"
  | "images";

const FIELD_ERROR_KEYS: FieldErrorKey[] = [
  "titleEn",
  "titleBn",
  "descriptionEn",
  "descriptionBn",
  "price",
  "category",
  "tags",
  "images",
];

function getFieldErrorMessage(locale: Locale, key: FieldErrorKey): string {
  const errors = getDictionary(locale).productForm.errors;
  const map: Record<FieldErrorKey, string> = {
    titleEn: errors.titleEn,
    titleBn: errors.titleBn,
    descriptionEn: errors.descEn,
    descriptionBn: errors.descBn,
    price: errors.price,
    category: errors.category,
    tags: errors.tags,
    images: errors.images,
  };
  return map[key];
}

function photoErrorMessage(locale: Locale, code: PhotoErrorCode): string {
  const t = getDictionary(locale).productForm;
  if (code === "tooMany") return t.tooMany;
  if (code === "notImage") return t.notImage;
  if (code === "tooLarge") return t.tooLarge;
  return t.uploadError;
}

function TagChip({
  tag,
  locale,
  onRemove,
}: {
  tag: string;
  locale: Locale;
  onRemove: () => void;
}) {
  const t = getDictionary(locale).productForm;
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-ink/10 bg-cream-50 py-1 pl-3 pr-1 text-sm font-bold text-ink/75">
      <span className="max-w-[180px] truncate">#{tag}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={formatMessage(t.removeTag, { tag })}
        className="grid size-8 shrink-0 place-items-center rounded-full text-ink/40 transition hover:bg-clay-100 hover:text-clay-700"
      >
        <X className="size-3.5" strokeWidth={2.6} aria-hidden="true" />
      </button>
    </span>
  );
}

function GeneratingState({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).productForm;
  const steps = [t.loadingStep1, t.loadingStep2, t.loadingStep3];

  return (
    <section
      role="status"
      aria-live="polite"
      className="card overflow-hidden border-clay-200/70 bg-gradient-to-br from-clay-50 via-white to-honey-50 p-5 sm:p-7"
    >
      <div className="flex items-center gap-3.5">
        <span className="relative grid size-13 shrink-0 place-items-center rounded-2xl bg-clay-500 text-white shadow-[0_12px_24px_-12px_rgba(185,68,34,0.95)]">
          <Sparkles className="size-6 animate-pulse" aria-hidden="true" />
          <span
            className="absolute -right-1 -top-1 size-3.5 animate-ping rounded-full bg-honey-300"
            aria-hidden="true"
          />
        </span>
        <div>
          <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">{t.generatingTitle}</h2>
          <p className="mt-0.5 text-sm leading-relaxed text-ink/55">{t.generatingHint}</p>
        </div>
      </div>

      <ul className="mt-6 space-y-3">
        {steps.map((step, index) => (
          <li
            key={step}
            className="flex items-center gap-3 rounded-2xl border border-ink/5 bg-white/80 px-4 py-3"
            style={{ animationDelay: `${index * 180}ms` }}
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-clay-100 text-clay-700">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            </span>
            <span className="text-sm font-bold text-ink/70">{step}</span>
          </li>
        ))}
      </ul>

      <div className="mt-6 space-y-2.5" aria-hidden="true">
        <div className="skeleton h-3.5 w-11/12 rounded-full" />
        <div className="skeleton h-3.5 w-4/5 rounded-full" />
        <div className="skeleton h-3.5 w-2/3 rounded-full" />
        <div className="flex gap-2 pt-2">
          <div className="skeleton h-7 w-20 rounded-full" />
          <div className="skeleton h-7 w-24 rounded-full" />
          <div className="skeleton h-7 w-16 rounded-full" />
        </div>
      </div>
    </section>
  );
}

export function ProductForm({
  locale,
  userId,
  product,
  aiUsage,
}: {
  locale: Locale;
  userId: string;
  product?: Product;
  aiUsage?: AiUsage | null;
}) {
  const router = useRouter();
  const t = getDictionary(locale);
  const tf = t.productForm;
  const photoInput = useRef<HTMLInputElement>(null);
  const fieldsRef = useRef<HTMLDivElement>(null);

  const initialCategory: Category =
    product && isCategory(product.category) ? product.category : "other";

  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [photoError, setPhotoError] = useState<PhotoErrorCode | null>(null);

  const [condition, setCondition] = useState<Condition>("new");
  const [categoryHint, setCategoryHint] = useState<Category | "">(
    product ? initialCategory : "",
  );
  const [extraDetails, setExtraDetails] = useState("");

  const [hasDraft, setHasDraft] = useState(Boolean(product));
  const [meta, setMeta] = useState<GenerationMeta | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const aiLimit = aiUsage ? aiUsage.limit : null;
  const aiResetAt = aiUsage?.resetAt ?? null;
  const [remaining, setRemaining] = useState<number | null>(aiUsage ? aiUsage.remaining : null);
  const limitReached = remaining !== null && remaining <= 0;

  const [titleEn, setTitleEn] = useState(product?.title_en ?? "");
  const [titleBn, setTitleBn] = useState(product?.title_bn ?? "");
  const [descriptionEn, setDescriptionEn] = useState(product?.description_en ?? "");
  const [descriptionBn, setDescriptionBn] = useState(product?.description_bn ?? "");
  const [category, setCategory] = useState<Category>(initialCategory);
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [priceMin, setPriceMin] = useState<number | null>(null);
  const [priceMax, setPriceMax] = useState<number | null>(null);
  const [tags, setTags] = useState<string[]>(product?.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [status, setStatus] = useState<ProductStatus>(product?.status ?? "active");

  const [savePending, setSavePending] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const suggestedPrice =
    priceMin !== null && priceMax !== null
      ? Math.max(priceMin, Math.min(priceMax, Math.round((priceMin + priceMax) / 2 / 10) * 10))
      : null;

  function clearError(key: FieldErrorKey) {
    setFieldErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function handlePhotoSelect(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    setPhotoError(null);
    const remaining = 3 - images.length;
    if (remaining <= 0) {
      setPhotoError("tooMany");
      return;
    }
    if (files.length > remaining) {
      setPhotoError("tooMany");
    }

    const accepted = files.slice(0, remaining);
    for (const file of accepted) {
      setUploadingCount((count) => count + 1);
      try {
        const url = await uploadProductPhoto(file, userId);
        setImages((current) => (current.length < 3 ? [...current, url] : current));
        clearError("images");
      } catch (error) {
        if (error instanceof UploadError) {
          setPhotoError(error.code === "tooLarge" || error.code === "notImage" ? error.code : "uploadFailed");
        } else {
          setPhotoError("uploadFailed");
        }
      } finally {
        setUploadingCount((count) => Math.max(0, count - 1));
      }
    }
  }

  function removePhoto(index: number) {
    setImages((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setPhotoError(null);
  }

  function makeCover(index: number) {
    setImages((current) => {
      if (index <= 0 || index >= current.length) return current;
      const next = [...current];
      const [picked] = next.splice(index, 1);
      next.unshift(picked);
      return next;
    });
  }

  function addTags(raw: string) {
    const pieces = raw
      .split(/[,\n]/)
      .map((piece) => piece.replace(/^#+/, "").trim().toLowerCase())
      .filter(Boolean);
    if (pieces.length === 0) {
      setTagInput("");
      return;
    }
    setTags((current) => {
      const next = [...current];
      for (const piece of pieces) {
        if (piece.length > 30) continue;
        if (next.includes(piece)) continue;
        if (next.length >= 10) break;
        next.push(piece);
      }
      return next;
    });
    setTagInput("");
    clearError("tags");
  }

  function handleTagKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTags(tagInput);
    }
  }

  function removeTag(tag: string) {
    setTags((current) => current.filter((item) => item !== tag));
  }

  function revealFieldsOnSmallScreen() {
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches) {
      window.setTimeout(() => {
        fieldsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    }
  }

  async function handleGenerate() {
    if (isGenerating || uploadingCount > 0) return;
    setAiError(null);

    if (images.length === 0) {
      setAiError(tf.needPhoto);
      return;
    }
    if (hasDraft && !window.confirm(tf.regenerateConfirm)) return;

    setIsGenerating(true);
    try {
      const result = await generateListingAction({
        images,
        condition,
        categoryHint: categoryHint || null,
        extraDetails: extraDetails.trim() || null,
      });

      if (!result.ok) {
        if (result.error === "unauthorized") {
          router.push(`/login?next=${encodeURIComponent("/dashboard/products/new")}`);
          return;
        }
        if (result.error === "ai_limit_reached") {
          setRemaining(0);
          setAiError(tf.aiLimitReached);
          return;
        }
        setAiError(result.fieldErrors?.images ? tf.needPhoto : tf.aiError);
        return;
      }

      const { listing, meta: resultMeta } = result.result;
      setTitleEn(listing.title_en);
      setTitleBn(listing.title_bn);
      setDescriptionEn(listing.description_en);
      setDescriptionBn(listing.description_bn);
      setCategory(listing.category);
      setTags(listing.tags);
      setPriceMin(listing.price_min);
      setPriceMax(listing.price_max);
      setPrice(
        String(
          Math.max(
            listing.price_min,
            Math.min(
              listing.price_max,
              Math.round((listing.price_min + listing.price_max) / 2 / 10) * 10,
            ),
          ),
        ),
      );
      setMeta(resultMeta);
      setRemaining((current) => (current === null ? null : Math.max(current - 1, 0)));
      setFieldErrors({});
      setSaveError(null);

      const wasAlreadyOpen = hasDraft;
      setHasDraft(true);
      if (!wasAlreadyOpen) revealFieldsOnSmallScreen();
    } catch {
      setAiError(tf.aiError);
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleSave() {
    if (savePending || isGenerating || uploadingCount > 0) return;
    setSavePending(true);
    setSaveError(null);
    setFieldErrors({});

    const numericPrice = price.trim() === "" ? 0 : Number(price);

    try {
      const result = await saveProductAction({
        productId: product?.id,
        titleEn,
        titleBn,
        descriptionEn,
        descriptionBn,
        price: Number.isFinite(numericPrice) ? numericPrice : 0,
        category,
        tags,
        images,
        status,
      });

      if (result.ok) {
        router.push(result.redirectTo);
        router.refresh();
        return;
      }

      if (result.error === "unauthorized") {
        const nextPath = product
          ? `/dashboard/products/${product.id}/edit`
          : "/dashboard/products/new";
        router.push(`/login?next=${encodeURIComponent(nextPath)}`);
        return;
      }

      if (result.error === "validation") {
        const nextErrors = result.fieldErrors ?? {};
        setFieldErrors(nextErrors);
        const firstField = FIELD_ERROR_KEYS.find((key) => nextErrors[key]?.length);
        if (firstField === "images") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          setSaveError(tf.saveError);
        }
        return;
      }

      setSaveError(tf.errors.generic);
    } catch {
      setSaveError(tf.errors.generic);
    } finally {
      setSavePending(false);
    }
  }

  const notice =
    meta?.source === "ai"
      ? { tone: "ai" as const, text: tf.noticeAi, badge: tf.aiBadge }
      : meta?.notice === "provider_error"
        ? { tone: "fallback" as const, text: tf.noticeFallback, badge: tf.mockBadge }
        : meta
          ? { tone: "mock" as const, text: tf.noticeMock, badge: tf.mockBadge }
          : null;

  const canUseAi = images.length > 0 && uploadingCount === 0 && !isGenerating && !limitReached;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
      <div className="space-y-5">
        {/* Photos */}
        <section className="card p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">{tf.photosTitle}</h2>
              <p className="mt-1 text-sm leading-relaxed text-ink/55">{tf.photosHint}</p>
            </div>
            <span className="shrink-0 rounded-full bg-cream-100 px-3 py-1.5 text-xs font-extrabold text-ink/55">
              {formatMessage(tf.photoCount, { count: images.length })}
            </span>
          </div>

          <input
            ref={photoInput}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={handlePhotoSelect}
            aria-label={tf.addPhoto}
          />

          <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3">
            {images.map((image, index) => (
              <div
                key={`${image}-${index}`}
                className="group relative aspect-square overflow-hidden rounded-2xl border border-ink/10 bg-cream-100"
              >
                <img src={image} alt="" className="size-full object-cover" />
                {index === 0 && (
                  <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-extrabold leading-none text-ink shadow-sm">
                    {tf.cover}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removePhoto(index)}
                  aria-label={tf.removePhoto}
                  className="absolute right-1.5 top-1.5 grid size-9 place-items-center rounded-full bg-ink/70 text-white backdrop-blur transition hover:bg-ink active:scale-95"
                >
                  <X className="size-4" strokeWidth={2.6} aria-hidden="true" />
                </button>
                {index > 0 && (
                  <button
                    type="button"
                    onClick={() => makeCover(index)}
                    className="absolute inset-x-1.5 bottom-1.5 min-h-9 rounded-xl bg-white/95 px-2 py-1.5 text-[11px] font-extrabold text-ink shadow-sm backdrop-blur transition hover:bg-white active:scale-[0.97]"
                  >
                    {tf.makeCover}
                  </button>
                )}
              </div>
            ))}

            {images.length < 3 && (
              <button
                type="button"
                onClick={() => photoInput.current?.click()}
                disabled={uploadingCount > 0}
                className="flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-clay-300/80 bg-clay-50/60 px-2 text-center text-clay-700 transition hover:border-clay-400 hover:bg-clay-50 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
              >
                {uploadingCount > 0 ? (
                  <>
                    <Loader2 className="size-6 animate-spin" aria-hidden="true" />
                    <span className="text-xs font-extrabold leading-tight">{tf.uploading}</span>
                  </>
                ) : (
                  <>
                    <span className="grid size-10 place-items-center rounded-2xl bg-white text-clay-600 shadow-sm">
                      <Camera className="size-5" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-extrabold leading-tight">
                      {images.length === 0 ? tf.addPhoto : tf.addMorePhotos}
                    </span>
                  </>
                )}
              </button>
            )}
          </div>

          {photoError && (
            <p className="field-error mt-3" role="alert">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {photoErrorMessage(locale, photoError)}
            </p>
          )}
          {!photoError && fieldErrors.images && (
            <p className="field-error mt-3" role="alert">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {getFieldErrorMessage(locale, "images")}
            </p>
          )}
        </section>

        {/* AI helper */}
        <section className="card p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-clay-100 text-clay-700">
              <Sparkles className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">{tf.aiTitle}</h2>
              <p className="mt-1 text-sm leading-relaxed text-ink/55">{tf.aiHint}</p>
            </div>
          </div>

          <div className="mt-5 space-y-5">
            {remaining !== null && aiLimit !== null && (
              <div
                role={limitReached ? "alert" : undefined}
                className={cn(
                  "rounded-2xl border px-4 py-3 text-sm font-semibold leading-relaxed",
                  limitReached
                    ? "border-honey-300/80 bg-honey-50 text-[#7a4a08]"
                    : "border-ink/10 bg-cream-50 text-ink/65",
                )}
              >
                <p>
                  {limitReached
                    ? tf.aiLimitReached
                    : formatMessage(tf.aiUsageRemaining, {
                        remaining: formatNumber(remaining, locale),
                        limit: formatNumber(aiLimit, locale),
                      })}
                </p>
                {limitReached && aiResetAt && (
                  <p className="mt-1 text-xs font-semibold text-ink/50">
                    {formatMessage(tf.aiUsageReset, { date: formatDate(aiResetAt, locale) })}
                  </p>
                )}
              </div>
            )}

            <fieldset>
              <legend className="field-label">{tf.conditionLabel}</legend>
              <div className="grid grid-cols-2 gap-2">
                {CONDITION_VALUES.map((value) => {
                  const label =
                    value === "new"
                      ? tf.conditionNew
                      : value === "like_new"
                        ? tf.conditionLikeNew
                        : value === "used"
                          ? tf.conditionUsed
                          : tf.conditionRefurbished;
                  const active = condition === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCondition(value)}
                      className={cn(
                        "min-h-11 rounded-xl border px-3 py-2 text-sm font-bold transition active:scale-[0.98]",
                        active
                          ? "border-clay-500 bg-clay-50 text-clay-700 ring-2 ring-clay-500/15"
                          : "border-ink/10 bg-white text-ink/65 hover:border-ink/25",
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label htmlFor="ai-category-hint" className="field-label">
                {tf.categoryLabel}
              </label>
              <select
                id="ai-category-hint"
                value={categoryHint}
                onChange={(event) =>
                  setCategoryHint(event.target.value === "" ? "" : (event.target.value as Category))
                }
                className="field-input"
              >
                <option value="">{tf.categoryAuto}</option>
                {CATEGORY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option[locale]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="ai-extra-details" className="field-label mb-0">
                  {tf.detailsLabel}
                </label>
                <span className="text-xs font-semibold tabular-nums text-ink/40">
                  {extraDetails.length}/300
                </span>
              </div>
              <textarea
                id="ai-extra-details"
                value={extraDetails}
                onChange={(event) => setExtraDetails(event.target.value)}
                maxLength={300}
                rows={3}
                placeholder={tf.detailsPlaceholder}
                className="field-input mt-2 min-h-24 resize-y leading-relaxed"
              />
              <p className="field-hint">{tf.detailsHint}</p>
            </div>

            <button
              type="button"
              onClick={handleGenerate}
              disabled={!canUseAi}
              className="btn btn-primary min-h-13 w-full text-base"
            >
              {isGenerating ? (
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              ) : hasDraft ? (
                <RefreshCw className="size-5" aria-hidden="true" />
              ) : (
                <Sparkles className="size-5" aria-hidden="true" />
              )}
              {isGenerating ? tf.generating : hasDraft ? tf.regenerate : tf.generate}
            </button>

            {aiError && (
              <p className="field-error" role="alert">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {aiError}
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Right column: loading / empty preview / editable draft */}
      <div ref={fieldsRef} className="scroll-mt-20">
        {isGenerating ? (
          <GeneratingState locale={locale} />
        ) : !hasDraft ? (
          <section className="card border-dashed border-clay-200 bg-gradient-to-br from-white via-cream-50 to-honey-50 p-6 sm:p-8">
            <span className="grid size-14 place-items-center rounded-3xl bg-clay-100 text-clay-700">
              <Sparkles className="size-7" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-xl font-extrabold tracking-tight sm:text-2xl">{tf.previewTitle}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink/60">{tf.previewBody}</p>
            <ul className="mt-6 space-y-3">
              {[tf.previewBullet1, tf.previewBullet2, tf.previewBullet3, tf.previewBullet4].map((item) => (
                <li key={item} className="flex items-start gap-3 text-[15px] font-semibold text-ink/75">
                  <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-leaf-100 text-leaf-700">
                    <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-7 flex items-start gap-2.5 rounded-2xl border border-honey-200/70 bg-honey-50 px-4 py-3 text-sm leading-relaxed text-[#7a4a08]">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {tf.previewHint}
            </div>
          </section>
        ) : (
          <section className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">{tf.draftTitle}</h2>
                <p className="mt-1 text-sm leading-relaxed text-ink/55">{tf.draftHint}</p>
              </div>
              {notice && (
                <span
                  className={cn(
                    "badge",
                    notice.tone === "ai"
                      ? "border-leaf-300/70 bg-leaf-100 text-leaf-700"
                      : "border-honey-300/80 bg-honey-100 text-[#7a4a08]",
                  )}
                >
                  <Sparkles className="size-3.5" aria-hidden="true" />
                  {notice.badge}
                </span>
              )}
            </div>

            {notice && (
              <div
                className={cn(
                  "mt-4 flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold leading-relaxed",
                  notice.tone === "ai"
                    ? "border-leaf-200 bg-leaf-50 text-leaf-700"
                    : "border-honey-200 bg-honey-50 text-[#7a4a08]",
                )}
              >
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{notice.text}</span>
              </div>
            )}

            {saveError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold leading-relaxed text-red-800"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{saveError}</span>
              </div>
            )}

            <div className="mt-6 space-y-6">
              {/* English */}
              <div className="space-y-4">
                <div>
                  <label htmlFor="product-title-en" className="field-label">
                    {tf.titleEnLabel}
                  </label>
                  <input
                    id="product-title-en"
                    type="text"
                    value={titleEn}
                    onChange={(event) => {
                      setTitleEn(event.target.value);
                      clearError("titleEn");
                    }}
                    maxLength={120}
                    placeholder={tf.titlePlaceholderEn}
                    className={cn("field-input", fieldErrors.titleEn && "field-input-error")}
                    aria-invalid={Boolean(fieldErrors.titleEn)}
                  />
                  {fieldErrors.titleEn && (
                    <p className="field-error" role="alert">
                      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      {getFieldErrorMessage(locale, "titleEn")}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="product-desc-en" className="field-label">
                    {tf.descEnLabel}
                  </label>
                  <textarea
                    id="product-desc-en"
                    value={descriptionEn}
                    onChange={(event) => {
                      setDescriptionEn(event.target.value);
                      clearError("descriptionEn");
                    }}
                    rows={5}
                    maxLength={3000}
                    placeholder={tf.descPlaceholderEn}
                    className={cn("field-input min-h-32 resize-y py-3 leading-relaxed", fieldErrors.descriptionEn && "field-input-error")}
                    aria-invalid={Boolean(fieldErrors.descriptionEn)}
                  />
                  {fieldErrors.descriptionEn && (
                    <p className="field-error" role="alert">
                      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      {getFieldErrorMessage(locale, "descriptionEn")}
                    </p>
                  )}
                </div>
              </div>

              {/* Bangla */}
              <div className="space-y-4 rounded-2xl bg-cream-50/80 p-4">
                <div>
                  <label htmlFor="product-title-bn" className="field-label">
                    {tf.titleBnLabel}
                  </label>
                  <input
                    id="product-title-bn"
                    type="text"
                    lang="bn"
                    value={titleBn}
                    onChange={(event) => {
                      setTitleBn(event.target.value);
                      clearError("titleBn");
                    }}
                    maxLength={120}
                    placeholder={tf.titlePlaceholderBn}
                    className={cn("field-input", fieldErrors.titleBn && "field-input-error")}
                    aria-invalid={Boolean(fieldErrors.titleBn)}
                  />
                  {fieldErrors.titleBn && (
                    <p className="field-error" role="alert">
                      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      {getFieldErrorMessage(locale, "titleBn")}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="product-desc-bn" className="field-label">
                    {tf.descBnLabel}
                  </label>
                  <textarea
                    id="product-desc-bn"
                    lang="bn"
                    value={descriptionBn}
                    onChange={(event) => {
                      setDescriptionBn(event.target.value);
                      clearError("descriptionBn");
                    }}
                    rows={5}
                    maxLength={3000}
                    placeholder={tf.descPlaceholderBn}
                    className={cn("field-input min-h-32 resize-y py-3 leading-relaxed", fieldErrors.descriptionBn && "field-input-error")}
                    aria-invalid={Boolean(fieldErrors.descriptionBn)}
                  />
                  {fieldErrors.descriptionBn && (
                    <p className="field-error" role="alert">
                      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      {getFieldErrorMessage(locale, "descriptionBn")}
                    </p>
                  )}
                </div>
              </div>

              {/* Category + price */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="product-category" className="field-label">
                    {tf.categoryFieldLabel}
                  </label>
                  <select
                    id="product-category"
                    value={category}
                    onChange={(event) => {
                      setCategory(event.target.value as Category);
                      clearError("category");
                    }}
                    className={cn("field-input", fieldErrors.category && "field-input-error")}
                    aria-invalid={Boolean(fieldErrors.category)}
                  >
                    {CATEGORY_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option[locale]}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.category && (
                    <p className="field-error" role="alert">
                      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      {getFieldErrorMessage(locale, "category")}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="product-price" className="field-label">
                    {tf.priceLabel}
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base font-extrabold text-ink/40">
                      ৳
                    </span>
                    <input
                      id="product-price"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      value={price}
                      onChange={(event) => {
                        setPrice(event.target.value);
                        clearError("price");
                      }}
                      placeholder={tf.pricePlaceholder}
                      className={cn("field-input pl-9 font-bold", fieldErrors.price && "field-input-error")}
                      aria-invalid={Boolean(fieldErrors.price)}
                    />
                  </div>
                  {fieldErrors.price && (
                    <p className="field-error" role="alert">
                      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      {getFieldErrorMessage(locale, "price")}
                    </p>
                  )}
                  {priceMin !== null && priceMax !== null && suggestedPrice !== null && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-honey-100 px-3 py-1.5 text-xs font-bold leading-snug text-[#7a4a08]">
                        <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
                        {formatMessage(tf.priceSuggestion, {
                          min: formatTaka(priceMin, locale),
                          max: formatTaka(priceMax, locale),
                        })}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setPrice(String(suggestedPrice));
                          clearError("price");
                        }}
                        className="inline-flex min-h-9 items-center rounded-full border border-clay-200 bg-white px-3 py-1.5 text-xs font-extrabold text-clay-700 transition hover:bg-clay-50"
                      >
                        {formatMessage(tf.useSuggested, { price: formatTaka(suggestedPrice, locale) })}
                      </button>
                    </div>
                  )}
                  {!fieldErrors.price && <p className="field-hint">{tf.priceHint}</p>}
                </div>
              </div>

              {/* Tags */}
              <div>
                <div className="flex items-center gap-2">
                  <Tag className="size-4 text-clay-600" aria-hidden="true" />
                  <label htmlFor="product-tags" className="text-sm font-bold text-ink">
                    {tf.tagsLabel}
                  </label>
                </div>
                <p className="field-hint mb-2.5 mt-1">{tf.tagsHint}</p>
                {tags.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag) => (
                      <TagChip key={tag} tag={tag} locale={locale} onRemove={() => removeTag(tag)} />
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-ink/15 bg-cream-50 px-3 py-2.5 text-sm text-ink/50">
                    {tf.tagsEmpty}
                  </p>
                )}
                <div className="mt-2.5 flex gap-2">
                  <input
                    id="product-tags"
                    type="text"
                    value={tagInput}
                    onChange={(event) => setTagInput(event.target.value)}
                    onKeyDown={handleTagKeyDown}
                    maxLength={30}
                    placeholder={tf.tagPlaceholder}
                    className="field-input min-w-0 flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => addTags(tagInput)}
                    disabled={tagInput.trim() === "" || tags.length >= 10}
                    className="btn btn-soft min-h-[52px] shrink-0 px-4 text-sm"
                  >
                    <Plus className="size-4" strokeWidth={2.6} aria-hidden="true" />
                    {tf.addTag}
                  </button>
                </div>
                {fieldErrors.tags && (
                  <p className="field-error" role="alert">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    {getFieldErrorMessage(locale, "tags")}
                  </p>
                )}
              </div>

              {/* Visibility */}
              <div className="flex items-start justify-between gap-4 rounded-2xl border border-ink/10 bg-cream-50 p-4">
                <div>
                  <p id="product-status-label" className="text-sm font-extrabold text-ink">
                    {tf.statusLabel}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-ink/55">{tf.statusHint}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={status === "active"}
                  aria-labelledby="product-status-label"
                  onClick={() => setStatus((current) => (current === "active" ? "draft" : "active"))}
                  className={cn(
                    "relative mt-0.5 h-8 w-14 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-clay-500/25",
                    status === "active" ? "bg-leaf-600" : "bg-ink/20",
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-1 size-6 rounded-full bg-white shadow-sm transition-all",
                      status === "active" ? "left-7" : "left-1",
                    )}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={savePending || uploadingCount > 0}
              className="btn btn-primary mt-6 min-h-13 w-full text-base"
            >
              {savePending ? (
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              ) : (
                <Check className="size-5" strokeWidth={2.8} aria-hidden="true" />
              )}
              {savePending
                ? tf.saving
                : status === "active"
                  ? tf.saveActive
                  : tf.saveDraft}
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
