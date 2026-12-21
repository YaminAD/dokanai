"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { getMyStore } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult, OrderActionState, Product } from "@/lib/types";
import { buildSellerOrderMessage, buildWhatsAppUrl } from "@/lib/utils";
import { orderFormSchema, orderStatusUpdateSchema } from "@/lib/validation";

/**
 * Public order submission. Uses the anon Supabase client; the INSERT policy
 * accepts only orders for active products and always starts them as "new".
 */
export async function createOrderAction(
  _previousState: OrderActionState,
  formData: FormData,
): Promise<OrderActionState> {
  const parsed = orderFormSchema.safeParse({
    productId: formData.get("productId"),
    customerName: formData.get("customerName"),
    customerPhone: formData.get("customerPhone"),
    quantity: formData.get("quantity"),
    address: formData.get("address"),
    notes: formData.get("notes") ?? "",
  });

  if (!parsed.success) {
    const fieldErrors = z.flattenError(parsed.error).fieldErrors as Record<
      string,
      string[] | undefined
    >;
    if (fieldErrors.productId) {
      return { status: "error", error: "unavailable", fieldErrors };
    }
    return { status: "error", error: "validation", fieldErrors };
  }

  try {
    const supabase = await createClient();

    const { data: productRow, error: productError } = await supabase
      .from("products")
      .select("id, store_id, title_en, title_bn, price, status")
      .eq("id", parsed.data.productId)
      .eq("status", "active")
      .maybeSingle();

    if (productError) {
      console.error("[DokanAI][orders] Could not load product for order", productError.message);
      return { status: "error", error: "generic" };
    }
    if (!productRow) {
      return { status: "error", error: "unavailable" };
    }
    const product = productRow as Pick<Product, "id" | "store_id" | "title_en" | "title_bn" | "price" | "status">;

    const { data: storeRow, error: storeError } = await supabase
      .from("stores")
      .select("whatsapp_number")
      .eq("id", product.store_id)
      .maybeSingle();

    if (storeError || !storeRow) {
      console.error("[DokanAI][orders] Could not load store for order", storeError?.message);
      return { status: "error", error: "generic" };
    }

    const orderId = crypto.randomUUID();
    const { error: insertError } = await supabase.from("orders").insert({
      id: orderId,
      store_id: product.store_id,
      product_id: product.id,
      customer_name: parsed.data.customerName,
      customer_phone: parsed.data.customerPhone,
      quantity: parsed.data.quantity,
      address: parsed.data.address,
      notes: parsed.data.notes || null,
      status: "new",
    });

    if (insertError) {
      console.error("[DokanAI][orders] Could not save order", insertError.message);
      return { status: "error", error: "generic" };
    }

    revalidatePath("/dashboard", "layout");

    const message = buildSellerOrderMessage({
      orderId,
      productTitle: product.title_en,
      price: product.price,
      quantity: parsed.data.quantity,
      customerName: parsed.data.customerName,
      customerPhone: parsed.data.customerPhone,
      address: parsed.data.address,
      notes: parsed.data.notes,
    });

    return {
      status: "success",
      orderId,
      whatsappUrl: buildWhatsAppUrl((storeRow as { whatsapp_number: string }).whatsapp_number, message),
    };
  } catch (error) {
    console.error("[DokanAI][orders] Unexpected order error", error);
    return { status: "error", error: "generic" };
  }
}

export async function updateOrderStatusAction(input: unknown): Promise<ActionResult> {
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const parsed = orderStatusUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "validation",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const store = await getMyStore();
  if (!store) return { ok: false, error: "store_missing" };

  try {
    const supabase = await createClient();
    const { data: updated, error } = await supabase
      .from("orders")
      .update({ status: parsed.data.status })
      .eq("id", parsed.data.orderId)
      .eq("store_id", store.id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("[DokanAI][orders] Could not update order status", error.message);
      return { ok: false, error: "generic" };
    }
    if (!updated) return { ok: false, error: "not_found" };
  } catch (error) {
    console.error("[DokanAI][orders] Unexpected status update error", error);
    return { ok: false, error: "generic" };
  }

  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

