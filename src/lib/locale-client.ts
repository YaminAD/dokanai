import { LOCALE_COOKIE, type Locale } from "./locale";

/** Writes the language cookie for one year. Safe to call from Client Components. */
export function writeLocaleCookie(locale: Locale): void {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}
