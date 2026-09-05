# 27.0: Multi-Channel Property Ingestion Engine (Live Browser + Screenshot OCR + URL Scraper)

**What to build:**
A frictionless 3-way property import hub in Housing Workspace allowing users to add Valencia rental listings automatically via:
1. Direct portal URL fetch and schema parser (Fotocasa, Habitaclia, Pisos.com).
2. Live agent browser session with Human-in-the-Loop (HITL) CAPTCHA solving for anti-bot protected portals (Idealista).
3. Screenshot / clipboard image OCR parser (`Ctrl+V` paste or drop zone) converting listing images into structured Drizzle property records (price, m², rooms, floor, amenities, and Leaflet map pin placement).

**Blocked by:**
None (can start immediately)

**Status:**
done

- [x] Multi-channel ingestion modal in `HousingWorkspace` with URL input, image paste/dropzone, and raw text extractor.
- [x] Schema.org JSON-LD and OpenGraph metadata extractor for standard portals.
- [x] Multimodal vision extractor parsing screenshots (`Ctrl+V` paste) into price, deposits, surface, rooms, exterior, elevator, and AC fields.
- [x] Live browser bridge support for interactive CAPTCHA solving on Idealista.
- [x] Automatic Leaflet map pin placement using extracted coordinates or neighborhood centroid.
- [x] 100% unit test coverage for parser and normalization rules (18 unit tests, 204/204 total passing).
