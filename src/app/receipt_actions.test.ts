import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { generateSignedSessionCookie } from "../../e2e/helpers/auth";
import { AUTHENTICATION_REQUIRED } from "@/lib/signed_in_partner";
import { RECEIPT_UNREADABLE } from "@/lib/money/receipt";

const directory = mkdtempSync(path.join(tmpdir(), "vlc-receipt-actions-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "receipt.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
vi.stubEnv("GEMINI_API_KEY", "test-key");
vi.stubEnv("GEMINI_API_BASE_URL", "http://gemini.test");

let partner: "Patryk" | "Marlena" | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (partner ? { value: generateSignedSessionCookie(partner) } : undefined) }),
}));

const fetchMock = vi.fn<typeof fetch>();
vi.stubGlobal("fetch", fetchMock);

let database: typeof import("@/db");
let actions: typeof import("./receipt_actions");

beforeAll(async () => {
  database = await import("@/db");
  await database.initializeDatabase();
  actions = await import("./receipt_actions");
});
afterAll(() => { database?.client.close(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
beforeEach(() => { partner = "Marlena"; fetchMock.mockReset(); });

const SCAN = { imageBase64: "aGVsbG8=", language: "pl" };
const RECEIPT = {
  shop: "Mercadona", date: "2026-11-28", currency: "EUR", totalCents: 445,
  lines: [{ text: "LECHE ENTERA", translation: "Mleko", amountCents: 445, categoryId: null }],
};
const geminiAnswer = (receipt: object) => new Response(JSON.stringify({ steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify(receipt) }] }] }));

it("refuses a signed-out caller before anything is sent to Gemini", async () => {
  partner = undefined;
  expect(await actions.scanReceiptAction(SCAN)).toEqual({ success: false, error: AUTHENTICATION_REQUIRED });
  expect(fetchMock).not.toHaveBeenCalled();
});

it("posts the photo to the Interactions API with the key header and returns the receipt with who scanned it", async () => {
  fetchMock.mockResolvedValue(geminiAnswer(RECEIPT));
  const result = await actions.scanReceiptAction(SCAN);

  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe("http://gemini.test/v1beta/interactions");
  expect(init?.headers).toEqual({ "x-goog-api-key": "test-key", "Content-Type": "application/json", "Api-Revision": "2026-05-20" });
  expect(result).toMatchObject({ success: true, data: { partner: "Marlena", receipt: { shop: "Mercadona", lines: [{ text: "LECHE ENTERA", amountCents: 445 }] } } });
});

it.each([
  ["an HTTP error", () => Promise.resolve(new Response("{}", { status: 500 }))],
  ["a network failure or timeout", () => Promise.reject(new DOMException("The operation timed out.", "TimeoutError"))],
])("reports an unreadable receipt on %s", async (_name, answer) => {
  fetchMock.mockImplementation(answer);
  expect(await actions.scanReceiptAction(SCAN)).toEqual({ success: false, error: RECEIPT_UNREADABLE });
});
