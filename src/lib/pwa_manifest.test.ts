import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("Casita PWA Manifest & App Icons", () => {
  const manifestPath = path.resolve(process.cwd(), "public/manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));

  it("names the app La Casita and uses the Azulejo page colour", () => {
    expect(manifest.name).toBe("La Casita");
    expect(manifest.short_name).toBe("La Casita");
    expect(manifest.display).toBe("standalone");
    expect(manifest.background_color).toBe("#f3efe4");
    expect(manifest.theme_color).toBe("#f3efe4");
  });

  it("lists the SVG icon, 192 and 512 PNG icons and a maskable icon, all present on disk", () => {
    expect(manifest.icons.map((icon: { src: string; sizes: string; purpose: string }) => `${icon.src} ${icon.sizes} ${icon.purpose}`)).toEqual([
      "/icons/icon.svg any any",
      "/icons/icon-192.png 192x192 any",
      "/icons/icon-512.png 512x512 any",
      "/icons/icon-maskable-512.png 512x512 maskable",
    ]);
    for (const icon of manifest.icons) {
      expect(fs.existsSync(path.resolve(process.cwd(), "public", `.${icon.src}`))).toBe(true);
    }
  });
});
