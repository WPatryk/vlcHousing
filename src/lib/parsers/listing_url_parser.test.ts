import { describe, it, expect } from "vitest";
import {
  parseListingUrl,
  generateBookmarkletSnippet,
} from "./listing_url_parser";

describe("Real Estate Listing URL Fast Ingestion Parser", () => {
  it("parses Idealista Spanish and English URLs with reference code extraction", () => {
    const url1 = "https://www.idealista.com/inmueble/98234123/";
    const result1 = parseListingUrl(url1);

    expect(result1.isValid).toBe(true);
    expect(result1.source).toBe("idealista");
    expect(result1.referenceCode).toBe("98234123");
    expect(result1.canonicalUrl).toBe("https://www.idealista.com/inmueble/98234123/");

    const url2 = "https://www.idealista.com/en/inmueble/104928371/?xtmc=1_1_valencia&xtcr=2";
    const result2 = parseListingUrl(url2);

    expect(result2.isValid).toBe(true);
    expect(result2.source).toBe("idealista");
    expect(result2.referenceCode).toBe("104928371");
    // Cleaned of tracking query parameters
    expect(result2.canonicalUrl).toBe("https://www.idealista.com/en/inmueble/104928371/");
  });

  it("parses Fotocasa listing URLs and detects neighborhood from path", () => {
    const url = "https://www.fotocasa.es/es/alquiler/vivienda/valencia-capital/ruzafa/18273645/d";
    const result = parseListingUrl(url);

    expect(result.isValid).toBe(true);
    expect(result.source).toBe("fotocasa");
    expect(result.referenceCode).toBe("18273645");
    expect(result.detectedNeighborhood).toBe("Ruzafa (L'Eixample)");
    expect(result.listingType).toBe("rent");
  });

  it("parses Habitaclia URLs and handles general web links", () => {
    const url = "https://www.habitaclia.com/alquiler-piso-en-benimaclet-valencia-i998877.htm";
    const result = parseListingUrl(url);

    expect(result.isValid).toBe(true);
    expect(result.source).toBe("habitaclia");
    expect(result.referenceCode).toBe("998877");
    expect(result.detectedNeighborhood).toBe("Benimaclet");
  });

  it("gracefully handles invalid or unknown URLs", () => {
    const result = parseListingUrl("https://example.com/random/page");
    expect(result.isValid).toBe(false);
    expect(result.source).toBe("other");
  });

  it("generates a working 1-click browser bookmarklet code string", () => {
    const snippet = generateBookmarkletSnippet("http://localhost:3000");

    expect(snippet).toContain("javascript:(function()");
    expect(snippet).toContain("quickIngest");
    expect(snippet).toContain("window.open");
  });
});
