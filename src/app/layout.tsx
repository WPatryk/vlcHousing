import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { translations } from "@/lib/i18n/translations";
import localFont from "next/font/local";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { ServiceWorkerRegister } from "@/components/pwa/ServiceWorkerRegister";
import "leaflet/dist/leaflet.css";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#FAF8F5",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

const baseMetadata: Metadata = {
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Valencia Atelier",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.svg", sizes: "192x192", type: "image/svg+xml" },
      { url: "/icons/icon-512.svg", sizes: "512x512", type: "image/svg+xml" },
    ],
    apple: [
      { url: "/icons/icon-192.svg", sizes: "192x192", type: "image/svg+xml" },
    ],
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const language = (await cookies()).get("vlc_lang")?.value === "pl" ? "pl" : "en";
  return {
    ...baseMetadata,
    title: translations[language].shared.pageTitle,
    description: translations[language].shared.pageDescription,
  };
}

const plusJakartaSans = localFont({
  src: [
    { path: "./fonts/PlusJakartaSans-normal-latin-ext.woff2", weight: "300 800", style: "normal" },
    { path: "./fonts/PlusJakartaSans-normal-latin.woff2", weight: "300 800", style: "normal" },
  ],
  variable: "--font-sans",
  display: "swap",
});

const newsreader = localFont({
  src: [
    { path: "./fonts/Newsreader-normal-latin-ext.woff2", weight: "400 700", style: "normal" },
    { path: "./fonts/Newsreader-normal-latin.woff2", weight: "400 700", style: "normal" },
    { path: "./fonts/Newsreader-italic-latin-ext.woff2", weight: "400 700", style: "italic" },
    { path: "./fonts/Newsreader-italic-latin.woff2", weight: "400 700", style: "italic" },
  ],
  variable: "--font-serif",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: [
    { path: "./fonts/JetBrainsMono-normal-latin-ext.woff2", weight: "400 700", style: "normal" },
    { path: "./fonts/JetBrainsMono-normal-latin.woff2", weight: "400 700", style: "normal" },
  ],
  variable: "--font-mono",
  display: "swap",
});

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const language = (await cookies()).get("vlc_lang")?.value === "pl" ? "pl" : "en";
  return (
    <html lang={language} className={`${plusJakartaSans.variable} ${newsreader.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-[#FAF8F5] text-stone-900 font-sans antialiased selection:bg-amber-200 selection:text-stone-900 min-h-screen">
        <LanguageProvider initialLanguage={language}>
          <ServiceWorkerRegister />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
