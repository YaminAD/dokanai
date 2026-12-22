import "server-only";
import { getAuthUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { AiUsage } from "@/lib/types";

export const AI_LIMIT_REACHED_ERROR = "Monthly AI listing limit reached";

const DEFAULT_AI_LIMIT = 50;

type UsageRow = {
  ai_generation_limit: number | null;
  ai_generations_used_this_month: number | null;
  ai_usage_reset_at: string | null;
};

type UsageRpcResult = {
  ok?: boolean;
  limit?: number;
  used?: number;
  remaining?: number;
  reset_at?: string | null;
};

/**
 * Start of the next Dhaka calendar month (Asia/Dhaka is UTC+6, no DST).
 * The SQL reset helper computes the same value with Asia/Dhaka time zone rules.
 */
export function nextDhakaMonthStart(now: Date = new Date()): Date {
  const dhaka = new Date(now.getTime() + 6 * 60 * 60 * 1000);
  const year = dhaka.getUTCFullYear();
  const month = dhaka.getUTCMonth();
  return new Date(Date.UTC(year, month + 1, 1, 0, 0, 0) - 6 * 60 * 60 * 1000);
}

/**
 * Resets the logged-in seller's monthly AI counter when ai_usage_reset_at has
 * passed. Uses the security-definer RPC, which also sets the next reset date
 * to the start of the next Dhaka calendar month.
 */
export async function resetAiUsageIfDue(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("reset_ai_usage_if_due");
    if (error) {
      console.error("[DokanAI][ai] Could not reset AI usage", error.message);
      return false;
    }
    return true;
  } catch (error) {
    console.error("[DokanAI][ai] Unexpected AI usage reset error", error);
    return false;
  }
}

/**
 * Reads the logged-in seller's AI usage from their own store row (allowed by
 * the stores select policy). Resets the counter first when the month rolled over.
 */
export async function getAiUsage(): Promise<AiUsage | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const user = await getAuthUser();
    if (!user) return null;

    await resetAiUsageIfDue();

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("stores")
      .select("ai_generation_limit, ai_generations_used_this_month, ai_usage_reset_at")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (error) {
      console.error("[DokanAI][ai] Could not read AI usage", error.message);
      return null;
    }
    if (!data) return null;

    const row = data as UsageRow;
    const limit = Number(row.ai_generation_limit ?? DEFAULT_AI_LIMIT);
    const used = Number(row.ai_generations_used_this_month ?? 0);
    return {
      limit,
      used,
      remaining: Math.max(limit - used, 0),
      resetAt: row.ai_usage_reset_at ?? null,
    };
  } catch (error) {
    console.error("[DokanAI][ai] Unexpected AI usage read error", error);
    return null;
  }
}

/**
 * Increments the counter through a security-definer RPC after a successful
 * generation. Never called when the provider/mock generation did not succeed.
 */
export async function incrementAiGeneration(): Promise<AiUsage | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("increment_ai_generation");
    if (error) {
      console.error("[DokanAI][ai] Could not increment AI usage", error.message);
      return null;
    }

    const payload = (data ?? null) as UsageRpcResult | null;
    if (!payload?.ok) return null;

    const limit = Number(payload.limit ?? DEFAULT_AI_LIMIT);
    const used = Number(payload.used ?? 0);
    return {
      limit,
      used,
      remaining: Math.max(Number(payload.remaining ?? limit - used), 0),
      resetAt: payload.reset_at ?? null,
    };
  } catch (error) {
    console.error("[DokanAI][ai] Unexpected AI usage increment error", error);
    return null;
  }
}
