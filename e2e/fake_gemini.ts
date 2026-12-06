import http from "http";
import type { AddressInfo } from "net";

export const FAKE_GEMINI_KEY = "e2e-dummy-gemini-key";
/** The photo's width picks the answer, since the phone re-encodes the photo and drops anything else a test could put in it. */
export const NOT_EUR_PHOTO_WIDTH_PX = 41;
export const ERROR_PHOTO_WIDTH_PX = 42;
export const UNREADABLE_PHOTO_WIDTH_PX = 43;
const UNKNOWN_CATEGORY_ID = 9_999;

/** Width from the first JPEG start-of-frame marker (FFC0–FFC2: length, precision, height, width). */
function jpegWidth(base64: string) {
  const bytes = Buffer.from(base64, "base64");
  for (let index = 2; index < bytes.length - 8; index++) {
    if (bytes[index] === 0xff && bytes[index + 1] >= 0xc0 && bytes[index + 1] <= 0xc2) return bytes.readUInt16BE(index + 7);
  }
  return 0;
}

/** The fixed receipt: three lines, the coffee after a 0,50 € discount, two known subcategories and one the app must turn into "Inne". */
function receipt(instruction: string, currency: string) {
  const idOf = (name: string) => Number(new RegExp(`^(\\d+): [^\\n]* › ${name}$`, "m").exec(instruction)?.[1]);
  const isPolish = instruction.includes("Polish");
  return {
    shop: "Mercadona", date: "2026-10-31", currency, totalCents: 850,
    lines: [
      { text: "LECHE ENTERA 6X1L", translation: isPolish ? "Mleko" : "Milk", amountCents: 540, categoryId: idOf("Zakupy spożywcze") },
      { text: "CAFE MOLIDO", translation: isPolish ? "Kawa mielona" : "Ground coffee", amountCents: 295, categoryId: idOf("Kawa i herbata") },
      { text: "BOLSA", translation: isPolish ? "Torba" : "Bag", amountCents: 15, categoryId: UNKNOWN_CATEGORY_ID },
    ],
  };
}

/** A stand-in for the Interactions API, so e2e never calls Google. Returns the base URL and a stop function. */
export async function startFakeGemini() {
  const server = http.createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => { body += chunk; });
    request.on("end", () => {
      if (request.url !== "/v1beta/interactions" || request.headers["x-goog-api-key"] !== FAKE_GEMINI_KEY) return response.writeHead(404).end();
      const { input } = JSON.parse(body) as { input: [{ text: string }, { data: string }] };
      const width = jpegWidth(input[1].data);
      if (width === ERROR_PHOTO_WIDTH_PX) return response.writeHead(500).end("{}");
      const answer = receipt(input[0].text, width === NOT_EUR_PHOTO_WIDTH_PX ? "PLN" : "EUR");
      if (width === UNREADABLE_PHOTO_WIDTH_PX) answer.lines = [];
      response.writeHead(200, { "Content-Type": "application/json" })
        .end(JSON.stringify({ status: "completed", steps: [{ type: "model_output", content: [{ type: "text", text: JSON.stringify(answer) }] }] }));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return { baseUrl: `http://127.0.0.1:${port}`, stop: () => new Promise<void>((resolve) => server.close(() => resolve())) };
}
