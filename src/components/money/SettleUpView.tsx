"use client";

import React from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatMonthName, formatShortDate } from "@/lib/i18n/trip_format";
import type { Language } from "@/lib/i18n/translations";
import { formatCents } from "@/lib/money/expense_rules";
import { INCOME_CURRENCIES, MAX_PERCENT, type IncomeCurrency, type Person } from "@/lib/money/income";
import type { NbpRate } from "@/lib/money/nbp_rate";
import { expenseDebts, monthSplit, otherPerson, settleBalance, settleTotal } from "@/lib/money/settle_up";
import type { MoneyData, MoneyExpense } from "./ExpenseSheet";
import { formatPln, nbpRateText, type IncomeData } from "./IncomeView";

export interface SettleData {
  expenses: Pick<MoneyExpense, "id" | "spentOn" | "paidBy" | "amountCents" | "categoryId" | "note" | "isDeleted">[];
  closed: { month: string; shares: Record<Person, number> }[];
  openingBalance: { owedOn: string; owedBy: Person; amountCents: number; currency: IncomeCurrency }[];
}

const amount = (cents: number, currency: IncomeCurrency, language: Language) => (currency === "EUR" ? formatCents(cents, language) : formatPln(cents, language));

function BalanceHero({ balance, rate }: { balance: Record<IncomeCurrency, number>; rate?: NbpRate }) {
  const { t, language } = useLanguage();
  const owes = (owedBy: Person, text: string) => fillTemplate(t.money[`owes${owedBy}`], { amount: text });
  const total = rate && settleTotal(balance, rate.rate);
  const lines = total
    ? total.owedBy ? [owes(total.owedBy, fillTemplate(t.money.contributionValue, { eur: formatCents(total.eurCents, language), pln: formatPln(total.plnCents, language) }))] : []
    : INCOME_CURRENCIES.filter((currency) => balance[currency]).map((currency) => owes(balance[currency] > 0 ? "Marlena" : "Patryk", amount(Math.abs(balance[currency]), currency, language)));
  return (
    <section className="panel settle-hero" aria-labelledby="settle-balance">
      <h2 id="settle-balance">{t.money.settleBalance}</h2>
      {(lines.length ? lines : [t.money.settledUp]).map((line) => <p key={line} className="settle-total">{line}</p>)}
      <p className="meter-note">{nbpRateText(rate, language)}</p>
    </section>
  );
}

function Entry({ name, meta, effect }: { name: string; meta: string; effect: string }) {
  return (
    <li className="settle-entry">
      <div><p className="settle-entry-name">{name}</p><p className="meter-note">{meta}</p></div>
      <p className="settle-effect">{effect}</p>
    </li>
  );
}

export function SettleUpView({ money, income, settle }: { money: MoneyData; income: IncomeData; settle: SettleData }) {
  const { t, language } = useLanguage();
  const { month } = money;
  const splitOf = (candidate: string) => monthSplit({ month: candidate, closed: settle.closed, basis: income.splitBasis, setups: income.setups, entries: income.entries });
  const debts = expenseDebts(settle.expenses, splitOf);
  const opening = settle.openingBalance.map(({ owedOn, owedBy, amountCents, currency }) => ({ owedOn, owedBy, cents: amountCents, currency }));
  const balance = settleBalance([...opening, ...debts]);
  const split = splitOf(month);
  const categoryName = new Map(money.categories.map((category) => [category.id, category.name]));
  const effect = (owedBy: Person, text: string) => fillTemplate(t.money.settleEffect, { name: owedBy, amount: text });
  const percent = (share: number) => Math.round(share * MAX_PERCENT).toLocaleString(language);
  const monthOpening = opening.filter((row) => row.owedOn.startsWith(month));
  const monthDebts = debts.filter(({ expense }) => expense.spentOn.startsWith(month))
    .sort((a, b) => a.expense.spentOn.localeCompare(b.expense.spentOn) || a.expense.id - b.expense.id);
  const monthLink = (target: string | undefined, label: string, arrow: string) => target
    ? <Link className="icon-button" href={`?tab=money&view=settle&month=${target}`} scroll={false} aria-label={label}>{arrow}</Link>
    : <span className="icon-button" aria-hidden="true" />;

  return (
    <div className="settle-view">
      <BalanceHero balance={balance} rate={income.latestRate} />
      <section className="settle-month" aria-labelledby="settle-entries">
        <nav className="month-nav" aria-label={t.money.monthNav}>
          {monthLink(money.previous, t.money.previousMonth, "‹")}
          <p aria-live="polite">{formatMonthName(month, language)}</p>
          {monthLink(money.next, t.money.nextMonth, "›")}
        </nav>
        <div className="panel">
          <h2 id="settle-entries">{t.money.settleEntries}</h2>
          {split
            ? <p className="meter-note">{fillTemplate(t.money.splitShares, { patryk: percent(split.shares.Patryk), marlena: percent(split.shares.Marlena) })} · {split.isClosed ? t.money.splitClosed : t.money.splitLive}</p>
            : <p className="meter-note">{t.money.waitingForSplit}. {t.money.waitingForSplitNote}</p>}
          {monthOpening.length + monthDebts.length ? (
            <ul className="settle-entries">
              {monthOpening.map((row) => (
                <Entry key={`opening-${row.owedOn}`} name={t.money.openingBalance} meta={formatShortDate(row.owedOn, language)}
                  effect={effect(row.owedBy, amount(row.cents, row.currency, language))} />
              ))}
              {monthDebts.map(({ expense, owedBy, cents }) => (
                <Entry key={expense.id} name={expense.note || categoryName.get(expense.categoryId) || ""}
                  meta={`${formatShortDate(expense.spentOn, language)} · ${t.money[`paidBy${otherPerson(owedBy)}`]} · ${formatCents(expense.amountCents, language)}`}
                  effect={cents === undefined ? t.money.waitingForSplit : effect(owedBy, formatCents(cents, language))} />
              ))}
            </ul>
          ) : <p className="meter-note">{t.money.noPersonalExpenses}</p>}
        </div>
      </section>
    </div>
  );
}
