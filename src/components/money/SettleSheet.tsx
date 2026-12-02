"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteJointDebtAction, deletePaybackAction, editJointDebtAction, editOpeningBalanceAction, editPaybackAction } from "@/app/money_actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatAmountInput, formatShortDate } from "@/lib/i18n/trip_format";
import { translations } from "@/lib/i18n/translations";
import { CENTS_PER_EURO, EXPENSE_CHANGED, MAX_EXPENSE_CENTS, NOTE_MAX_LENGTH, isAmountDraft, parseAmountCents } from "@/lib/money/expense_rules";
import { INCOME_CURRENCIES, PERSONS, type IncomeCurrency } from "@/lib/money/income";
import { JOINT_DEBT_FIELDS } from "@/lib/money/joint_debts";
import { showToast } from "@/lib/ui/toast_store";
import { CasitaIcon } from "../casita/CasitaIcon";
import { ACTION_KEY, ChangeHistory } from "./ExpenseSheet";
import { amount, type SettleData } from "./SettleUpView";

export type SettleEntry = { kind: "payback"; row: SettleData["paybacks"][number] } | { kind: "opening"; row: SettleData["openingBalance"][number] }
  | { kind: "joint"; row: SettleData["jointDebts"][number] };

const PAYBACK_FIELDS = ["paidOn", "paidBy", "amountCents", "currency", "note"] as const;
const OPENING_FIELDS = ["owedOn", "owedBy", "amountCents", "currency"] as const;
const FIELD_LABEL_KEYS = {
  paidOn: "fieldSpentOn", owedOn: "fieldSpentOn", paidBy: "fieldPaidBackBy", owedBy: "fieldOwedBy", person: "fieldJointPerson",
  amountCents: "fieldAmountCents", currency: "fieldCurrency", note: "fieldNote",
} as const;
type Field = keyof typeof FIELD_LABEL_KEYS;
const TEXT_KEYS = {
  payback: { title: "editPayback", who: "whoPaidBack", deleted: "paybackDeleted", history: "settleHistory" },
  opening: { title: "editOpeningBalance", who: "whoOwes", deleted: "paybackDeleted", history: "settleHistory" },
  joint: { title: "editJointDebt", who: "jointWho", deleted: "jointDeleted", history: "jointHistory" },
} as const;

/** Edits a payback, the opening balance or a joint-account entry; `changes` is already this row's history. */
export function SettleSheet({ entry, changes, today, onClose }: {
  entry: SettleEntry; changes: SettleData["changes"] | SettleData["jointChanges"]; today: string; onClose: () => void;
}) {
  const { t, language } = useLanguage();
  const router = useRouter();
  const { kind, row } = entry;
  const isPayback = kind === "payback";
  const isOpening = kind === "opening";
  const text = TEXT_KEYS[kind];
  const [amountText, setAmountText] = useState(() => formatAmountInput(row.amountCents / CENTS_PER_EURO, language));
  const [currency, setCurrency] = useState<IncomeCurrency>(entry.kind === "joint" ? "EUR" : entry.row.currency);
  const [failure, setFailure] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  const currencyLabel = (code: unknown) => (code === "PLN" ? "zł" : "€");

  const run = async (save: () => Promise<{ success: boolean; error?: string }>, done: "saved" | "paybackDeleted" | "jointDeleted") => {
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
    const note = String(fields.get("note"));
    void run(() => isPayback
      ? editPaybackAction({ id: row.id, updatedAt: row.updatedAt, paidOn: date, paidBy: person, amountCents, currency, note })
      : isOpening ? editOpeningBalanceAction({ id: row.id, updatedAt: row.updatedAt, owedOn: date, owedBy: person, amountCents, currency })
        : editJointDebtAction({ id: row.id, updatedAt: row.updatedAt, paidOn: date, person, amountCents, note }), "saved");
  };

  const show = (field: Field, value: unknown, values: Partial<Record<Field | "amountCurrency", unknown>>) => {
    if (field === "amountCents") return amount(Number(value), (values.amountCurrency ?? values.currency ?? currency) as IncomeCurrency, language);
    if (field === "paidOn" || field === "owedOn") return formatShortDate(String(value), language);
    if (field === "currency") return currencyLabel(value);
    return String(value);
  };

  return (
    <dialog ref={(dialog) => { if (dialog && !dialog.open) dialog.showModal(); }} aria-labelledby="settle-sheet-title" className="expense-sheet" onClose={onClose}>
      <form className="expense-form" onSubmit={submit}>
        <div className="shell-menu-head">
          <h2 id="settle-sheet-title">{t.money[text.title]}</h2>
          <button type="button" className="icon-button" aria-label={t.shell.close} onClick={onClose}><CasitaIcon name="close" /></button>
        </div>
        <fieldset>
          <legend>{t.money[text.who]}</legend>
          <div className="row-wrap">
            {PERSONS.map((person) => (
              <label key={person} className="choice">
                <input type="radio" name="person" value={person}
                  defaultChecked={person === (entry.kind === "payback" ? entry.row.paidBy : entry.kind === "opening" ? entry.row.owedBy : entry.row.person)} />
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
          {entry.kind !== "joint" && (
            <label className="field">{t.money.currency}
              <select name="currency" value={currency} onChange={(event) => setCurrency(event.target.value as IncomeCurrency)}>
                {INCOME_CURRENCIES.map((code) => <option key={code} value={code}>{currencyLabel(code)}</option>)}
              </select>
            </label>
          )}
          <label className="field">{t.money.date}<input type="date" name="date" required max={isOpening ? undefined : today} defaultValue={entry.kind === "opening" ? entry.row.owedOn : entry.row.paidOn} /></label>
          {entry.kind !== "opening" && <label className="field">{t.money.note}<input name="note" autoComplete="off" maxLength={NOTE_MAX_LENGTH} defaultValue={entry.row.note ?? ""} /></label>}
        </div>
        {failure !== undefined && <p role="alert" className="text-bad">{failure === EXPENSE_CHANGED ? t.money.settleChanged : t.money.saveFailed}</p>}
        <button type="submit" className="button-primary" disabled={isSaving}>{t.money.saveChanges}</button>
        {!isOpening && (
          <button type="button" className="button-quiet" disabled={isSaving}
            onClick={() => void run(() => (isPayback ? deletePaybackAction : deleteJointDebtAction)({ id: row.id }), text.deleted)}>{t.money.deletePayback}</button>
        )}
        <ChangeHistory changes={changes} fields={isPayback ? PAYBACK_FIELDS : isOpening ? OPENING_FIELDS : JOINT_DEBT_FIELDS}
          fieldLabel={(field) => t.money[FIELD_LABEL_KEYS[field]]} show={show}
          actionText={(change) => t.money[`${text.history}${ACTION_KEY[change.action as keyof typeof ACTION_KEY]}${change.changedBy}`]} />
      </form>
    </dialog>
  );
}
