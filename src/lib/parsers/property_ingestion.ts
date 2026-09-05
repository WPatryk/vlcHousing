/**
 * Multi-Channel Property Ingestion Engine
 * Handles Schema.org JSON-LD, OpenGraph metadata, portal DOM parsing,
 * multimodal OCR text heuristics, anti-bot challenge detection,
 * and automated Leaflet coordinate/neighborhood centroid placement.
 */

import {
  VALENCIA_NEIGHBORHOODS,
  findMatchingNeighborhood,
} from "@/lib/maps/route_map_data";

export interface PartialIngestedListing {
  title?: string;
  description?: string;
  source?: "idealista" | "fotocasa" | "habitaclia" | "pisos" | "spotahome" | "other";
  sourceUrl?: string;
  referenceCode?: string;
  price?: number;
  listingType?: "rent" | "sale";
  depositMonths?: number;
  additionalGuaranteeMonths?: number;
  agencyFee?: number;
  contractType?: "habitual" | "temporal" | "room";
  neighborhood?: string;
  district?: string;
  address?: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
  floorNumber?: number;
  propertyType?: "apartment" | "penthouse" | "duplex" | "studio" | "room";
  totalSqm?: number;
  usefulSqm?: number;
  bedrooms?: number;
  bathrooms?: number;
  hasElevator?: boolean;
  hasTerrace?: boolean;
  hasBalcony?: boolean;
  hasAc?: boolean;
  hasHeating?: boolean;
  isExterior?: boolean;
  isFurnished?: boolean;
  allowsPets?: boolean;
  assignedTo?: "Patryk" | "Marlena" | "Both";
  pros?: string;
  cons?: string;
  privateNotes?: string;
  extractedFields?: string[];
}

export interface IngestionResult {
  success: boolean;
  property: Required<
    Pick<
      PartialIngestedListing,
      | "title"
      | "price"
      | "listingType"
      | "depositMonths"
      | "additionalGuaranteeMonths"
      | "agencyFee"
      | "contractType"
      | "neighborhood"
      | "bedrooms"
      | "bathrooms"
      | "hasElevator"
      | "hasTerrace"
      | "hasAc"
      | "isExterior"
      | "isFurnished"
      | "allowsPets"
      | "assignedTo"
    >
  > &
    PartialIngestedListing;
  isCentroidFallback: boolean;
  antiBotWarning?: {
    isBlocked: boolean;
    provider?: string;
    message?: string;
  };
  extractedFields: string[];
}

/**
 * Validates if coordinates lie within greater Valencia metropolitan area.
 */
function isValidValenciaCoordinate(lat?: number, lng?: number): boolean {
  if (typeof lat !== "number" || typeof lng !== "number" || isNaN(lat) || isNaN(lng)) {
    return false;
  }
  return lat >= 39.3 && lat <= 39.6 && lng >= -0.55 && lng <= -0.25;
}

/**
 * Cleans string numbers, correctly handling coordinate floats, European thousand dots, and commas.
 */
function cleanNumber(val: any): number | undefined {
  if (typeof val === "number") return isNaN(val) ? undefined : val;
  if (!val || typeof val !== "string") return undefined;

  const str = val.trim();
  const isNegative = str.startsWith("-");

  // High-precision coordinates with 4+ decimal places like "39.4865" or "-0.3734"
  if (/^-?\d+\.\d{4,}$/.test(str)) {
    const n = parseFloat(str);
    return isNaN(n) ? undefined : n;
  }

  // Exact 3-digit thousands separator like "1.200" or "250.000" or "1.300.000"
  if (/^-?\d{1,3}(?:\.\d{3})+$/.test(str)) {
    const cleaned = str.replace(/\./g, "");
    const n = parseFloat(cleaned);
    return isNaN(n) ? undefined : n;
  }

  // Standard float string with 1-2 decimals like "12.5" or "1200"
  if (/^-?\d+(?:\.\d{1,2})?$/.test(str)) {
    const n = parseFloat(str);
    return isNaN(n) ? undefined : n;
  }

  // European format with comma as decimal like "1.200,50" or "1200,50"
  let cleaned = str.replace(/[^\d.,]/g, "");
  if (cleaned.includes(",") && cleaned.includes(".")) {
    cleaned = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (cleaned.includes(",")) {
    cleaned = cleaned.replace(",", ".");
  } else if (/^\d{1,3}\.\d{3}$/.test(cleaned)) {
    cleaned = cleaned.replace(/\./g, "");
  }

  const num = parseFloat(cleaned);
  if (isNaN(num)) return undefined;
  return isNegative ? -Math.abs(num) : num;
}

/**
 * 1. Schema.org JSON-LD Extractor
 */
export function parseSchemaOrgJsonLd(html: string): PartialIngestedListing | null {
  if (!html || typeof html !== "string") return null;

  const scriptRegex = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  const jsonBlocks: any[] = [];

  while ((match = scriptRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim());
      if (Array.isArray(parsed)) {
        jsonBlocks.push(...parsed);
      } else if (parsed["@graph"] && Array.isArray(parsed["@graph"])) {
        jsonBlocks.push(...parsed["@graph"]);
      } else {
        jsonBlocks.push(parsed);
      }
    } catch {
      // Ignore malformed JSON-LD scripts
    }
  }

  if (jsonBlocks.length === 0) return null;

  // Search for target real estate schema objects
  const targetTypes = [
    "Apartment",
    "RealEstateListing",
    "SingleFamilyResidence",
    "Accommodation",
    "House",
    "Residence",
    "Product",
  ];

  let targetObj: any = null;
  for (const block of jsonBlocks) {
    const type = block["@type"];
    if (Array.isArray(type) ? type.some((t) => targetTypes.includes(t)) : targetTypes.includes(type)) {
      targetObj = block;
      break;
    }
  }

  if (!targetObj) return null;

  const result: PartialIngestedListing = {
    extractedFields: [],
  };

  // Title & Description
  if (targetObj.name) {
    result.title = targetObj.name.trim();
    result.extractedFields?.push("title");
  } else if (targetObj.headline) {
    result.title = targetObj.headline.trim();
    result.extractedFields?.push("title");
  }

  if (targetObj.description) {
    result.description = targetObj.description.trim();
    result.extractedFields?.push("description");
  }

  // Price & Offers
  const offers = targetObj.offers || targetObj.offer;
  if (offers) {
    const offerObj = Array.isArray(offers) ? offers[0] : offers;
    const priceVal =
      offerObj.price ||
      offerObj.priceSpecification?.price ||
      offerObj.priceSpecification?.minPrice;
    const cleanedPrice = cleanNumber(priceVal);
    if (cleanedPrice) {
      result.price = cleanedPrice;
      result.extractedFields?.push("price");
    }
  } else if (targetObj.price) {
    const cleanedPrice = cleanNumber(targetObj.price);
    if (cleanedPrice) {
      result.price = cleanedPrice;
      result.extractedFields?.push("price");
    }
  }

  // Area (m²)
  const floorSize = targetObj.floorSize || targetObj.size;
  if (floorSize) {
    const val = typeof floorSize === "object" ? floorSize.value : floorSize;
    const cleanedArea = cleanNumber(val);
    if (cleanedArea) {
      result.usefulSqm = cleanedArea;
      result.extractedFields?.push("usefulSqm");
    }
  }

  // Rooms & Bathrooms
  if (targetObj.numberOfBedrooms !== undefined) {
    result.bedrooms = Number(targetObj.numberOfBedrooms) || 2;
    result.extractedFields?.push("bedrooms");
  } else if (targetObj.numberOfRooms !== undefined) {
    result.bedrooms = Number(targetObj.numberOfRooms) || 2;
    result.extractedFields?.push("bedrooms");
  }

  if (targetObj.numberOfBathroomsTotal !== undefined) {
    result.bathrooms = Number(targetObj.numberOfBathroomsTotal) || 1;
    result.extractedFields?.push("bathrooms");
  } else if (targetObj.numberOfBathrooms !== undefined) {
    result.bathrooms = Number(targetObj.numberOfBathrooms) || 1;
    result.extractedFields?.push("bathrooms");
  }

  // Address & Neighborhood
  const addr = targetObj.address;
  if (addr && typeof addr === "object") {
    if (addr.streetAddress) result.address = addr.streetAddress;
    if (addr.postalCode) result.postalCode = addr.postalCode;
    if (addr.addressLocality) result.neighborhood = addr.addressLocality;
    if (result.address || result.neighborhood) {
      result.extractedFields?.push("address");
    }
  }

  // Geo Coordinates
  const geo = targetObj.geo;
  if (geo && typeof geo === "object") {
    const lat = cleanNumber(geo.latitude);
    const lng = cleanNumber(geo.longitude);
    if (isValidValenciaCoordinate(lat, lng)) {
      result.latitude = lat;
      result.longitude = lng;
      result.extractedFields?.push("coordinates");
    }
  }

  // Amenities list
  const amenities = targetObj.amenityFeature || targetObj.amenities;
  if (Array.isArray(amenities)) {
    for (const am of amenities) {
      const name = (typeof am === "string" ? am : am.name || "").toLowerCase();
      if (name.includes("elevator") || name.includes("ascensor")) result.hasElevator = true;
      if (name.includes("terrace") || name.includes("terraza") || name.includes("balcony")) result.hasTerrace = true;
      if (name.includes("airconditioning") || name.includes("aire acondicionado") || name.includes("ac")) result.hasAc = true;
      if (name.includes("pet") || name.includes("mascota") || name.includes("animal")) result.allowsPets = true;
    }
  }

  return Object.keys(result).length > 1 ? result : null;
}

/**
 * 2. OpenGraph & Meta Tags Extractor
 */
export function parseOpenGraphMetadata(html: string): PartialIngestedListing {
  const result: PartialIngestedListing = {
    extractedFields: [],
  };
  if (!html || typeof html !== "string") return result;

  const getMeta = (prop: string): string | undefined => {
    const regex1 = new RegExp(`<meta\\s+property=["']${prop}["']\\s+content=["'](.*?)["']`, "i");
    const regex2 = new RegExp(`<meta\\s+content=["'](.*?)["']\\s+property=["']${prop}["']`, "i");
    const regex3 = new RegExp(`<meta\\s+name=["']${prop}["']\\s+content=["'](.*?)["']`, "i");
    const regex4 = new RegExp(`<meta\\s+content=["'](.*?)["']\\s+name=["']${prop}["']`, "i");

    const m = html.match(regex1) || html.match(regex2) || html.match(regex3) || html.match(regex4);
    return m ? m[1].trim() : undefined;
  };

  const ogTitle = getMeta("og:title") || getMeta("twitter:title");
  if (ogTitle) {
    result.title = ogTitle;
    result.extractedFields?.push("title");
  } else {
    const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/i);
    if (titleMatch) {
      result.title = titleMatch[1].trim();
      result.extractedFields?.push("title");
    }
  }

  const ogDesc = getMeta("og:description") || getMeta("description");
  if (ogDesc) {
    result.description = ogDesc;
    result.extractedFields?.push("description");
  }

  const ogPrice = getMeta("og:price:amount") || getMeta("product:price:amount");
  if (ogPrice) {
    const p = cleanNumber(ogPrice);
    if (p) {
      result.price = p;
      result.extractedFields?.push("price");
    }
  }

  const ogLat = getMeta("place:location:latitude") || getMeta("geo.position")?.split(";")[0];
  const ogLng = getMeta("place:location:longitude") || getMeta("geo.position")?.split(";")[1];
  const latNum = cleanNumber(ogLat);
  const lngNum = cleanNumber(ogLng);
  if (isValidValenciaCoordinate(latNum, lngNum)) {
    result.latitude = latNum;
    result.longitude = lngNum;
    result.extractedFields?.push("coordinates");
  }

  return result;
}

/**
 * 3. Portal-Specific HTML Parser (Fotocasa, Habitaclia, Pisos, Idealista)
 */
export function parsePortalSpecificHtml(html: string, url: string = ""): PartialIngestedListing {
  const result: PartialIngestedListing = {
    extractedFields: [],
  };
  if (!html) return result;

  const lowerUrl = url.toLowerCase();
  const textContent = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "");

  // Portal Detection
  if (lowerUrl.includes("fotocasa.") || html.includes("re-DetailHeader")) {
    result.source = "fotocasa";
    const titleM = textContent.match(/class=["'][^"']*re-DetailHeader-title[^"']*["'][^>]*>(.*?)<\//i);
    if (titleM) result.title = titleM[1].trim();

    const priceM = textContent.match(/class=["'][^"']*re-DetailHeader-price[^"']*["'][^>]*>(.*?)<\//i);
    if (priceM) result.price = cleanNumber(priceM[1]);
  } else if (lowerUrl.includes("habitaclia.") || html.includes("summary-title")) {
    result.source = "habitaclia";
    const titleM = textContent.match(/class=["'][^"']*summary-title[^"']*["'][^>]*>(.*?)<\//i);
    if (titleM) result.title = titleM[1].trim();

    const priceM = textContent.match(/class=["'][^"']*price[^"']*["'][^>]*>(.*?)<\//i);
    if (priceM) result.price = cleanNumber(priceM[1]);
  }

  // Parse generic features from HTML text
  const heuristicData = parseMultimodalListingText(textContent);
  return {
    ...heuristicData,
    ...result,
    title: result.title || heuristicData.title,
    price: result.price || heuristicData.price,
    extractedFields: Array.from(new Set([...(result.extractedFields || []), ...(heuristicData.extractedFields || [])])),
  };
}

/**
 * 4. Multimodal OCR & Spanish Real Estate Heuristics Extractor
 */
export function parseMultimodalListingText(rawText: string): PartialIngestedListing {
  const result: PartialIngestedListing = {
    extractedFields: [],
  };
  if (!rawText || typeof rawText !== "string") return result;

  const text = rawText.replace(/\r\n|\r/g, "\n");

  // Title extraction (First non-empty line or headline)
  const lines = text.split("\n").map((l) => l.trim()).filter((l) => l.length > 5);
  if (lines.length > 0) {
    const firstLine = lines[0];
    if (!firstLine.match(/^\d+[\s€]/) && firstLine.length < 100) {
      result.title = firstLine;
      result.extractedFields?.push("title");
    }
  }

  // Price (€/mes or €)
  const priceRegexes = [
    /(?:precio|alquiler|renta)?[:\s]*(\d{1,3}(?:\.\d{3})*|\d+)\s*(?:€|euros?)\s*(?:\/\s*(?:mes|m|month))?/i,
    /€\s*(\d{1,3}(?:\.\d{3})*|\d+)/i,
    /(\d{1,3}(?:\.\d{3})*|\d+)\s*€/i,
  ];

  for (const reg of priceRegexes) {
    const m = text.match(reg);
    if (m) {
      const val = cleanNumber(m[1]);
      if (val && val >= 200 && val <= 5000000) {
        result.price = val;
        result.extractedFields?.push("price");
        break;
      }
    }
  }

  // Fianza & Guarantee
  const fianzaMatch = text.match(/(?:fianza|dep[óo]sito)[:\s]*(\d+(?:[.,]\d+)?)\s*(?:mes(?:es)?|m\b)/i);
  if (fianzaMatch) {
    result.depositMonths = cleanNumber(fianzaMatch[1]) || 1.0;
    result.extractedFields?.push("depositMonths");
  }

  const garantiaMatch = text.match(/(?:garant[íi]a(?:\s+adicional)?|aval)[:\s]*(\d+(?:[.,]\d+)?)\s*(?:mes(?:es)?|m\b)/i);
  if (garantiaMatch) {
    result.additionalGuaranteeMonths = cleanNumber(garantiaMatch[1]) || 0.0;
    result.extractedFields?.push("additionalGuaranteeMonths");
  }

  // Area (m²)
  const usefulSqmMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:m²|m2|metros)\s*[úu]tiles/i);
  const totalSqmMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:m²|m2|metros(?:\s+cuadrados)?)(?:\s*(?:construidos|totales))?/i);

  if (usefulSqmMatch) {
    result.usefulSqm = cleanNumber(usefulSqmMatch[1]);
    result.extractedFields?.push("usefulSqm");
  }
  if (totalSqmMatch) {
    const tVal = cleanNumber(totalSqmMatch[1]);
    result.totalSqm = tVal;
    if (!result.usefulSqm) result.usefulSqm = tVal;
    result.extractedFields?.push("totalSqm");
  }

  // Bedrooms & Bathrooms
  const bedMatch = text.match(/(\d+)\s*(?:hab(?:itacion(?:es)?)?|dormitorio(?:s)?|beds?|dorm\.?|habs\.?)/i);
  if (bedMatch) {
    result.bedrooms = parseInt(bedMatch[1], 10);
    result.extractedFields?.push("bedrooms");
  }

  const bathMatch = text.match(/(\d+(?:[.,]5)?)\s*(?:baño(?:s)?|baths?|aseo(?:s)?)/i);
  if (bathMatch) {
    result.bathrooms = cleanNumber(bathMatch[1]) || 1;
    result.extractedFields?.push("bathrooms");
  }

  // Floor number & Property type
  if (/[áa]tico/i.test(text)) {
    result.propertyType = "penthouse";
    result.hasTerrace = true;
    result.extractedFields?.push("propertyType");
  } else if (/d[úu]plex/i.test(text)) {
    result.propertyType = "duplex";
  } else if (/estudio/i.test(text)) {
    result.propertyType = "studio";
  }

  const floorMatch =
    text.match(/(\d+)[ªºa°]\s*(?:planta|piso)/i) ||
    text.match(/(?:planta|piso)\s*(\d+)/i);
  if (floorMatch) {
    result.floorNumber = parseInt(floorMatch[1], 10);
    result.extractedFields?.push("floorNumber");
  } else if (/planta\s+baja|bajo\b|entresuelo/i.test(text)) {
    result.floorNumber = 0;
    result.extractedFields?.push("floorNumber");
  }

  // Exterior vs Interior
  if (/\bexterior\b/i.test(text)) {
    result.isExterior = true;
    result.extractedFields?.push("isExterior");
  } else if (/\binterior\b/i.test(text)) {
    result.isExterior = false;
    result.extractedFields?.push("isExterior");
  }

  // Elevator (Ascensor)
  if (/\bsin\s+ascensor\b/i.test(text)) {
    result.hasElevator = false;
    result.extractedFields?.push("hasElevator");
  } else if (/con\s+ascensor|ascensor\b/i.test(text)) {
    result.hasElevator = true;
    result.extractedFields?.push("hasElevator");
  }

  // Terrace & Balcony
  if (/terraza|balc[óo]n/i.test(text)) {
    result.hasTerrace = true;
    result.extractedFields?.push("hasTerrace");
  }

  // Air Conditioning (AC)
  if (/aire\s+acondicionado|climatizaci[óo]n|split|a\/?c\b/i.test(text)) {
    result.hasAc = true;
    result.extractedFields?.push("hasAc");
  }

  // Furnished
  if (/\bsin\s+amueblar\b/i.test(text)) {
    result.isFurnished = false;
    result.extractedFields?.push("isFurnished");
  } else if (/amueblad[oa]|totalmente\s+amueblad[oa]|equipada?/i.test(text)) {
    result.isFurnished = true;
    result.extractedFields?.push("isFurnished");
  }

  // Pets
  if (/no\s+(?:se\s+)?admiten\s+mascotas|no\s+mascotas|no\s+animales/i.test(text)) {
    result.allowsPets = false;
    result.extractedFields?.push("allowsPets");
  } else if (/se\s+admiten\s+mascotas|mascotas\s+bienvenidas|pet\s+friendly|admiten\s+animales/i.test(text)) {
    result.allowsPets = true;
    result.extractedFields?.push("allowsPets");
  }

  // Neighborhood resolution from text
  for (const n of VALENCIA_NEIGHBORHOODS) {
    const nName = n.shortName || n.name;
    const regex = new RegExp(`\\b${nName}\\b|\\b${n.id}\\b`, "i");
    if (regex.test(text)) {
      result.neighborhood = n.name;
      result.district = n.district;
      result.extractedFields?.push("neighborhood");
      break;
    }
  }

  return result;
}

/**
 * 5. Coordinate Resolution & Leaflet Pin Placement
 */
export function resolveListingCoordinates(
  coords?: { lat?: number; lng?: number },
  neighborhoodName?: string
): {
  latitude: number;
  longitude: number;
  neighborhood: string;
  district?: string;
  isCentroidFallback: boolean;
} {
  const matched = findMatchingNeighborhood(neighborhoodName);

  if (coords && isValidValenciaCoordinate(coords.lat, coords.lng)) {
    return {
      latitude: coords.lat!,
      longitude: coords.lng!,
      neighborhood: matched ? matched.name : neighborhoodName || "Valencia",
      district: matched?.district,
      isCentroidFallback: false,
    };
  }

  if (matched && matched.geoCenter) {
    return {
      latitude: matched.geoCenter[0],
      longitude: matched.geoCenter[1],
      neighborhood: matched.name,
      district: matched.district,
      isCentroidFallback: true,
    };
  }

  // Default to Valencia City Center
  return {
    latitude: 39.4699,
    longitude: -0.3763,
    neighborhood: neighborhoodName || "Valencia",
    isCentroidFallback: true,
  };
}

/**
 * 6. Anti-Bot Challenge Detector (Cloudflare, DataDome, PerimeterX)
 */
export function detectAntiBotChallenge(
  html: string,
  statusCode?: number
): {
  isBlocked: boolean;
  provider?: "cloudflare" | "datadome" | "perimeterx" | "generic";
  message?: string;
} {
  if (!html) return { isBlocked: false };

  const lower = html.toLowerCase();

  if (
    lower.includes("cf-chl-wrapper") ||
    lower.includes("challenge-running") ||
    lower.includes("cf-spinner") ||
    (lower.includes("just a moment...") && lower.includes("cloudflare"))
  ) {
    return {
      isBlocked: true,
      provider: "cloudflare",
      message: "Cloudflare anti-bot verification page encountered.",
    };
  }

  if (
    lower.includes("geo.captcha-delivery.com") ||
    lower.includes("datadome") ||
    (lower.includes("idealista") && lower.includes("captcha"))
  ) {
    return {
      isBlocked: true,
      provider: "datadome",
      message: "DataDome CAPTCHA triggered. Please use the Live Browser Bridge.",
    };
  }

  if (lower.includes("perimeterx") || lower.includes("px-captcha")) {
    return {
      isBlocked: true,
      provider: "perimeterx",
      message: "PerimeterX bot detection active.",
    };
  }

  if (statusCode === 403 || statusCode === 429) {
    return {
      isBlocked: true,
      provider: "generic",
      message: `Access denied (HTTP ${statusCode}). Use the Live Browser Bridge to ingest.`,
    };
  }

  return { isBlocked: false };
}

/**
 * 7. Normalization & Statutory LAU Compliance
 */
export function normalizeIngestedProperty(data: PartialIngestedListing): IngestionResult["property"] {
  const geoResolved = resolveListingCoordinates(
    data.latitude && data.longitude ? { lat: data.latitude, lng: data.longitude } : undefined,
    data.neighborhood
  );

  // LAU Caps: 1m fianza default, max 2m additional guarantee cap, 0€ agency fee (Ley 12/2023)
  const depositMonths = 1.0;
  const rawExtra = data.additionalGuaranteeMonths ?? 0.0;
  const additionalGuaranteeMonths = Math.min(Math.max(rawExtra, 0.0), 2.0);

  return {
    title: data.title?.trim() || `Valencia Rental Listing in ${geoResolved.neighborhood}`,
    description: data.description || "",
    source: data.source || "other",
    sourceUrl: data.sourceUrl || "",
    referenceCode: data.referenceCode || "",
    price: data.price && data.price > 0 ? data.price : 1200,
    listingType: data.listingType || "rent",
    depositMonths,
    additionalGuaranteeMonths,
    agencyFee: 0.0,
    contractType: "habitual",
    neighborhood: geoResolved.neighborhood,
    district: geoResolved.district || "",
    address: data.address || "",
    postalCode: data.postalCode || "",
    latitude: geoResolved.latitude,
    longitude: geoResolved.longitude,
    floorNumber: data.floorNumber ?? 2,
    propertyType: data.propertyType || "apartment",
    totalSqm: data.totalSqm || data.usefulSqm || 75,
    usefulSqm: data.usefulSqm || 75,
    bedrooms: data.bedrooms || 2,
    bathrooms: data.bathrooms || 1,
    hasElevator: data.hasElevator ?? true,
    hasTerrace: data.hasTerrace ?? false,
    hasBalcony: data.hasBalcony ?? false,
    hasAc: data.hasAc ?? true,
    hasHeating: data.hasHeating ?? false,
    isExterior: data.isExterior ?? true,
    isFurnished: data.isFurnished ?? true,
    allowsPets: data.allowsPets ?? true,
    assignedTo: data.assignedTo || "Both",
    pros: data.pros || "",
    cons: data.cons || "",
    privateNotes: data.privateNotes || "",
    extractedFields: data.extractedFields || [],
  };
}

/**
 * 8. Comprehensive Ingestion Orchestrator
 */
export function ingestListingPayload(input: {
  url?: string;
  rawHtml?: string;
  rawText?: string;
  bookmarkletData?: any;
  sourceUrl?: string;
}): IngestionResult {
  let partial: PartialIngestedListing = {
    extractedFields: [],
  };

  let antiBotWarning: IngestionResult["antiBotWarning"];

  // A. If raw HTML provided
  if (input.rawHtml) {
    const antiBot = detectAntiBotChallenge(input.rawHtml);
    if (antiBot.isBlocked) {
      antiBotWarning = antiBot;
    }

    const jsonLd = parseSchemaOrgJsonLd(input.rawHtml);
    const og = parseOpenGraphMetadata(input.rawHtml);
    const portal = parsePortalSpecificHtml(input.rawHtml, input.url || input.sourceUrl || "");

    partial = {
      ...portal,
      ...og,
      ...jsonLd,
      extractedFields: Array.from(
        new Set([
          ...(portal.extractedFields || []),
          ...(og.extractedFields || []),
          ...(jsonLd?.extractedFields || []),
        ])
      ),
    };
  }

  // B. If raw text / OCR clipboard provided
  if (input.rawText) {
    const textData = parseMultimodalListingText(input.rawText);
    partial = {
      ...partial,
      ...textData,
      title: partial.title || textData.title,
      price: partial.price || textData.price,
      extractedFields: Array.from(
        new Set([...(partial.extractedFields || []), ...(textData.extractedFields || [])])
      ),
    };
  }

  // C. If bookmarklet data passed
  if (input.bookmarkletData) {
    if (input.bookmarkletData.title) partial.title = input.bookmarkletData.title;
    if (input.bookmarkletData.price) partial.price = Number(input.bookmarkletData.price);
    if (input.bookmarkletData.url) partial.sourceUrl = input.bookmarkletData.url;
    partial.extractedFields?.push("bookmarklet");
  }

  if (input.sourceUrl) {
    partial.sourceUrl = input.sourceUrl;
  }

  const normalized = normalizeIngestedProperty(partial);
  const isCentroid = !isValidValenciaCoordinate(partial.latitude, partial.longitude);

  return {
    success: true,
    property: normalized,
    isCentroidFallback: isCentroid,
    antiBotWarning,
    extractedFields: partial.extractedFields || [],
  };
}
