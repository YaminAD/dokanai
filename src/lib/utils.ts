import type { Locale } from "./locale";

export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

export function makeSlugCandidate(value: string): string {
  const base = slugify(value);
  if (base.length >= 3) return base;
  const suffix = Math.random().toString(36).slice(2, 6);
  return `shop-${suffix}`;
}

export function safeNextPath(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  return value;
}

export function formatNumber(value: number, locale: Locale = "en"): string {
  return new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-US").format(value);
}

export function formatTaka(value: number, locale: Locale = "en"): string {
  return `৳${formatNumber(Math.round(value), locale)}`;
}

export function truncate(value: string, max = 90): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}

export function initials(value: string): string {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "D";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function shortOrderId(id: string): string {
  return `#${id.slice(0, 8).toUpperCase()}`;
}

/**
 * Accepts 01XXXXXXXXX, 8801XXXXXXXXX, +8801XXXXXXXXX or 1XXXXXXXXX
 * and returns +8801XXXXXXXXX, or null for an invalid number.
 */
export function normalizeBdPhone(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("880")) digits = digits.slice(3);
  else if (digits.startsWith("0")) digits = digits.slice(1);
  if (!/^1[3-9]\d{8}$/.test(digits)) return null;
  return `+880${digits}`;
}

export function bdPhoneDigits(input: string): string | null {
  const normalized = normalizeBdPhone(input);
  return normalized ? normalized.replace("+", "") : null;
}

export function getAppUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

export function toAbsoluteUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return `${getAppUrl()}${url.startsWith("/") ? "" : "/"}${url}`;
}

export function catalogUrl(slug: string): string {
  return `${getAppUrl()}/s/${slug}`;
}

export function orderFormUrl(productId: string): string {
  return `${getAppUrl()}/order/${productId}`;
}

export function buildWhatsAppUrl(number: string, message: string): string {
  const digits = bdPhoneDigits(number) ?? number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildCatalogOrderMessage(input: {
  productTitle: string;
  price: number;
  orderUrl: string;
  locale?: Locale;
}): string {
  const { productTitle, price, orderUrl, locale = "en" } = input;
  if (locale === "bn") {
    return [
      "আসসালামু আলাইকুম! আমি এই পণ্যটি অর্ডার করতে চাই:",
      "",
      `🛍️ ${productTitle}`,
      `💰 দাম: ${formatTaka(price, "bn")}`,
      "",
      `📝 অর্ডার ফর্ম: ${orderUrl}`,
    ].join("\n");
  }
  return [
    "Assalamu Alaikum! I would like to order this product:",
    "",
    `🛍️ ${productTitle}`,
    `💰 Price: ${formatTaka(price, "en")}`,
    "",
    `📝 Order form: ${orderUrl}`,
  ].join("\n");
}

export function buildSellerOrderMessage(input: {
  orderId: string;
  productTitle: string;
  price: number;
  quantity: number;
  customerName: string;
  customerPhone: string;
  address: string;
  notes?: string;
}): string {
  const total = input.price * input.quantity;
  const lines = [
    "নতুন অর্ডার — DokanAI",
    `অর্ডার নম্বর: ${shortOrderId(input.orderId)}`,
    "",
    `পণ্য: ${input.productTitle}`,
    `পরিমাণ: ${input.quantity}`,
    `মোট দাম: ${formatTaka(total, "bn")} (ডেলিভারি খরচ ছাড়া)`,
    "",
    `নাম: ${input.customerName}`,
    `ফোন: ${input.customerPhone}`,
    `ঠিকানা: ${input.address}`,
  ];
  if (input.notes?.trim()) lines.push(`নোট: ${input.notes.trim()}`);
  return lines.join("\n");
}

export function dhakaDayKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function getDhakaDayKeys(days = 7): string[] {
  const now = Date.now();
  const keys: string[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    keys.push(dhakaDayKey(new Date(now - offset * 24 * 60 * 60 * 1000)));
  }
  return keys;
}

export function formatWeekday(dayKey: string, locale: Locale): string {
  const date = new Date(`${dayKey}T12:00:00+06:00`);
  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
    weekday: "short",
    timeZone: "Asia/Dhaka",
  }).format(date);
}

export function formatDate(value: string, locale: Locale, withTime = false): string {
  const date = new Date(value);
  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
    timeZone: "Asia/Dhaka",
  }).format(date);
}
