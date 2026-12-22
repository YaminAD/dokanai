"use server";

import { z } from "zod";
import { getAuthUser } from "@/lib/auth";
import { generateProductListing } from "@/lib/ai/generate-listing";
import { AI_LIMIT_REACHED_ERROR } from "@/lib/ai/usage";
import type { GenerationResult } from "@/lib/ai/schema";
import type { ActionFailure } from "@/lib/types";
import { generateListingInputSchema } from "@/lib/validation";

export type GenerateListingResult = { ok: true; result: GenerationResult } | ActionFailure;

export async function generateListingAction(input: unknown): Promise<GenerateListingResult> {
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "unauthorized" };

  const parsed = generateListingInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "validation",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const result = await generateProductListing(parsed.data);
    if (result.meta.source === "mock") {
      // A short pause makes the loading state visible while sample drafts are prepared.
      await new Promise((resolve) => setTimeout(resolve, 650));
    }
    return { ok: true, result };
  } catch (error) {
    if (error instanceof Error && error.message === AI_LIMIT_REACHED_ERROR) {
      return { ok: false, error: "ai_limit_reached", message: AI_LIMIT_REACHED_ERROR };
    }
    console.error("[DokanAI][generate] Listing generation failed", error);
    return { ok: false, error: "ai_failed" };
  }
}
