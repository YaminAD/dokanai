import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/hind-siliguri/400.css";
import "@fontsource/hind-siliguri/500.css";
import "@fontsource/hind-siliguri/600.css";
import "@fontsource/hind-siliguri/700.css";
import "./globals.css";
import { getDictionary } from "@/lib/dictionary";
import { getLocale } from "@/lib/i18n";

export const metadata: Metadata = {
  title: {
    default: "DokanAI — Your shop, with AI by your side",
    template: "%s · DokanAI",
  },
  description:
    "Upload a product photo. DokanAI writes your Bangla and English listing, gives you a catalog link, and keeps every WhatsApp order in one simple dashboard.",
  applicationName: "DokanAI",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fffaf3",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const t = getDictionary(locale);

  return (
    <html lang={locale}>
      <head>
        <meta name="description" content={t.meta.description} />
      </head>
      <body
        className={`min-h-screen bg-cream-50 text-ink antialiased ${
          locale === "bn" ? "font-bangla" : "font-sans"
        }`}
      >
        {children}
      </body>
    </html>
  );
}
