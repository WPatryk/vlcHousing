"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { deletePaybackAction, editOpeningBalanceAction, editPaybackAction } from "@/app/money_actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatAmountInput, formatShortDate } from "@/lib/i18n/trip_format";
import { translations } from "@/lib/i18n/translations";
import { CENTS_PER_EURO, EXPENSE_CHANGED, MAX_EXPENSE_CENTS, NOTE_MAX_LENGTH, isAmountDraft, parseAmountCents } from "@/lib/money/expense_rules";
import { INCOME_CURRENCIES, PERSONS, type IncomeCurrency } from "@/lib/money/income";
import { showToast } from "@/lib/ui/toast_store";
import { CasitaIcon } from "../casita/CasitaIcon";
import { ACTION_KEY, ChangeHistory } from "./ExpenseSheet";
import { amount, type SettleData } from "./SettleUpView";

export type SettleEntry = { kind: "payback"; row: SettleData["paybacks"][number] } | { kind: "opening"; row: SettleData["openingBalance"][number] };

const PAYBACK_FIELDS = ["paidOn", "paidBy", "amountCents", "currency", "note"] as const;
const OPENING_FIELDS = ["owedOn", "owedBy", "amountCents", "currency"] as const;
const FIELD_LABEL_KEYS = {
  paidOn: "fieldSpentOn", owedOn: "fieldSpentOn", paidBy: "fieldPaidBackBy", owedBy: "fieldOwedBy",
  amountCents: "fieldAmountCents", currency: "fieldCurrency", note: "fieldNote",
} as const;
type Field = keyof typeof FIELD_LABEL_KEYS;

export function SettleSheet({ entry, changes, today, onClose }: { entry: SettleEntry; changes: SettleData["changes"]; today: string; onClose: () => void }) {
  const { t, language } = useLanguage();
  const router = useRouter();
  const { kind, row } = entry;
  const isPayback = kind === "payback";
  const [amountText, setAmountText] = useState(() => formatAmountInput(row.amountCents / CENTS_PER_EURO, language));
  const [currency, setCurrency] = useState<IncomeCurrency>(row.currency);
  const [failure, setFailure] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  const currencyLabel = (code: unknown) => (code === "PLN" ? "zł" : "€");

  const run = async (save: () => Promise<{ success: boolean; error?: string }>, done: "saved" | "paybackDeleted") => {
    setIsSaving(true);
    setFailure(undefined);
    const result = await save().catch(() => ({ success: false, error: undefined }));
    setIsSaving(false);
    if (!result.success) {
      if (result.error === EXPENSE_CHANGED) router.refresh();
      return setFailure(result.error ?? "");
    }
    showToast({ type: "success", message: (lang) => translations[lang].money[done] });
    onClose();
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const amountInput = form.elements.namedItem("amount") as HTMLInputElement;
    const amountCents = parseAmountCents(amountText);
    amountInput.setCustomValidity(!amountCents ? t.money.amountInvalid : amountCents > MAX_EXPENSE_CENTS ? fillTemplate(t.money.amountTooLarge, { max: amount(MAX_EXPENSE_CENTS, currency, language) }) : "");
    if (!form.reportValidity() || !amountCents) return;
    const fields = new FormData(form);
    const date = String(fields.get("date"));
    const person = String(fields.get("person"));
    void run(() => isPayback
      ? editPaybackAction({ id: row.id, updatedAt: row.updatedAt, paidOn: date, paidBy: person, amountCents, currency, note: String(fields.get("note")) })
      : editOpeningBalanceAction({ id: row.id, updatedAt: row.updatedAt, owedOn: date, owedBy: person, amountCents, currency }), "saved");
  };

  const show = (field: Field, value: unknown, values: Partial<Record<Field | "amountCurrency", unknown>>) => {
    if (field === "amountCents") return amount(Number(value), (values.amountCurrency ?? values.currency ?? row.currency) as IncomeCurrency, language);
    if (field === "paidOn" || field === "owedOn") return formatShortDate(String(value), language);
    if (field === "currency") return currencyLabel(value);
    return String(value);
  };

  return (
    <dialog ref={(dialog) => { if (dialog && !dialog.open) dialog.showModal(); }} aria-labelledby="settle-sheet-title" className="expense-sheet" onClose={onClose}>
      <form className="expense-form" onSubmit={submit}>
        <div className="shell-menu-head">
          <h2 id="settle-sheet-title">{isPayback ? t.money.editPayback : t.money.editOpeningBalance}</h2>
          <button type="button" className="icon-button" aria-label={t.shell.close} onClick={onClose}><CasitaIcon name="close" /></button>
        </div>
        <fieldset>
          <legend>{isPayback ? t.money.whoPaidBack : t.money.whoOwes}</legend>
          <div className="row-wrap">
            {PERSONS.map((person) => (
              <label key={person} className="choice">
                <input type="radio" name="person" value={person} defaultChecked={person === (isPayback ? entry.row.paidBy : entry.row.owedBy)} />
                <span>{person}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="form-pair">
          <label className="field">{t.money.amount}
            <input name="amount" inputMode="decimal" autoComplete="off" required value={amountText}
              onChange={(event) => { if (!isAmountDraft(event.target.value)) return; setAmountText(event.target.value); event.target.setCustomValidity(""); }} />
          </label>
          <label className="field">{t.money.currency}
            <select name="currency" value={currency} onChange={(event) => setCurrency(event.target.value as IncomeCurrency)}>
              {INCOME_CURRENCIES.map((code) => <option key={code} value={code}>{currencyLabel(code)}</option>)}
            </select>
          </label>
          <label className="field">{t.money.date}<input type="date" name="date" required max={isPayback ? today : undefined} defaultValue={isPayback ? entry.row.paidOn : entry.row.owedOn} /></label>
          {isPayback && <label className="field">{t.money.note}<input name="note" autoComplete="off" maxLength={NOTE_MAX_LENGTH} defaultValue={entry.row.note ?? ""} /></label>}
        </div>
        {failure !== undefined && <p role="alert" className="text-bad">{failure === EXPENSE_CHANGED ? t.money.settleChanged : t.money.saveFailed}</p>}
        <button type="submit" className="button-primary" disabled={isSaving}>{t.money.saveChanges}</button>
        {isPayback && <button type="button" className="button-quiet" disabled={isSaving} onClick={() => void run(() => deletePaybackAction({ id: row.id }), "paybackDeleted")}>{t.money.deletePayback}</button>}
        <ChangeHistory changes={changes.filter((change) => change.kind === kind && change.rowId === row.id)} fields={isPayback ? PAYBACK_FIELDS : OPENING_FIELDS}
          fieldLabel={(field) => t.money[FIELD_LABEL_KEYS[field]]} show={show}
          actionText={(change) => t.money[`settleHistory${ACTION_KEY[change.action as keyof typeof ACTION_KEY]}${change.changedBy}`]} />
      </form>
    </dialog>
  );
}
