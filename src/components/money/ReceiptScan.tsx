"use client";

import React, { useState } from "react";
import { scanReceiptAction } from "@/app/receipt_actions";
import type { Partner } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatAmountInput } from "@/lib/i18n/trip_format";
import { CENTS_PER_EURO, formatCents, PAYERS } from "@/lib/money/expense_rules";
import { lastDayOfNextMonth } from "@/lib/money/month_budget";
import { MAX_RECEIPT_IMAGE_CHARS, RECEIPT_NOT_EUR, RECEIPT_UNREADABLE, receiptSumCents } from "@/lib/money/receipt";
import { CasitaIcon } from "../casita/CasitaIcon";
import { onAmountChange } from "./amount_field";
import { CategoryPicker, usePayerLabel, type MoneyData } from "./ExpenseSheet";

export type ReceiptScan = Extract<Awaited<ReturnType<typeof scanReceiptAction>>, { success: true }>["data"];

const RECEIPT_MAX_SIDE_PX = 1600;
/** Tried in order until the photo fits the server-action body limit. */
const RECEIPT_JPEG_QUALITIES = [0.85, 0.7, 0.55, 0.4];
const PARTNERS = ["Patryk", "Marlena"] as const satisfies Partner[];

/** Shrinks the photo to a JPEG drawn on a canvas, which drops its EXIF data (place, phone); returns the base64 without the data-URL prefix. */
async function shrinkReceiptPhoto(file: Blob) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, RECEIPT_MAX_SIDE_PX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of RECEIPT_JPEG_QUALITIES) {
    const base64 = canvas.toDataURL("image/jpeg", quality).split(",")[1];
    if (base64.length <= MAX_RECEIPT_IMAGE_CHARS) return base64;
  }
  throw new Error(RECEIPT_UNREADABLE);
}

/** "Zeskanuj paragon": picks or takes a photo, sends it shrunk and hands over the read receipt; a refusal stays here, under the button. */
export function ReceiptScanButton({ onScanned }: { onScanned: (scan: ReceiptScan) => void }) {
  const { t, language } = useLanguage();
  const [failure, setFailure] = useState<string>();
  const [isScanning, setIsScanning] = useState(false);

  const scan = async (file: File) => {
    setIsScanning(true);
    setFailure(undefined);
    const result = await shrinkReceiptPhoto(file).then((imageBase64) => scanReceiptAction({ imageBase64, language }))
      .catch(() => ({ success: false as const, error: RECEIPT_UNREADABLE }));
    setIsScanning(false);
    if (result.success) onScanned(result.data);
    else setFailure(result.error);
  };

  // The file input itself is the tap target, laid transparent over the label: phones open the camera or gallery from a direct tap most reliably.
  return (
    <>
      <label className="button-quiet scan-button">
        {isScanning ? t.money.scanningReceipt : t.money.scanReceipt}
        <input type="file" accept="image/*" disabled={isScanning} onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void scan(file);
        }} />
      </label>
      {failure && <p role="alert" className="text-bad">{failure === RECEIPT_NOT_EUR ? t.money.receiptNotEur : t.money.receiptUnreadable}</p>}
    </>
  );
}

interface ReviewLine { key: number; text: string; translation: string; amount: string; categoryId?: number; personal?: Partner }

/** The read receipt before saving: date, payer, shop, and per line price, subcategory, personal tick and remove. */
export function ReceiptReview({ money, scan, onClose }: { money: MoneyData; scan: ReceiptScan; onClose: () => void }) {
  const { t, language } = useLanguage();
  const payerLabel = usePayerLabel();
  const { receipt, partner } = scan;
  const [lines, setLines] = useState<ReviewLine[]>(() => receipt.lines.map((line, key) => ({
    key, text: line.text, translation: line.translation, amount: formatAmountInput(line.amountCents / CENTS_PER_EURO, language), categoryId: line.categoryId ?? undefined,
  })));
  const update = (key: number, change: Partial<ReviewLine>) => setLines((current) => current.map((line) => (line.key === key ? { ...line, ...change } : line)));
  const choosable = money.categories.filter((category) => category.parentId && !category.isHidden);
  const sumCents = receiptSumCents(lines.map((line) => line.amount));

  return (
    <form className="expense-form" onSubmit={(event) => event.preventDefault()}>
      <div className="shell-menu-head">
        <h2 id="receipt-review-title">{t.money.receiptTitle}</h2>
        <button type="button" className="icon-button" aria-label={t.shell.close} onClick={onClose}><CasitaIcon name="close" /></button>
      </div>
      <div className="form-pair">
        <label className="field">{t.money.date}<input type="date" name="spentOn" required max={lastDayOfNextMonth(money.today)} defaultValue={receipt.date ?? money.today} /></label>
        <label className="field">{t.money.shop}<input name="shop" defaultValue={receipt.shop} /></label>
      </div>
      <fieldset>
        <legend>{t.money.paidBy}</legend>
        <div className="row-wrap">
          {PAYERS.map((payer) => (
            <label key={payer} className="choice">
              <input type="radio" name="paidBy" value={payer} defaultChecked={payer === "joint"} />
              <span>{payerLabel(payer)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <ul className="receipt-lines" aria-label={t.money.receiptLines}>
        {lines.map((line) => (
          <li key={line.key}>
            <fieldset>
              <legend>{line.text}</legend>
              {line.translation && <p className="text-muted">{line.translation}</p>}
              <label className="field">
                {t.money.amount}
                <input inputMode="decimal" autoComplete="off" required value={line.amount} onChange={onAmountChange((amount) => update(line.key, { amount }))} />
              </label>
              <CategoryPicker categories={money.categories} choosable={choosable} categoryId={line.categoryId} onChange={(categoryId) => update(line.key, { categoryId })} />
              <div className="row-wrap">
                <label className="choice">
                  <input type="checkbox" checked={line.personal !== undefined} onChange={(event) => update(line.key, { personal: event.target.checked ? partner : undefined })} />
                  <span>{t.money.personal}</span>
                </label>
                {line.personal && (
                  <div className="row-wrap" role="radiogroup" aria-label={t.money.personalFor}>
                    {PARTNERS.map((person) => (
                      <label key={person} className="choice">
                        <input type="radio" name={`personal-${line.key}`} checked={line.personal === person} onChange={() => update(line.key, { personal: person })} />
                        <span>{person}</span>
                      </label>
                    ))}
                  </div>
                )}
                <button type="button" className="button-quiet" aria-label={fillTemplate(t.money.removeLineLabel, { text: line.text })}
                  onClick={() => setLines((current) => current.filter((other) => other.key !== line.key))}>{t.money.removeLine}</button>
              </div>
            </fieldset>
          </li>
        ))}
      </ul>
      <p className="receipt-totals">
        <span>{fillTemplate(t.money.linesSum, { amount: formatCents(sumCents, language) })}</span>
        <span>{fillTemplate(t.money.receiptTotal, { amount: formatCents(receipt.totalCents, language) })}</span>
      </p>
      {sumCents !== receipt.totalCents && <p role="status" className="text-ochre">{t.money.totalsDiffer}</p>}
    </form>
  );
}
