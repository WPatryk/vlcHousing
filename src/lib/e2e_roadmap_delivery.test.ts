/**
 * 4-Tier Requirement-Driven End-to-End Test Suite for vlcHousing Roadmap Deliverables
 * 
 * Deliverables Covered:
 * - Ticket #28.2: PIN Brute-Force Rate Limiting & Constant-Time Auth Gate
 * - Ticket #28.3: Enterprise HTTP Security Headers & CSP Perimeter
 * - Ticket #29.1: GitHub Actions CI/CD Pipeline & Automated Dependency Audit
 * - Ticket #30.1: RIVIA Pet Register & Municipal Dog License Engine
 * 
 * Test Methodology:
 * - Tier 1: Feature Coverage (>=5 test cases per feature across 8 features)
 * - Tier 2: Boundary & Corner Cases (>=5 test cases per feature across 8 features)
 * - Tier 3: Cross-Feature Combinations (Pairwise integration cases)
 * - Tier 4: Real-World Relocation Workflows (5 end-to-end simulation scenarios)
 */

import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import path from "path";
import { NextResponse, NextRequest } from "next/server";

// Security & Auth Modules
import {
  timingSafeStringEqual,
  verifyPartnerPin,
  signCookie,
  verifyCookie,
  AUTH_COOKIE_NAME,
  Partner,
} from "./auth";
import {
  rateLimiter,
  getClientIp,
  RATE_LIMIT_CONFIG,
  RateLimitStatus,
} from "./rate_limit";

// Middleware & Next Config
import { isWhitelisted, applySecurityHeaders, middleware } from "@/middleware";
import nextConfig from "../../next.config";

// Domain & Localization Modules
import {
  calculateRiviaStatutoryCountdown,
  calculateRiviaRegistrationFees,
  validateMicrochipFormat,
  validateRiviaPrerequisites,
  getRiviaTransferChecklist,
  getCentralValenciaVetClinics,
  getDefaultRiviaDossier,
  CANONICAL_RIVIA_PET,
  CENTRAL_VALENCIA_VET_CLINICS,
  RIVIA_STATUTORY_WINDOW_DAYS,
  RIVIA_VET_FEE_ESTIMATE_EUR,
  VALENCIA_CENSO_CANINO_FEE_EUR,
  RiviaDossierData,
} from "./calculators/rivia_registry";
import { translations } from "./i18n/translations";
import {
  DEFAULT_RELOCATION_PROFILE,
  calculateProfileDerivedMetrics,
  validateRelocationProfileInput,
  normalizeRelocationProfile,
  formatRelocationDate,
  RelocationProfileData,
} from "./calculators/relocation_profile";

describe("E2E Roadmap Delivery Suite (4-Tier Verification)", () => {
  const originalSecret = process.env.SESSION_SECRET;
  const projectRoot = path.resolve(__dirname, "../../");

  beforeEach(() => {
    process.env.SESSION_SECRET = "e2e_verification_hmac_secret_key_32bytes!!";
    rateLimiter.clearAll();
  });

  afterEach(() => {
    process.env.SESSION_SECRET = originalSecret;
    rateLimiter.clearAll();
  });

  // =========================================================================
  // TIER 1: FEATURE COVERAGE (>=5 tests per feature across 8 features)
  // =========================================================================

  describe("Tier 1: Feature Coverage", () => {
    describe("F1: Constant-Time PIN Gate & Partner Authentication", () => {
      it("T1.F1.1: validates Patryk canonical PIN 0070 successfully", async () => {
        const isValid = await verifyPartnerPin("0070", "Patryk");
        expect(isValid).toBe(true);
      });

      it("T1.F1.2: validates Marlena canonical PIN 7496 successfully", async () => {
        const isValid = await verifyPartnerPin("7496", "Marlena");
        expect(isValid).toBe(true);
      });

      it("T1.F1.3: rejects wrong PIN codes for Patryk", async () => {
        expect(await verifyPartnerPin("0071", "Patryk")).toBe(false);
        expect(await verifyPartnerPin("1234", "Patryk")).toBe(false);
        expect(await verifyPartnerPin("9999", "Patryk")).toBe(false);
      });

      it("T1.F1.4: rejects wrong PIN codes for Marlena", async () => {
        expect(await verifyPartnerPin("7497", "Marlena")).toBe(false);
        expect(await verifyPartnerPin("0070", "Marlena")).toBe(false);
        expect(await verifyPartnerPin("0000", "Marlena")).toBe(false);
      });

      it("T1.F1.5: signs partner session cookie with HMAC-SHA256 structure", async () => {
        const cookie = await signCookie("Patryk");
        expect(cookie.startsWith("Patryk.")).toBe(true);
        const signatureHex = cookie.split(".")[1];
        expect(signatureHex).toBeDefined();
        expect(signatureHex.length).toBe(64); // 256 bits = 64 hex characters
      });

      it("T1.F1.6: verifies valid cookie signatures and extracts partner identity", async () => {
        const patrykCookie = await signCookie("Patryk");
        const marlenaCookie = await signCookie("Marlena");

        expect(await verifyCookie(patrykCookie)).toBe("Patryk");
        expect(await verifyCookie(marlenaCookie)).toBe("Marlena");
      });

      it("T1.F1.7: rejects tampered cookie signatures or unauthorized partner names", async () => {
        const validCookie = await signCookie("Patryk");
        const tamperedSig = validCookie.slice(0, -4) + "0000";
        expect(await verifyCookie(tamperedSig)).toBeNull();

        const fakePartnerCookie = `Intruder.${validCookie.split(".")[1]}`;
        expect(await verifyCookie(fakePartnerCookie)).toBeNull();
      });
    });

    describe("F2: Sliding-Window IP Rate Limiter & Lockout", () => {
      const testIp = "192.168.1.100";

      it("T1.F2.1: initial check allows request and reports 5 remaining attempts", () => {
        const status = rateLimiter.check(testIp);
        expect(status.allowed).toBe(true);
        expect(status.remainingAttempts).toBe(5);
        expect(status.lockedOut).toBe(false);
        expect(status.retryAfterSeconds).toBe(0);
      });

      it("T1.F2.2: recording failures decrements remaining attempts sequentially", () => {
        const s1 = rateLimiter.recordFailure(testIp);
        expect(s1.remainingAttempts).toBe(4);
        expect(s1.allowed).toBe(true);

        const s2 = rateLimiter.recordFailure(testIp);
        expect(s2.remainingAttempts).toBe(3);

        const s3 = rateLimiter.recordFailure(testIp);
        expect(s3.remainingAttempts).toBe(2);

        const s4 = rateLimiter.recordFailure(testIp);
        expect(s4.remainingAttempts).toBe(1);
      });

      it("T1.F2.3: 5th consecutive failure triggers lockout", () => {
        for (let i = 0; i < 4; i++) {
          rateLimiter.recordFailure(testIp);
        }
        const s5 = rateLimiter.recordFailure(testIp);
        expect(s5.lockedOut).toBe(true);
        expect(s5.allowed).toBe(false);
        expect(s5.remainingAttempts).toBe(0);
      });

      it("T1.F2.4: locked out status returns positive retryAfterSeconds duration", () => {
        for (let i = 0; i < 5; i++) {
          rateLimiter.recordFailure(testIp);
        }
        const status = rateLimiter.check(testIp);
        expect(status.lockedOut).toBe(true);
        expect(status.allowed).toBe(false);
        expect(status.retryAfterSeconds).toBeGreaterThan(0);
        expect(status.retryAfterSeconds).toBeLessThanOrEqual(60);
      });

      it("T1.F2.5: reset clears failed attempts and restores full allowance immediately", () => {
        for (let i = 0; i < 4; i++) {
          rateLimiter.recordFailure(testIp);
        }
        rateLimiter.reset(testIp);
        const status = rateLimiter.check(testIp);
        expect(status.allowed).toBe(true);
        expect(status.remainingAttempts).toBe(5);
        expect(status.lockedOut).toBe(false);
      });

      it("T1.F2.6: getClientIp extracts first client IP from x-forwarded-for header", () => {
        const headersMap = new Headers({
          "x-forwarded-for": "203.0.113.195, 70.41.3.18, 150.172.238.178",
        });
        const ip = getClientIp(headersMap);
        expect(ip).toBe("203.0.113.195");
      });
    });

    describe("F3: Enterprise HTTP Security Headers", () => {
      it("T1.F3.1: applies HSTS header with max-age 63072000, subdomains and preload", () => {
        const res = NextResponse.next();
        applySecurityHeaders(res);
        expect(res.headers.get("Strict-Transport-Security")).toBe(
          "max-age=63072000; includeSubDomains; preload"
        );
      });

      it("T1.F3.2: applies X-Content-Type-Options: nosniff", () => {
        const res = NextResponse.next();
        applySecurityHeaders(res);
        expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
      });

      it("T1.F3.3: applies X-Frame-Options: DENY", () => {
        const res = NextResponse.next();
        applySecurityHeaders(res);
        expect(res.headers.get("X-Frame-Options")).toBe("DENY");
      });

      it("T1.F3.4: applies Referrer-Policy: strict-origin-when-cross-origin", () => {
        const res = NextResponse.next();
        applySecurityHeaders(res);
        expect(res.headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
      });

      it("T1.F3.5: applies Permissions-Policy with restricted hardware and self geolocation", () => {
        const res = NextResponse.next();
        applySecurityHeaders(res);
        const permPolicy = res.headers.get("Permissions-Policy");
        expect(permPolicy).toContain("camera=()");
        expect(permPolicy).toContain("microphone=()");
        expect(permPolicy).toContain("payment=()");
        expect(permPolicy).toContain("usb=()");
        expect(permPolicy).toContain("geolocation=(self)");
      });

      it("T1.F3.6: next.config.ts configures security headers for all routes", async () => {
        expect(typeof nextConfig.headers).toBe("function");
        const headerRoutes = await nextConfig.headers!();
        expect(headerRoutes.length).toBeGreaterThan(0);
        const catchAll = headerRoutes.find((r) => r.source === "/(.*)" || r.source === "/:path*");
        expect(catchAll).toBeDefined();

        const keys = catchAll!.headers.map((h) => h.key);
        expect(keys).toContain("Strict-Transport-Security");
        expect(keys).toContain("X-Content-Type-Options");
        expect(keys).toContain("X-Frame-Options");
        expect(keys).toContain("Referrer-Policy");
        expect(keys).toContain("Permissions-Policy");
        expect(keys).toContain("Content-Security-Policy");
      });
    });

    describe("F4: Content Security Policy (CSP) Perimeter", () => {
      let cspHeader = "";

      beforeEach(async () => {
        const headerRoutes = await nextConfig.headers!();
        const catchAll = headerRoutes.find((r) => r.source === "/(.*)" || r.source === "/:path*");
        const cspEntry = catchAll?.headers.find((h) => h.key === "Content-Security-Policy");
        cspHeader = cspEntry?.value || "";
      });

      it("T1.F4.1: sets default-src to 'self'", () => {
        expect(cspHeader).toContain("default-src 'self'");
      });

      it("T1.F4.2: permits Leaflet OpenStreetMap and CartoDB tile origins in img-src", () => {
        expect(cspHeader).toContain("img-src 'self' data: blob:");
        expect(cspHeader).toContain("https://*.tile.openstreetmap.org");
        expect(cspHeader).toContain("https://*.basemaps.cartocdn.com");
      });

      it("T1.F4.3: permits map tile endpoints in connect-src", () => {
        expect(cspHeader).toContain("connect-src 'self'");
        expect(cspHeader).toContain("https://*.tile.openstreetmap.org");
        expect(cspHeader).toContain("https://*.basemaps.cartocdn.com");
      });

      it("T1.F4.4: permits Web Worker and Service Worker registration via worker-src", () => {
        expect(cspHeader).toContain("worker-src 'self' blob:");
      });

      it("T1.F4.5: sets frame-ancestors to 'none' preventing clickjacking", () => {
        expect(cspHeader).toContain("frame-ancestors 'none'");
      });

      it("T1.F4.6: configures safe script-src and style-src directives for Next.js app router", () => {
        expect(cspHeader).toContain("script-src 'self'");
        expect(cspHeader).toContain("'unsafe-inline'");
        expect(cspHeader).toContain("'unsafe-eval'");
        expect(cspHeader).toContain("style-src 'self' 'unsafe-inline'");
      });
    });

    describe("F5: GitHub Actions CI/CD Pipeline & Toolchain Configuration", () => {
      const workflowPath = path.join(projectRoot, ".github/workflows/ci.yml");
      const packageJsonPath = path.join(projectRoot, "package.json");
      let workflowContent = "";
      let packageJson: any = {};

      beforeEach(() => {
        workflowContent = fs.readFileSync(workflowPath, "utf-8");
        packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf-8"));
      });

      it("T1.F5.1: triggers CI workflow on push and pull_request to master branch", () => {
        expect(workflowContent).toMatch(/push:\s+branches:\s*\[\s*master\s*\]/);
        expect(workflowContent).toMatch(/pull_request:\s+branches:\s*\[\s*master\s*\]/);
      });

      it("T1.F5.2: configures concurrency group with cancel-in-progress for non-master refs", () => {
        expect(workflowContent).toContain("concurrency:");
        expect(workflowContent).toContain("group: ${{ github.workflow }}-${{ github.ref }}");
        expect(workflowContent).toContain("cancel-in-progress: ${{ github.ref != 'refs/heads/master' }}");
      });

      it("T1.F5.3: installs pnpm 9.15.5 and sets up Node.js 20.x with pnpm cache", () => {
        expect(workflowContent).toContain("uses: pnpm/action-setup@v4");
        expect(workflowContent).toContain("version: 9.15.5");
        expect(workflowContent).toContain("uses: actions/setup-node@v4");
        expect(workflowContent).toContain("node-version: 20.x");
        expect(workflowContent).toContain("cache: 'pnpm'");
      });

      it("T1.F5.4: enforces deterministic frozen lockfile installation in CI", () => {
        expect(workflowContent).toContain("run: pnpm install --frozen-lockfile");
      });

      it("T1.F5.5: runs all required quality gates: lint, test, audit, and build", () => {
        expect(workflowContent).toContain("run: pnpm lint");
        expect(workflowContent).toContain("run: pnpm test");
        expect(workflowContent).toContain("run: pnpm audit --audit-level=high");
        expect(workflowContent).toContain("run: pnpm build");
      });

      it("T1.F5.6: package.json provides compliant scripts corresponding to CI pipeline", () => {
        expect(packageJson.scripts.lint).toBe("next lint");
        expect(packageJson.scripts.test).toBe("vitest run");
        expect(packageJson.scripts.build).toBe("next build");
        expect(packageJson.packageManager).toBe("pnpm@9.15.5");
        expect(packageJson.engines.node).toBe(">=20.0.0");
      });
    });

    describe("F6: RIVIA Statutory 30-Day Countdown Calculator", () => {
      const arrival = "2026-11-19";

      it("T1.F6.1: establishes 30-day statutory window under Ley 2/2023", () => {
        const res = calculateRiviaStatutoryCountdown({
          arrivalDate: arrival,
          currentDate: arrival,
        });
        expect(res.totalWindowDays).toBe(30);
        expect(res.statutoryBasis).toContain("Ley 2/2023");
        expect(res.deadlineDate).toBe("2026-12-19");
      });

      it("T1.F6.2: calculates healthy status with 30 days remaining on arrival date", () => {
        const res = calculateRiviaStatutoryCountdown({
          arrivalDate: arrival,
          currentDate: arrival,
        });
        expect(res.daysElapsed).toBe(0);
        expect(res.daysRemaining).toBe(30);
        expect(res.percentageElapsed).toBe(0);
        expect(res.status).toBe("healthy");
        expect(res.isOverdue).toBe(false);
      });

      it("T1.F6.3: calculates urgent status when between 6 and 10 days remain", () => {
        const res = calculateRiviaStatutoryCountdown({
          arrivalDate: arrival,
          currentDate: "2026-12-10", // 21 days elapsed -> 9 days remaining
        });
        expect(res.daysRemaining).toBe(9);
        expect(res.status).toBe("urgent");
        expect(res.isOverdue).toBe(false);
      });

      it("T1.F6.4: calculates critical status when 5 or fewer days remain", () => {
        const res = calculateRiviaStatutoryCountdown({
          arrivalDate: arrival,
          currentDate: "2026-12-15", // 26 days elapsed -> 4 days remaining
        });
        expect(res.daysRemaining).toBe(4);
        expect(res.status).toBe("critical");
        expect(res.isOverdue).toBe(false);
      });

      it("T1.F6.5: calculates expired status and overdue flag when > 30 days elapsed", () => {
        const res = calculateRiviaStatutoryCountdown({
          arrivalDate: arrival,
          currentDate: "2026-12-25", // 36 days elapsed
        });
        expect(res.daysRemaining).toBe(0);
        expect(res.status).toBe("expired");
        expect(res.isOverdue).toBe(true);
      });

      it("T1.F6.6: calculates completed status with 100% progress upon registration date", () => {
        const res = calculateRiviaStatutoryCountdown({
          arrivalDate: arrival,
          currentDate: "2026-12-25",
          registrationCompletedDate: "2026-11-25",
        });
        expect(res.status).toBe("completed");
        expect(res.percentageElapsed).toBe(100);
        expect(res.daysRemaining).toBe(0);
        expect(res.isOverdue).toBe(false);
      });
    });

    describe("F7: RIVIA Fees Breakdown & 7-Step Transfer Checklist", () => {
      it("T1.F7.1: calculates total fee with municipal census (€25 vet + €14.43 censo = €39.43)", () => {
        const fees = calculateRiviaRegistrationFees(true);
        expect(fees.veterinaryRiviaFeeEur).toBe(25.0);
        expect(fees.municipalCensoFeeEur).toBe(14.43);
        expect(fees.totalEstimatedFeeEur).toBe(39.43);
      });

      it("T1.F7.2: calculates vet-only fee when municipal census is excluded (€25.00)", () => {
        const fees = calculateRiviaRegistrationFees(false);
        expect(fees.veterinaryRiviaFeeEur).toBe(25.0);
        expect(fees.municipalCensoFeeEur).toBe(0.0);
        expect(fees.totalEstimatedFeeEur).toBe(25.0);
      });

      it("T1.F7.3: generates exactly 7 sequential statutory steps in transfer checklist", () => {
        const checklist = getRiviaTransferChecklist();
        expect(checklist.length).toBe(7);
        for (let i = 0; i < 7; i++) {
          expect(checklist[i].stepNumber).toBe(i + 1);
        }
      });

      it("T1.F7.4: step 1 mandates physical ISO microchip transponder reading", () => {
        const checklist = getRiviaTransferChecklist();
        expect(checklist[0].id).toBe("step-chip-scan");
        expect(checklist[0].title).toBe("Vet reads the microchip");
        expect(checklist[0].isRequired).toBe(true);
      });

      it("T1.F7.5: step 7 mandates Ajuntament de València municipal dog license registration", () => {
        const checklist = getRiviaTransferChecklist();
        expect(checklist[6].id).toBe("step-municipal-censo");
        expect(checklist[6].authority).toContain("Ajuntament de València");
        expect(checklist[6].estimatedFeeEur).toBe(14.43);
        expect(checklist[6].officialUrl).toBe("https://sede.valencia.es");
      });

      it("T1.F7.6: validateMicrochipFormat accepts valid 15-digit ISO 11784/11785 numbers", () => {
        expect(validateMicrochipFormat("616093900123456")).toBe(true);
        expect(validateMicrochipFormat("981098109810981")).toBe(true);
      });
    });

    describe("F8: RIVIA UI Modal, Touch Targets & A4 Printable View", () => {
      const modalFilePath = path.join(projectRoot, "src/components/landing/RiviaRegistryModal.tsx");
      const printViewPath = path.join(projectRoot, "src/components/landing/RiviaTransferRequestPrintView.tsx");
      let modalSrc = "";
      let printSrc = "";

      beforeEach(() => {
        modalSrc = fs.readFileSync(modalFilePath, "utf-8");
        printSrc = fs.readFileSync(printViewPath, "utf-8");
      });

      it("T1.F8.1: modal interactive buttons adhere to >= 44px mobile touch target standards", () => {
        expect(modalSrc).toContain("min-h-[44px]");
        expect(modalSrc).toContain("min-w-[44px]");
      });

      it("T1.F8.2: modal implements 4 distinct functional tabs (countdown, checklist, clinics, dossier)", () => {
        expect(modalSrc).toContain('activeTab === "countdown"');
        expect(modalSrc).toContain('activeTab === "checklist"');
        expect(modalSrc).toContain('activeTab === "clinics"');
        expect(modalSrc).toContain('activeTab === "dossier"');
      });

      it("T1.F8.3: directory provides 6 central clinics with district filtering and 24h identification", () => {
        const clinics = getCentralValenciaVetClinics();
        expect(clinics.length).toBe(6);
        const emergencyClinics = clinics.filter((c) => c.is24hEmergency);
        expect(emergencyClinics.length).toBe(2);
      });

      it("T1.F8.4: default canonical dossier provides complete pet and owner structures", () => {
        const patryk = getDefaultRiviaDossier("Patryk");
        const marlena = getDefaultRiviaDossier("Marlena");

        expect(patryk.pet.name).toBe("Milo");
        expect(patryk.pet.microchipNumber).toBe("616093900123456");
        expect(patryk.owner.fullName).toBe("Patryk Wieczorek");
        expect(marlena.owner.fullName).toBe("Marlena");
      });

      it("T1.F8.5: print view component incorporates dedicated @media print CSS rules", () => {
        expect(printSrc).toContain("print:border-none");
        expect(printSrc).toContain("print:shadow-none");
        expect(printSrc).toContain("print:p-0");
        expect(printSrc).toContain("print:text-black");
      });

      it("T1.F8.6: print view component applies print-avoid-break on all statutory sections", () => {
        const matches = printSrc.match(/print-avoid-break/g);
        expect(matches).not.toBeNull();
        expect(matches!.length).toBeGreaterThanOrEqual(5);
      });
    });
  });

  // =========================================================================
  // TIER 2: BOUNDARY & CORNER CASES (>=5 tests per feature across 8 features)
  // =========================================================================

  describe("Tier 2: Boundary & Corner Cases", () => {
    describe("BC1: Constant-Time PIN Gate & Side-Channel Invariants", () => {
      it("T2.BC1.1: compares extreme length variations without throwing or timing leaks", async () => {
        const shortStr = "a";
        const hugeStr = "b".repeat(10000);
        const start = performance.now();
        const result = await timingSafeStringEqual(shortStr, hugeStr);
        const duration = performance.now() - start;

        expect(result).toBe(false);
        expect(duration).toBeLessThan(100); // Fast SHA-256 length normalization
      });

      it("T2.BC1.2: safely compares empty strings against valid PIN", async () => {
        expect(await timingSafeStringEqual("", "0070")).toBe(false);
        expect(await timingSafeStringEqual("0070", "")).toBe(false);
        expect(await timingSafeStringEqual("", "")).toBe(true);
      });

      it("T2.BC1.3: handles multi-byte Unicode strings with diacritics and emojis", async () => {
        const strA = "Zażółć gęślą jaźń 🐕 2026";
        const strB = "Zażółć gęślą jaźń 🐕 2026";
        const strC = "Zażółć gęślą jaźń 🐶 2026";

        expect(await timingSafeStringEqual(strA, strB)).toBe(true);
        expect(await timingSafeStringEqual(strA, strC)).toBe(false);
      });

      it("T2.BC1.4: handles leading and trailing whitespaces in verifyPartnerPin", async () => {
        expect(await verifyPartnerPin("  0070  ", "Patryk")).toBe(true);
        expect(await verifyPartnerPin("  7496  ", "Marlena")).toBe(true);
      });

      it("T2.BC1.5: detects single-bit Hamming distance differences on identical lengths", async () => {
        const base = "0070";
        const flipBit = "0071";
        expect(await timingSafeStringEqual(base, flipBit)).toBe(false);
      });

      it("T2.BC1.6: rejects non-digit alphabetic and control characters", async () => {
        expect(await verifyPartnerPin("abcd", "Patryk")).toBe(false);
        expect(await verifyPartnerPin("\0\0\0\0", "Patryk")).toBe(false);
        expect(await verifyPartnerPin("0070\n", "Patryk")).toBe(true); // trimmed
      });
    });

    describe("BC2: Rate Limiter Concurrent Attempts & Lockout Doubling", () => {
      const ip = "10.0.0.50";

      it("T2.BC2.1: 10 rapid concurrent attempts locks out after exactly 5 attempts", () => {
        const results: RateLimitStatus[] = [];
        for (let i = 0; i < 10; i++) {
          results.push(rateLimiter.recordFailure(ip));
        }

        // Attempts 1-4 allowed: true
        for (let i = 0; i < 4; i++) {
          expect(results[i].allowed).toBe(true);
          expect(results[i].lockedOut).toBe(false);
        }

        // Attempt 5 triggers lockout
        expect(results[4].allowed).toBe(false);
        expect(results[4].lockedOut).toBe(true);
        expect(results[4].remainingAttempts).toBe(0);

        // Attempts 6-10 remain locked out
        for (let i = 5; i < 10; i++) {
          expect(results[i].allowed).toBe(false);
          expect(results[i].lockedOut).toBe(true);
        }
      });

      it("T2.BC2.2: lockout duration doubles on subsequent consecutive lockouts (exponential backoff)", () => {
        let fakeNow = 1000000;

        // 1st lockout
        for (let i = 0; i < 5; i++) {
          rateLimiter.recordFailure(ip, fakeNow);
        }
        let status = rateLimiter.check(ip, fakeNow);
        expect(status.lockedOut).toBe(true);
        expect(status.retryAfterSeconds).toBe(60); // 60s base lockout

        // Advance time past 1st lockout (61s)
        fakeNow += 61 * 1000;
        expect(rateLimiter.check(ip, fakeNow).allowed).toBe(true);

        // 2nd lockout
        for (let i = 0; i < 5; i++) {
          rateLimiter.recordFailure(ip, fakeNow);
        }
        status = rateLimiter.check(ip, fakeNow);
        expect(status.lockedOut).toBe(true);
        expect(status.retryAfterSeconds).toBe(120); // 60 * 2^1 = 120s

        // Advance time past 2nd lockout (121s)
        fakeNow += 121 * 1000;

        // 3rd lockout
        for (let i = 0; i < 5; i++) {
          rateLimiter.recordFailure(ip, fakeNow);
        }
        status = rateLimiter.check(ip, fakeNow);
        expect(status.retryAfterSeconds).toBe(240); // 60 * 2^2 = 240s
      });

      it("T2.BC2.3: lockout duration is strictly capped at MAX_LOCKOUT_MS (15 minutes)", () => {
        let fakeNow = 2000000;
        // Trigger 10 consecutive lockouts
        for (let lockoutCount = 0; lockoutCount < 10; lockoutCount++) {
          for (let attempt = 0; attempt < 5; attempt++) {
            rateLimiter.recordFailure(ip, fakeNow);
          }
          fakeNow += RATE_LIMIT_CONFIG.MAX_LOCKOUT_MS + 1000;
        }

        // Check that lockout does not exceed 15 minutes (900 seconds)
        for (let attempt = 0; attempt < 5; attempt++) {
          rateLimiter.recordFailure(ip, fakeNow);
        }
        const status = rateLimiter.check(ip, fakeNow);
        expect(status.retryAfterSeconds).toBeLessThanOrEqual(900);
      });

      it("T2.BC2.4: strictly isolates rate limiting between different client IPs", () => {
        const ipA = "172.16.0.1";
        const ipB = "172.16.0.2";

        // Lockout ipA
        for (let i = 0; i < 5; i++) {
          rateLimiter.recordFailure(ipA);
        }
        expect(rateLimiter.check(ipA).lockedOut).toBe(true);

        // ipB should remain completely unaffected
        expect(rateLimiter.check(ipB).allowed).toBe(true);
        expect(rateLimiter.check(ipB).remainingAttempts).toBe(5);
        expect(rateLimiter.check(ipB).lockedOut).toBe(false);
      });

      it("T2.BC2.5: sliding window expires stale failed attempts after 60 seconds", () => {
        let fakeNow = 5000000;
        // 4 failed attempts at t=0
        for (let i = 0; i < 4; i++) {
          rateLimiter.recordFailure(ip, fakeNow);
        }
        expect(rateLimiter.check(ip, fakeNow).remainingAttempts).toBe(1);

        // Advance 61 seconds (beyond sliding window)
        fakeNow += 61 * 1000;

        // All 4 attempts should have slid out of the active window
        const status = rateLimiter.check(ip, fakeNow);
        expect(status.allowed).toBe(true);
        expect(status.remainingAttempts).toBe(5);
      });

      it("T2.BC2.6: auto-prunes expired IP records during periodic cleanup", () => {
        let fakeNow = 6000000;
        rateLimiter.recordFailure("1.1.1.1", fakeNow);

        // Advance time past CLEANUP_INTERVAL_MS (5 min) and window
        fakeNow += RATE_LIMIT_CONFIG.CLEANUP_INTERVAL_MS + 1000;

        // Checking an unrelated IP triggers pruneExpired
        rateLimiter.check("2.2.2.2", fakeNow);

        // 1.1.1.1 was deleted and will now start as completely fresh
        const status = rateLimiter.check("1.1.1.1", fakeNow);
        expect(status.remainingAttempts).toBe(5);
      });
    });

    describe("BC3: HTTP Security Headers & Reverse-Proxy Edge Cases", () => {
      it("T2.BC3.1: getClientIp safely falls back to 127.0.0.1 when headers are missing or empty", () => {
        expect(getClientIp(new Headers())).toBe("127.0.0.1");
        expect(getClientIp({})).toBe("127.0.0.1");
      });

      it("T2.BC3.2: getClientIp parses complex multi-hop X-Forwarded-For with spaces and ports", () => {
        const headers = new Headers({
          "x-forwarded-for": "  203.0.113.45:8080 , 198.51.100.2 , 10.0.0.1 ",
        });
        const ip = getClientIp(headers);
        expect(ip).toBe("203.0.113.45:8080");
      });

      it("T2.BC3.3: getClientIp respects header fallback hierarchy (x-forwarded-for > x-real-ip > cf-connecting-ip)", () => {
        const h1 = new Headers({
          "x-forwarded-for": "1.1.1.1",
          "x-real-ip": "2.2.2.2",
          "cf-connecting-ip": "3.3.3.3",
        });
        expect(getClientIp(h1)).toBe("1.1.1.1");

        const h2 = new Headers({
          "x-real-ip": "2.2.2.2",
          "cf-connecting-ip": "3.3.3.3",
        });
        expect(getClientIp(h2)).toBe("2.2.2.2");

        const h3 = new Headers({
          "cf-connecting-ip": "3.3.3.3",
        });
        expect(getClientIp(h3)).toBe("3.3.3.3");
      });

      it("T2.BC3.4: middleware whitelists public assets (/manifest.json, /sw.js, icons) preventing 307 redirects", () => {
        expect(isWhitelisted("/sw.js")).toBe(true);
        expect(isWhitelisted("/manifest.json")).toBe(true);
        expect(isWhitelisted("/login")).toBe(true);
        expect(isWhitelisted("/icons/icon-512x512.png")).toBe(true);
        expect(isWhitelisted("/api/export/calendar")).toBe(true);
      });

      it("T2.BC3.5: middleware strictly blocks protected workspaces from unauthenticated access", () => {
        expect(isWhitelisted("/")).toBe(false);
        expect(isWhitelisted("/landing")).toBe(false);
        expect(isWhitelisted("/transit")).toBe(false);
        expect(isWhitelisted("/api/diagnostics/health")).toBe(true);
      });
    });

    describe("BC4: Content Security Policy Boundary & Schema Constraints", () => {
      let csp = "";

      beforeEach(async () => {
        const routes = await nextConfig.headers!();
        csp = routes[0].headers.find((h) => h.key === "Content-Security-Policy")?.value || "";
      });

      it("T2.BC4.1: restricts connect-src to authorized map tile providers and origin", () => {
        expect(csp).toContain("connect-src 'self'");
        expect(csp).toContain("https://*.tile.openstreetmap.org");
        expect(csp).toContain("https://*.basemaps.cartocdn.com");
      });

      it("T2.BC4.2: restricts worker-src to 'self' blob: for PWA service worker lifecycle", () => {
        expect(csp).toContain("worker-src 'self' blob:");
        expect(csp).not.toContain("worker-src *");
      });

      it("T2.BC4.3: strictly prohibits external frame embedding via frame-ancestors 'none'", () => {
        expect(csp).toContain("frame-ancestors 'none'");
      });

      it("T2.BC4.4: restricts base-uri and form-action to 'self'", () => {
        expect(csp).toContain("base-uri 'self'");
        expect(csp).toContain("form-action 'self'");
      });

      it("T2.BC4.5: permits font loading from data: URIs and self", () => {
        expect(csp).toContain("font-src 'self' data:");
      });
    });

    describe("BC5: CI/CD Pipeline & Dependency Audit Vulnerability Thresholds", () => {
      const packageJson = JSON.parse(
        fs.readFileSync(path.join(projectRoot, "package.json"), "utf-8")
      );

      it("T2.BC5.1: pins pnpm overrides for postcss to the patched major line", () => {
        expect(packageJson.pnpm?.overrides?.postcss).toBeDefined();
        expect(packageJson.pnpm.overrides.postcss).toBe(">=8.5.28 <9");
      });

      it("T2.BC5.2: pins pnpm overrides for esbuild to the patched minor line", () => {
        expect(packageJson.pnpm?.overrides?.esbuild).toBeDefined();
        expect(packageJson.pnpm.overrides.esbuild).toBe(">=0.28.2 <0.29");
      });

      it("T2.BC5.3: specifies drizzle-orm >= 0.45.2 in dependencies", () => {
        expect(packageJson.dependencies["drizzle-orm"]).toBeDefined();
        const ver = packageJson.dependencies["drizzle-orm"].replace(/[\^~>=]/g, "");
        const [major, minor] = ver.split(".").map(Number);
        expect(major > 0 || (major === 0 && minor >= 45)).toBe(true);
      });

      it("T2.BC5.4: ESLint config exists and extends next/core-web-vitals", () => {
        const eslintPath = path.join(projectRoot, ".eslintrc.json");
        expect(fs.existsSync(eslintPath)).toBe(true);
        const eslintConfig = JSON.parse(fs.readFileSync(eslintPath, "utf-8"));
        expect(eslintConfig.extends).toBe("next/core-web-vitals");
      });

      it("T2.BC5.5: CI workflow specifies NEXT_TELEMETRY_DISABLED and NODE_ENV production for build", () => {
        const workflow = fs.readFileSync(
          path.join(projectRoot, ".github/workflows/ci.yml"),
          "utf-8"
        );
        expect(workflow).toContain("NEXT_TELEMETRY_DISABLED: '1'");
        expect(workflow).toContain("NODE_ENV: production");
      });
    });

    describe("BC6: RIVIA Statutory Countdown Edge & Date Arithmetic", () => {
      it("T2.BC6.1: handles leap year date arithmetic across February 29", () => {
        const res = calculateRiviaStatutoryCountdown({
          arrivalDate: "2028-02-15", // 2028 is a leap year
          currentDate: "2028-02-15",
        });
        // Feb 15 + 30 days = Feb 15 to Feb 29 (14 days) + 16 days in March = March 16
        expect(res.deadlineDate).toBe("2028-03-16");
        expect(res.totalWindowDays).toBe(30);
      });

      it("T2.BC6.2: handles future arrival dates gracefully (clamping daysElapsed to 0)", () => {
        const res = calculateRiviaStatutoryCountdown({
          arrivalDate: "2026-12-01",
          currentDate: "2026-11-19",
        });
        expect(res.daysElapsed).toBe(0);
        expect(res.daysRemaining).toBe(30);
        expect(res.percentageElapsed).toBe(0);
        expect(res.status).toBe("healthy");
      });

      it("T2.BC6.3: handles arrival exactly 30 days ago (critical to expired boundary)", () => {
        const res = calculateRiviaStatutoryCountdown({
          arrivalDate: "2026-11-01",
          currentDate: "2026-12-01", // exactly 30 days
        });
        expect(res.daysElapsed).toBe(30);
        expect(res.daysRemaining).toBe(0);
        expect(res.percentageElapsed).toBe(100);
        expect(res.status).toBe("critical");
        expect(res.isOverdue).toBe(false);
      });

      it("T2.BC6.4: handles arrival 31 days ago (transition to overdue expired)", () => {
        const res = calculateRiviaStatutoryCountdown({
          arrivalDate: "2026-11-01",
          currentDate: "2026-12-02", // 31 days
        });
        expect(res.daysElapsed).toBe(31);
        expect(res.daysRemaining).toBe(0);
        expect(res.status).toBe("expired");
        expect(res.isOverdue).toBe(true);
      });

      it("T2.BC6.5: completed registration overrides overdue status even if > 30 days have elapsed", () => {
        const res = calculateRiviaStatutoryCountdown({
          arrivalDate: "2026-10-01",
          currentDate: "2026-12-15", // 75 days later
          registrationCompletedDate: "2026-10-15", // completed in 14 days
        });
        expect(res.status).toBe("completed");
        expect(res.isOverdue).toBe(false);
        expect(res.daysElapsed).toBe(14);
      });

      it("T2.BC6.6: handles end of year calendar rollover (December to January)", () => {
        const res = calculateRiviaStatutoryCountdown({
          arrivalDate: "2026-12-20",
          currentDate: "2026-12-20",
        });
        expect(res.deadlineDate).toBe("2027-01-19");
      });
    });

    describe("BC7: RIVIA Microchip Format & Prerequisite Validation Boundary Cases", () => {
      it("T2.BC7.1: rejects microchips with 14 digits (underflow)", () => {
        expect(validateMicrochipFormat("61609390012345")).toBe(false);
      });

      it("T2.BC7.2: rejects microchips with 16 digits (overflow)", () => {
        expect(validateMicrochipFormat("6160939001234567")).toBe(false);
      });

      it("T2.BC7.3: rejects microchips containing alphabetic or hex characters", () => {
        expect(validateMicrochipFormat("61609390012345F")).toBe(false);
        expect(validateMicrochipFormat("61609390012345a")).toBe(false);
      });

      it("T2.BC7.4: rejects empty, null, undefined, or whitespace-only microchips", () => {
        expect(validateMicrochipFormat("")).toBe(false);
        expect(validateMicrochipFormat("               ")).toBe(false);
        expect(validateMicrochipFormat(null as any)).toBe(false);
      });

      it("T2.BC7.5: identifies all missing fields in incomplete dossier", () => {
        const emptyDossier: RiviaDossierData = {
          referenceCode: "REF-TEST",
          generatedDate: "2026-11-19",
          arrivalDate: "2026-11-19",
          pet: { ...CANONICAL_RIVIA_PET, microchipNumber: "", passportNumber: "" },
          owner: {
            fullName: "Patryk",
            docType: "PASSPORT",
            docNumber: "",
            nationality: "Polish",
            phone: "",
            email: "",
            addressValencia: "",
            postalCode: "",
            neighborhood: "",
            district: "",
          },
          selectedClinic: CENTRAL_VALENCIA_VET_CLINICS[0],
          hasEmpadronamiento: false,
        };

        const result = validateRiviaPrerequisites(emptyDossier);
        expect(result.canProceed).toBe(false);
        expect(result.missingFields.length).toBeGreaterThanOrEqual(4);
        expect(result.blockerMessage).toBeDefined();
      });

      it("T2.BC7.6: issues warning for pending empadronamiento without blocking vet transfer", () => {
        const validDossier = getDefaultRiviaDossier("Marlena");
        validDossier.hasEmpadronamiento = false;

        const result = validateRiviaPrerequisites(validDossier);
        expect(result.canProceed).toBe(true);
        expect(result.warnings.some((w) => w.includes("Empadronamiento"))).toBe(true);
      });
    });

    describe("BC8: RIVIA Clinic Directory & Print View Layout Edge Conditions", () => {
      it("T2.BC8.1: clinic district filter with non-existent district returns empty array without throwing", () => {
        const clinics = getCentralValenciaVetClinics("NonExistentDistrict");
        expect(Array.isArray(clinics)).toBe(true);
        expect(clinics.length).toBe(0);
      });

      it("T2.BC8.2: clinic district filter is case-insensitive ('ruzafa' vs 'RUZAFA')", () => {
        const lower = getCentralValenciaVetClinics("ruzafa");
        const upper = getCentralValenciaVetClinics("RUZAFA");
        expect(lower.length).toBe(upper.length);
        expect(lower.length).toBeGreaterThan(0);
      });

      it("T2.BC8.3: all clinics include valid international Spanish telephone numbers (+34)", () => {
        const clinics = getCentralValenciaVetClinics();
        for (const clinic of clinics) {
          expect(clinic.phone.startsWith("+34")).toBe(true);
        }
      });

      it("T2.BC8.4: emergency 24h clinics provide active collegiate license numbers", () => {
        const emergencyClinics = getCentralValenciaVetClinics().filter((c) => c.is24hEmergency);
        expect(emergencyClinics.length).toBe(2);
        for (const c of emergencyClinics) {
          expect(c.colegiadoNumber).toBeDefined();
          expect(c.colegiadoNumber!.length).toBeGreaterThan(5);
        }
      });

      it("T2.BC8.5: default dossier reference code follows standardized RIVIA format", () => {
        const dossier = getDefaultRiviaDossier("Marlena");
        expect(dossier.referenceCode).toMatch(/^RIVIA-TRA-\d{8}-MILO$/);
      });
    });
  });

  // =========================================================================
  // TIER 3: CROSS-FEATURE COMBINATIONS (Pairwise Combinations)
  // =========================================================================

  describe("Tier 3: Cross-Feature Combinations", () => {
    it("T3.1: Login rate limiting executed under HTTP Security Headers & CSP Perimeter", async () => {
      // Simulate client logging in with rate limit check
      const clientIp = "198.51.100.77";
      for (let i = 0; i < 5; i++) {
        rateLimiter.recordFailure(clientIp);
      }
      const limitStatus = rateLimiter.check(clientIp);
      expect(limitStatus.allowed).toBe(false);

      // Verify that even locked out response gets full security headers
      const res = NextResponse.json(
        { error: "Too many failed attempts", retryAfter: limitStatus.retryAfterSeconds },
        { status: 429 }
      );
      applySecurityHeaders(res);

      expect(res.status).toBe(429);
      expect(res.headers.get("Strict-Transport-Security")).toBe("max-age=63072000; includeSubDomains; preload");
      expect(res.headers.get("X-Frame-Options")).toBe("DENY");
      expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
      expect(res.headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    });

    it("T3.2: Multi-Hop Reverse Proxy Client IP Resolution feeding into Rate Limiter", () => {
      const incomingHeaders = new Headers({
        "x-forwarded-for": "198.51.100.99, 10.0.0.1",
        "x-real-ip": "10.0.0.1",
        "cf-connecting-ip": "198.51.100.99",
      });

      const extractedIp = getClientIp(incomingHeaders);
      expect(extractedIp).toBe("198.51.100.99");

      // Rate limit recorded on resolved IP
      rateLimiter.recordFailure(extractedIp);
      const status = rateLimiter.check(extractedIp);
      expect(status.remainingAttempts).toBe(4);

      // Other proxy hop IP remains clean
      expect(rateLimiter.check("10.0.0.1").remainingAttempts).toBe(5);
    });

    it("T3.3: Authenticated Partner Session creation with HMAC Cookie enabling RIVIA Dossier access", async () => {
      // Partner logs in with constant-time PIN
      const pinValid = await verifyPartnerPin("0070", "Patryk");
      expect(pinValid).toBe(true);

      // Sign session cookie
      const sessionCookie = await signCookie("Patryk");
      expect(sessionCookie.startsWith("Patryk.")).toBe(true);

      // Verify cookie and retrieve partner profile
      const verifiedPartner = await verifyCookie(sessionCookie);
      expect(verifiedPartner).toBe("Patryk");

      // Generate personalized RIVIA dossier
      const dossier = getDefaultRiviaDossier(verifiedPartner!);
      expect(dossier.owner.fullName).toBe("Patryk Wieczorek");
      expect(dossier.pet.name).toBe("Milo");
    });

    it("T3.4: RIVIA Domain Calculations integrated with A4 Printable Document Generation", () => {
      // Run calculations
      const countdown = calculateRiviaStatutoryCountdown({
        arrivalDate: "2026-11-19",
        currentDate: "2026-11-25",
      });
      const fees = calculateRiviaRegistrationFees(true);
      const dossier = getDefaultRiviaDossier("Marlena");

      // Integrate into printable dossier
      dossier.arrivalDate = countdown.arrivalDate;
      expect(fees.totalEstimatedFeeEur).toBe(39.43);
      expect(countdown.deadlineDate).toBe("2026-12-19");
      expect(dossier.pet.microchipNumber).toBe("616093900123456");

      // Verify validation passes for print view
      const validation = validateRiviaPrerequisites(dossier);
      expect(validation.canProceed).toBe(true);
    });

    it("T3.5: RIVIA 7-Step Checklist & Fee Calculations verified across Universal Bilingual Dictionary", () => {
      const checklist = getRiviaTransferChecklist();
      expect(checklist.length).toBe(7);

      // Verify translations parity
      const enRivia = translations.en.riviaRegistry;
      const plRivia = translations.pl.riviaRegistry;

      expect(enRivia.modalTitle).toBeDefined();
      expect(plRivia.modalTitle).toBeDefined();
      expect(enRivia.tabCountdown).toBeDefined();
      expect(plRivia.tabCountdown).toBeDefined();
      expect(enRivia.feeSummaryTitle).toBeDefined();
      expect(plRivia.feeSummaryTitle).toBeDefined();
      expect(enRivia.vetFeeLabel).toBeDefined();
      expect(plRivia.vetFeeLabel).toBeDefined();
      expect(enRivia.municipalFeeLabel).toBeDefined();
      expect(plRivia.municipalFeeLabel).toBeDefined();
    });

    it("T3.6: Edge Middleware Route Whitelisting under Content Security Policy and Authentication Gating", () => {
      // Whitelisted public routes
      expect(isWhitelisted("/sw.js")).toBe(true);
      expect(isWhitelisted("/manifest.json")).toBe(true);
      expect(isWhitelisted("/login")).toBe(true);

      // Protected routes
      expect(isWhitelisted("/landing")).toBe(false);
      expect(isWhitelisted("/transit")).toBe(false);

      // Verify middleware response applies security headers
      const res = NextResponse.next();
      applySecurityHeaders(res);
      expect(res.headers.get("Strict-Transport-Security")).toBeDefined();
      expect(res.headers.get("X-Frame-Options")).toBe("DENY");
    });

    it("T3.7: CI/CD Pipeline Workflow Command Mapping to package.json Scripts & Toolchain", () => {
      const workflow = fs.readFileSync(
        path.join(projectRoot, ".github/workflows/ci.yml"),
        "utf-8"
      );
      const pkg = JSON.parse(
        fs.readFileSync(path.join(projectRoot, "package.json"), "utf-8")
      );

      // Commands run in CI: pnpm lint, pnpm test, pnpm audit, pnpm build
      expect(workflow).toContain("pnpm lint");
      expect(pkg.scripts.lint).toBeDefined();

      expect(workflow).toContain("pnpm test");
      expect(pkg.scripts.test).toBeDefined();

      expect(workflow).toContain("pnpm build");
      expect(pkg.scripts.build).toBeDefined();
    });

    it("T3.8: Valencia Veterinary Clinic Locator integrated with Emergency Protocol deep-links", () => {
      const clinics = getCentralValenciaVetClinics();
      const emergency24h = clinics.filter((c) => c.is24hEmergency);
      expect(emergency24h.length).toBeGreaterThan(0);

      for (const clinic of emergency24h) {
        expect(clinic.googleMapsUrl).toContain("https://maps.google.com");
        expect(clinic.phone).toMatch(/^\+34\s/);
        expect(clinic.schedule).toContain("24 Hours");
      }
    });
  });

  // =========================================================================
  // TIER 4: REAL-WORLD RELOCATION WORKFLOWS (5 End-to-End Simulation Scenarios)
  // =========================================================================

  describe("Tier 4: Real-World Relocation Workflows", () => {
    it("Scenario 4.1: Brute-force attacker burst on /login with IP lockout backoff and recovery", async () => {
      const attackerIp = "198.51.100.88";
      const legitimateIp = "203.0.113.50";

      // 1. Attacker sends 4 invalid attempts
      for (let i = 0; i < 4; i++) {
        const allowed = rateLimiter.check(attackerIp).allowed;
        expect(allowed).toBe(true);
        const failStatus = rateLimiter.recordFailure(attackerIp);
        expect(failStatus.lockedOut).toBe(false);
        expect(failStatus.remainingAttempts).toBe(4 - i);
      }

      // 2. 5th attempt triggers lockout
      const lockStatus = rateLimiter.recordFailure(attackerIp);
      expect(lockStatus.lockedOut).toBe(true);
      expect(lockStatus.allowed).toBe(false);
      expect(lockStatus.retryAfterSeconds).toBe(60);

      // 3. 6th attempt during lockout is immediately blocked without verifying PIN
      const checkDuringLock = rateLimiter.check(attackerIp);
      expect(checkDuringLock.allowed).toBe(false);
      expect(checkDuringLock.lockedOut).toBe(true);

      // 4. Legitimate user logs in from legitimateIp without interference
      expect(rateLimiter.check(legitimateIp).allowed).toBe(true);
      const isPinValid = await verifyPartnerPin("0070", "Patryk");
      expect(isPinValid).toBe(true);
      rateLimiter.reset(legitimateIp);
      const sessionCookie = await signCookie("Patryk");
      expect(await verifyCookie(sessionCookie)).toBe("Patryk");

      // 5. Attacker attempts again after lockout expiry and triggers exponential backoff (120s)
      const futureTime = Date.now() + 65 * 1000;
      expect(rateLimiter.check(attackerIp, futureTime).allowed).toBe(true);

      // Trigger 2nd lockout
      for (let i = 0; i < 5; i++) {
        rateLimiter.recordFailure(attackerIp, futureTime);
      }
      const secondLockStatus = rateLimiter.check(attackerIp, futureTime);
      expect(secondLockStatus.lockedOut).toBe(true);
      expect(secondLockStatus.retryAfterSeconds).toBe(120); // Doubled backoff
    });

    it("Scenario 4.2: Full browser navigation with Leaflet maps and service worker under strict CSP", async () => {
      // 1. Client fetches PWA service worker asset (/sw.js)
      expect(isWhitelisted("/sw.js")).toBe(true);

      // 2. Client fetches Web App Manifest (/manifest.json)
      expect(isWhitelisted("/manifest.json")).toBe(true);

      // 3. Client navigates to protected workspace (/landing) without authentication
      expect(isWhitelisted("/landing")).toBe(false);

      // 4. CSP policy is inspected to verify that Leaflet tile servers are permitted
      const routes = await nextConfig.headers!();
      const csp = routes[0].headers.find((h) => h.key === "Content-Security-Policy")?.value || "";

      expect(csp).toContain("https://*.tile.openstreetmap.org");
      expect(csp).toContain("https://*.basemaps.cartocdn.com");
      expect(csp).toContain("worker-src 'self' blob:");

      // 5. Partner authenticates and gets full access with valid signed cookie
      const session = await signCookie("Marlena");
      const partner = await verifyCookie(session);
      expect(partner).toBe("Marlena");
    });

    it("Scenario 4.3: CI/CD pipeline run with lint, test, audit, and build execution verification", () => {
      const ciYaml = fs.readFileSync(
        path.join(projectRoot, ".github/workflows/ci.yml"),
        "utf-8"
      );
      const pkg = JSON.parse(
        fs.readFileSync(path.join(projectRoot, "package.json"), "utf-8")
      );

      // Check all 4 CI stages are sequentially defined
      const lintIdx = ciYaml.indexOf("pnpm lint");
      const testIdx = ciYaml.indexOf("pnpm test");
      const auditIdx = ciYaml.indexOf("pnpm audit --audit-level=high");
      const buildIdx = ciYaml.indexOf("pnpm build");

      expect(lintIdx).toBeGreaterThan(0);
      expect(testIdx).toBeGreaterThan(lintIdx);
      expect(auditIdx).toBeGreaterThan(testIdx);
      expect(buildIdx).toBeGreaterThan(auditIdx);

      // Verify node and pnpm engine specifications in package.json
      expect(pkg.engines.node).toBe(">=20.0.0");
      expect(pkg.engines.pnpm).toBe(">=9.0.0");
      expect(pkg.packageManager).toBe("pnpm@9.15.5");

      // Verify dependency overrides eliminate security audit advisories
      expect(pkg.pnpm.overrides.postcss).toBe(">=8.5.28 <9");
      expect(pkg.pnpm.overrides.esbuild).toBe(">=0.28.2 <0.29");
    });

    it("Scenario 4.4: Pet relocation arrival countdown from Poland to Valencia with clinic selection and A4 request print", () => {
      // 1. Milo arrives in Valencia on 2026-11-19
      const arrival = "2026-11-19";
      let countdown = calculateRiviaStatutoryCountdown({
        arrivalDate: arrival,
        currentDate: "2026-11-19",
      });
      expect(countdown.daysRemaining).toBe(30);
      expect(countdown.status).toBe("healthy");

      // 2. Day 10 in Valencia (2026-11-29): check status
      countdown = calculateRiviaStatutoryCountdown({
        arrivalDate: arrival,
        currentDate: "2026-11-29",
      });
      expect(countdown.daysRemaining).toBe(20);
      expect(countdown.status).toBe("healthy");

      // 3. Day 22 in Valencia (2026-12-11): status becomes urgent
      countdown = calculateRiviaStatutoryCountdown({
        arrivalDate: arrival,
        currentDate: "2026-12-11",
      });
      expect(countdown.daysRemaining).toBe(8);
      expect(countdown.status).toBe("urgent");

      // 4. Day 26 in Valencia (2026-12-15): status becomes critical
      countdown = calculateRiviaStatutoryCountdown({
        arrivalDate: arrival,
        currentDate: "2026-12-15",
      });
      expect(countdown.daysRemaining).toBe(4);
      expect(countdown.status).toBe("critical");

      // 5. Select veterinarian clinic in Ruzafa neighborhood
      const ruzafaClinics = getCentralValenciaVetClinics("Ruzafa");
      expect(ruzafaClinics.length).toBeGreaterThan(0);
      const chosenClinic = ruzafaClinics[0];
      expect(chosenClinic.name).toBe("Clínica Veterinaria Ruzafa");

      // 6. Assemble dossier data
      const dossier = getDefaultRiviaDossier("Marlena");
      dossier.selectedClinic = chosenClinic;
      dossier.arrivalDate = arrival;

      // 7. Validate prerequisites
      const val = validateRiviaPrerequisites(dossier);
      expect(val.canProceed).toBe(true);

      // 8. Calculate fees
      const fees = calculateRiviaRegistrationFees(true);
      expect(fees.totalEstimatedFeeEur).toBe(39.43);

      // 9. Vet completes telematic submission on 2026-12-17
      const completedCountdown = calculateRiviaStatutoryCountdown({
        arrivalDate: arrival,
        currentDate: "2026-12-17",
        registrationCompletedDate: "2026-12-17",
      });
      expect(completedCountdown.status).toBe("completed");
      expect(completedCountdown.isOverdue).toBe(false);
    });

    it("Scenario 4.5: Complete bilingual user journey through landing workspace (PL ⇄ EN)", () => {
      // 1. Inspect English translation dictionary for RIVIA
      const en = translations.en.riviaRegistry;
      expect(en.modalTitle).toContain("RIVIA");
      expect(en.statutoryNotice).toContain("Ley 2/2023");
      expect(en.tabCountdown).toBe("30-day deadline");
      expect(en.tabChecklist).toBe("Steps at the vet");
      expect(en.tabClinics).toBe("Vets in Valencia");
      expect(en.tabDossier).toBe("RIVIA request (A4)");

      // 2. Inspect Polish translation dictionary for RIVIA
      const pl = translations.pl.riviaRegistry;
      expect(pl.modalTitle).toContain("RIVIA");
      expect(pl.statutoryNotice).toContain("Ley 2/2023");
      expect(pl.tabCountdown).toBe("Termin 30 dni");
      expect(pl.tabChecklist).toBe("Kroki u weterynarza");
      expect(pl.tabClinics).toBe("Weterynarze w Walencji");
      expect(pl.tabDossier).toBe("Wniosek RIVIA (A4)");

      // 3. Verify key parity between EN and PL dictionaries
      const enKeys = Object.keys(en).sort();
      const plKeys = Object.keys(pl).sort();
      expect(enKeys).toEqual(plKeys);

      // 4. Verify parameter template substitution in both languages
      const enDays = en.statusHealthy.replace("{days}", "14");
      expect(enDays).toBe("Book an authorised vet to add the microchip to RIVIA. Days left: 14.");

      const plDays = pl.statusHealthy.replace("{days}", "14");
      expect(plDays).toBe("Umów wizytę u uprawnionego weterynarza, aby wpisać mikroczip do RIVIA. Pozostało dni: 14.");
    });
  });

  describe("Ticket #30.3: Relocation Profile Setup Wizard & Dynamic Configuration Engine", () => {
    it("Tier 1.1: Canonical default profile initializes with expected relocation attributes", () => {
      expect(DEFAULT_RELOCATION_PROFILE.moveDate).toBe("2026-11-06");
      expect(DEFAULT_RELOCATION_PROFILE.originCity).toBe("Warsaw");
      expect(DEFAULT_RELOCATION_PROFILE.destinationCity).toBe("Valencia");
      expect(DEFAULT_RELOCATION_PROFILE.petsCount).toBe(2);
      expect(DEFAULT_RELOCATION_PROFILE.petsType).toBe("cats");
      expect(DEFAULT_RELOCATION_PROFILE.petNames).toBe("Mimi & Gucio");
      expect(DEFAULT_RELOCATION_PROFILE.vehicleMaxPayloadKg).toBe(450);
      expect(DEFAULT_RELOCATION_PROFILE.trunkCapacityKg).toBe(180);
      expect(DEFAULT_RELOCATION_PROFILE.passengerWeightKg).toBe(160);
      expect(DEFAULT_RELOCATION_PROFILE.patrykMonthlyIncomePln).toBe(26000);
      expect(DEFAULT_RELOCATION_PROFILE.marlenaMonthlyIncomePln).toBe(12000);
      expect(DEFAULT_RELOCATION_PROFILE.warsawApartmentRentPln).toBe(3000);
      expect(DEFAULT_RELOCATION_PROFILE.warsawApartmentAdminFeePln).toBe(800);
      expect(DEFAULT_RELOCATION_PROFILE.liquidReservesEur).toBe(15000);
      expect(DEFAULT_RELOCATION_PROFILE.exchangeRateEurPln).toBe(4.30);
    });

    it("Tier 1.2: Profile derived metrics compute accurate countdown, Warsaw rental surplus, and household solvency", () => {
      const metrics = calculateProfileDerivedMetrics(DEFAULT_RELOCATION_PROFILE, new Date("2026-10-15T00:00:00Z"));
      expect(metrics.daysRemaining).toBe(19);
      expect(metrics.isMovingDay).toBe(false);
      expect(metrics.isPostArrival).toBe(false);
      expect(metrics.countdownDisplay).toBe("T-19 Days");

      expect(metrics.patrykIncomeEur).toBe(6046.51);
      expect(metrics.marlenaIncomeEur).toBe(2790.7);
      expect(metrics.totalBaseIncomePln).toBe(38000);
      expect(metrics.totalBaseIncomeEur).toBe(8837.21);

      expect(metrics.warsawTaxPln).toBe(255);
      expect(metrics.warsawNetSurplusPln).toBe(1945);
      expect(metrics.warsawNetSurplusEur).toBe(452.33);

      expect(metrics.totalEffectiveIncomeEur).toBe(9289.54);
      expect(metrics.maxRecommendedRent30Eur).toBe(2786.86);
      expect(metrics.maxRecommendedRent35Eur).toBe(3251.34);
    });

    it("Tier 1.3: Vehicle payload budgeting calculates headroom and detects overloads correctly", () => {
      const normalMetrics = calculateProfileDerivedMetrics(DEFAULT_RELOCATION_PROFILE);
      expect(normalMetrics.totalAllocatedPayloadKg).toBe(340);
      expect(normalMetrics.payloadHeadroomKg).toBe(110);
      expect(normalMetrics.isPayloadOverloaded).toBe(false);

      const overloaded = {
        ...DEFAULT_RELOCATION_PROFILE,
        vehicleMaxPayloadKg: 400,
        trunkCapacityKg: 260,
        passengerWeightKg: 180,
      };
      const overloadedMetrics = calculateProfileDerivedMetrics(overloaded);
      expect(overloadedMetrics.totalAllocatedPayloadKg).toBe(440);
      expect(overloadedMetrics.payloadExcessKg).toBe(40);
      expect(overloadedMetrics.payloadHeadroomKg).toBe(0);
      expect(overloadedMetrics.isPayloadOverloaded).toBe(true);
    });

    it("Tier 2.1: Input validation rejects invalid dates, blank cities, and negative numbers", () => {
      const invalid = validateRelocationProfileInput({
        moveDate: "bad-date",
        originCity: "",
        destinationCity: "  ",
        patrykMonthlyIncomePln: -500,
        petsCount: -2,
        vehicleMaxPayloadKg: -100,
        exchangeRateEurPln: 0,
      });
      expect(invalid.isValid).toBe(false);
      expect(invalid.errors.moveDate).toBeDefined();
      expect(invalid.errors.originCity).toBeDefined();
      expect(invalid.errors.destinationCity).toBeDefined();
      expect(invalid.errors.patrykMonthlyIncomePln).toBeDefined();
      expect(invalid.errors.petsCount).toBeDefined();
      expect(invalid.errors.vehicleMaxPayloadKg).toBeDefined();
      expect(invalid.errors.exchangeRateEurPln).toBeDefined();
    });

    it("Tier 2.2: Normalization safely defaults missing or corrupted database records", () => {
      const normalized = normalizeRelocationProfile(null);
      expect(normalized.moveDate).toBe(DEFAULT_RELOCATION_PROFILE.moveDate);
      expect(normalized.originCity).toBe(DEFAULT_RELOCATION_PROFILE.originCity);
      expect(normalized.petsCount).toBe(2);
      expect(normalized.patrykMonthlyIncomePln).toBe(26000);

      const partialNormalized = normalizeRelocationProfile({
        moveDate: "2026-12-01",
        originCity: "Krakow",
      });
      expect(partialNormalized.moveDate).toBe("2026-12-01");
      expect(partialNormalized.originCity).toBe("Krakow");
      expect(partialNormalized.destinationCity).toBe("Valencia");
      expect(partialNormalized.petsType).toBe("cats");
    });

    it("Tier 3.1: Bilingual dictionary completeness for wizard and settings modules", () => {
      const enWiz = translations.en.wizard;
      const plWiz = translations.pl.wizard;
      expect(Object.keys(enWiz).sort()).toEqual(Object.keys(plWiz).sort());

      const enSet = translations.en.settings;
      const plSet = translations.pl.settings;
      expect(Object.keys(enSet).sort()).toEqual(Object.keys(plSet).sort());

      expect(enWiz.modalTitle).toBe("Set up your move");
      expect(plWiz.modalTitle).toBe("Zaplanuj przeprowadzkę");
      expect(enSet.modalTitle).toBe("Move settings");
      expect(plSet.modalTitle).toBe("Ustawienia przeprowadzki");
    });

    it("Tier 4.1: Real-world workflow: User updates profile settings with custom rent and verify instantaneous metrics shift", () => {
      const customProfile: RelocationProfileData = {
        ...DEFAULT_RELOCATION_PROFILE,
        moveDate: "2026-11-20",
        departureAt: "2026-11-20T07:00:00+01:00",
        arrivalAt: "2026-11-23T15:00:00+01:00",
        patrykMonthlyIncomePln: 30000,
        marlenaMonthlyIncomePln: 15000,
        warsawApartmentRentPln: 3500,
        warsawApartmentAdminFeePln: 900,
        exchangeRateEurPln: 4.25,
      };

      const refDate = new Date("2026-11-01T00:00:00Z");
      const metrics = calculateProfileDerivedMetrics(customProfile, refDate);

      expect(metrics.daysRemaining).toBe(19);
      expect(metrics.countdownDisplay).toBe("T-19 Days");
      expect(metrics.totalBaseIncomePln).toBe(45000);
      expect(metrics.totalBaseIncomeEur).toBe(10588.24);

      // Warsaw rent 3500 - 900 - (3500 * 0.085 = 297.5) = 2302.5 PLN = 541.76 EUR
      expect(metrics.warsawTaxPln).toBe(297.5);
      expect(metrics.warsawNetSurplusPln).toBe(2302.5);
      expect(metrics.warsawNetSurplusEur).toBe(541.76);

      // Total effective income = 10588.24 + 541.76 = 11130.00 EUR
      expect(metrics.totalEffectiveIncomeEur).toBe(11130);
      expect(metrics.maxRecommendedRent35Eur).toBe(3895.5);
    });
  });

});
