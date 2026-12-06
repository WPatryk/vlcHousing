"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { moneyBills, moneyCategories, moneyExpenseChanges, moneyExpenses } from "@/db/schema";
import { addExpenseAction, deleteExpenseAction, editExpenseAction } from "@/app/money_actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { formatAmountInput, formatShortDate, formatShortDateTime } from "@/lib/i18n/trip_format";
import { translations } from "@/lib/i18n/translations";
import {
  CENTS_PER_EURO, EXPENSE_ALREADY_SAVED, EXPENSE_CHANGED, EXPENSE_FIELDS, formatCents, IMPORTED_MONTH, madridDate, NOTE_MAX_LENGTH, parseAmountCents, PAYERS, type ExpenseField,
} from "@/lib/money/expense_rules";
import { lastDayOfNextMonth } from "@/lib/money/month_budget";
import { RECEIPT_NOTHING_TO_SAVE } from "@/lib/money/receipt";
import { showToast } from "@/lib/ui/toast_store";
import { CasitaIcon } from "../casita/CasitaIcon";
import { EditSheet } from "../casita/EditSheet";
import { amountValidity, onAmountChange } from "./amount_field";
import { ReceiptReview, ReceiptScanButton, type ReceiptScan } from "./ReceiptScan";

export type MoneyCategory = typeof moneyCategories.$inferSelect;
export type MoneyExpense = typeof moneyExpenses.$inferSelect;
export type MoneyExpenseChange = typeof moneyExpenseChanges.$inferSelect;
export type MoneyBill = typeof moneyBills.$inferSelect;
export interface ExpenseDraft { categoryId?: number; note: string; amountCents?: number; clientRequestId?: string }
export interface BillReminder { billId: number; dueOn: string; name: string; categoryId: number; paidBy: MoneyBill["paidBy"] }
export interface MoneyData {
  today: string;
  month: string;
  previous?: string;
  next?: string;
  plan: { categoryId: number; amountCents: number }[];
  categories: MoneyCategory[];
  expenses: MoneyExpense[];
  changes: MoneyExpenseChange[];
  quickCategoryIds: number[];
  history?: { categoryId: number; amountCents: number }[];
  bills: MoneyBill[];
  billReminders: BillReminder[];
  plannedThingsCents: number;
  /** Whether the server has a Gemini key, so "Zeskanuj paragon" can work. */
  canScanReceipts?: boolean;
}

const THING_NOT_LINKED = "thing-not-linked";
/** The call threw or no answer came, so the save may have gone through; only forms whose retry cannot add twice catch with `noAnswer`. */
export const NO_ANSWER = "no-answer";
export const noAnswer = () => ({ success: false as const, error: NO_ANSWER });
export const FAILURE_KEYS = {
  [EXPENSE_CHANGED]: "expenseChanged", [IMPORTED_MONTH]: "importedMonth", [EXPENSE_ALREADY_SAVED]: "expenseAlreadySaved", [THING_NOT_LINKED]: "thingNotLinked", [NO_ANSWER]: "noAnswer",
  [RECEIPT_NOTHING_TO_SAVE]: "receiptNothingToSave",
} as const;

/** Saving from an edit sheet: a refusal or a lost answer stays in the sheet (a stale edit also reloads the data); a success shows a toast and closes it. */
export function useSheetSave(onClose: () => void) {
  const router = useRouter();
  const [failure, setFailure] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  const run = async (save: () => Promise<{ success: boolean; error?: string }>, done: keyof (typeof translations)["en"]["money"]) => {
    setIsSaving(true);
    setFailure(undefined);
    const result = await save().catch(noAnswer);
    setIsSaving(false);
    if (!result.success) {
      if (result.error === EXPENSE_CHANGED) router.refresh();
      return setFailure(result.error ?? "");
    }
    showToast({ type: "success", message: (language) => translations[language].money[done] });
    onClose();
  };
  return { failure, isSaving, run };
}

export function usePayerLabel() {
  const { t } = useLanguage();
  return (payer: string) => (payer === "joint" ? t.money.joint : payer);
}

interface ExpenseSheetProps {
  money: MoneyData;
  expense?: MoneyExpense;
  bill?: BillReminder;
  draft?: ExpenseDraft;
  onSaved?: (expenseId: number) => Promise<{ success: boolean }>;
  onClose: () => void;
}

/** Starting field values: the expense being edited, else the bill being entered, else a new joint expense today from the draft. */
function expenseDefaults(expense: MoneyExpense | undefined, bill: BillReminder | undefined, draft: ExpenseDraft | undefined, today: string) {
  if (expense) return { categoryId: expense.categoryId, spentOn: expense.spentOn, note: expense.note ?? "", paidBy: expense.paidBy };
  if (bill) return { categoryId: bill.categoryId, spentOn: bill.dueOn, note: bill.name, paidBy: bill.paidBy };
  return { categoryId: draft?.categoryId, spentOn: today, note: draft?.note ?? "", paidBy: "joint" };
}

/** Every typed field plus the category selects, which are unnamed and follow the chosen category. */
const formSnapshot = (form: HTMLFormElement) =>
  JSON.stringify([...new FormData(form), ...Array.from(form.querySelectorAll("select"), (select) => select.value)]);

export function ExpenseSheet({ money, expense, bill, draft, onSaved, onClose }: ExpenseSheetProps) {
  const { t, language } = useLanguage();
  const payerLabel = usePayerLabel();
  const { categories } = money;
  const [amount, setAmount] = useState(() => {
    const cents = expense?.amountCents ?? draft?.amountCents;
    return cents ? formatAmountInput(cents / CENTS_PER_EURO, language) : "";
  });
  const [today] = useState(() => madridDate(new Date().toISOString()));
  const defaults = expenseDefaults(expense, bill, draft, today);
  const [categoryId, setCategoryId] = useState(defaults.categoryId ?? (draft ? undefined : money.quickCategoryIds[0]));
  const [clientRequestId] = useState(() => draft?.clientRequestId ?? crypto.randomUUID());
  const { failure, isSaving, run } = useSheetSave(onClose);
  const [scan, setScan] = useState<ReceiptScan>();
  const formRef = useRef<HTMLFormElement | null>(null);
  const openedForm = useRef<string>(undefined);
  const isSavingNow = useRef(isSaving);
  useEffect(() => { isSavingNow.current = isSaving; }, [isSaving]);
  const rememberForm = (form: HTMLFormElement | null) => {
    formRef.current = form;
    if (form && openedForm.current === undefined) openedForm.current = formSnapshot(form);
  };
  // The scan can take a while: the form may be changed or already saving meanwhile, and the review replaces it.
  // Read the live form and save state: this callback was made before the scan started, so its state is old.
  const openScan = (scanned: ReceiptScan) => {
    if (isSavingNow.current) return;
    const isChanged = formRef.current !== null && formSnapshot(formRef.current) !== openedForm.current;
    if (isChanged && !window.confirm(t.shell.discardChanges)) return;
    setScan(scanned);
  };
  const choosable = categories.filter((category) => category.parentId && (!category.isHidden || category.id === defaults.categoryId));
  const nameOf = (id: number) => categories.find((category) => category.id === id)?.name ?? "";

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const amountInput = form.elements.namedItem("amount") as HTMLInputElement;
    const amountCents = parseAmountCents(amount);
    amountInput.setCustomValidity(amountValidity(amountCents, t.money, (cents) => formatCents(cents, language)));
    if (!form.reportValidity() || !amountCents || categoryId === undefined) return;
    const fields = new FormData(form);
    const values = { amountCents, categoryId, spentOn: String(fields.get("spentOn")), note: String(fields.get("note")), paidBy: String(fields.get("paidBy")) };
    void (expense
      ? run(() => editExpenseAction({ id: expense.id, updatedAt: expense.updatedAt, ...values }), "saved")
      : run(async () => {
        const result = await addExpenseAction({ ...values, clientRequestId, billId: bill?.billId, billDueOn: bill?.dueOn });
        if (!result.success || !onSaved) return result;
        const linked = await onSaved(result.data).catch(() => undefined);
        return linked?.success ? result : { success: false, error: THING_NOT_LINKED };
      }, "added"));
  };

  const remove = () => {
    if (expense && window.confirm(t.money.deleteConfirm)) void run(() => deleteExpenseAction({ id: expense.id }), "deleted");
  };

  if (scan) return <EditSheet labelledBy="receipt-review-title" onClose={onClose}><ReceiptReview money={money} scan={scan} onClose={onClose} /></EditSheet>;

  return (
    <EditSheet labelledBy="expense-sheet-title" onClose={onClose}>
      <form ref={rememberForm} className="expense-form" onSubmit={submit}>
        <div className="shell-menu-head">
          <h2 id="expense-sheet-title">{expense ? t.money.editTitle : t.money.addTitle}</h2>
          <button type="button" className="icon-button" aria-label={t.shell.close} onClick={onClose}><CasitaIcon name="close" /></button>
        </div>
        {money.canScanReceipts && !expense && !bill && !draft && <ReceiptScanButton onScanned={openScan} />}
        <label className="field amount-field">
          {t.money.amount}
          <span className="amount-input">
            <input name="amount" inputMode="decimal" placeholder={language === "pl" ? "0,00" : "0.00"} autoComplete="off" required autoFocus value={amount}
              onChange={onAmountChange(setAmount)} />
            <span aria-hidden="true">€</span>
          </span>
        </label>
        <div className="row-wrap" role="group" aria-label={t.money.quickCategories}>
          {money.quickCategoryIds.map((id) => (
            <button key={id} type="button" className="chip" aria-pressed={id === categoryId} onClick={() => setCategoryId(id)}>{nameOf(id)}</button>
          ))}
        </div>
        <CategoryPicker categories={categories} choosable={choosable} categoryId={categoryId} onChange={setCategoryId} />
        <div className="form-pair">
          <label className="field">{t.money.date}<input type="date" name="spentOn" required max={lastDayOfNextMonth(today)} defaultValue={defaults.spentOn} /></label>
          <label className="field">{t.money.note}<textarea name="note" rows={1} maxLength={NOTE_MAX_LENGTH} defaultValue={defaults.note} /></label>
        </div>
        <fieldset>
          <legend>{t.money.paidBy}</legend>
          <div className="row-wrap">
            {PAYERS.map((payer) => (
              <label key={payer} className="choice">
                <input type="radio" name="paidBy" value={payer} defaultChecked={payer === defaults.paidBy} />
                <span>{payerLabel(payer)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {failure !== undefined && <p role="alert" className="text-bad">{t.money[FAILURE_KEYS[failure as keyof typeof FAILURE_KEYS] ?? "saveFailed"]}</p>}
        <button type="submit" className="button-primary" disabled={isSaving}>{expense ? t.money.saveChanges : t.money.save}</button>
        {expense && (
          <>
            <button type="button" className="button-quiet" disabled={isSaving} onClick={remove}>{t.money.delete}</button>
            <ExpenseHistory changes={money.changes.filter((change) => change.expenseId === expense.id)} nameOf={nameOf} />
          </>
        )}
      </form>
    </EditSheet>
  );
}

export function CategoryPicker({ categories, choosable, categoryId, onChange }: {
  categories: MoneyCategory[]; choosable: MoneyCategory[]; categoryId: number | undefined; onChange: (categoryId: number) => void;
}) {
  const { t } = useLanguage();
  const groupId = categories.find((category) => category.id === categoryId)?.parentId;
  const groups = categories.filter((category) => !category.parentId && choosable.some((sub) => sub.parentId === category.id));
  return (
    <fieldset>
      <legend>{t.money.category}</legend>
      <div className="form-pair category-pair">
        <label className="field">
          {t.money.group}
          <select value={groupId ?? ""} onChange={(event) => onChange(choosable.find((sub) => sub.parentId === Number(event.target.value))!.id)}>
            {categoryId === undefined && <option value="" disabled>{t.money.choose}</option>}
            {groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
          </select>
        </label>
        <label className="field">
          {t.money.subcategory}
          <select required value={categoryId ?? ""} onChange={(event) => onChange(Number(event.target.value))}>
            {categoryId === undefined && <option value="">{t.money.choose}</option>}
            {choosable.filter((sub) => sub.parentId === groupId).map((sub) => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
          </select>
        </label>
      </div>
    </fieldset>
  );
}

const FIELD_LABEL_KEYS = {
  amountCents: "fieldAmountCents", categoryId: "fieldCategoryId", spentOn: "fieldSpentOn", note: "fieldNote", paidBy: "fieldPaidBy",
} as const satisfies Record<ExpenseField, string>;

export const ACTION_KEY = { add: "Add", delete: "Delete", restore: "Restore" } as const;

function ExpenseHistory({ changes, nameOf }: { changes: MoneyExpenseChange[]; nameOf: (id: number) => string }) {
  const { t, language } = useLanguage();
  const payerLabel = usePayerLabel();
  const show = (field: ExpenseField, value: unknown) => {
    if (field === "amountCents") return formatCents(Number(value), language);
    if (field === "categoryId") return nameOf(Number(value));
    if (field === "spentOn") return formatShortDate(String(value), language);
    if (field === "paidBy") return payerLabel(String(value));
    return String(value);
  };
  return <ChangeHistory changes={changes} fields={EXPENSE_FIELDS} fieldLabel={(field) => t.money[FIELD_LABEL_KEYS[field]]} show={show}
    actionText={(change) => JSON.parse(change.newValues ?? "{}").isAutomatic ? t.money.historyAddAutomatic
      : t.money[`history${ACTION_KEY[change.action as keyof typeof ACTION_KEY]}${change.changedBy}`]} />;
}

type Change = Pick<MoneyExpenseChange, "id" | "changedBy" | "changedAt" | "action" | "oldValues" | "newValues">;

export function ChangeHistory<Field extends string>({ changes, fields, fieldLabel, show, actionText }: {
  changes: Change[];
  fields: readonly Field[];
  fieldLabel: (field: Field) => string;
  show: (field: Field, value: unknown, values: Partial<Record<Field, unknown>>) => string;
  actionText: (change: Change) => string;
}) {
  const { t, language } = useLanguage();
  if (!changes.length) return null;
  const describe = (change: Change) => {
    if (change.action !== "edit") return actionText(change);
    const before = JSON.parse(change.oldValues ?? "{}");
    const after = JSON.parse(change.newValues ?? "{}");
    const text = (field: Field, values: Partial<Record<Field, unknown>>) =>
      values[field] === null || values[field] === undefined || values[field] === "" ? t.money.emptyNote : show(field, values[field], values);
    return fields.filter((field) => field in after).map((field) => `${fieldLabel(field)} ${text(field, before)} → ${text(field, after)}`).join("; ");
  };

  return (
    <section className="expense-history">
      <h3>{t.money.history}</h3>
      <ul>
        {changes.map((change) => <li key={change.id}>{`${change.changedBy}, ${formatShortDateTime(change.changedAt, language)}: ${describe(change)}`}</li>)}
      </ul>
    </section>
  );
}
