import { z } from "zod";
import { CATEGORY_VALUES } from "../catalog";

export const aiNoticeValues = ["missing_api_key", "mock_mode", "provider_error"] as const;
export type AiNotice = (typeof aiNoticeValues)[number];

/**
 * Normalized, sellable draft returned by the AI layer.
 * Both the real provider response and the mock fallback must pass this schema.
 */
export const listingOutputSchema = z
  .object({
    title_en: z.string().trim().min(3).max(120),
    title_bn: z.string().trim().min(2).max(120),
    description_en: z.string().trim().min(20).max(3000),
    description_bn: z.string().trim().min(10).max(3000),
    category: z.enum(CATEGORY_VALUES),
    tags: z
      .array(z.string().trim().min(1).max(30))
      .min(5)
      .transform((tags) =>
        Array.from(new Set(tags.map((tag) => tag.replace(/^#+/, "").trim().toLowerCase()).filter(Boolean))).slice(0, 8),
      )
      .pipe(z.array(z.string()).min(5).max(8)),
    price_min: z.coerce.number().int().min(10).max(10_000_000),
    price_max: z.coerce.number().int().min(10).max(10_000_000),
  })
  .refine((listing) => listing.price_max >= listing.price_min, {
    message: "price_range_invalid",
    path: ["price_max"],
  });

export type ProductListing = z.infer<typeof listingOutputSchema>;

export const generationMetaSchema = z.object({
  source: z.enum(["ai", "mock"]),
  provider: z.string(),
  model: z.string(),
  notice: z.enum(aiNoticeValues).optional(),
});

export type GenerationMeta = z.infer<typeof generationMetaSchema>;

export const generationResultSchema = z.object({
  listing: listingOutputSchema,
  meta: generationMetaSchema,
});

export type GenerationResult = z.infer<typeof generationResultSchema>;
