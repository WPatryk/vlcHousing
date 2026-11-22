import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { translations } from "@/lib/i18n/translations";
import localFont from "next/font/local";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { ServiceWorkerRegister } from "@/components/pwa/ServiceWorkerRegister";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#f3efe4",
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

const schibstedGrotesk = localFont({
  src: [
    { path: "./fonts/SchibstedGrotesk-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/SchibstedGrotesk-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/SchibstedGrotesk-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/SchibstedGrotesk-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-sans",
  display: "swap",
});

const youngSerif = localFont({
  src: "./fonts/YoungSerif-400.woff2",
  weight: "400",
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
    <html lang={language} className={`${schibstedGrotesk.variable} ${youngSerif.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-page text-text font-sans antialiased selection:bg-amber-200 selection:text-stone-900 min-h-screen">
        <LanguageProvider initialLanguage={language}>
          <ServiceWorkerRegister />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
