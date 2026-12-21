"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { getMyStore } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";
import { productInputSchema } from "@/lib/validation";

export type SaveProductResult = { ok: true; redirectTo: string } | Extract<ActionResult, { ok: false }>;

const productIdSchema = z.string().uuid();

export async function saveProductAction(input: unknown): Promise<SaveProductResult> {
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const parsed = productInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "validation",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const raw = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  let productId: string | null = null;
  if (raw.productId !== undefined && raw.productId !== null && raw.productId !== "") {
    const idParsed = productIdSchema.safeParse(raw.productId);
    if (!idParsed.success) return { ok: false, error: "not_found" };
    productId = idParsed.data;
  }

  const store = await getMyStore();
  if (!store) return { ok: false, error: "store_missing" };

  const data = parsed.data;
  const row = {
    title_en: data.titleEn,
    title_bn: data.titleBn,
    description_en: data.descriptionEn,
    description_bn: data.descriptionBn,
    price: data.price,
    category: data.category,
    tags: data.tags,
    images: data.images,
    status: data.status,
  };

  try {
    const supabase = await createClient();

    if (productId) {
      const { data: updated, error } = await supabase
        .from("products")
        .update(row)
        .eq("id", productId)
        .eq("store_id", store.id)
        .select("id")
        .maybeSingle();

      if (error) {
        console.error("[DokanAI][products] Could not update product", error.message);
        return { ok: false, error: "generic" };
      }
      if (!updated) return { ok: false, error: "not_found" };
    } else {
      const { error } = await supabase.from("products").insert({
        ...row,
        store_id: store.id,
      });
      if (error) {
        console.error("[DokanAI][products] Could not create product", error.message);
        return { ok: false, error: "generic" };
      }
    }
  } catch (error) {
    console.error("[DokanAI][products] Unexpected save error", error);
    return { ok: false, error: "generic" };
  }

  revalidatePath("/dashboard", "layout");
  revalidatePath(`/s/${store.slug}`);
  if (productId) revalidatePath(`/order/${productId}`);

  const resultKey = productId ? "updated" : data.status === "active" ? "created" : "draft";
  return { ok: true, redirectTo: `/dashboard/products?${resultKey}=1` };
}

export async function deleteProductAction(productId: string): Promise<ActionResult> {
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const parsedId = productIdSchema.safeParse(productId);
  if (!parsedId.success) return { ok: false, error: "not_found" };

  const store = await getMyStore();
  if (!store) return { ok: false, error: "store_missing" };

  try {
    const supabase = await createClient();
    const { data: deleted, error } = await supabase
      .from("products")
      .delete()
      .eq("id", parsedId.data)
      .eq("store_id", store.id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("[DokanAI][products] Could not delete product", error.message);
      return { ok: false, error: "generic" };
    }
    if (!deleted) return { ok: false, error: "not_found" };
  } catch (error) {
    console.error("[DokanAI][products] Unexpected delete error", error);
    return { ok: false, error: "generic" };
  }

  revalidatePath("/dashboard", "layout");
  revalidatePath(`/s/${store.slug}`);
  revalidatePath(`/order/${parsedId.data}`);
  return { ok: true };
}
