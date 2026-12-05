"use client";

import React, { useState } from "react";
import Link from "next/link";
import { addPaybackAction, deletePaybackAction, restorePaybackAction } from "@/app/money_actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatAmountInput, formatMonthName, formatShortDate } from "@/lib/i18n/trip_format";
import { translations, type Language } from "@/lib/i18n/translations";
import { CENTS_PER_EURO, formatCents, formatPln, NOTE_MAX_LENGTH, nbpRateText, parseAmountCents } from "@/lib/money/expense_rules";
import { INCOME_CURRENCIES, MAX_PERCENT, PERSONS, type IncomeCurrency, type Person } from "@/lib/money/income";
import type { NbpRate } from "@/lib/money/nbp_rate";
import { expenseDebts, monthSplit, otherPerson, paybackDebts, settleBalance, settleTotal } from "@/lib/money/settle_up";
import type { JointDebtKind } from "@/lib/money/joint_debts";
import { showToast } from "@/lib/ui/toast_store";
import type { moneyJointDebtChanges, moneySettleChanges } from "@/db/schema";
import { amountValidity, onAmountChange } from "./amount_field";
import { NO_ANSWER, noAnswer, type MoneyData, type MoneyExpense } from "./ExpenseSheet";
import { JointAccount, JointOwedText } from "./JointAccount";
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
type ToastKey = keyof (typeof translations)["en"]["money"];
/** A list action shared by every Rozliczenie list: one runs at a time, and its buttons stay disabled meanwhile. */
export type ListChange = (action: () => Promise<{ success: boolean }>, done: ToastKey) => Promise<void>;

/** Runs an action and shows its success toast, the lost-answer text, or "Could not save"; the result says whether it was saved. */
export async function runWithToast(action: () => Promise<{ success: boolean; error?: string }>, done: ToastKey) {
  const result: { success: boolean; error?: string } = await action().catch(() => ({ success: false }));
  const failure = result.error === NO_ANSWER ? "noAnswer" : "saveFailed";
  showToast({ type: result.success ? "success" : "error", message: (lang) => translations[lang].money[result.success ? done : failure] });
  return result.success;
}

export const amount = (cents: number, currency: IncomeCurrency, language: Language) => (currency === "EUR" ? formatCents(cents, language) : formatPln(cents, language));

/** Every debt the settle-up counts, and the balance they add up to; Rozliczenie and Today both read it from here. */
export function settleUpOf({ settle, income }: { settle: SettleData; income: IncomeData }) {
  const splitOf = (candidate: string) => monthSplit({ month: candidate, closed: settle.closed, basis: income.splitBasis, setups: income.setups, entries: income.entries });
  const debts = expenseDebts(settle.expenses, splitOf);
  const opening = settle.openingBalance.map((row) => ({ row, owedOn: row.owedOn, owedBy: row.owedBy, cents: row.amountCents, currency: row.currency }));
  const paybacks = paybackDebts(settle.paybacks);
  return { splitOf, debts, opening, paybacks, balance: settleBalance([...opening, ...debts, ...paybacks]) };
}

/** The balance as sentences, with the NBP rate line under them. */
export function BalanceText({ balance, rate }: { balance: Record<IncomeCurrency, number>; rate?: NbpRate }) {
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
    </>
  );
}

function BalanceHero({ balance, rate, children }: { balance: Record<IncomeCurrency, number>; rate?: NbpRate; children: React.ReactNode }) {
  const { t } = useLanguage();
  return (
    <section className="panel settle-hero" aria-labelledby="settle-balance">
      <h2 id="settle-balance">{t.money.settleBalance}</h2>
      <BalanceText balance={balance} rate={rate} />
      {children}
    </section>
  );
}

export function Entry({ name, meta, effect, onEdit, children }: { name: string; meta: string; effect: string; onEdit?: () => void; children?: React.ReactNode }) {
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
    amountInput.setCustomValidity(amountValidity(amountCents, t.money, (cents) => amount(cents, currency, language)));
    if (!form.reportValidity() || !amountCents) return;
    const fields = new FormData(form);
    setIsSaving(true);
    const isSaved = await runWithToast(() => addPaybackAction({ paidOn: String(fields.get("paidOn")), paidBy, amountCents, currency, note: String(fields.get("note")), clientRequestId }).catch(noAnswer), "paybackAdded");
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
          <input name="amount" inputMode="decimal" autoComplete="off" required value={amountText} onChange={onAmountChange(setAmountText)} />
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

export function SettleUpView({ money, income, settle }: { money: MoneyData; income: IncomeData; settle: SettleData }) {
  const { t, language } = useLanguage();
  const { month } = settle;
  const { splitOf, debts, opening, paybacks, balance } = settleUpOf({ settle, income });
  const [isChanging, setIsChanging] = useState(false);
  const [editing, setEditing] = useState<SettleEntry>();
  const change: ListChange = async (action, done) => {
    setIsChanging(true);
    await runWithToast(action, done);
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
  const monthLink = (target: string | undefined, label: string, arrow: string) => target
    ? <Link className="icon-button" href={`?tab=money&view=settle&month=${target}`} scroll={false} aria-label={label}>{arrow}</Link>
    : <span className="icon-button" aria-hidden="true" />;

  return (
    <div className="settle-view">
      <BalanceHero balance={balance} rate={income.latestRate}><JointOwedText jointDebts={settle.jointDebts} /></BalanceHero>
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
        <JointAccount today={money.today} settle={settle} isChanging={isChanging} change={change} />
      </section>
      {editing && <SettleSheet key={`${editing.kind}-${editing.row.id}`} entry={editing} changes={settle.changes} today={money.today} onClose={() => setEditing(undefined)} />}
    </div>
  );
}
