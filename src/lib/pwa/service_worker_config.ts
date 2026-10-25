import { DEFAULT_ROUTE_DISTANCE_LABEL } from "@/lib/routes/route_catalog";

/**
 * Service Worker & Pyrenees Offline PWA Cache Configuration
 *
 * Implements Cache-First caching for static assets, fonts, icons, and stylesheets,
 * and Stale-While-Revalidate caching for the 6 statutory printable dossiers,
 * export APIs, and Route A map tiles to ensure 100% offline resilience during
 * Pyrenees mountain passes and border crossing network dead zones.
 */

export const STATIC_CACHE_NAME = "vlc-static-v1";
export const DOSSIERS_CACHE_NAME = "vlc-dossiers-v1";
export const TILES_CACHE_NAME = "vlc-tiles-v1";

export const ALL_CACHES = [
  STATIC_CACHE_NAME,
  DOSSIERS_CACHE_NAME,
  TILES_CACHE_NAME,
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
    "/icons/icon-192.svg",
    "/icons/icon-512.svg",
  ];
}

/**
 * Checks if a URL points to an OpenStreetMap or CartoDB map tile.
 */
export function isMapTileUrl(url: string | URL): boolean {
  const urlStr = typeof url === "string" ? url : url.href;
  return (
    urlStr.includes("tile.openstreetmap.org") ||
    urlStr.includes("basemaps.cartocdn.com") ||
    urlStr.includes("tile.osm.org")
  );
}

/**
 * Checks if a URL points to static assets, web fonts, icons, or stylesheets.
 */
export function isStaticAssetUrl(url: string | URL): boolean {
  if (isMapTileUrl(url)) {
    return false;
  }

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
  if (method.toUpperCase() !== "GET") {
    return "network-only";
  }

  if (isMapTileUrl(url)) {
    return "stale-while-revalidate";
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
  if (isMapTileUrl(url)) {
    return TILES_CACHE_NAME;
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
      id: "road_emergency_dossier",
      nameEn: `Route A ${DEFAULT_ROUTE_DISTANCE_LABEL} Road Trip & Emergency Dossier`,
      namePl: `Trasa A ${DEFAULT_ROUTE_DISTANCE_LABEL}: Karta Drogowa & Procedury Awaryjne`,
      category: "transit",
      offlineReady: true,
      refPrefix: "ROAD-EMERG",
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
    {
      id: "transit_pocket_card",
      nameEn: "Mobile Offline Transit Pocket Card & Road Dossier",
      namePl: "Kieszonkowa Karta Tranzytowa Offline & Dossier Drogowe",
      category: "transit",
      offlineReady: true,
      refPrefix: "ROAD-POCKET",
    },
  ];
}

/**
 * Checks if a dossier ID is part of the statutory Pyrenees offline bundle.
 */
export function isPyreneesDossier(id: string): boolean {
  return getOfflineDossierManifest().some((item) => item.id === id);
}
