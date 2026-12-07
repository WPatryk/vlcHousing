"use client";

import React, { useState } from "react";
import { addContributionPaymentAction } from "@/app/money_actions";
import type { moneyContributionPayments } from "@/db/schema";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatAmountInput, formatShortDate } from "@/lib/i18n/trip_format";
import { contributionPaid } from "@/lib/money/contribution_payments";
import { CENTS_PER_EURO, formatCents, NOTE_MAX_LENGTH, parseAmountCents } from "@/lib/money/expense_rules";
import { PERSONS, type Person } from "@/lib/money/income";
import { addMonths, firstIncomeMonth } from "@/lib/money/month_budget";
import { amountValidity, onAmountChange } from "./amount_field";
import { noAnswer } from "./ExpenseSheet";
import type { IncomeData } from "./IncomeView";
import { Entry, runWithToast } from "./SettleUpView";

export interface PaymentsData { partner: Person; rows: (typeof moneyContributionPayments.$inferSelect)[] }

function PaymentForm({ income, paid }: { income: IncomeData; paid: ReturnType<typeof contributionPaid> }) {
  const { t, language } = useLanguage();
  const today = income.balance.today;
  const [person, setPerson] = useState<Person>(income.payments.partner);
  const [amountText, setAmountText] = useState("");
  const [clientRequestId, setClientRequestId] = useState(() => crypto.randomUUID());
  const [isSaving, setIsSaving] = useState(false);
  const rest = paid[person].leftCents ?? 0;

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const amountInput = form.elements.namedItem("amount") as HTMLInputElement;
    const amountCents = parseAmountCents(amountText);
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
              <input type="radio" name="person" value={option} checked={person === option} onChange={() => setPerson(option)} />
              <span>{option}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {rest > 0 && (
        <button type="button" className="button-quiet" onClick={(event) => {
          (event.currentTarget.form?.elements.namedItem("amount") as HTMLInputElement).setCustomValidity("");
          setAmountText(formatAmountInput(rest / CENTS_PER_EURO, language));
        }}>{t.money.payRest}</button>
      )}
      <div className="form-pair">
        <label className="field">{t.money.amount} (€)
          <input name="amount" inputMode="decimal" autoComplete="off" required value={amountText} onChange={onAmountChange(setAmountText)} />
        </label>
        <label className="field">{t.money.date}<input type="date" name="paidOn" required max={today} defaultValue={today} /></label>
        <label className="field">{t.money.paymentForMonth}
          <input type="month" name="forMonth" required pattern="\d{4}-\d{2}" min={firstIncomeMonth(today)} max={addMonths(today.slice(0, 7), 1)} defaultValue={income.month} />
        </label>
        <label className="field">{t.money.note}<input name="note" autoComplete="off" maxLength={NOTE_MAX_LENGTH} /></label>
      </div>
      <button type="submit" className="button-quiet" disabled={isSaving}>{t.money.savePayment}</button>
    </form>
  );
}

/** Payments into the joint account for the month on screen: what each person paid against their target (when there is one), the list and the add form. */
export function ContributionPayments({ income, targetCents }: { income: IncomeData; targetCents?: Record<Person, number> }) {
  const { t, language } = useLanguage();
  const paid = contributionPaid({ forMonth: income.month, payments: income.payments.rows, targetCents });
  const rows = income.payments.rows.filter((row) => !row.isDeleted);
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
          {rows.map((row) => <Entry key={row.id} name={row.note || t.money.payment} meta={`${formatShortDate(row.paidOn, language)} · ${row.person}`} effect={eur(row.amountCents)} />)}
        </ul>
      ) : <p className="meter-note">{t.money.noPayments}</p>}
      <PaymentForm income={income} paid={paid} />
    </>
  );
}
