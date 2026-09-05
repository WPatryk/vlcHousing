import { describe, it, expect } from "vitest";
import {
  parseSchemaOrgJsonLd,
  parseOpenGraphMetadata,
  parsePortalSpecificHtml,
  parseMultimodalListingText,
  resolveListingCoordinates,
  detectAntiBotChallenge,
  normalizeIngestedProperty,
  ingestListingPayload,
} from "./property_ingestion";

describe("Multi-Channel Property Ingestion Engine", () => {
  describe("Schema.org JSON-LD Extractor", () => {
    it("extracts RealEstateListing / Apartment with geo coordinates, pricing, and specs", () => {
      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <script type="application/ld+json">
          {
            "@context": "https://schema.org",
            "@type": "Apartment",
            "name": "Luminoso piso reformado en Ruzafa",
            "description": "Precioso apartamento de 2 habitaciones y 1 baño con terraza y ascensor en Ruzafa.",
            "floorSize": {
              "@type": "QuantitativeValue",
              "value": 85,
              "unitCode": "MTK"
            },
            "numberOfRooms": 2,
            "numberOfBedrooms": 2,
            "numberOfBathroomsTotal": 1,
            "address": {
              "@type": "PostalAddress",
              "streetAddress": "Carrer de Sueca 42",
              "addressLocality": "Valencia",
              "addressRegion": "Valencia",
              "postalCode": "46006"
            },
            "geo": {
              "@type": "GeoCoordinates",
              "latitude": 39.4628,
              "longitude": -0.3734
            },
            "offers": {
              "@type": "Offer",
              "price": 1200,
              "priceCurrency": "EUR"
            },
            "amenityFeature": [
              { "@type": "LocationFeatureSpecification", "name": "Elevator", "value": true },
              { "@type": "LocationFeatureSpecification", "name": "AirConditioning", "value": true },
              { "@type": "LocationFeatureSpecification", "name": "Terrace", "value": true },
              { "@type": "LocationFeatureSpecification", "name": "PetsAllowed", "value": true }
            ]
          }
          </script>
        </head>
        <body></body>
        </html>
      `;

      const result = parseSchemaOrgJsonLd(html);
      expect(result).toBeDefined();
      expect(result?.title).toBe("Luminoso piso reformado en Ruzafa");
      expect(result?.price).toBe(1200);
      expect(result?.bedrooms).toBe(2);
      expect(result?.bathrooms).toBe(1);
      expect(result?.usefulSqm).toBe(85);
      expect(result?.address).toContain("Sueca");
      expect(result?.postalCode).toBe("46006");
      expect(result?.latitude).toBeCloseTo(39.4628, 4);
      expect(result?.longitude).toBeCloseTo(-0.3734, 4);
      expect(result?.hasElevator).toBe(true);
      expect(result?.hasAc).toBe(true);
      expect(result?.hasTerrace).toBe(true);
      expect(result?.allowsPets).toBe(true);
    });

    it("parses Schema.org graph array structure and Product with Offer fallback", () => {
      const html = `
        <script type="application/ld+json">
        {
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebPage",
              "name": "Fotocasa Listing"
            },
            {
              "@type": "RealEstateListing",
              "name": "Ático en Benimaclet con terraza",
              "offers": {
                "@type": "Offer",
                "priceSpecification": {
                  "price": "950",
                  "priceCurrency": "EUR"
                }
              },
              "geo": {
                "latitude": "39.4865",
                "longitude": "-0.3610"
              }
            }
          ]
        }
        </script>
      `;

      const result = parseSchemaOrgJsonLd(html);
      expect(result).toBeDefined();
      expect(result?.title).toBe("Ático en Benimaclet con terraza");
      expect(result?.price).toBe(950);
      expect(result?.latitude).toBeCloseTo(39.4865, 4);
      expect(result?.longitude).toBeCloseTo(-0.361, 4);
    });

    it("returns null if no Schema.org JSON-LD exists or invalid JSON", () => {
      expect(parseSchemaOrgJsonLd("<html><body>No JSON</body></html>")).toBeNull();
      expect(parseSchemaOrgJsonLd('<script type="application/ld+json">{ invalid json </script>')).toBeNull();
    });
  });

  describe("OpenGraph Metadata Extractor", () => {
    it("extracts og:title, og:description, og:price:amount, and location meta tags", () => {
      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta property="og:title" content="Alquiler piso en El Botànic, 1.350 €/mes - 3 hab. 80m²" />
          <meta property="og:description" content="Estupendo piso en el barrio de El Botànic, con ascensor y aire acondicionado. Totalmente amueblado." />
          <meta property="og:price:amount" content="1350" />
          <meta property="og:price:currency" content="EUR" />
          <meta property="place:location:latitude" content="39.4725" />
          <meta property="place:location:longitude" content="-0.3855" />
          <meta name="description" content="Meta fallback description" />
        </head>
        </html>
      `;

      const result = parseOpenGraphMetadata(html);
      expect(result.title).toBe("Alquiler piso en El Botànic, 1.350 €/mes - 3 hab. 80m²");
      expect(result.description).toContain("Estupendo piso en el barrio de El Botànic");
      expect(result.price).toBe(1350);
      expect(result.latitude).toBeCloseTo(39.4725, 4);
      expect(result.longitude).toBeCloseTo(-0.3855, 4);
    });

    it("handles missing OpenGraph tags gracefully", () => {
      const result = parseOpenGraphMetadata("<html><head><title>Simple page</title></head></html>");
      expect(result.title).toBe("Simple page");
      expect(result.price).toBeUndefined();
    });
  });

  describe("Portal-Specific HTML Parser", () => {
    it("extracts structured fields from Fotocasa-like HTML markup", () => {
      const html = `
        <h1 class="re-DetailHeader-title">Piso en Carrer de Cadis, Ruzafa</h1>
        <div class="re-DetailHeader-price">1.100 € /mes</div>
        <ul class="re-DetailFeaturesList">
          <li class="re-DetailFeaturesList-item">2 habs.</li>
          <li class="re-DetailFeaturesList-item">1 baño</li>
          <li class="re-DetailFeaturesList-item">78 m²</li>
          <li class="re-DetailFeaturesList-item">Planta 2ª con ascensor</li>
          <li class="re-DetailFeaturesList-item">Aire acondicionado</li>
          <li class="re-DetailFeaturesList-item">Terraza</li>
        </ul>
      `;

      const result = parsePortalSpecificHtml(html, "https://www.fotocasa.es/es/alquiler/vivienda/valencia/123/d");
      expect(result.title).toContain("Piso en Carrer de Cadis");
      expect(result.price).toBe(1100);
      expect(result.bedrooms).toBe(2);
      expect(result.bathrooms).toBe(1);
      expect(result.usefulSqm).toBe(78);
      expect(result.floorNumber).toBe(2);
      expect(result.hasElevator).toBe(true);
      expect(result.hasAc).toBe(true);
      expect(result.hasTerrace).toBe(true);
      expect(result.neighborhood).toBe("Ruzafa (L'Eixample)");
    });

    it("extracts structured fields from Habitaclia-like HTML markup", () => {
      const html = `
        <h1 class="summary-title">Alquiler Piso en El Cabanyal, Valencia</h1>
        <span class="price">1.250 €</span>
        <div class="feature-detail">3 habitaciones</div>
        <div class="feature-detail">2 baños</div>
        <div class="feature-detail">92 m2</div>
        <div class="feature-detail">Planta 4ª exterior con ascensor</div>
        <div class="feature-detail">Se admiten animales</div>
      `;

      const result = parsePortalSpecificHtml(html, "https://www.habitaclia.com/alquiler-piso-en-el-cabanyal-i99.htm");
      expect(result.price).toBe(1250);
      expect(result.bedrooms).toBe(3);
      expect(result.bathrooms).toBe(2);
      expect(result.usefulSqm).toBe(92);
      expect(result.floorNumber).toBe(4);
      expect(result.isExterior).toBe(true);
      expect(result.hasElevator).toBe(true);
      expect(result.allowsPets).toBe(true);
      expect(result.neighborhood).toContain("El Cabanyal");
    });
  });

  describe("Multimodal OCR & Spanish Listing Text Parser", () => {
    it("extracts all core fields from Spanish listing summary text (Ctrl+V paste / OCR text)", () => {
      const rawText = `
        IDEALISTA - Ruzafa (L'Eixample), València
        1.300 €/mes (Fianza 1 mes)
        88 m² construidos, 80 m² útiles
        2 hab. • 1 baño • Planta 3ª exterior con ascensor
        Terraza de 12 m², orientación sur
        Aire acondicionado frío/calor (split)
        Cocina equipada y casa amueblada
        🐾 Se admiten mascotas
      `;

      const result = parseMultimodalListingText(rawText);
      expect(result.price).toBe(1300);
      expect(result.depositMonths).toBe(1);
      expect(result.usefulSqm).toBe(80);
      expect(result.totalSqm).toBe(88);
      expect(result.bedrooms).toBe(2);
      expect(result.bathrooms).toBe(1);
      expect(result.floorNumber).toBe(3);
      expect(result.isExterior).toBe(true);
      expect(result.hasElevator).toBe(true);
      expect(result.hasTerrace).toBe(true);
      expect(result.hasAc).toBe(true);
      expect(result.isFurnished).toBe(true);
      expect(result.allowsPets).toBe(true);
      expect(result.neighborhood).toBe("Ruzafa (L'Eixample)");
    });

    it("correctly handles negative amenity cues (sin ascensor, interior, no mascotas)", () => {
      const rawText = `
        Piso económico en Benimaclet
        850 €/mes
        60m2, 1 habitación, 1 baño
        Planta baja interior sin ascensor
        Sin amueblar
        No se admiten mascotas
      `;

      const result = parseMultimodalListingText(rawText);
      expect(result.price).toBe(850);
      expect(result.bedrooms).toBe(1);
      expect(result.bathrooms).toBe(1);
      expect(result.usefulSqm).toBe(60);
      expect(result.floorNumber).toBe(0); // Planta baja
      expect(result.isExterior).toBe(false);
      expect(result.hasElevator).toBe(false);
      expect(result.isFurnished).toBe(false);
      expect(result.allowsPets).toBe(false);
      expect(result.neighborhood).toBe("Benimaclet");
    });

    it("extracts penthouse (ático) and high floor cues", () => {
      const rawText = `
        Ático en El Carmen con gran terraza
        1.600 € / mes
        3 dormitorios, 2 baños, 115 m2
        5ª planta con ascensor
      `;

      const result = parseMultimodalListingText(rawText);
      expect(result.price).toBe(1600);
      expect(result.propertyType).toBe("penthouse");
      expect(result.bedrooms).toBe(3);
      expect(result.bathrooms).toBe(2);
      expect(result.usefulSqm).toBe(115);
      expect(result.floorNumber).toBe(5);
      expect(result.hasElevator).toBe(true);
      expect(result.hasTerrace).toBe(true);
      expect(result.neighborhood).toBe("El Carmen (Ciutat Vella)");
    });
  });

  describe("Coordinate Resolution & Leaflet Pin Placement", () => {
    it("preserves valid explicit coordinates within Valencia boundaries", () => {
      const resolved = resolveListingCoordinates(
        { lat: 39.4628, lng: -0.3734 },
        "Ruzafa"
      );
      expect(resolved.latitude).toBeCloseTo(39.4628, 4);
      expect(resolved.longitude).toBeCloseTo(-0.3734, 4);
      expect(resolved.isCentroidFallback).toBe(false);
      expect(resolved.neighborhood).toBe("Ruzafa (L'Eixample)");
    });

    it("falls back to neighborhood centroid when coordinates are missing or out of bounds", () => {
      const resolved = resolveListingCoordinates(
        undefined,
        "Benimaclet"
      );
      expect(resolved.latitude).toBeCloseTo(39.4865, 4);
      expect(resolved.longitude).toBeCloseTo(-0.3610, 4);
      expect(resolved.isCentroidFallback).toBe(true);
      expect(resolved.neighborhood).toBe("Benimaclet");
      expect(resolved.district).toBe("Benimaclet");
    });

    it("falls back to Valencia City Center if neighborhood is unknown", () => {
      const resolved = resolveListingCoordinates(undefined, "Unknown Area");
      expect(resolved.latitude).toBeCloseTo(39.4699, 4);
      expect(resolved.longitude).toBeCloseTo(-0.3763, 4);
      expect(resolved.isCentroidFallback).toBe(true);
    });
  });

  describe("Anti-Bot Challenge Detector", () => {
    it("detects Cloudflare Turnstile / Challenge pages", () => {
      const cfHtml = `
        <html><head><title>Just a moment...</title></head>
        <body>
          <div id="cf-chl-wrapper">
            <span class="cf-spinner">Checking your browser before accessing idealista.com</span>
          </div>
        </body></html>
      `;
      const detected = detectAntiBotChallenge(cfHtml, 403);
      expect(detected.isBlocked).toBe(true);
      expect(detected.provider).toBe("cloudflare");
    });

    it("detects DataDome anti-bot protection", () => {
      const ddHtml = `
        <html><head><title>Idealista - Captcha</title></head>
        <body>
          <script src="https://geo.captcha-delivery.com/captcha/"></script>
        </body></html>
      `;
      const detected = detectAntiBotChallenge(ddHtml, 403);
      expect(detected.isBlocked).toBe(true);
      expect(detected.provider).toBe("datadome");
    });

    it("returns not blocked for standard property html", () => {
      const normalHtml = `<html><head><title>Piso en Ruzafa</title></head><body><h1>Piso en alquiler</h1></body></html>`;
      const detected = detectAntiBotChallenge(normalHtml, 200);
      expect(detected.isBlocked).toBe(false);
    });
  });

  describe("Property Normalization & Statutory LAU Compliance", () => {
    it("applies statutory LAU rules: 0€ agency fee, 1m fianza default, max 2m guarantee cap", () => {
      const normalized = normalizeIngestedProperty({
        title: "Piso en Sueca",
        price: 1200,
        source: "fotocasa",
        sourceUrl: "https://fotocasa.es/test",
        neighborhood: "Ruzafa",
        depositMonths: 3, // Over the 1m legal fianza default
        additionalGuaranteeMonths: 5, // Over the 2m legal cap
      });

      expect(normalized.title).toBe("Piso en Sueca");
      expect(normalized.price).toBe(1200);
      expect(normalized.depositMonths).toBe(1.0); // 1 month fianza
      expect(normalized.additionalGuaranteeMonths).toBe(2.0); // Capped at max 2m
      expect(normalized.agencyFee).toBe(0.0); // 0€ tenant fee by Ley 12/2023
      expect(normalized.contractType).toBe("habitual");
      expect(normalized.assignedTo).toBe("Both");
      expect(normalized.latitude).toBeDefined();
      expect(normalized.longitude).toBeDefined();
    });
  });

  describe("End-to-End Ingestion Pipeline", () => {
    it("ingests raw text payload seamlessly", () => {
      const result = ingestListingPayload({
        rawText: `Piso en Ruzafa, 1.200 €/mes, 85m², 2 habitaciones, 1 baño, con ascensor y terraza, se admiten mascotas.`,
        sourceUrl: "https://www.idealista.com/inmueble/10101010/",
      });

      expect(result.success).toBe(true);
      expect(result.property.price).toBe(1200);
      expect(result.property.usefulSqm).toBe(85);
      expect(result.property.bedrooms).toBe(2);
      expect(result.property.hasElevator).toBe(true);
      expect(result.property.hasTerrace).toBe(true);
      expect(result.property.allowsPets).toBe(true);
      expect(result.property.neighborhood).toBe("Ruzafa (L'Eixample)");
      expect(result.property.latitude).toBeCloseTo(39.4628, 4);
    });
  });
});
