/**
 * Fast URL Metadata Ingestion & Real Estate Bookmarklet Generator
 * Parses property links from Idealista, Fotocasa, Habitaclia, etc.
 */

export interface ParsedListing {
  isValid: boolean;
  source: "idealista" | "fotocasa" | "habitaclia" | "pisos" | "other";
  referenceCode: string | null;
  canonicalUrl: string;
  detectedNeighborhood: string | null;
  listingType: "rent" | "sale";
  suggestedTitle: string;
}

const NEIGHBORHOOD_PATTERNS: { pattern: RegExp; canonical: string }[] = [
  { pattern: /ruzafa|russafa|l'eixample|eixample/i, canonical: "Ruzafa (L'Eixample)" },
  { pattern: /benimaclet/i, canonical: "Benimaclet" },
  { pattern: /botanic|botànic|extramurs/i, canonical: "El Botànic (Extramurs)" },
  { pattern: /carmen|ciutat[-_ ]vella/i, canonical: "El Carmen (Ciutat Vella)" },
  { pattern: /cabanyal|cabañal|poblats[-_ ]maritims/i, canonical: "El Cabanyal" },
  { pattern: /pla[-_ ]del[-_ ]real/i, canonical: "El Pla del Real" },
];

/**
 * Parses real estate listing URLs from major Spanish property portals.
 */
export function parseListingUrl(rawUrl: string): ParsedListing {
  if (!rawUrl || typeof rawUrl !== "string") {
    return {
      isValid: false,
      source: "other",
      referenceCode: null,
      canonicalUrl: "",
      detectedNeighborhood: null,
      listingType: "rent",
      suggestedTitle: "New Valencia Property",
    };
  }

  let cleanUrl = rawUrl.trim();
  let urlObj: URL;
  try {
    urlObj = new URL(cleanUrl);
  } catch {
    return {
      isValid: false,
      source: "other",
      referenceCode: null,
      canonicalUrl: cleanUrl,
      detectedNeighborhood: null,
      listingType: "rent",
      suggestedTitle: "New Valencia Property",
    };
  }

  const hostname = urlObj.hostname.toLowerCase();
  const pathname = urlObj.pathname;

  let source: ParsedListing["source"] = "other";
  let referenceCode: string | null = null;
  let detectedNeighborhood: string | null = null;
  let listingType: "rent" | "sale" = "rent";
  let canonicalUrl = `${urlObj.origin}${urlObj.pathname}`;

  // Check neighborhood keywords in URL path
  for (const { pattern, canonical } of NEIGHBORHOOD_PATTERNS) {
    if (pattern.test(pathname)) {
      detectedNeighborhood = canonical;
      break;
    }
  }

  // Detect listing type (rent / sale)
  if (/venta|comprar|buy|sale/i.test(pathname)) {
    listingType = "sale";
  }

  // 1. Idealista: /inmueble/98234123/ or /en/inmueble/104928371/
  if (hostname.includes("idealista.")) {
    source = "idealista";
    const idealistaMatch = pathname.match(/inmueble\/(\d+)/i);
    if (idealistaMatch) {
      referenceCode = idealistaMatch[1];
    }
  }
  // 2. Fotocasa: /alquiler/vivienda/valencia-capital/.../18273645/d
  else if (hostname.includes("fotocasa.")) {
    source = "fotocasa";
    const fotocasaMatch = pathname.match(/(\d+)\/[a-z]?\/?$/i) || pathname.match(/\/(\d+)\//);
    if (fotocasaMatch) {
      referenceCode = fotocasaMatch[1];
    }
  }
  // 3. Habitaclia: /alquiler-piso-en-benimaclet-valencia-i998877.htm
  else if (hostname.includes("habitaclia.")) {
    source = "habitaclia";
    const habitacliaMatch = pathname.match(/i(\d+)\.htm/i);
    if (habitacliaMatch) {
      referenceCode = habitacliaMatch[1];
    }
  }
  // 4. Pisos.com
  else if (hostname.includes("pisos.com")) {
    source = "pisos";
    const pisosMatch = pathname.match(/(\d+_\d+|\d+)\/?$/);
    if (pisosMatch) {
      referenceCode = pisosMatch[1];
    }
  }

  const isValid = source !== "other" && referenceCode !== null;

  const neighborhoodLabel = detectedNeighborhood ? ` in ${detectedNeighborhood.split(" ")[0]}` : "";
  const portalLabel = source.charAt(0).toUpperCase() + source.slice(1);
  const suggestedTitle = isValid
    ? `${portalLabel} Property ${referenceCode ? `#${referenceCode}` : ""}${neighborhoodLabel}`
    : "Valencia Apartment Listing";

  return {
    isValid,
    source,
    referenceCode,
    canonicalUrl,
    detectedNeighborhood,
    listingType,
    suggestedTitle,
  };
}

/**
 * Generates a JavaScript bookmarklet snippet to scrape Idealista/Fotocasa property data directly from browser.
 */
export function generateBookmarkletSnippet(appBaseUrl: string = "http://localhost:3000"): string {
  const code = `
javascript:(function(){
  try {
    var url = window.location.href;
    var title = document.querySelector('h1')?.innerText?.trim() || document.title;
    var priceEl = document.querySelector('.info-data-price, .item-price, .re-DetailHeader-price');
    var price = priceEl ? parseInt(priceEl.innerText.replace(/[^0-9]/g, ''), 10) : 0;
    var appUrl = '${appBaseUrl}/?tab=housing&quickIngest=' + encodeURIComponent(JSON.stringify({
      url: url,
      title: title,
      price: price
    }));
    window.open(appUrl, '_blank');
  } catch(e) {
    alert('Error exporting listing: ' + e.message);
  }
})();
  `.trim().replace(/\n\s*/g, " ");

  return code;
}
