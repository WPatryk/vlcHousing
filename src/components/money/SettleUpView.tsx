"use client";

import React, { useState } from "react";
import Link from "next/link";
import { addJointDebtAction, addPaybackAction, deleteJointDebtAction, deletePaybackAction, restoreJointDebtAction, restorePaybackAction } from "@/app/money_actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatAmountInput, formatMonthName, formatShortDate } from "@/lib/i18n/trip_format";
import { translations, type Language } from "@/lib/i18n/translations";
import { CENTS_PER_EURO, formatCents, formatPln, MAX_EXPENSE_CENTS, NOTE_MAX_LENGTH, isAmountDraft, nbpRateText, parseAmountCents } from "@/lib/money/expense_rules";
import { INCOME_CURRENCIES, MAX_PERCENT, PERSONS, type IncomeCurrency, type Person } from "@/lib/money/income";
import type { NbpRate } from "@/lib/money/nbp_rate";
import { expenseDebts, monthSplit, otherPerson, paybackDebts, settleBalance, settleTotal } from "@/lib/money/settle_up";
import { jointOwed, type JointDebtKind } from "@/lib/money/joint_debts";
import { showToast } from "@/lib/ui/toast_store";
import type { moneyJointDebtChanges, moneySettleChanges } from "@/db/schema";
import type { MoneyData, MoneyExpense } from "./ExpenseSheet";
import { SettleSheet, type SettleEntry } from "./SettleSheet";
import type { IncomeData } from "./IncomeView";

export interface SettleData {
  month: string; previous?: string; next?: string;
  expenses: Pick<MoneyExpense, "id" | "spentOn" | "paidBy" | "amountCents" | "categoryId" | "note" | "isDeleted">[];
  closed: { month: string; shares: Record<Person, number> }[];
  openingBalance: { id: number; owedOn: string; owedBy: Person; amountCents: number; currency: IncomeCurrency; updatedAt: string }[];
  paybacks: { id: number; paidOn: string; paidBy: Person; amountCents: number; currency: IncomeCurrency; note: string | null; isDeleted: boolean; updatedAt: string }[];
  changes: (typeof moneySettleChanges.$inferSelect)[];
  jointDebts: { id: number; kind: JointDebtKind; paidOn: string; person: Person; amountCents: number; note: string | null; isDeleted: boolean; updatedAt: string }[];
  jointChanges: (typeof moneyJointDebtChanges.$inferSelect)[];
}
type Payback = SettleData["paybacks"][number];
type JointDebt = SettleData["jointDebts"][number];
type Done = "paybackAdded" | "paybackDeleted" | "paybackRestored" | "jointAdded" | "jointDeleted" | "jointRestored";

async function runPayback(action: () => Promise<{ success: boolean }>, done: Done) {
  const result = await action().catch(() => ({ success: false }));
  showToast({ type: result.success ? "success" : "error", message: (lang) => translations[lang].money[result.success ? done : "saveFailed"] });
  return result.success;
}

export const amount = (cents: number, currency: IncomeCurrency, language: Language) => (currency === "EUR" ? formatCents(cents, language) : formatPln(cents, language));

/** Every debt the settle-up counts, and the balance they add up to; Rozliczenie and Today both read it from here. */
export function settleUpOf({ settle, income }: { settle: SettleData; income: IncomeData }) {
  const splitOf = (candidate: string) => monthSplit({ month: candidate, closed: settle.closed, basis: income.splitBasis, setups: income.setups, entries: income.entries });
  const debts = expenseDebts(settle.expenses, splitOf);
  const opening = settle.openingBalance.map((row) => ({ row, owedOn: row.owedOn, owedBy: row.owedBy, cents: row.amountCents, currency: row.currency }));
  const paybacks = paybackDebts(settle.paybacks);
  return { splitOf, debts, opening, paybacks, balance: settleBalance([...opening, ...debts, ...paybacks]), jointOwed: jointOwed(settle.jointDebts) };
}

/** The balance as sentences, with the NBP rate line under them, then what each person owes the joint account (never netted with the balance). */
export function BalanceText({ balance, rate, owedToJoint }: { balance: Record<IncomeCurrency, number>; rate?: NbpRate; owedToJoint: Record<Person, number> }) {
  const { t, language } = useLanguage();
  const owes = (owedBy: Person, text: string) => fillTemplate(t.money[`owes${owedBy}`], { amount: text });
  const total = rate && settleTotal(balance, rate.rate);
  const lines = total
    ? total.owedBy ? [owes(total.owedBy, fillTemplate(t.money.contributionValue, { eur: formatCents(total.eurCents, language), pln: formatPln(total.plnCents, language) }))] : []
    : INCOME_CURRENCIES.filter((currency) => balance[currency]).map((currency) => owes(balance[currency] > 0 ? "Marlena" : "Patryk", amount(Math.abs(balance[currency]), currency, language)));
  return (
    <>
      {(lines.length ? lines : [t.money.settledUp]).map((line) => <p key={line} className="settle-total">{line}</p>)}
      <p className="meter-note">{nbpRateText(rate, language)}</p>
      {PERSONS.filter((person) => owedToJoint[person] > 0).map((person) => (
        <p key={person} className="settle-joint">{fillTemplate(t.money[`jointOwes${person}`], { amount: formatCents(owedToJoint[person], language) })}</p>
      ))}
    </>
  );
}

function BalanceHero({ balance, rate, owedToJoint }: { balance: Record<IncomeCurrency, number>; rate?: NbpRate; owedToJoint: Record<Person, number> }) {
  const { t } = useLanguage();
  return (
    <section className="panel settle-hero" aria-labelledby="settle-balance">
      <h2 id="settle-balance">{t.money.settleBalance}</h2>
      <BalanceText balance={balance} rate={rate} owedToJoint={owedToJoint} />
    </section>
  );
}

function Entry({ name, meta, effect, onEdit, children }: { name: string; meta: string; effect: string; onEdit?: () => void; children?: React.ReactNode }) {
  const text = <><span className="settle-entry-name">{name}</span><span className="meter-note">{meta}</span></>;
  return (
    <li className="settle-entry">
      <div>{onEdit ? <button type="button" className="settle-entry-open" aria-haspopup="dialog" onClick={onEdit}>{text}</button> : text}{children}</div>
      <p className="settle-effect">{effect}</p>
    </li>
  );
}

function PaybackForm({ today, balance, rate }: { today: string; balance: Record<IncomeCurrency, number>; rate?: NbpRate }) {
  const { t, language } = useLanguage();
  const [paidBy, setPaidBy] = useState<Person>("Patryk");
  const [currency, setCurrency] = useState<IncomeCurrency>("PLN");
  const [amountText, setAmountText] = useState("");
  const [clientRequestId, setClientRequestId] = useState(() => crypto.randomUUID());
  const [isSaving, setIsSaving] = useState(false);
  const total = rate && settleTotal(balance, rate.rate);
  const settleAll = total?.owedBy && total.plnCents ? { paidBy: total.owedBy, cents: total.plnCents } : undefined;

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const amountInput = form.elements.namedItem("amount") as HTMLInputElement;
    const amountCents = parseAmountCents(amountText);
    amountInput.setCustomValidity(!amountCents ? t.money.amountInvalid : amountCents > MAX_EXPENSE_CENTS ? fillTemplate(t.money.amountTooLarge, { max: amount(MAX_EXPENSE_CENTS, currency, language) }) : "");
    if (!form.reportValidity() || !amountCents) return;
    const fields = new FormData(form);
    setIsSaving(true);
    const isSaved = await runPayback(() => addPaybackAction({ paidOn: String(fields.get("paidOn")), paidBy, amountCents, currency, note: String(fields.get("note")), clientRequestId }), "paybackAdded");
    setIsSaving(false);
    if (!isSaved) return;
    setAmountText("");
    form.reset();
    setClientRequestId(crypto.randomUUID());
  };

  return (
    <form className="panel income-form" aria-labelledby="add-payback" onSubmit={(event) => void submit(event)}>
      <h2 id="add-payback">{t.money.addPayback}</h2>
      {settleAll && (
        <>
          <button type="button" className="button-quiet" onClick={() => {
            setPaidBy(settleAll.paidBy);
            setCurrency("PLN");
            setAmountText(formatAmountInput(settleAll.cents / CENTS_PER_EURO, language));
          }}>{t.money.settleAll}</button>
          <p className="meter-note">{t.money.settleAllNote}</p>
        </>
      )}
      <fieldset>
        <legend>{t.money.whoPaidBack}</legend>
        <div className="row-wrap">
          {PERSONS.map((person) => (
            <label key={person} className="choice">
              <input type="radio" name="paidBy" value={person} checked={paidBy === person} onChange={() => setPaidBy(person)} />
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
            {INCOME_CURRENCIES.map((code) => <option key={code} value={code}>{code === "PLN" ? "zł" : "€"}</option>)}
          </select>
        </label>
        <label className="field">{t.money.date}<input type="date" name="paidOn" required max={today} defaultValue={today} /></label>
        <label className="field">{t.money.note}<input name="note" autoComplete="off" maxLength={NOTE_MAX_LENGTH} /></label>
      </div>
      <button type="submit" className="button-quiet" disabled={isSaving}>{t.money.savePayback}</button>
    </form>
  );
}

const JOINT_KIND_KEYS = { purchase: "jointPurchase", repayment: "jointRepayment" } as const;

function JointDebtForm({ today, owedToJoint }: { today: string; owedToJoint: Record<Person, number> }) {
  const { t, language } = useLanguage();
  const [kind, setKind] = useState<JointDebtKind>("purchase");
  const [person, setPerson] = useState<Person>("Patryk");
  const [amountText, setAmountText] = useState("");
  const [clientRequestId, setClientRequestId] = useState(() => crypto.randomUUID());
  const [isSaving, setIsSaving] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const amountInput = form.elements.namedItem("amount") as HTMLInputElement;
    const amountCents = parseAmountCents(amountText);
    amountInput.setCustomValidity(!amountCents ? t.money.amountInvalid : amountCents > MAX_EXPENSE_CENTS ? fillTemplate(t.money.amountTooLarge, { max: formatCents(MAX_EXPENSE_CENTS, language) }) : "");
    if (!form.reportValidity() || !amountCents) return;
    const fields = new FormData(form);
    setIsSaving(true);
    const isSaved = await runPayback(() => addJointDebtAction({ kind, paidOn: String(fields.get("paidOn")), person, amountCents, note: String(fields.get("note")), clientRequestId }), "jointAdded");
    setIsSaving(false);
    if (!isSaved) return;
    setAmountText("");
    form.reset();
    setClientRequestId(crypto.randomUUID());
  };

  return (
    <form className="panel income-form" aria-labelledby="add-joint-debt" onSubmit={(event) => void submit(event)}>
      <h2 id="add-joint-debt">{t.money.addJointDebt}</h2>
      {PERSONS.filter((owing) => owedToJoint[owing] > 0).map((owing) => (
        <button key={owing} type="button" className="button-quiet" onClick={() => {
          setKind("repayment");
          setPerson(owing);
          setAmountText(formatAmountInput(owedToJoint[owing] / CENTS_PER_EURO, language));
        }}>{fillTemplate(t.money.jointSettleAll, { name: owing })}</button>
      ))}
      <fieldset>
        <legend>{t.money.jointKind}</legend>
        <div className="row-wrap">
          {(["purchase", "repayment"] as const).map((option) => (
            <label key={option} className="choice">
              <input type="radio" name="kind" value={option} checked={kind === option} onChange={() => setKind(option)} />
              <span>{t.money[JOINT_KIND_KEYS[option]]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>{t.money.jointWho}</legend>
        <div className="row-wrap">
          {PERSONS.map((option) => (
            <label key={option} className="choice">
              <input type="radio" name="person" value={option} checked={person === option} onChange={() => setPerson(option)} />
              <span>{option}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="form-pair">
        <label className="field">{t.money.amount} (€)
          <input name="amount" inputMode="decimal" autoComplete="off" required value={amountText}
            onChange={(event) => { if (!isAmountDraft(event.target.value)) return; setAmountText(event.target.value); event.target.setCustomValidity(""); }} />
        </label>
        <label className="field">{t.money.date}<input type="date" name="paidOn" required max={today} defaultValue={today} /></label>
        <label className="field">{t.money.note}<input name="note" autoComplete="off" maxLength={NOTE_MAX_LENGTH} /></label>
      </div>
      <button type="submit" className="button-quiet" disabled={isSaving}>{t.money.saveJointDebt}</button>
    </form>
  );
}

export function SettleUpView({ money, income, settle }: { money: MoneyData; income: IncomeData; settle: SettleData }) {
  const { t, language } = useLanguage();
  const { month } = settle;
  const { splitOf, debts, opening, paybacks, balance, jointOwed: owedToJoint } = settleUpOf({ settle, income });
  const [isChanging, setIsChanging] = useState(false);
  const [editing, setEditing] = useState<SettleEntry>();
  const change = async (action: () => Promise<{ success: boolean }>, done: Done) => {
    setIsChanging(true);
    await runPayback(action, done);
    setIsChanging(false);
  };
  const split = splitOf(month);
  const categoryName = new Map(money.categories.map((category) => [category.id, category.name]));
  const effect = (owedBy: Person, text: string) => fillTemplate(t.money.settleEffect, { name: owedBy, amount: text });
  const percent = (share: number) => Math.round(share * MAX_PERCENT).toLocaleString(language);
  const monthOpening = opening.filter((row) => row.owedOn.startsWith(month));
  const monthDebts = debts.filter(({ expense }) => expense.spentOn.startsWith(month))
    .sort((a, b) => a.expense.spentOn.localeCompare(b.expense.spentOn) || a.expense.id - b.expense.id);
  const monthPaybacks = paybacks.filter(({ payback }) => payback.paidOn.startsWith(month));
  const deletedPaybacks = settle.paybacks.filter((payback) => payback.isDeleted && payback.paidOn.startsWith(month));
  const paybackName = (payback: Payback) => payback.note || t.money.payback;
  const paybackMeta = (payback: Payback) => `${formatShortDate(payback.paidOn, language)} · ${t.money[`paidBack${payback.paidBy}`]} · ${amount(payback.amountCents, payback.currency, language)}`;
  const monthJoint = settle.jointDebts.filter((row) => row.paidOn.startsWith(month));
  const jointName = (row: JointDebt) => row.note || t.money[JOINT_KIND_KEYS[row.kind]];
  const jointMeta = (row: JointDebt) => `${formatShortDate(row.paidOn, language)} · ${t.money[JOINT_KIND_KEYS[row.kind]]} · ${row.person}`;
  const jointEffect = (row: JointDebt) => fillTemplate(t.money[row.kind === "purchase" ? "settleEffect" : "jointRepaidEffect"], { name: row.person, amount: formatCents(row.amountCents, language) });
  const deletedJoint = monthJoint.filter((row) => row.isDeleted);
  const editingChanges = !editing ? [] : editing.kind === "joint"
    ? settle.jointChanges.filter((change) => change.rowId === editing.row.id)
    : settle.changes.filter((change) => change.kind === editing.kind && change.rowId === editing.row.id);
  const monthLink = (target: string | undefined, label: string, arrow: string) => target
    ? <Link className="icon-button" href={`?tab=money&view=settle&month=${target}`} scroll={false} aria-label={label}>{arrow}</Link>
    : <span className="icon-button" aria-hidden="true" />;

  return (
    <div className="settle-view">
      <BalanceHero balance={balance} rate={income.latestRate} owedToJoint={owedToJoint} />
      <section className="settle-month" aria-labelledby="settle-entries">
        <nav className="month-nav" aria-label={t.money.monthNav}>
          {monthLink(settle.previous, t.money.previousMonth, "‹")}
          <p aria-live="polite">{formatMonthName(month, language)}</p>
          {monthLink(settle.next, t.money.nextMonth, "›")}
        </nav>
        <div className="panel">
          <h2 id="settle-entries">{t.money.settleEntries}</h2>
          {split
            ? <p className="meter-note">{fillTemplate(t.money.splitShares, { patryk: percent(split.shares.Patryk), marlena: percent(split.shares.Marlena) })} · {split.isClosed ? t.money.splitClosed : t.money.splitLive}</p>
            : <p className="meter-note">{t.money.waitingForSplit}. {t.money.waitingForSplitNote}</p>}
          {monthOpening.length + monthDebts.length + monthPaybacks.length ? (
            <ul className="settle-entries">
              {monthOpening.map((row) => (
                <Entry key={`opening-${row.row.id}`} name={t.money.openingBalance} meta={formatShortDate(row.owedOn, language)}
                  effect={effect(row.owedBy, amount(row.cents, row.currency, language))} onEdit={() => setEditing({ kind: "opening", row: row.row })} />
              ))}
              {monthDebts.map(({ expense, owedBy, cents }) => (
                <Entry key={expense.id} name={expense.note || categoryName.get(expense.categoryId) || ""}
                  meta={`${formatShortDate(expense.spentOn, language)} · ${t.money[`paidBy${otherPerson(owedBy)}`]} · ${formatCents(expense.amountCents, language)}`}
                  effect={cents === undefined ? t.money.waitingForSplit : effect(owedBy, formatCents(cents, language))} />
              ))}
              {monthPaybacks.map(({ payback, owedBy, cents, currency }) => (
                <Entry key={`payback-${payback.id}`} name={paybackName(payback)} meta={paybackMeta(payback)} effect={effect(owedBy, amount(cents, currency, language))}
                  onEdit={() => setEditing({ kind: "payback", row: payback })}>
                  <button type="button" className="button-quiet" aria-label={fillTemplate(t.money.deletePaybackLabel, { name: paybackName(payback) })} disabled={isChanging}
                    onClick={() => void change(() => deletePaybackAction({ id: payback.id }), "paybackDeleted")}>{t.money.deletePayback}</button>
                </Entry>
              ))}
            </ul>
          ) : <p className="meter-note">{t.money.noPersonalExpenses}</p>}
          {deletedPaybacks.length > 0 && (
            <details>
              <summary>{fillTemplate(t.money.deletedPaybacks, { count: deletedPaybacks.length })}</summary>
              <ul>
                {deletedPaybacks.map((payback) => (
                  <Entry key={payback.id} name={paybackName(payback)} meta={paybackMeta(payback)} effect="">
                    <button type="button" className="button-quiet" aria-label={fillTemplate(t.money.restoreLabel, { name: paybackName(payback) })} disabled={isChanging}
                      onClick={() => void change(() => restorePaybackAction({ id: payback.id }), "paybackRestored")}>{t.money.restore}</button>
                  </Entry>
                ))}
              </ul>
            </details>
          )}
        </div>
        <PaybackForm today={money.today} balance={balance} rate={income.latestRate} />
        <section className="panel" aria-labelledby="joint-entries">
          <h2 id="joint-entries">{t.money.jointAccount}</h2>
          {monthJoint.length > deletedJoint.length ? (
            <ul className="settle-entries">
              {monthJoint.filter((row) => !row.isDeleted).map((row) => (
                <Entry key={row.id} name={jointName(row)} meta={jointMeta(row)} effect={jointEffect(row)} onEdit={() => setEditing({ kind: "joint", row })}>
                  <button type="button" className="button-quiet" aria-label={fillTemplate(t.money.deleteJointLabel, { name: jointName(row) })} disabled={isChanging}
                    onClick={() => void change(() => deleteJointDebtAction({ id: row.id }), "jointDeleted")}>{t.money.deletePayback}</button>
                </Entry>
              ))}
            </ul>
          ) : <p className="meter-note">{t.money.noJointDebts}</p>}
          {deletedJoint.length > 0 && (
            <details>
              <summary>{fillTemplate(t.money.deletedJointDebts, { count: deletedJoint.length })}</summary>
              <ul>
                {deletedJoint.map((row) => (
                  <Entry key={row.id} name={jointName(row)} meta={jointMeta(row)} effect="">
                    <button type="button" className="button-quiet" aria-label={fillTemplate(t.money.restoreLabel, { name: jointName(row) })} disabled={isChanging}
                      onClick={() => void change(() => restoreJointDebtAction({ id: row.id }), "jointRestored")}>{t.money.restore}</button>
                  </Entry>
                ))}
              </ul>
            </details>
          )}
        </section>
        <JointDebtForm today={money.today} owedToJoint={owedToJoint} />
      </section>
      {editing && <SettleSheet key={`${editing.kind}-${editing.row.id}`} entry={editing} changes={editingChanges} today={money.today} onClose={() => setEditing(undefined)} />}
    </div>
  );
}
