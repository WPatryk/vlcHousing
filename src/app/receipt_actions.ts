"use server";

import { z } from "zod";
import { db } from "@/db";
import { moneyCategories } from "@/db/schema";
import { createSafeAction } from "@/lib/actions/safe_action";
import { signedInPartner } from "@/lib/signed_in_partner";
import {
  GEMINI_API_REVISION, GEMINI_DEFAULT_BASE_URL, GEMINI_TIMEOUT_MS, MAX_RECEIPT_IMAGE_CHARS, RECEIPT_UNREADABLE, receiptFromInteraction, receiptRequest,
} from "@/lib/money/receipt";

const scanSchema = z.object({ imageBase64: z.base64().min(1).max(MAX_RECEIPT_IMAGE_CHARS), language: z.enum(["en", "pl"]) });

/** Sends the shrunk photo to Gemini and returns the checked receipt and who scanned it. The photo is never stored or logged. */
export async function scanReceiptAction(input: unknown) {
  return createSafeAction(scanSchema, async ({ imageBase64, language }) => {
    const partner = await signedInPartner();
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error(RECEIPT_UNREADABLE);
    const categories = await db.select().from(moneyCategories);
    const body = await fetch(`${process.env.GEMINI_API_BASE_URL ?? GEMINI_DEFAULT_BASE_URL}/v1beta/interactions`, {
      method: "POST",
      headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json", "Api-Revision": GEMINI_API_REVISION },
      body: JSON.stringify(receiptRequest(imageBase64, categories, language)),
      signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
    }).then((response) => (response.ok ? response.json() : undefined)).catch(() => undefined);
    return { receipt: receiptFromInteraction(body, categories), partner };
  })(input);
}
