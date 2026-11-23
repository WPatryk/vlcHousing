"use client";

import React, { useState } from "react";
import type { moneyCategories, moneyExpenseChanges, moneyExpenses } from "@/db/schema";
import { addExpenseAction, deleteExpenseAction, editExpenseAction } from "@/app/money_actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { formatMoney } from "@/lib/i18n/trip_format";
import { translations, type Language } from "@/lib/i18n/translations";
import { EXPENSE_FIELDS, NOTE_MAX_LENGTH, parseAmountCents, PAYERS, type ExpenseField } from "@/lib/money/expense_rules";
import { showToast } from "@/lib/ui/toast_store";
import { CasitaIcon } from "../casita/CasitaIcon";

export type MoneyCategory = typeof moneyCategories.$inferSelect;
export type MoneyExpense = typeof moneyExpenses.$inferSelect;
export type MoneyExpenseChange = typeof moneyExpenseChanges.$inferSelect;
export interface MoneyData {
  today: string;
  categories: MoneyCategory[];
  expenses: MoneyExpense[];
  changes: MoneyExpenseChange[];
  quickCategoryIds: number[];
}

const LOCALES: Record<Language, string> = { en: "en-GB", pl: "pl-PL" };
const toast = (key: "added" | "saved" | "deleted", type: "success" | "error" = "success") =>
  showToast({ type, message: (language) => translations[language].money[key] });

export const formatCents = (cents: number, language: Language) => formatMoney(cents / 100, language, { fractionDigits: 2 });

export function usePayerLabel() {
  const { t } = useLanguage();
  return (payer: string) => (payer === "joint" ? t.money.joint : payer);
}

interface ExpenseSheetProps {
  money: MoneyData;
  expense?: MoneyExpense;
  onClose: () => void;
}

export function ExpenseSheet({ money, expense, onClose }: ExpenseSheetProps) {
  const { t, language } = useLanguage();
  const payerLabel = usePayerLabel();
  const { categories } = money;
  const [amount, setAmount] = useState(() => expense
    ? new Intl.NumberFormat(LOCALES[language], { minimumFractionDigits: 2, useGrouping: false }).format(expense.amountCents / 100)
    : "");
  const [categoryId, setCategoryId] = useState(expense?.categoryId ?? money.quickCategoryIds[0]);
  const [hasFailed, setHasFailed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const choosable = categories.filter((category) => category.parentId && (!category.isHidden || category.id === expense?.categoryId));
  const groupId = categories.find((category) => category.id === categoryId)?.parentId;
  const groups = categories.filter((category) => !category.parentId && choosable.some((sub) => sub.parentId === category.id));
  const nameOf = (id: number) => categories.find((category) => category.id === id)?.name ?? "";

  const run = async (save: () => Promise<{ success: boolean }>, done: "added" | "saved" | "deleted") => {
    setIsSaving(true);
    setHasFailed(false);
    const result = await save().catch(() => ({ success: false }));
    setIsSaving(false);
    if (!result.success) return setHasFailed(true);
    toast(done);
    onClose();
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const amountInput = form.elements.namedItem("amount") as HTMLInputElement;
    const amountCents = parseAmountCents(amount);
    amountInput.setCustomValidity(amountCents ? "" : t.money.amountInvalid);
    if (!amountCents || !form.reportValidity()) return;
    const fields = new FormData(form);
    const values = { amountCents, categoryId, spentOn: String(fields.get("spentOn")), note: String(fields.get("note")), paidBy: String(fields.get("paidBy")) };
    void (expense
      ? run(() => editExpenseAction({ id: expense.id, ...values }), "saved")
      : run(() => addExpenseAction(values), "added"));
  };

  const remove = () => {
    if (expense && window.confirm(t.money.deleteConfirm)) void run(() => deleteExpenseAction({ id: expense.id }), "deleted");
  };

  return (
    <dialog
      ref={(dialog) => { if (dialog && !dialog.open) dialog.showModal(); }}
      aria-labelledby="expense-sheet-title"
      className="expense-sheet"
      onClose={onClose}
    >
      <form className="expense-form" onSubmit={submit}>
        <div className="shell-menu-head">
          <h2 id="expense-sheet-title">{expense ? t.money.editTitle : t.money.addTitle}</h2>
          <button type="button" className="icon-button" aria-label={t.shell.close} onClick={onClose}><CasitaIcon name="close" /></button>
        </div>
        <label className="field amount-field">
          {t.money.amount}
          <span className="amount-input">
            <input name="amount" inputMode="decimal" placeholder={language === "pl" ? "0,00" : "0.00"} autoComplete="off" required autoFocus value={amount}
              onChange={(event) => { setAmount(event.target.value); event.target.setCustomValidity(""); }} />
            <span aria-hidden="true">€</span>
          </span>
        </label>
        <div className="row-wrap" role="group" aria-label={t.money.quickCategories}>
          {money.quickCategoryIds.map((id) => (
            <button key={id} type="button" className="chip" aria-pressed={id === categoryId} onClick={() => setCategoryId(id)}>{nameOf(id)}</button>
          ))}
        </div>
        <fieldset>
          <legend>{t.money.category}</legend>
          <div className="form-pair">
            <label className="field">
              {t.money.group}
              <select value={groupId ?? ""} onChange={(event) => setCategoryId(choosable.find((sub) => sub.parentId === Number(event.target.value))!.id)}>
                {groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
              </select>
            </label>
            <label className="field">
              {t.money.subcategory}
              <select value={categoryId} onChange={(event) => setCategoryId(Number(event.target.value))}>
                {choosable.filter((sub) => sub.parentId === groupId).map((sub) => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
              </select>
            </label>
          </div>
        </fieldset>
        <div className="form-pair">
          <label className="field">{t.money.date}<input type="date" name="spentOn" required defaultValue={expense?.spentOn ?? money.today} /></label>
          <label className="field">{t.money.note}<textarea name="note" rows={1} maxLength={NOTE_MAX_LENGTH} defaultValue={expense?.note ?? ""} /></label>
        </div>
        <fieldset>
          <legend>{t.money.paidBy}</legend>
          <div className="row-wrap">
            {PAYERS.map((payer) => (
              <label key={payer} className="choice">
                <input type="radio" name="paidBy" value={payer} defaultChecked={payer === (expense?.paidBy ?? "joint")} />
                <span>{payerLabel(payer)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {hasFailed && <p role="alert" className="text-bad">{t.money.saveFailed}</p>}
        <button type="submit" className="button-primary" disabled={isSaving}>{expense ? t.money.saveChanges : t.money.save}</button>
        {expense && <button type="button" className="button-quiet" disabled={isSaving} onClick={remove}>{t.money.delete}</button>}
        {expense && <ExpenseHistory changes={money.changes.filter((change) => change.expenseId === expense.id)} nameOf={nameOf} language={language} />}
      </form>
    </dialog>
  );
}

const FIELD_LABEL_KEYS = {
  amountCents: "fieldAmountCents", categoryId: "fieldCategoryId", spentOn: "fieldSpentOn", note: "fieldNote", paidBy: "fieldPaidBy",
} as const satisfies Record<ExpenseField, string>;

function ExpenseHistory({ changes, nameOf, language }: { changes: MoneyExpenseChange[]; nameOf: (id: number) => string; language: Language }) {
  const { t } = useLanguage();
  const payerLabel = usePayerLabel();
  if (!changes.length) return null;
  const when = new Intl.DateTimeFormat(LOCALES[language], { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
  const shortDate = new Intl.DateTimeFormat(LOCALES[language], { day: "2-digit", month: "2-digit", timeZone: "UTC" });
  const show = (field: ExpenseField, value: unknown): string => {
    if (value === null || value === undefined || value === "") return t.money.emptyNote;
    if (field === "amountCents") return formatCents(Number(value), language);
    if (field === "categoryId") return nameOf(Number(value));
    if (field === "spentOn") return shortDate.format(new Date(`${value}T00:00:00Z`));
    if (field === "paidBy") return payerLabel(String(value));
    return String(value);
  };
  const describe = (change: MoneyExpenseChange) => {
    if (change.action !== "edit") return t.money[`history${change.action === "add" ? "Add" : change.action === "delete" ? "Delete" : "Restore"}${change.changedBy}`];
    const before = JSON.parse(change.oldValues ?? "{}");
    const after = JSON.parse(change.newValues ?? "{}");
    return EXPENSE_FIELDS.filter((field) => field in after)
      .map((field) => `${t.money[FIELD_LABEL_KEYS[field]]} ${show(field, before[field])} → ${show(field, after[field])}`).join("; ");
  };

  return (
    <section className="expense-history">
      <h3>{t.money.history}</h3>
      <ul>
        {changes.map((change) => <li key={change.id}>{`${change.changedBy}, ${when.format(new Date(change.changedAt))}: ${describe(change)}`}</li>)}
      </ul>
    </section>
  );
}
