import { describe, expect, it } from "vitest";
import { RECEIPT_NOT_EUR, RECEIPT_UNREADABLE, receiptFromInteraction, receiptRequest, receiptRows, receiptSumCents } from "./receipt";

const category = (id: number, name: string, parentId: number | null, isHidden = false) => ({ id, name, parentId, sortOrder: id, isHidden });
const CATEGORIES = [
  category(1, "Jedzenie", null), category(11, "Zakupy spożywcze", 1), category(12, "Kawa i herbata", 1), category(13, "Alkohol", 1, true),
  category(9, "Inne", null), category(91, "Inne", 9),
];

const answer = (receipt: object) => ({
  id: "v1_abc", status: "completed",
  steps: [
    { type: "thought", signature: "sig" },
    { type: "model_output", content: [{ type: "text", text: JSON.stringify(receipt) }] },
  ],
});
const RECEIPT = {
  shop: "Mercadona", date: "2026-11-28", currency: "EUR", totalCents: 1_045,
  lines: [
    { text: "LECHE ENTERA", translation: "Mleko", amountCents: 445, categoryId: 11 },
    { text: "CAFE MOLIDO", translation: "Kawa mielona", amountCents: 600, categoryId: 12 },
  ],
};

describe("receiptFromInteraction", () => {
  it("reads the model's JSON from the model_output step, not the thought step", () => {
    expect(receiptFromInteraction(answer(RECEIPT), CATEGORIES)).toEqual({
      shop: "Mercadona", date: "2026-11-28", totalCents: 1_045,
      lines: [
        { text: "LECHE ENTERA", translation: "Mleko", amountCents: 445, categoryId: 11 },
        { text: "CAFE MOLIDO", translation: "Kawa mielona", amountCents: 600, categoryId: 12 },
      ],
    });
  });

  it("puts a line with a hidden, unknown or missing subcategory, or a group, into the visible Inne", () => {
    const lines = [13, 999, null, 1].map((categoryId) => ({ ...RECEIPT.lines[0], categoryId }));
    expect(receiptFromInteraction(answer({ ...RECEIPT, lines }), CATEGORIES).lines.map((line) => line.categoryId)).toEqual([91, 91, 91, 91]);
  });

  it("leaves the subcategory unchosen when no visible Inne exists", () => {
    const withoutOther = CATEGORIES.filter((entry) => entry.id !== 91);
    expect(receiptFromInteraction(answer({ ...RECEIPT, lines: [{ ...RECEIPT.lines[0], categoryId: 999 }] }), withoutOther).lines[0].categoryId).toBeNull();
  });

  it("reads a currency given as the € sign as euros", () => {
    expect(receiptFromInteraction(answer({ ...RECEIPT, currency: " € " }), CATEGORIES).totalCents).toBe(1_045);
  });

  it("refuses a receipt in another currency", () => {
    expect(() => receiptFromInteraction(answer({ ...RECEIPT, currency: "PLN" }), CATEGORIES)).toThrow(RECEIPT_NOT_EUR);
  });

  it("skips a line that costs nothing after its discount", () => {
    const lines = [RECEIPT.lines[0], { ...RECEIPT.lines[1], amountCents: 0 }];
    expect(receiptFromInteraction(answer({ ...RECEIPT, lines }), CATEGORIES).lines.map((line) => line.text)).toEqual(["LECHE ENTERA"]);
  });

  it("takes a discount given as its own minus line off the line before it", () => {
    const lines = [RECEIPT.lines[0], RECEIPT.lines[1], { text: "DTO CAFE", translation: "Rabat", amountCents: -150, categoryId: null }];
    expect(receiptFromInteraction(answer({ ...RECEIPT, totalCents: 895, lines }), CATEGORIES).lines.map(({ text, amountCents }) => ({ text, amountCents })))
      .toEqual([{ text: "LECHE ENTERA", amountCents: 445 }, { text: "CAFE MOLIDO", amountCents: 450 }]);
  });

  it("takes a discount off the priced item before it, past a free line in between", () => {
    const lines = [RECEIPT.lines[1], { text: "BOLSA", translation: "Torba", amountCents: 0, categoryId: null }, { text: "DTO", translation: "Rabat", amountCents: -100, categoryId: null }];
    expect(receiptFromInteraction(answer({ ...RECEIPT, lines }), CATEGORIES).lines.map(({ text, amountCents }) => ({ text, amountCents })))
      .toEqual([{ text: "CAFE MOLIDO", amountCents: 500 }]);
  });

  it.each([
    ["is bigger than the line before it", [RECEIPT.lines[0], { ...RECEIPT.lines[1], amountCents: 100 }, { text: "DTO", translation: "Rabat", amountCents: -300, categoryId: null }]],
    ["has no line before it", [{ text: "DTO", translation: "Rabat", amountCents: -300, categoryId: null }, RECEIPT.lines[0]]],
  ])("refuses as unreadable a discount line that %s, so no discount is lost", (_name, lines) => {
    expect(() => receiptFromInteraction(answer({ ...RECEIPT, lines }), CATEGORIES)).toThrow(RECEIPT_UNREADABLE);
  });

  it("keeps the receipt when its date is not a real date, with no date", () => {
    expect(receiptFromInteraction(answer({ ...RECEIPT, date: "2026-11-31" }), CATEGORIES).date).toBeNull();
  });

  it.each([
    ["no lines", answer({ ...RECEIPT, lines: [] })],
    ["a price in euros instead of cents", answer({ ...RECEIPT, lines: [{ ...RECEIPT.lines[0], amountCents: 4.45 }] })],
    ["a missing field", answer({ shop: "Mercadona", currency: "EUR", lines: RECEIPT.lines })],
    ["text that is not JSON", { steps: [{ type: "model_output", content: [{ type: "text", text: "Sorry, I cannot read this." }] }] }],
    ["no model output", { id: "v1_abc", status: "failed", steps: [] }],
    ["an error body", { error: { code: 400, message: "Bad request" } }],
  ])("refuses as unreadable: %s", (_name, body) => {
    expect(() => receiptFromInteraction(body, CATEGORIES)).toThrow(RECEIPT_UNREADABLE);
  });
});

describe("receiptRequest", () => {
  it("sends the image inline with only the visible subcategories and asks for a JSON answer in the chosen language", () => {
    const request = receiptRequest("aGVsbG8=", CATEGORIES, "pl");
    expect(request.model).toBe("gemini-3.8-flash");
    expect(request.input[1]).toEqual({ type: "image", data: "aGVsbG8=", mime_type: "image/jpeg" });
    expect(request.input[0].text).toContain("11: Jedzenie › Zakupy spożywcze");
    expect(request.input[0].text).toContain("91: Inne › Inne");
    expect(request.input[0].text).not.toContain("Alkohol");
    expect(request.input[0].text).toContain("Polish");
    expect(request.response_format).toMatchObject({ type: "text", mime_type: "application/json" });
  });
});

describe("receiptRows", () => {
  const LINES = [
    { label: "Mleko", amountCents: 445, categoryId: 11 },
    { label: "Kawa mielona", amountCents: 600, categoryId: 12 },
    { label: "Chleb", amountCents: 155, categoryId: 11 },
    { label: "Czekolada", amountCents: 299, categoryId: 11, personal: "Marlena" as const },
    { label: "Krem", amountCents: 1_250, categoryId: 91, personal: "Patryk" as const },
    { label: "Guma", amountCents: 99, categoryId: 12, personal: "Marlena" as const },
  ];

  it("saves one expense per subcategory from the shared lines and one joint-account purchase per person when the joint account paid", () => {
    expect(receiptRows({ shop: "Mercadona", paidBy: "joint", lines: LINES })).toEqual({
      expenses: [{ categoryId: 11, amountCents: 600, note: "Mercadona" }, { categoryId: 12, amountCents: 600, note: "Mercadona" }],
      debts: [{ person: "Marlena", amountCents: 398, note: "Mercadona: Czekolada, Guma" }, { person: "Patryk", amountCents: 1_250, note: "Mercadona: Krem" }],
    });
  });

  it.each(["Patryk", "Marlena"] as const)("leaves personal lines out when %s paid", (paidBy) => {
    expect(receiptRows({ shop: "Mercadona", paidBy, lines: LINES })).toEqual({
      expenses: [{ categoryId: 11, amountCents: 600, note: "Mercadona" }, { categoryId: 12, amountCents: 600, note: "Mercadona" }],
      debts: [],
    });
  });

  it("has nothing to save when every line is personal and a partner paid", () => {
    expect(receiptRows({ shop: "Mercadona", paidBy: "Marlena", lines: LINES.slice(3) })).toEqual({ expenses: [], debts: [] });
  });

  it("leaves the expense note empty and the purchase note without a shop when the shop is blank", () => {
    expect(receiptRows({ shop: "  ", paidBy: "joint", lines: [LINES[0], LINES[3]] })).toEqual({
      expenses: [{ categoryId: 11, amountCents: 445, note: null }],
      debts: [{ person: "Marlena", amountCents: 299, note: "Czekolada" }],
    });
  });

  it("cuts long notes to the note limit", () => {
    const { expenses, debts } = receiptRows({ shop: "S".repeat(600), paidBy: "joint", lines: [LINES[0], LINES[3]] });
    expect([expenses[0].note?.length, debts[0].note.length]).toEqual([500, 500]);
  });
});

describe("receiptSumCents", () => {
  it("adds the typed prices and counts a price that is not an amount as nothing", () => {
    expect(receiptSumCents(["4,45", "6.00", "", "abc"])).toBe(1_045);
  });
});
