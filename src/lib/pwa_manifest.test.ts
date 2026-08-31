import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("Valencia Atelier PWA Manifest & App Icons", () => {
  const manifestPath = path.resolve(process.cwd(), "public/manifest.json");
  const icon192Path = path.resolve(process.cwd(), "public/icons/icon-192.svg");
  const icon512Path = path.resolve(process.cwd(), "public/icons/icon-512.svg");

  it("has a valid PWA manifest matching the Valencia Atelier palette", () => {
    expect(fs.existsSync(manifestPath)).toBe(true);
    const content = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));

    expect(content.name).toBe("Valencia Atelier — Relocation Command Center");
    expect(content.short_name).toBe("Valencia Atelier");
    expect(content.display).toBe("standalone");
    expect(content.background_color).toBe("#FAF8F5");
    expect(content.theme_color).toBe("#EA580C");
    expect(content.icons).toHaveLength(2);
    expect(content.icons[0].sizes).toBe("192x192");
    expect(content.icons[1].sizes).toBe("512x512");
  });

  it("has high-res SVG app icons with Mediterranean motif", () => {
    expect(fs.existsSync(icon192Path)).toBe(true);
    expect(fs.existsSync(icon512Path)).toBe(true);

    const svg192 = fs.readFileSync(icon192Path, "utf-8");
    const svg512 = fs.readFileSync(icon512Path, "utf-8");

    expect(svg192).toContain("<svg");
    expect(svg192).toContain('viewBox="0 0 192 192"');
    expect(svg192).toContain("#EA580C");

    expect(svg512).toContain("<svg");
    expect(svg512).toContain('viewBox="0 0 512 512"');
    expect(svg512).toContain("#EA580C");
  });
});
