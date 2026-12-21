import { z } from "zod";
import { CATEGORY_VALUES, CONDITION_VALUES } from "./catalog";
import { normalizeBdPhone } from "./utils";

export const orderStatusValues = ["new", "confirmed", "delivered"] as const;

export const imageUrlSchema = z
  .string()
  .trim()
  .min(1, "image_required")
  .max(700, "image_too_long")
  .refine(
    (value) => /^https?:\/\/[^\s]+$/i.test(value) || /^\/demo\/[a-z0-9._/-]+$/i.test(value),
    { message: "invalid_image" },
  );

export const generateListingInputSchema = z.object({
  images: z.array(imageUrlSchema).min(1, "photo_required").max(3, "too_many_photos"),
  condition: z.enum(CONDITION_VALUES).default("new"),
  categoryHint: z.enum(CATEGORY_VALUES).nullable().optional(),
  extraDetails: z.string().trim().max(300, "details_too_long").nullable().optional(),
});

export type GenerateListingInput = z.infer<typeof generateListingInputSchema>;

export const productInputSchema = z.object({
  titleEn: z.string().trim().min(3, "title_too_short").max(120, "title_too_long"),
  titleBn: z.string().trim().min(2, "title_too_short").max(120, "title_too_long"),
  descriptionEn: z.string().trim().min(20, "description_too_short").max(3000, "description_too_long"),
  descriptionBn: z.string().trim().min(10, "description_too_short").max(3000, "description_too_long"),
  price: z.coerce.number().int("price_invalid").min(1, "price_invalid").max(10_000_000, "price_invalid"),
  category: z.enum(CATEGORY_VALUES),
  tags: z
    .array(z.string().trim().min(1, "tag_empty").max(30, "tag_too_long"))
    .min(1, "tag_required")
    .max(10, "too_many_tags")
    .transform((tags) =>
      Array.from(new Set(tags.map((tag) => tag.replace(/^#+/, "").trim().toLowerCase()).filter(Boolean))),
    ),
  images: z.array(imageUrlSchema).min(1, "photo_required").max(3, "too_many_photos"),
  status: z.enum(["active", "draft"]),
});

export type ProductInput = z.infer<typeof productInputSchema>;

export const storeInputSchema = z.object({
  name: z.string().trim().min(2, "store_name_short").max(60, "store_name_long"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "slug_invalid")
    .max(40, "slug_invalid")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug_invalid"),
  whatsappNumber: z.string().trim().min(6, "whatsapp_invalid").transform((value, ctx) => {
    const normalized = normalizeBdPhone(value);
    if (!normalized) {
      ctx.addIssue({ code: "custom", message: "whatsapp_invalid" });
      return z.NEVER;
    }
    return normalized;
  }),
  logoUrl: imageUrlSchema.nullable().optional(),
});

export type StoreInput = z.infer<typeof storeInputSchema>;

export const orderFormSchema = z.object({
  productId: z.string().uuid("product_unavailable"),
  customerName: z.string().trim().min(2, "name_invalid").max(80, "name_too_long"),
  customerPhone: z.string().trim().min(6, "phone_invalid").transform((value, ctx) => {
    const normalized = normalizeBdPhone(value);
    if (!normalized) {
      ctx.addIssue({ code: "custom", message: "phone_invalid" });
      return z.NEVER;
    }
    return normalized;
  }),
  quantity: z.coerce.number().int("quantity_invalid").min(1, "quantity_invalid").max(20, "quantity_invalid"),
  address: z.string().trim().min(10, "address_short").max(300, "address_long"),
  notes: z.string().trim().max(500, "notes_long").optional().default(""),
});

export const orderStatusUpdateSchema = z.object({
  orderId: z.string().uuid("order_invalid"),
  status: z.enum(orderStatusValues, { message: "status_invalid" }),
});
