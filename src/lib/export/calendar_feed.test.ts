import { describe, it, expect } from "vitest";
import { buildCalendarFeedUrls, verifyCalendarToken } from "./calendar_feed";
import { generateQrMatrix, generateQrSvgPath } from "./qr";

describe("Calendar Subscription Hub & Feed URL Utilities", () => {
  describe("buildCalendarFeedUrls", () => {
    it("builds correct https, webcal, and calendar launch URLs for all partners", () => {
      const urls = buildCalendarFeedUrls({
        baseUrl: "https://we-go-valencia.vercel.app",
        partner: "all",
      });

      expect(urls.httpsUrl).toBe("https://we-go-valencia.vercel.app/api/export/calendar");
      expect(urls.webcalUrl).toBe("webcal://we-go-valencia.vercel.app/api/export/calendar");
      expect(urls.appleCalendarUrl).toBe(urls.webcalUrl);
      expect(urls.googleCalendarUrl).toContain("calendar.google.com/calendar/r?cid=");
    });

    it("applies partner and token query parameters", () => {
      const urls = buildCalendarFeedUrls({
        baseUrl: "https://we-go-valencia.vercel.app",
        partner: "Patryk",
        token: "secret123",
      });

      expect(urls.httpsUrl).toContain("partner=Patryk");
      expect(urls.httpsUrl).toContain("token=secret123");
      expect(urls.webcalUrl).toContain("webcal://");
      expect(urls.webcalUrl).toContain("partner=Patryk");
    });
  });

  describe("verifyCalendarToken", () => {
    it("validates token match against configured environment token", () => {
      expect(verifyCalendarToken("token-xyz", "token-xyz")).toBe(true);
      expect(verifyCalendarToken("wrong-token", "token-xyz")).toBe(false);
      expect(verifyCalendarToken(null, "token-xyz")).toBe(false);
      expect(verifyCalendarToken("token-xyz", null)).toBe(false);
      expect(verifyCalendarToken("", "")).toBe(false);
    });
  });

  describe("QR Code Matrix & SVG Path Generator", () => {
    it("generates a square matrix of boolean modules for a URL", () => {
      const url = "https://we-go-valencia.vercel.app/api/export/calendar?partner=Patryk";
      const matrix = generateQrMatrix(url);

      expect(Array.isArray(matrix)).toBe(true);
      expect(matrix.length).toBeGreaterThanOrEqual(21);
      expect(matrix[0].length).toBe(matrix.length);

      // Top-left finder pattern top-left pixel should be true (black)
      expect(matrix[0][0]).toBe(true);
      // Center of 7x7 finder pattern should be true
      expect(matrix[3][3]).toBe(true);
    });

    it("generates non-empty SVG path instructions", () => {
      const matrix = [
        [true, false],
        [false, true],
      ];
      const svgPath = generateQrSvgPath(matrix, 100, 2);

      expect(svgPath).toContain("M");
      expect(svgPath).toContain("h");
      expect(svgPath).toContain("v");
      expect(svgPath.length).toBeGreaterThan(10);
    });
  });
});
