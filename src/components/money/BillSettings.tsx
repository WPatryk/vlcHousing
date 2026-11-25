"use client";

import React, { useState } from "react";
import { addBillAction, editBillAction, endBillAction } from "@/app/money_actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatAmountInput, formatShortDate } from "@/lib/i18n/trip_format";
import { translations } from "@/lib/i18n/translations";
import { BILL_FREQUENCIES, BILL_NAME_MAX_LENGTH, billDueDates, MAX_BILL_DAY, MONTHS_PER_YEAR } from "@/lib/money/bills";
import { CENTS_PER_EURO, EXPENSE_CHANGED, formatCents, IMPORTED_MONTH, isAmountDraft, MAX_EXPENSE_CENTS, parseAmountCents, PAYERS } from "@/lib/money/expense_rules";
import { showToast } from "@/lib/ui/toast_store";
import { usePayerLabel, type MoneyBill, type MoneyCategory } from "./ExpenseSheet";

const NEXT_DUE_SEARCH_YEARS = 2;
const LEAP_YEAR = 2000;
const FAILURE_KEYS = { [EXPENSE_CHANGED]: "billChanged", [IMPORTED_MONTH]: "importedMonth" } as const;

const monthName = (month: number, language: string, day?: number) =>
  new Date(Date.UTC(LEAP_YEAR, month - 1, Math.min(day ?? 1, new Date(Date.UTC(LEAP_YEAR, month, 0)).getUTCDate()))).toLocaleString(language, { timeZone: "UTC", month: "long", ...(day && { day: "numeric" }) });

export function BillSettings({ bills, categories, today }: { bills: MoneyBill[]; categories: MoneyCategory[]; today: string }) {
  const { t, language } = useLanguage();
  const payerLabel = usePayerLabel();
  const [editingId, setEditingId] = useState<number>();
  const [isSaving, setIsSaving] = useState(false);
  const nameOf = (id: number) => categories.find((category) => category.id === id)?.name ?? "";
  const isEnded = (bill: MoneyBill) => bill.endsOn !== null && bill.endsOn <= today;

  const run = async (save: () => Promise<{ success: boolean; error?: string }>) => {
    setIsSaving(true);
    const result = await save().catch(() => ({ success: false, error: undefined }));
    setIsSaving(false);
    const error = result.success ? undefined : result.error;
    showToast(result.success
      ? { type: "success", message: (lang) => translations[lang].money.billSaved }
      : { type: "error", message: (lang) => translations[lang].money[FAILURE_KEYS[error as keyof typeof FAILURE_KEYS] ?? "saveFailed"] });
    return result.success;
  };

  const describe = (bill: MoneyBill) => {
    const nextDue = billDueDates({ ...bill, startsOn: bill.startsOn > today ? bill.startsOn : today }, `${Number(today.slice(0, 4)) + NEXT_DUE_SEARCH_YEARS}-12-31`)[0];
    return [
      nameOf(bill.categoryId),
      bill.amountCents === null ? t.money.variableAmount : formatCents(bill.amountCents, language),
      bill.frequency === "monthly" ? fillTemplate(t.money.billMonthly, { day: bill.dayOfMonth }) : fillTemplate(t.money.billYearly, { date: monthName(bill.month!, language, bill.dayOfMonth) }),
      payerLabel(bill.paidBy),
      isEnded(bill) ? fillTemplate(t.money.billEndedOn, { date: formatShortDate(bill.endsOn!, language) })
        : nextDue && fillTemplate(t.money.billNextDue, { date: formatShortDate(nextDue, language) }),
    ].filter(Boolean).join(" · ");
  };

  const row = (bill: MoneyBill) => editingId === bill.id
    ? <BillForm bill={bill} categories={categories} today={today} isSaving={isSaving} run={run} onClose={() => setEditingId(undefined)} />
    : (
      <div className="category-row">
        <span><strong>{bill.name}</strong><br /><small className="text-muted">{describe(bill)}</small></span>
        <div className="row-wrap">
          <button type="button" className="button-quiet" aria-label={fillTemplate(t.money.editBillLabel, { name: bill.name })} onClick={() => setEditingId(bill.id)}>{t.money.editBill}</button>
          {!isEnded(bill) && (
            <button type="button" className="button-quiet" disabled={isSaving} aria-label={fillTemplate(t.money.endBillLabel, { name: bill.name })}
              onClick={() => { if (window.confirm(t.money.endBillConfirm)) void run(() => endBillAction({ id: bill.id })); }}>
              {t.money.endBill}
            </button>
          )}
        </div>
      </div>
    );

  const ended = bills.filter(isEnded);
  return (
    <div className="space-y-3">
      <p className="text-fs-sm text-muted">{t.money.billsIntro}</p>
      <ul className="expense-list">
        {bills.filter((bill) => !isEnded(bill)).map((bill) => <li key={bill.id}>{row(bill)}</li>)}
      </ul>
      {ended.length > 0 && (
        <details className="category-group">
          <summary>{fillTemplate(t.money.endedBills, { count: ended.length })}</summary>
          <ul className="expense-list">{ended.map((bill) => <li key={bill.id}>{row(bill)}</li>)}</ul>
        </details>
      )}
      <details className="category-group">
        <summary>{t.money.newBill}</summary>
        <BillForm categories={categories} today={today} isSaving={isSaving} run={run} />
      </details>
    </div>
  );
}

/** Starting field values: the bill's own, or a new monthly joint bill starting today. */
function billDraft(bill: MoneyBill | undefined, today: string): Pick<MoneyBill, "frequency" | "dayOfMonth" | "startsOn" | "paidBy"> & {
  name?: string; categoryId?: number; month: number; endsOn: string;
} {
  if (!bill) return { frequency: "monthly", dayOfMonth: 1, month: 1, startsOn: today, endsOn: "", paidBy: "joint" };
  return { ...bill, month: bill.month ?? 1, endsOn: bill.endsOn ?? "" };
}

function readBillValues(form: HTMLFormElement, frequency: MoneyBill["frequency"], amountCents: ReturnType<typeof parseAmountCents> | null) {
  const fields = new FormData(form);
  return {
    name: String(fields.get("name")), categoryId: Number(fields.get("categoryId")), paidBy: String(fields.get("paidBy")), frequency,
    dayOfMonth: Number(fields.get("dayOfMonth")), month: frequency === "yearly" ? Number(fields.get("month")) : null, amountCents,
    startsOn: String(fields.get("startsOn")), endsOn: String(fields.get("endsOn")) || null,
  };
}

function BillForm({ bill, categories, today, isSaving, run, onClose }: {
  bill?: MoneyBill; categories: MoneyCategory[]; today: string; isSaving: boolean;
  run: (save: () => Promise<{ success: boolean; error?: string }>) => Promise<boolean>; onClose?: () => void;
}) {
  const { t, language } = useLanguage();
  const payerLabel = usePayerLabel();
  const draft = billDraft(bill, today);
  const [frequency, setFrequency] = useState(draft.frequency);
  const [amount, setAmount] = useState(bill?.amountCents ? formatAmountInput(bill.amountCents / CENTS_PER_EURO, language) : "");
  const groups = categories.filter((category) => !category.parentId);
  const choosable = (groupId: number) => categories.filter((sub) => sub.parentId === groupId && (!sub.isHidden || sub.id === bill?.categoryId));

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const amountInput = form.elements.namedItem("amount") as HTMLInputElement;
    const amountCents = amount.trim() ? parseAmountCents(amount) : null;
    amountInput.setCustomValidity(amountCents === undefined || (amountCents ?? 0) > MAX_EXPENSE_CENTS ? t.money.amountInvalid : "");
    if (!form.reportValidity()) return;
    const values = readBillValues(form, frequency, amountCents);
    void run(() => bill ? editBillAction({ ...values, id: bill.id, updatedAt: bill.updatedAt }) : addBillAction(values)).then((isSaved) => {
      if (!isSaved) return;
      onClose?.();
      if (!bill) { form.reset(); setAmount(""); setFrequency("monthly"); }
    });
  };

  return (
    <form className="category-form" aria-label={bill ? fillTemplate(t.money.editBillLabel, { name: bill.name }) : t.money.newBill} onSubmit={submit}>
      <div className="form-pair">
        <label className="field">{t.money.billName}<input name="name" required maxLength={BILL_NAME_MAX_LENGTH} autoComplete="off" defaultValue={draft.name} /></label>
        <label className="field">
          {t.money.subcategory}
          <select name="categoryId" required defaultValue={draft.categoryId}>
            {groups.map((group) => (
              <optgroup key={group.id} label={group.name}>
                {choosable(group.id).map((sub) => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
      </div>
      <label className="field amount-field">
        {t.money.billAmount}
        <span className="amount-input">
          <input name="amount" inputMode="decimal" autoComplete="off" value={amount} placeholder={t.money.variableAmount}
            onChange={(event) => { if (!isAmountDraft(event.target.value)) return; setAmount(event.target.value); event.target.setCustomValidity(""); }} />
          <span aria-hidden="true">€</span>
        </span>
      </label>
      <fieldset>
        <legend>{t.money.billFrequency}</legend>
        <div className="row-wrap">
          {BILL_FREQUENCIES.map((option) => (
            <label key={option} className="choice">
              <input type="radio" name="frequency" value={option} checked={frequency === option} onChange={() => setFrequency(option)} />
              <span>{option === "monthly" ? t.money.monthly : t.money.yearly}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="form-pair">
        <label className="field">{t.money.billDay}<input type="number" name="dayOfMonth" required min={1} max={MAX_BILL_DAY} defaultValue={draft.dayOfMonth} /></label>
        {frequency === "yearly" && (
          <label className="field">
            {t.money.billMonth}
            <select name="month" defaultValue={draft.month}>
              {Array.from({ length: MONTHS_PER_YEAR }, (_, index) => <option key={index} value={index + 1}>{monthName(index + 1, language)}</option>)}
            </select>
          </label>
        )}
      </div>
      <div className="form-pair">
        <label className="field">{t.money.billStartsOn}<input type="date" name="startsOn" required defaultValue={draft.startsOn} /></label>
        <label className="field">{t.money.billEndsOn}<input type="date" name="endsOn" defaultValue={draft.endsOn} /></label>
      </div>
      <fieldset>
        <legend>{t.money.paidBy}</legend>
        <div className="row-wrap">
          {PAYERS.map((payer) => (
            <label key={payer} className="choice">
              <input type="radio" name="paidBy" value={payer} defaultChecked={payer === draft.paidBy} />
              <span>{payerLabel(payer)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="row-wrap">
        <button type="submit" className="button-primary" disabled={isSaving}>{bill ? t.money.saveChanges : t.money.addBill}</button>
        {onClose && <button type="button" className="button-quiet" onClick={onClose}>{t.money.cancel}</button>}
      </div>
    </form>
  );
}
