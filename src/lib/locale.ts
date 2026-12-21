export type Locale = "en" | "bn";

export const LOCALE_COOKIE = "dokanai_lang";
export const DEFAULT_LOCALE: Locale = "en";

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "en" || value === "bn";
}
