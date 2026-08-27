import type { Metadata } from "next";
import "leaflet/dist/leaflet.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "🇪🇸 Warsaw ➔ Valencia Relocation & Housing Command Center",
  description: "Centralized mission control for Patryk & Marlena: Valencia rental hunting, multi-channel cargo, pet transit dossier, and road-trip planning.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-slate-900 text-slate-100 antialiased selection:bg-indigo-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
