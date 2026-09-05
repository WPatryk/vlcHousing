import { describe, it, expect } from "vitest";
import {
  STATIC_CACHE_NAME,
  DOSSIERS_CACHE_NAME,
  TILES_CACHE_NAME,
  ALL_CACHES,
  getPrecacheUrls,
  getCacheStrategy,
  getCacheBucket,
  isMapTileUrl,
  isStaticAssetUrl,
  getOfflineDossierManifest,
  isPyreneesDossier,
} from "./service_worker_config";

describe("PWA Service Worker & Pyrenees Offline Cache Configuration", () => {
  describe("Cache Names & Buckets", () => {
    it("defines distinct cache buckets for static assets, dossiers, and map tiles", () => {
      expect(STATIC_CACHE_NAME).toBe("vlc-static-v1");
      expect(DOSSIERS_CACHE_NAME).toBe("vlc-dossiers-v1");
      expect(TILES_CACHE_NAME).toBe("vlc-tiles-v1");
      expect(ALL_CACHES).toEqual([
        STATIC_CACHE_NAME,
        DOSSIERS_CACHE_NAME,
        TILES_CACHE_NAME,
      ]);
    });

    it("specifies core application shell URLs for initial precaching", () => {
      const precacheUrls = getPrecacheUrls();
      expect(precacheUrls).toContain("/");
      expect(precacheUrls).toContain("/manifest.json");
      expect(precacheUrls).toContain("/icons/icon-192.svg");
      expect(precacheUrls).toContain("/icons/icon-512.svg");
      expect(precacheUrls.length).toBeGreaterThanOrEqual(4);
    });
  });

  describe("Cache Strategy Resolution (Cache-First vs Stale-While-Revalidate vs Network-Only)", () => {
    it("assigns Cache-First strategy to static assets, fonts, icons, and stylesheets", () => {
      expect(getCacheStrategy("http://localhost:3000/_next/static/chunks/app.js")).toBe("cache-first");
      expect(getCacheStrategy("http://localhost:3000/icons/icon-192.svg")).toBe("cache-first");
      expect(getCacheStrategy("http://localhost:3000/mockups/mockup_warm_atelier.jpg")).toBe("cache-first");
      expect(getCacheStrategy("https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans")).toBe("cache-first");
      expect(getCacheStrategy("https://fonts.gstatic.com/s/plusjakartasans/v8/font.woff2")).toBe("cache-first");
      expect(getCacheStrategy("http://localhost:3000/globals.css")).toBe("cache-first");
    });

    it("assigns Stale-While-Revalidate strategy to statutory dossiers, export endpoints, and map tiles", () => {
      expect(getCacheStrategy("http://localhost:3000/api/export/calendar")).toBe("stale-while-revalidate");
      expect(getCacheStrategy("http://localhost:3000/api/export/backup")).toBe("stale-while-revalidate");
      expect(getCacheStrategy("http://localhost:3000/api/export/todoist")).toBe("stale-while-revalidate");
      expect(getCacheStrategy("http://localhost:3000/api/diagnostics/health")).toBe("stale-while-revalidate");
      expect(getCacheStrategy("https://tile.openstreetmap.org/7/65/42.png")).toBe("stale-while-revalidate");
      expect(getCacheStrategy("https://a.basemaps.cartocdn.com/rastertiles/voyager/7/65/42.png")).toBe("stale-while-revalidate");
      expect(getCacheStrategy("http://localhost:3000/")).toBe("stale-while-revalidate");
      expect(getCacheStrategy("http://localhost:3000/login")).toBe("stale-while-revalidate");
    });

    it("assigns Network-Only to non-GET requests or mutation endpoints", () => {
      expect(getCacheStrategy("http://localhost:3000/api/ingest/property", "POST")).toBe("network-only");
      expect(getCacheStrategy("http://localhost:3000/api/login", "POST")).toBe("network-only");
    });
  });

  describe("Cache Bucket Allocation", () => {
    it("routes map tiles into TILES_CACHE_NAME", () => {
      expect(getCacheBucket("https://tile.openstreetmap.org/10/512/256.png")).toBe(TILES_CACHE_NAME);
      expect(getCacheBucket("https://b.basemaps.cartocdn.com/rastertiles/voyager/10/512/256.png")).toBe(TILES_CACHE_NAME);
      expect(getCacheBucket("https://tile.osm.org/10/512/256.png")).toBe(TILES_CACHE_NAME);
    });

    it("routes static assets into STATIC_CACHE_NAME", () => {
      expect(getCacheBucket("http://localhost:3000/_next/static/css/app.css")).toBe(STATIC_CACHE_NAME);
      expect(getCacheBucket("https://fonts.gstatic.com/s/font.woff2")).toBe(STATIC_CACHE_NAME);
      expect(getCacheBucket("http://localhost:3000/icons/icon-512.svg")).toBe(STATIC_CACHE_NAME);
    });

    it("routes export APIs and documents into DOSSIERS_CACHE_NAME", () => {
      expect(getCacheBucket("http://localhost:3000/api/export/calendar")).toBe(DOSSIERS_CACHE_NAME);
      expect(getCacheBucket("http://localhost:3000/api/export/backup")).toBe(DOSSIERS_CACHE_NAME);
      expect(getCacheBucket("http://localhost:3000/api/diagnostics/health")).toBe(DOSSIERS_CACHE_NAME);
      expect(getCacheBucket("http://localhost:3000/")).toBe(DOSSIERS_CACHE_NAME);
    });
  });

  describe("URL Pattern Matchers", () => {
    it("identifies map tile URLs correctly", () => {
      expect(isMapTileUrl("https://tile.openstreetmap.org/6/32/21.png")).toBe(true);
      expect(isMapTileUrl("https://c.basemaps.cartocdn.com/light_all/6/32/21.png")).toBe(true);
      expect(isMapTileUrl("https://api.github.com/repos")).toBe(false);
      expect(isMapTileUrl("http://localhost:3000/api/export/calendar")).toBe(false);
    });

    it("identifies static assets correctly by extension and path", () => {
      expect(isStaticAssetUrl("http://localhost:3000/_next/static/media/logo.png")).toBe(true);
      expect(isStaticAssetUrl("http://localhost:3000/icons/icon-192.svg")).toBe(true);
      expect(isStaticAssetUrl("http://localhost:3000/styles.css")).toBe(true);
      expect(isStaticAssetUrl("https://fonts.googleapis.com/css2")).toBe(true);
      expect(isStaticAssetUrl("https://fonts.gstatic.com/s/roboto.woff2")).toBe(true);
      expect(isStaticAssetUrl("http://localhost:3000/api/export/calendar")).toBe(false);
    });
  });

  describe("Pyrenees Offline Dossier Manifest", () => {
    it("manifests all 6 statutory dossiers and transit pocket card with offline ready guarantee", () => {
      const manifest = getOfflineDossierManifest();
      expect(manifest.length).toBe(7);

      const requiredDossiers = [
        "solvency_dossier",
        "warsaw_handover",
        "pet_transit_pass",
        "road_emergency_dossier",
        "dgt_matriculation",
        "lau_contract_audit",
        "transit_pocket_card",
      ];

      for (const reqId of requiredDossiers) {
        const item = manifest.find((d) => d.id === reqId);
        expect(item).toBeDefined();
        expect(item?.offlineReady).toBe(true);
        expect(item?.nameEn.length).toBeGreaterThan(0);
        expect(item?.namePl.length).toBeGreaterThan(0);
      }
    });

    it("validates Pyrenees offline dossier ID recognition", () => {
      expect(isPyreneesDossier("solvency_dossier")).toBe(true);
      expect(isPyreneesDossier("transit_pocket_card")).toBe(true);
      expect(isPyreneesDossier("unknown_doc")).toBe(false);
    });
  });
});
