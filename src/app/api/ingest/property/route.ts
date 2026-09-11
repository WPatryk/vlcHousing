import { NextRequest, NextResponse } from "next/server";
import { ingestListingPayload, detectAntiBotChallenge } from "@/lib/parsers/property_ingestion";

const SUPPORTED_PORTAL_DOMAINS = [
  "idealista.com",
  "fotocasa.es",
  "habitaclia.com",
  "pisos.com",
  "spotahome.com",
];

function isSupportedListingUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      SUPPORTED_PORTAL_DOMAINS.some(
        (domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`)
      )
    );
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { url, rawHtml, rawText, bookmarkletData, sourceUrl } = body;

    // 1. If explicit HTML or Text or Bookmarklet provided directly
    if (rawHtml || rawText || bookmarkletData) {
      const result = ingestListingPayload({
        url,
        rawHtml,
        rawText,
        bookmarkletData,
        sourceUrl: sourceUrl || url,
      });
      return NextResponse.json(result);
    }

    // 2. If URL provided, attempt direct fetch with standard browser headers
    if (url && typeof url === "string") {
      const targetUrl = url.trim();
      if (!isSupportedListingUrl(targetUrl)) {
        return NextResponse.json(
          { success: false, error: "Use an HTTPS URL from a supported property portal" },
          { status: 400 }
        );
      }

      let timeout: ReturnType<typeof setTimeout> | undefined;
      try {
        const controller = new AbortController();
        timeout = setTimeout(() => controller.abort(), 8000);

        const res = await fetch(targetUrl, {
          redirect: "error",
          signal: controller.signal,
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
            Accept:
              "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
            "Accept-Language": "es-ES,es;q=0.9,en-US;q=0.8,en;q=0.7,pl;q=0.6",
            "Cache-Control": "no-cache",
            Pragma: "no-cache",
          },
        });
        const html = await res.text();
        const antiBot = detectAntiBotChallenge(html, res.status);

        if (!res.ok || antiBot.isBlocked) {
          // Fallback parsing from URL structure with anti-bot guidance
          const fallbackResult = ingestListingPayload({
            url: targetUrl,
            sourceUrl: targetUrl,
          });

          return NextResponse.json({
            ...fallbackResult,
            antiBotWarning: {
              isBlocked: true,
              provider: antiBot.provider || "portal_waf",
              message:
                antiBot.message ||
                `Direct fetch restricted (HTTP ${res.status}). Use the Live Browser Bridge or Bookmarklet for Idealista/Fotocasa.`,
            },
          });
        }

        const result = ingestListingPayload({
          url: targetUrl,
          rawHtml: html,
          sourceUrl: targetUrl,
        });

        return NextResponse.json(result);
      } catch (err: any) {
        // Fetch failed (network/timeout) -> provide fallback parsed from URL
        const fallbackResult = ingestListingPayload({
          url: targetUrl,
          sourceUrl: targetUrl,
        });

        return NextResponse.json({
          ...fallbackResult,
          antiBotWarning: {
            isBlocked: true,
            provider: "network",
            message: `Could not fetch directly (${err.message || "Timeout"}). Try pasting listing text or use the Live Browser Bridge.`,
          },
        });
      } finally {
        if (timeout) clearTimeout(timeout);
      }
    }

    return NextResponse.json(
      { success: false, error: "No URL or listing payload provided" },
      { status: 400 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to process ingestion request" },
      { status: 500 }
    );
  }
}
