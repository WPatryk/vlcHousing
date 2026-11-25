
/**
 * Service Worker & Pyrenees Offline PWA Cache Configuration
 *
 * Implements Cache-First caching for static assets, fonts, icons, and stylesheets,
 * and Stale-While-Revalidate caching for pages and the statutory printable dossiers.
 * Export downloads always go to the network.
 */

const CACHE_VERSION = "v3";
export const STATIC_CACHE_NAME = `vlc-static-${CACHE_VERSION}`;
export const DOSSIERS_CACHE_NAME = `vlc-dossiers-${CACHE_VERSION}`;

export const ALL_CACHES = [
  STATIC_CACHE_NAME,
  DOSSIERS_CACHE_NAME,
] as const;

export type CacheBucket = typeof ALL_CACHES[number];
export type CacheStrategy = "cache-first" | "stale-while-revalidate" | "network-only" | "network-first";

export interface OfflineDossierManifestItem {
  id: string;
  nameEn: string;
  namePl: string;
  category: "housing" | "warsaw" | "pet" | "transit" | "landing";
  offlineReady: boolean;
  refPrefix: string;
}

/**
 * Returns initial application shell URLs to precache during service worker installation.
 */
export function getPrecacheUrls(): string[] {
  return [
    "/",
    "/manifest.json",
    "/icons/icon.svg",
    "/icons/icon-192.png",
    "/icons/icon-512.png",
    "/icons/icon-maskable-512.png",
    "/icons/apple-touch-icon.png",
  ];
}

function isExportUrl(url: string | URL): boolean {
  return new URL(url).pathname.startsWith("/api/export/");
}

/**
 * Checks if a URL points to static assets, web fonts, icons, or stylesheets.
 */
export function isStaticAssetUrl(url: string | URL): boolean {
  const urlStr = typeof url === "string" ? url : url.href;

  if (
    urlStr.includes("/_next/static/") ||
    urlStr.includes("/icons/") ||
    urlStr.includes("/mockups/") ||
    urlStr.includes("fonts.googleapis.com") ||
    urlStr.includes("fonts.gstatic.com")
  ) {
    return true;
  }

  // Check file extensions
  const cleanUrl = urlStr.split("?")[0].toLowerCase();
  return /\.(css|js|woff|woff2|ttf|eot|svg|png|jpg|jpeg|gif|webp|ico)$/.test(cleanUrl);
}

/**
 * Resolves the optimal caching strategy for a given URL and HTTP method.
 */
export function getCacheStrategy(
  url: string | URL,
  method = "GET"
): CacheStrategy {
  if (method.toUpperCase() !== "GET" || isExportUrl(url)) {
    return "network-only";
  }

  if (isStaticAssetUrl(url)) {
    return "cache-first";
  }

  return "stale-while-revalidate";
}

/**
 * Resolves the cache bucket name for a given URL.
 */
export function getCacheBucket(url: string | URL): CacheBucket | null {
  if (isExportUrl(url)) {
    return null;
  }

  if (isStaticAssetUrl(url)) {
    return STATIC_CACHE_NAME;
  }

  return DOSSIERS_CACHE_NAME;
}

/**
 * Statutory Pyrenees Offline Dossier Manifest
 * Consolidates all 6 official relocation dossiers and the foldable pocket card.
 */
export function getOfflineDossierManifest(): OfflineDossierManifestItem[] {
  return [
    {
      id: "solvency_dossier",
      nameEn: "Tenant Solvency Dossier (Seguro de Impago)",
      namePl: "Dossier Wypłacalności Najemcy (Seguro de Impago)",
      category: "housing",
      offlineReady: true,
      refPrefix: "VLC-SOLV",
    },
    {
      id: "warsaw_handover",
      nameEn: "Warsaw Handover Protocol (Protokół zdawczo-odbiorczy)",
      namePl: "Warszawski Protokół Zdawczo-Odbiorczy Mieszkania",
      category: "warsaw",
      offlineReady: true,
      refPrefix: "WAW-PROT",
    },
    {
      id: "pet_transit_pass",
      nameEn: "EU Pet Transit Compliance Pass & Travel Dossier",
      namePl: "Paszport Podróży Zwierzęcia UE & Zgodność Weterynaryjna",
      category: "pet",
      offlineReady: true,
      refPrefix: "PET-PASS",
    },
    {
      id: "dgt_matriculation",
      nameEn: "DGT Vehicle Matriculation & Modelo 06 Dossier",
      namePl: "Legalizacja Samochodu DGT & Zwolnienie Podatkowe Modelo 06",
      category: "landing",
      offlineReady: true,
      refPrefix: "DGT-M06",
    },
    {
      id: "lau_contract_audit",
      nameEn: "Valencia Rental Contract & LAU 12/2023 Audit Sheet",
      namePl: "Audyt Umowy Najmu w Walencji & Zgodność z LAU 12/2023",
      category: "housing",
      offlineReady: true,
      refPrefix: "LAU-AUDIT",
    },
  ];
}

/**
 * Checks if a dossier ID is part of the statutory Pyrenees offline bundle.
 */
export function isPyreneesDossier(id: string): boolean {
  return getOfflineDossierManifest().some((item) => item.id === id);
}
