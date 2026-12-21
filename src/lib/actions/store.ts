"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/types";
import { storeInputSchema } from "@/lib/validation";

export async function createStoreAction(input: unknown): Promise<ActionResult<{ slug: string }>> {
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const parsed = storeInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "validation",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const supabase = await createClient();

    const { data: existing } = await supabase
      .from("stores")
      .select("slug")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (existing) {
      return { ok: true, slug: (existing as { slug: string }).slug };
    }

    const { data, error } = await supabase
      .from("stores")
      .insert({
        owner_id: user.id,
        name: parsed.data.name,
        slug: parsed.data.slug,
        whatsapp_number: parsed.data.whatsappNumber,
        logo_url: parsed.data.logoUrl ?? null,
      })
      .select("slug")
      .single();

    if (error) {
      if (error.code === "23505") {
        return {
          ok: false,
          error: "slug_taken",
          fieldErrors: { slug: ["slug_taken"] },
        };
      }
      console.error("[DokanAI][store] Could not create store", error.message);
      return { ok: false, error: "generic" };
    }

    revalidatePath("/dashboard", "layout");
    return { ok: true, slug: (data as { slug: string }).slug };
  } catch (error) {
    console.error("[DokanAI][store] Unexpected error", error);
    return { ok: false, error: "generic" };
  }
}
