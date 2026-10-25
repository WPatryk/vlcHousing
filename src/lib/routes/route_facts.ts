/** Sources, scope and unknown prices are detailed in docs/research/route-alternatives-2026.md. */
import type { CountryCode, SeasonalRule, TollItem, VignetteItem } from "./route_types";

const RESEARCHED_AT = "2026-10-25";
const PLN_PER_EUR = 4.3945;
const CHF_PER_EUR = 0.9227;
const APRR_SOURCE = "https://voyage.aprr.fr/sites/default/files/2026-02/TARIFS_APRR.pdf";
const ASF_SOURCE = "https://public-content.vinci-autoroutes.com/PDF/Tarifs-peage-asf/ASF-tarifs-2026-non-mailles-C1.pdf";
const OIL_BULLETIN_SOURCE = "https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en";

/** National petrol-95 averages; not motorway prices or a confirmed fuel type for the household car. */
export const FUEL_PRICE_DEFAULTS: Record<CountryCode, { eurPerL: number; observedAt: string; sourceUrl: string }> = {
  PL: { eurPerL: 1.560051986712, observedAt: "2026-10-19", sourceUrl: OIL_BULLETIN_SOURCE },
  DE: { eurPerL: 2.179, observedAt: "2026-10-19", sourceUrl: OIL_BULLETIN_SOURCE },
  FR: { eurPerL: 2.22888, observedAt: "2026-10-19", sourceUrl: OIL_BULLETIN_SOURCE },
  ES: { eurPerL: 1.780474317, observedAt: "2026-10-19", sourceUrl: OIL_BULLETIN_SOURCE },
  CH: { eurPerL: 2.16 / CHF_PER_EUR, observedAt: "2026-10-16", sourceUrl: "https://www.tcs.ch/fr/camping-voyages/informations-touristiques/bon-a-savoir/peages-frais/prix-essence-suisse.php" },
};

const fontaine: TollItem = { label: "Fontaine-Larivière open barrier", operator: "APRR", amountEur: 3.1,
  sourceUrl: APRR_SOURCE, verifiedAt: RESEARCHED_AT, confidence: "verified" };
const asfThrough: TollItem = { label: "Vienne → Spanish frontier (February class 1 quote; June revision unresolved)", operator: "ASF", amountEur: 55.5,
  sourceUrl: ASF_SOURCE, verifiedAt: RESEARCHED_AT, confidence: "unverified",
  notes: "Historical through fare, attached once on A7. Current November tariff and exact gate match remain unverified; do not add intermediate A9 fares." };

/** NaN is an unknown price, never a zero-cost journey. Money consumers must reject non-finite totals. */
export const SEGMENT_TOLLS: Record<string, TollItem[]> = {
  "pl-warszawa>pl-sieradz": [{ label: "S8/A4 under-3.5-tonne passenger car corridor", operator: "GDDKiA", amountEur: 0, amountOriginal: 0, currencyOriginal: "PLN",
    sourceUrl: "https://etoll.gov.pl/artykuly/zmiany-w-systemie-e-toll-od-1-lutego-2026-r/", verifiedAt: RESEARCHED_AT, confidence: "verified" }],
  "pl-konin>pl-poznan": [{ label: "A2 Konin–Świecko standard through charge", operator: "Autostrada Wielkopolska", amountEur: 141 / PLN_PER_EUR, amountOriginal: 141, currencyOriginal: "PLN",
    sourceUrl: "https://www.autostrada-a2.pl/wp-content/uploads/2026/09/AW-tabele-oplat-09.2026_01.pdf", verifiedAt: RESEARCHED_AT, confidence: "verified",
    notes: "Full concession charged once here, not again at Poznań. Eligible videotolling promotion: 137 PLN; no promotion assumed." }],
  "fr-mulhouse>fr-besancon": [fontaine],
  "fr-besancon>fr-bourg-en-bresse": [{ label: "Saint Maurice → La Boisse through quote (A36/A39/A40/A42)", operator: "APRR", amountEur: 34,
    sourceUrl: APRR_SOURCE, verifiedAt: RESEARCHED_AT, confidence: "unverified",
    notes: "Primary tariff quote; matching the catalog's actual Lyon exit remains unverified. Covers the approach beyond this segment; charged once." }],
  "fr-lyon>fr-orange": [asfThrough],
  "de-fr-saarbruecken-forbach>fr-metz": [{ label: "A320/A4 Forbach–Metz", operator: "SANEF", amountEur: Number.NaN,
    sourceUrl: "https://www.sanef.com/fr/tarifs-peage", verifiedAt: RESEARCHED_AT, confidence: "unverified", notes: "Unknown current matched entry/exit charge; do not treat as free." }],
  "fr-nancy>fr-dijon": [{ label: "Gye–Dijon-Arc-sur-Tille city-route quote", operator: "APRR", amountEur: 16.5,
    sourceUrl: "https://distanceenvoiture.fr/fr/itineraire/Nancy/Dijon", verifiedAt: RESEARCHED_AT, confidence: "unverified", notes: "May 2026 secondary route quote; continuous through-trip gate match unresolved." }],
  "fr-dijon>fr-lyon": [{ label: "Dijon Sud–Villefranche-Limas quote", operator: "APRR", amountEur: 17.9,
    sourceUrl: APRR_SOURCE, verifiedAt: RESEARCHED_AT, confidence: "unverified", notes: "Primary gate-pair fixture; continuous A31/A6 billing match unresolved." }],
  "fr-besancon>fr-beaune": [{ label: "A36/A6 through charge to Beaune", operator: "APRR", amountEur: Number.NaN,
    sourceUrl: APRR_SOURCE, verifiedAt: RESEARCHED_AT, confidence: "unverified", notes: "Unknown through fare. Besançon Nord–Beaune Nord 8.90 EUR does not establish Saint Maurice through pricing." }],
  "fr-beaune>fr-paray-le-monial": [{ label: "A6/RCEA exit charge", operator: "APRR", amountEur: Number.NaN,
    sourceUrl: APRR_SOURCE, verifiedAt: RESEARCHED_AT, confidence: "unverified", notes: "Unknown matched A6 entry/exit fare." }],
  "fr-paray-le-monial>fr-clermont-ferrand": [{ label: "A79 free-flow gantries", operator: "ALIAE", amountEur: Number.NaN,
    sourceUrl: "https://www.aliae.com/files/live/sites/aliae/files/Documents/TARIFS_ALIAE-2026.pdf", verifiedAt: RESEARCHED_AT, confidence: "unverified", notes: "Unknown charge for actual traversed gantries near Moulins; the road is tolled." },
    { label: "A71 approach to Clermont", operator: "APRR", amountEur: Number.NaN,
      sourceUrl: APRR_SOURCE, verifiedAt: RESEARCHED_AT, confidence: "unverified", notes: "Unknown matched entry/exit; do not substitute the different Deux-Chaises–Clermont 7.70 EUR fixture." }],
  "fr-millau>fr-beziers": [{ label: "Millau viaduct, November class 1", operator: "Eiffage CEVM", amountEur: 11.3,
    sourceUrl: "https://www.leviaducdemillau.com/sites/viaducdemillau/accueil-viaduc-de-millau/tarifs-du-peage.html", verifiedAt: RESEARCHED_AT, confidence: "verified" }],
  "fr-beziers>fr-perpignan": [{ label: "Béziers Ouest–Le Boulou quoted A9 charge", operator: "ASF", amountEur: 12,
    sourceUrl: "https://www.badge-autoroute.com/economiser-peage/a9b-beziers-ouest-le-boulou/", verifiedAt: RESEARCHED_AT, confidence: "unverified", notes: "July 2026 secondary quote; covers beyond Perpignan. Used only for R2, which has no Vienne through charge." }],
  "fr-perpignan>fr-es-le-perthus": [{ label: "Le Boulou–Spanish frontier charge", operator: "ASF", amountEur: Number.NaN,
    sourceUrl: ASF_SOURCE, verifiedAt: RESEARCHED_AT, confidence: "unverified", notes: "Unknown current frontier continuation after the secondary Le Boulou quote. R2 only." }],
  "ch-fr-geneve-saint-julien>fr-bourg-en-bresse": [{ label: "A40/A42 Swiss-border–Lyon through charge", operator: "ATMB / APRR", amountEur: Number.NaN,
    sourceUrl: "https://www.atmb.com/telepeage-tarifs/tarifs-peage-autoroute-blanche-a40-vehicules-legers/", verifiedAt: RESEARCHED_AT, confidence: "unverified", notes: "Unknown combined through fare. Viry–Bellegarde 5.80 EUR is only a subfixture and is not a complete border–Lyon fare." }],
};

export const SWISS_VIGNETTE: VignetteItem = { country: "CH", label: "2026 annual motorway vignette", priceEur: 40 / CHF_PER_EUR,
  priceOriginal: 40, currencyOriginal: "CHF", validity: "2025-12-01/2027-01-31",
  sourceUrl: "https://www.bazg.admin.ch/en/faq-vignette-and-e-vignette-purchase", verifiedAt: RESEARCHED_AT, confidence: "verified" };

export const GERMAN_WINTER_RULE: SeasonalRule = { id: "de-stvo-2-3a", country: "DE", kind: "weather_triggered", satisfiedBy: ["3PMSF_TYRES"],
  summary: "In wintry road conditions, qualifying tyres are required on all wheels; carrying chains or socks is insufficient.",
  confidence: "verified", sourceUrl: "https://www.gesetze-im-internet.de/stvo_2013/__2.html" };

export const FRENCH_ZONE_RULES: Record<string, SeasonalRule> = {
  "fr-clermont-ferrand>fr-millau": { id: "fr-a75-cantal-lozere-aveyron", country: "FR", kind: "dated_zone", activeFrom: "11-01", activeTo: "03-31",
    satisfiedBy: ["3PMSF_TYRES", "CHAINS_OR_SOCKS_CARRIED"], confidence: "likely",
    summary: "A75 crosses designated Cantal, Lozère and northern Aveyron zones. Four qualifying tyres OR suitable chains/socks carried for two driven wheels. Boundaries are approximate; signed temporary restrictions still apply.",
    sourceUrl: "https://www.securite-routiere.gouv.fr/sites/default/files/2021-12/12-ap.pdf" },
  "ch-fr-geneve-saint-julien>fr-bourg-en-bresse": { id: "fr-a40-haute-savoie-ain", country: "FR", kind: "dated_zone", activeFrom: "11-01", activeTo: "03-31",
    satisfiedBy: ["3PMSF_TYRES", "CHAINS_OR_SOCKS_CARRIED"], confidence: "likely",
    summary: "A40 crosses the designated Haute-Savoie network and listed Ain communes. Four qualifying tyres OR suitable chains/socks carried for two driven wheels; exact boundaries remain approximate.",
    sourceUrl: "https://www.securite-routiere.gouv.fr/sites/default/files/2021-12/74-ap.pdf" },
  "fr-perpignan>fr-es-le-perthus": { id: "fr-a9-border-boundary-unresolved", country: "FR", kind: "dated_zone", activeFrom: "11-01", activeTo: "03-31",
    satisfiedBy: ["3PMSF_TYRES", "CHAINS_OR_SOCKS_CARRIED"], confidence: "unverified",
    summary: "Le Perthus is not listed in the inspected annex. Application of access-road and border-sign wording to this A9 approach is unresolved; this is an advisory, not a confirmed zone.",
    sourceUrl: "https://www.securite-routiere.gouv.fr/sites/default/files/2021-12/66-ap.pdf" },
};
