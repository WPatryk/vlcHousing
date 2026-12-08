"use client";

import React, { useState } from "react";
import { addContributionPaymentAction, deleteContributionPaymentAction, editContributionPaymentAction, restoreContributionPaymentAction } from "@/app/money_actions";
import type { moneyContributionPaymentChanges, moneyContributionPayments } from "@/db/schema";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import type { Language, Translations } from "@/lib/i18n/translations";
import { fillTemplate, formatAmountInput, formatMonthName, formatShortDate } from "@/lib/i18n/trip_format";
import { CONTRIBUTION_PAYMENT_FIELDS, contributionPaid, rentForwarded } from "@/lib/money/contribution_payments";
import { warsawNetRentCents } from "@/lib/money/contributions";
import { CENTS_PER_EURO, EXPENSE_CHANGED, formatCents, formatPln, NOTE_MAX_LENGTH, parseAmountCents, rateText } from "@/lib/money/expense_rules";
import { CENTS_PER_PLN, PERSONS, type Person } from "@/lib/money/income";
import { firstIncomeMonth, lastIncomeMonth } from "@/lib/money/month_budget";
import { CasitaIcon } from "../casita/CasitaIcon";
import { EditSheet } from "../casita/EditSheet";
import { amountValidity, exchangeRateInput, onAmountChange } from "./amount_field";
import { ACTION_KEY, ChangeHistory, NO_ANSWER, noAnswer, useSheetSave } from "./ExpenseSheet";
import type { IncomeData } from "./IncomeView";
import { Entry, runWithToast } from "./SettleUpView";

type Payment = typeof moneyContributionPayments.$inferSelect;
export interface PaymentsData { partner: Person; rows: Payment[]; changes: (typeof moneyContributionPaymentChanges.$inferSelect)[] }

const RENT = "warsawRent";
type Payer = Person | typeof RENT;
const PAYERS: readonly Payer[] = [...PERSONS, RENT];
const payerOf = (row: Payment): Payer => (row.kind === RENT ? RENT : row.person);

const FIELD_LABEL_KEYS = {
  paidOn: "fieldSpentOn", forMonth: "fieldForMonth", kind: "fieldPaymentKind", person: "fieldJointPerson", amountPlnCents: "fieldAmountPln", exchangeRate: "fieldExchangeRate",
  amountCents: "fieldAmountCents", note: "fieldNote",
} as const;

/** The action's amount fields: € for a person; zł and the rate for forwarded rent (the server works out the € and sets Patryk). Sets the rate field's refusal. */
function paymentAmount(payer: Payer, typedCents: number, form: HTMLFormElement, invalidRate: string) {
  if (payer !== RENT) return { kind: "contribution", person: payer, amountCents: typedCents };
  return { kind: RENT, person: "Patryk", amountPlnCents: typedCents, exchangeRate: exchangeRateInput(form.elements.namedItem("rate") as HTMLInputElement, invalidRate) };
}

/** The amount fields of a payment form once the form passes its checks; undefined after the browser shows the refusals. */
function checkedPaymentAmount(form: HTMLFormElement, payer: Payer, amountText: string, { money, language }: { money: Translations["money"]; language: Language }) {
  const amountCents = parseAmountCents(amountText);
  const format = payer === RENT ? formatPln : formatCents;
  (form.elements.namedItem("amount") as HTMLInputElement).setCustomValidity(amountValidity(amountCents, money, (cents) => format(cents, language)));
  const fields = paymentAmount(payer, amountCents ?? 0, form, money.exchangeRateInvalid);
  return form.reportValidity() && amountCents ? fields : undefined;
}

/** What "Wpłać resztę" / "Przekaż resztę" fills for the chosen payer: only for the month on screen, 0 when nothing is left. */
function restCents({ payer, paid, rentLeftPlnCents, isMonthOnScreen }: { payer: Payer; paid: ReturnType<typeof contributionPaid>; rentLeftPlnCents?: number; isMonthOnScreen: boolean }) {
  if (!isMonthOnScreen) return 0;
  return (payer === RENT ? rentLeftPlnCents : paid[payer].leftCents) ?? 0;
}

/** Patryk, Marlena or Najem Warszawa; `isCurrencyChanged` says the amount switched between € and zł. */
function PayerChoice({ payer, onChange }: { payer: Payer; onChange: (next: Payer, change: { isCurrencyChanged: boolean }) => void }) {
  const { t } = useLanguage();
  return (
    <fieldset>
      <legend>{t.money.paymentWho}</legend>
      <div className="row-wrap">
        {PAYERS.map((option) => (
          <label key={option} className="choice">
            <input type="radio" name="person" value={option} checked={payer === option}
              onChange={(event) => {
                const isCurrencyChanged = (option === RENT) !== (payer === RENT);
                if (isCurrencyChanged) (event.currentTarget.form?.elements.namedItem("amount") as HTMLInputElement | null)?.setCustomValidity("");
                onChange(option, { isCurrencyChanged });
              }} />
            <span>{option === RENT ? t.money.paymentWarsawRent : option}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** The Kurs field shown for forwarded rent: the given rate, or empty with a hint when NBP gave none. */
function RateField({ rate }: { rate?: number }) {
  const { t, language } = useLanguage();
  return (
    <label className="field">{t.money.exchangeRate}
      <input name="rate" required inputMode="decimal" autoComplete="off" onChange={(event) => event.target.setCustomValidity("")} defaultValue={rate === undefined ? "" : rateText(rate, language)}
        placeholder={rate === undefined ? t.money.nbpUnavailable : undefined} />
    </label>
  );
}

function PaymentForm({ income, paid, rentLeftPlnCents }: { income: IncomeData; paid: ReturnType<typeof contributionPaid>; rentLeftPlnCents?: number }) {
  const { t, language } = useLanguage();
  const today = income.balance.today;
  const [payer, setPayer] = useState<Payer>(income.payments.partner);
  const [amountText, setAmountText] = useState("");
  const [clientRequestId, setClientRequestId] = useState(() => crypto.randomUUID());
  const [isSaving, setIsSaving] = useState(false);
  const [forMonth, setForMonth] = useState(income.month);
  const [isRestFilled, setIsRestFilled] = useState(false);
  const isRent = payer === RENT;
  const rest = restCents({ payer, paid, rentLeftPlnCents, isMonthOnScreen: forMonth === income.month });
  const amount = isRestFilled ? (rest > 0 ? formatAmountInput(rest / (isRent ? CENTS_PER_PLN : CENTS_PER_EURO), language) : "") : amountText;
  const clearRestIfNeeded = () => {
    if (!isRestFilled) return;
    setAmountText("");
    setIsRestFilled(false);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const amountFields = checkedPaymentAmount(form, payer, amount, { money: t.money, language });
    if (!amountFields) return;
    const fields = new FormData(form);
    setIsSaving(true);
    const isSaved = await runWithToast(() => addContributionPaymentAction({
      paidOn: String(fields.get("paidOn")), forMonth: String(fields.get("forMonth")), ...amountFields, note: String(fields.get("note")), clientRequestId,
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
      <PayerChoice payer={payer} onChange={(next, { isCurrencyChanged }) => {
        if (isCurrencyChanged) setAmountText("");
        setPayer(next);
        clearRestIfNeeded();
      }} />
      {rest > 0 && (
        <button type="button" className="button-quiet" onClick={(event) => {
          (event.currentTarget.form?.elements.namedItem("amount") as HTMLInputElement).setCustomValidity("");
          setIsRestFilled(true);
        }}>{isRent ? t.money.forwardRest : t.money.payRest}</button>
      )}
      <div className="form-pair">
        <label className="field">{isRent ? t.money.amountPln : `${t.money.amount} (€)`}
          <input name="amount" inputMode="decimal" autoComplete="off" required value={amount} onChange={onAmountChange((text) => { setAmountText(text); setIsRestFilled(false); })} />
        </label>
        {isRent && <RateField rate={income.latestRate?.rate} />}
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
function PaymentSheet({ row, changes, today, latestRate, onClose }: { row: Payment; changes: PaymentsData["changes"]; today: string; latestRate?: number; onClose: () => void }) {
  const { t, language } = useLanguage();
  const [payer, setPayer] = useState(() => payerOf(row));
  const [amountText, setAmountText] = useState(() => formatAmountInput(row.amountPlnCents === null ? row.amountCents / CENTS_PER_EURO : row.amountPlnCents / CENTS_PER_PLN, language));
  const { failure, isSaving, run } = useSheetSave(onClose);
  const isRent = payer === RENT;

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const amountFields = checkedPaymentAmount(form, payer, amountText, { money: t.money, language });
    if (!amountFields) return;
    const fields = new FormData(form);
    void run(() => editContributionPaymentAction({
      id: row.id, updatedAt: row.updatedAt, paidOn: String(fields.get("paidOn")), forMonth: String(fields.get("forMonth")), ...amountFields, note: String(fields.get("note")),
    }), "saved");
  };

  const show = (field: keyof typeof FIELD_LABEL_KEYS, value: unknown) => {
    if (field === "amountCents") return formatCents(Number(value), language);
    if (field === "amountPlnCents") return formatPln(Number(value), language);
    if (field === "exchangeRate") return rateText(Number(value), language);
    if (field === "kind") return value === RENT ? t.money.paymentWarsawRent : t.money.payment;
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
        <PayerChoice payer={payer} onChange={(next, { isCurrencyChanged }) => {
          if (isCurrencyChanged) setAmountText("");
          setPayer(next);
        }} />
        <label className="field amount-field">{isRent ? t.money.amountPln : t.money.amount}
          <span className="amount-input">
            <input name="amount" inputMode="decimal" autoComplete="off" required value={amountText} onChange={onAmountChange(setAmountText)} />
            {!isRent && <span aria-hidden="true">€</span>}
          </span>
        </label>
        {isRent && <RateField rate={row.exchangeRate ?? latestRate} />}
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
  const meta = (row: Payment) => `${formatShortDate(row.paidOn, language)} · ${row.kind === RENT ? t.money.paymentWarsawRent : row.person}`;
  const effect = (row: Payment) => (row.amountPlnCents === null ? eur(row.amountCents) : `${formatPln(row.amountPlnCents, language)} (${eur(row.amountCents)})`);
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
  const expectedPlnCents = warsawNetRentCents(income.warsawRent, income.month);
  const { forwardedPlnCents, leftPlnCents } = rentForwarded({ forMonth: income.month, payments: income.payments.rows, expectedPlnCents });
  const rentStatus = () => {
    const pln = (cents: number) => formatPln(cents, language);
    const values = { forwarded: pln(forwardedPlnCents), expected: pln(expectedPlnCents), difference: pln(Math.abs(leftPlnCents ?? 0)) };
    if (leftPlnCents === undefined) return fillTemplate(t.money.rentForwarded, values);
    return fillTemplate(t.money[leftPlnCents === 0 ? "rentDone" : leftPlnCents > 0 ? "rentLeft" : "rentOver"], values);
  };

  return (
    <>
      <ul className="income-averages">
        {PERSONS.map((person) => <li key={person}>{status(person)}</li>)}
        {(forwardedPlnCents > 0 || expectedPlnCents > 0) && <li>{rentStatus()}</li>}
      </ul>
      <h3 id="month-payments">{t.money.monthPayments}</h3>
      {rows.length > 0 ? (
        <ul className="settle-entries" aria-labelledby="month-payments">
          {rows.map((row) => <Entry key={row.id} name={name(row)} meta={meta(row)} effect={effect(row)} onEdit={() => setEditing(row)} />)}
        </ul>
      ) : <p className="meter-note">{t.money.noPayments}</p>}
      {deleted.length > 0 && (
        <details>
          <summary>{fillTemplate(t.money.deletedThisMonth, { count: deleted.length })}</summary>
          <ul>
            {deleted.map((row) => (
              <Entry key={row.id} name={name(row)} meta={meta(row)} effect={effect(row)}>
                <button type="button" className="button-quiet" aria-label={fillTemplate(t.money.restoreLabel, { name: name(row) })} disabled={isRestoring}
                  onClick={() => void restore(row)}>{t.money.restore}</button>
              </Entry>
            ))}
          </ul>
        </details>
      )}
      <PaymentForm income={income} paid={paid} rentLeftPlnCents={leftPlnCents} />
      {editing && <PaymentSheet key={editing.id} row={editing} changes={income.payments.changes} today={income.balance.today} latestRate={income.latestRate?.rate} onClose={() => setEditing(undefined)} />}
    </>
  );
}
