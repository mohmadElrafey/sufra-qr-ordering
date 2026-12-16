import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { dictionaryFor } from "@/i18n";
import { directionOf } from "@/i18n/locale";
import { LocaleProvider } from "@/i18n/provider";
import { requestLocale } from "@/server/session";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { app } = dictionaryFor(await requestLocale());
  return {
    title: app.title,
    description: app.description,
    applicationName: app.name,
    openGraph: {
      title: app.title,
      description: app.description,
      siteName: app.name,
      type: "website",
    },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { themeColor: "#fbfcfa", colorScheme: "light" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await requestLocale();
  return (
    <html lang={locale} dir={directionOf(locale)}>
      <body>
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
