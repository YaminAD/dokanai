import "server-only";
import { cache } from "react";
import { createClient } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/config";
import type { AuthClaimsUser } from "./types";

/**
 * Reads and verifies the Supabase access token with getClaims().
 * Returns null when Supabase is not configured or no valid session exists.
 */
export const getAuthUser = cache(async (): Promise<AuthClaimsUser | null> => {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getClaims();
    if (error || !data?.claims?.sub) return null;

    const claims = data.claims as Record<string, unknown>;
    const rawMeta = claims.user_metadata;
    const meta =
      rawMeta && typeof rawMeta === "object" ? (rawMeta as Record<string, unknown>) : {};
    const email = typeof claims.email === "string" ? claims.email : null;
    const fullName =
      typeof meta.full_name === "string" && meta.full_name.trim()
        ? meta.full_name
        : typeof meta.name === "string" && meta.name.trim()
          ? meta.name
          : null;
    const avatarUrl = typeof meta.avatar_url === "string" ? meta.avatar_url : null;

    return { id: String(claims.sub), email, fullName, avatarUrl };
  } catch (error) {
    console.error("[DokanAI][auth] Could not read the session", error);
    return null;
  }
});
