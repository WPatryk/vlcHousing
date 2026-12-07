"use client";

import React, { useState } from "react";
import { addContributionPaymentAction, deleteContributionPaymentAction, editContributionPaymentAction, restoreContributionPaymentAction } from "@/app/money_actions";
import type { moneyContributionPaymentChanges, moneyContributionPayments } from "@/db/schema";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatAmountInput, formatMonthName, formatShortDate } from "@/lib/i18n/trip_format";
import { CONTRIBUTION_PAYMENT_FIELDS, contributionPaid } from "@/lib/money/contribution_payments";
import { CENTS_PER_EURO, EXPENSE_CHANGED, formatCents, NOTE_MAX_LENGTH, parseAmountCents } from "@/lib/money/expense_rules";
import { PERSONS, type Person } from "@/lib/money/income";
import { firstIncomeMonth, lastIncomeMonth } from "@/lib/money/month_budget";
import { CasitaIcon } from "../casita/CasitaIcon";
import { EditSheet } from "../casita/EditSheet";
import { amountValidity, onAmountChange } from "./amount_field";
import { ACTION_KEY, ChangeHistory, NO_ANSWER, noAnswer, useSheetSave } from "./ExpenseSheet";
import type { IncomeData } from "./IncomeView";
import { Entry, runWithToast } from "./SettleUpView";

type Payment = typeof moneyContributionPayments.$inferSelect;
export interface PaymentsData { partner: Person; rows: Payment[]; changes: (typeof moneyContributionPaymentChanges.$inferSelect)[] }

const FIELD_LABEL_KEYS = { paidOn: "fieldSpentOn", forMonth: "fieldForMonth", person: "fieldJointPerson", amountCents: "fieldAmountCents", note: "fieldNote" } as const;

function PaymentForm({ income, paid }: { income: IncomeData; paid: ReturnType<typeof contributionPaid> }) {
  const { t, language } = useLanguage();
  const today = income.balance.today;
  const [person, setPerson] = useState<Person>(income.payments.partner);
  const [amountText, setAmountText] = useState("");
  const [clientRequestId, setClientRequestId] = useState(() => crypto.randomUUID());
  const [isSaving, setIsSaving] = useState(false);
  const [forMonth, setForMonth] = useState(income.month);
  const [isRestFilled, setIsRestFilled] = useState(false);
  const rest = forMonth === income.month ? paid[person].leftCents ?? 0 : 0;
  const amount = isRestFilled ? (rest > 0 ? formatAmountInput(rest / CENTS_PER_EURO, language) : "") : amountText;
  const clearRestIfNeeded = () => {
    if (!isRestFilled) return;
    setAmountText("");
    setIsRestFilled(false);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const amountInput = form.elements.namedItem("amount") as HTMLInputElement;
    const amountCents = parseAmountCents(amount);
    amountInput.setCustomValidity(amountValidity(amountCents, t.money, (cents) => formatCents(cents, language)));
    if (!form.reportValidity() || !amountCents) return;
    const fields = new FormData(form);
    setIsSaving(true);
    const isSaved = await runWithToast(() => addContributionPaymentAction({
      paidOn: String(fields.get("paidOn")), forMonth: String(fields.get("forMonth")), person, amountCents, note: String(fields.get("note")), clientRequestId,
    }).catch(noAnswer), "paymentAdded");
    setIsSaving(false);
    if (!isSaved) return;
    setAmountText("");
    setIsRestFilled(false);
    setForMonth(income.month);
    form.reset();
    setClientRequestId(crypto.randomUUID());
  };

  return (
    <form className="income-form" aria-labelledby="add-payment" onSubmit={(event) => void submit(event)}>
      <h3 id="add-payment">{t.money.addPayment}</h3>
      <fieldset>
        <legend>{t.money.paymentWho}</legend>
        <div className="row-wrap">
          {PERSONS.map((option) => (
            <label key={option} className="choice">
              <input type="radio" name="person" value={option} checked={person === option} onChange={() => { setPerson(option); clearRestIfNeeded(); }} />
              <span>{option}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {rest > 0 && (
        <button type="button" className="button-quiet" onClick={(event) => {
          (event.currentTarget.form?.elements.namedItem("amount") as HTMLInputElement).setCustomValidity("");
          setIsRestFilled(true);
        }}>{t.money.payRest}</button>
      )}
      <div className="form-pair">
        <label className="field">{t.money.amount} (€)
          <input name="amount" inputMode="decimal" autoComplete="off" required value={amount} onChange={onAmountChange((text) => { setAmountText(text); setIsRestFilled(false); })} />
        </label>
        <label className="field">{t.money.date}<input type="date" name="paidOn" required max={today} defaultValue={today} /></label>
        <label className="field">{t.money.paymentForMonth}
          <input type="month" name="forMonth" required pattern="\d{4}-\d{2}" min={firstIncomeMonth(today)} max={lastIncomeMonth(today)} value={forMonth} onChange={(event) => { setForMonth(event.target.value); clearRestIfNeeded(); }} />
        </label>
        <label className="field">{t.money.note}<input name="note" autoComplete="off" maxLength={NOTE_MAX_LENGTH} /></label>
      </div>
      <button type="submit" className="button-quiet" disabled={isSaving}>{t.money.savePayment}</button>
    </form>
  );
}

/** Edits one payment; `changes` are the month's payment changes, filtered to this row here. */
function PaymentSheet({ row, changes, today, onClose }: { row: Payment; changes: PaymentsData["changes"]; today: string; onClose: () => void }) {
  const { t, language } = useLanguage();
  const [amountText, setAmountText] = useState(() => formatAmountInput(row.amountCents / CENTS_PER_EURO, language));
  const { failure, isSaving, run } = useSheetSave(onClose);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const amountInput = form.elements.namedItem("amount") as HTMLInputElement;
    const amountCents = parseAmountCents(amountText);
    amountInput.setCustomValidity(amountValidity(amountCents, t.money, (cents) => formatCents(cents, language)));
    if (!form.reportValidity() || !amountCents) return;
    const fields = new FormData(form);
    void run(() => editContributionPaymentAction({
      id: row.id, updatedAt: row.updatedAt, paidOn: String(fields.get("paidOn")), forMonth: String(fields.get("forMonth")), person: String(fields.get("person")),
      amountCents, note: String(fields.get("note")),
    }), "saved");
  };

  const show = (field: keyof typeof FIELD_LABEL_KEYS, value: unknown) => {
    if (field === "amountCents") return formatCents(Number(value), language);
    if (field === "paidOn") return formatShortDate(String(value), language);
    if (field === "forMonth") return formatMonthName(String(value), language);
    return String(value);
  };

  return (
    <EditSheet labelledBy="payment-sheet-title" onClose={onClose}>
      <form className="expense-form" onSubmit={submit} aria-busy={isSaving}>
        <div className="shell-menu-head">
          <h2 id="payment-sheet-title">{t.money.editPayment}</h2>
          <button type="button" className="icon-button" aria-label={t.shell.close} onClick={onClose}><CasitaIcon name="close" /></button>
        </div>
        <fieldset>
          <legend>{t.money.paymentWho}</legend>
          <div className="row-wrap">
            {PERSONS.map((person) => (
              <label key={person} className="choice">
                <input type="radio" name="person" value={person} defaultChecked={person === row.person} />
                <span>{person}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="field amount-field">{t.money.amount}
          <span className="amount-input">
            <input name="amount" inputMode="decimal" autoComplete="off" required value={amountText} onChange={onAmountChange(setAmountText)} />
            <span aria-hidden="true">€</span>
          </span>
        </label>
        <div className="form-pair">
          <label className="field">{t.money.date}<input type="date" name="paidOn" required max={today} defaultValue={row.paidOn} /></label>
          <label className="field">{t.money.paymentForMonth}
            <input type="month" name="forMonth" required pattern="\d{4}-\d{2}" min={firstIncomeMonth(today)} max={lastIncomeMonth(today)} defaultValue={row.forMonth} />
          </label>
          <label className="field">{t.money.note}<input name="note" autoComplete="off" maxLength={NOTE_MAX_LENGTH} defaultValue={row.note ?? ""} /></label>
        </div>
        {failure !== undefined && <p role="alert" className="text-bad">{t.money[failure === EXPENSE_CHANGED ? "settleChanged" : failure === NO_ANSWER ? "noAnswer" : "saveFailed"]}</p>}
        <button type="submit" className="button-primary" disabled={isSaving}>{t.money.saveChanges}</button>
        <button type="button" className="button-quiet" disabled={isSaving} onClick={() => void run(() => deleteContributionPaymentAction({ id: row.id }), "paymentDeleted")}>{t.money.deleteJoint}</button>
        <ChangeHistory changes={changes.filter((change) => change.rowId === row.id)} fields={CONTRIBUTION_PAYMENT_FIELDS}
          fieldLabel={(field) => t.money[FIELD_LABEL_KEYS[field]]} show={show}
          actionText={(change) => t.money[`paymentHistory${ACTION_KEY[change.action as keyof typeof ACTION_KEY]}${change.changedBy}`]} />
      </form>
    </EditSheet>
  );
}

/** Payments into the joint account for the month on screen: what each person paid against their target (when there is one), the list, the deleted ones, the add form and the edit sheet. */
export function ContributionPayments({ income, targetCents }: { income: IncomeData; targetCents?: Record<Person, number> }) {
  const { t, language } = useLanguage();
  const [editing, setEditing] = useState<Payment>();
  const [isRestoring, setIsRestoring] = useState(false);
  const paid = contributionPaid({ forMonth: income.month, payments: income.payments.rows, targetCents });
  const rows = income.payments.rows.filter((row) => !row.isDeleted);
  const deleted = income.payments.rows.filter((row) => row.isDeleted);
  const name = (row: Payment) => row.note || t.money.payment;
  const meta = (row: Payment) => `${formatShortDate(row.paidOn, language)} · ${row.person}`;
  const restore = async (row: Payment) => {
    setIsRestoring(true);
    await runWithToast(() => restoreContributionPaymentAction({ id: row.id }), "paymentRestored");
    setIsRestoring(false);
  };
  const eur = (cents: number) => formatCents(cents, language);
  const status = (person: Person) => {
    const { paidCents, leftCents } = paid[person];
    const values = { name: person, paid: eur(paidCents), difference: eur(Math.abs(leftCents ?? 0)) };
    if (leftCents === undefined) return fillTemplate(t.money.paidByPerson, values);
    return fillTemplate(t.money[leftCents === 0 ? "paidDone" : leftCents > 0 ? "paidLeft" : "paidOver"], values);
  };

  return (
    <>
      <ul className="income-averages">{PERSONS.map((person) => <li key={person}>{status(person)}</li>)}</ul>
      <h3 id="month-payments">{t.money.monthPayments}</h3>
      {rows.length > 0 ? (
        <ul className="settle-entries" aria-labelledby="month-payments">
          {rows.map((row) => <Entry key={row.id} name={name(row)} meta={meta(row)} effect={eur(row.amountCents)} onEdit={() => setEditing(row)} />)}
        </ul>
      ) : <p className="meter-note">{t.money.noPayments}</p>}
      {deleted.length > 0 && (
        <details>
          <summary>{fillTemplate(t.money.deletedThisMonth, { count: deleted.length })}</summary>
          <ul>
            {deleted.map((row) => (
              <Entry key={row.id} name={name(row)} meta={meta(row)} effect={eur(row.amountCents)}>
                <button type="button" className="button-quiet" aria-label={fillTemplate(t.money.restoreLabel, { name: name(row) })} disabled={isRestoring}
                  onClick={() => void restore(row)}>{t.money.restore}</button>
              </Entry>
            ))}
          </ul>
        </details>
      )}
      <PaymentForm income={income} paid={paid} />
      {editing && <PaymentSheet key={editing.id} row={editing} changes={income.payments.changes} today={income.balance.today} onClose={() => setEditing(undefined)} />}
    </>
  );
}
