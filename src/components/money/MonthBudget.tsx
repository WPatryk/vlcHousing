"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { savePlanAction } from "@/app/money_actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatAmountInput, formatMonthName, formatShortDate } from "@/lib/i18n/trip_format";
import { translations } from "@/lib/i18n/translations";
import { CENTS_PER_EURO, formatCents, formatPln, MAX_EXPENSE_CENTS, isAmountDraft, parsePlanCents } from "@/lib/money/expense_rules";
import { monthBudget } from "@/lib/money/month_budget";
import { showToast } from "@/lib/ui/toast_store";
import type { BillReminder, MoneyData, MoneyExpense } from "./ExpenseSheet";
import { MonthExpenses } from "./MonthExpenses";

const PLAN_REFRESH_WAIT_MS = 5000;

/** An Excel history month has no plan; its rows stand in for the month's expenses. */
export function budgetOf(money: MoneyData) {
  return monthBudget({
    month: money.month, today: money.today, categories: money.categories, plan: money.history ? [] : money.plan,
    expenses: money.history?.map((row) => ({ ...row, isDeleted: false })) ?? money.expenses,
  });
}

function meterPercent({ spentCents, planCents }: { spentCents: number; planCents: number }) {
  if (planCents) return Math.min(spentCents / planCents, 1) * 100;
  return spentCents ? 100 : 0;
}

export function MonthBudget({ money, onEdit, onEnterBill, onOpenCategories }: {
  money: MoneyData; onEdit: (expense: MoneyExpense) => void; onEnterBill: (bill: BillReminder) => void; onOpenCategories: () => void;
}) {
  const { t, language } = useLanguage();
  const [openGroups, setOpenGroups] = useState<Set<number>>(new Set());
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [savedAmounts, setSavedAmounts] = useState<MoneyData["plan"]>();
  const budget = budgetOf(money);
  const euro = (cents: number) => formatCents(cents, language);
  const isCurrent = money.month === money.today.slice(0, 7);
  const monthName = formatMonthName(money.month, language);
  const monthLink = (month: string | undefined, label: string, arrow: string) => month
    ? <Link className="icon-button" href={`?tab=money&month=${month}`} scroll={false} aria-label={label}>{arrow}</Link>
    : <span className="icon-button" aria-hidden="true" />;

  const toggle = (id: number) => setOpenGroups((open) => {
    const next = new Set(open);
    if (!next.delete(id)) next.add(id);
    return next;
  });

  const savePlan = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const inputs = [...form.querySelectorAll<HTMLInputElement>("input[data-category-id]")];
    const amounts = inputs.map((input) => {
      const amountCents = parsePlanCents(input.value);
      input.setCustomValidity(amountCents === undefined || amountCents > MAX_EXPENSE_CENTS ? t.money.planInvalid : "");
      return { categoryId: Number(input.dataset.categoryId), amountCents: amountCents ?? 0, plannedCents: Number(input.dataset.plannedCents) };
    });
    if (!form.reportValidity()) return;
    const changed = amounts.filter((amount) => amount.amountCents !== amount.plannedCents).map(({ categoryId, amountCents }) => ({ categoryId, amountCents }));
    setIsSaving(true);
    const result = changed.length ? await savePlanAction({ month: money.month, amounts: changed }).catch(() => ({ success: false })) : { success: true };
    if (result.success) {
      setSavedAmounts(changed);
      return;
    }
    setIsSaving(false);
    showToast({ type: "error", message: (lang) => translations[lang].money.saveFailed });
  };

  // The action resolves before its refreshed page arrives, so the form closes only once the budget shows the saved plan.
  useEffect(() => {
    if (!savedAmounts?.every((saved) => money.plan.some((row) => row.categoryId === saved.categoryId && row.amountCents === saved.amountCents))) return;
    setSavedAmounts(undefined);
    setIsSaving(false);
    setIsEditing(false);
    showToast({ type: "success", message: (lang) => translations[lang].money.planSaved });
  }, [money.plan, savedAmounts]);

  // The save went through; if the refreshed page never shows it (lost, or the partner saved another amount), close anyway.
  useEffect(() => {
    if (!savedAmounts?.length) return;
    const timer = setTimeout(() => setSavedAmounts([]), PLAN_REFRESH_WAIT_MS);
    return () => clearTimeout(timer);
  }, [savedAmounts]);

  const row = (line: (typeof budget.groups)[number]["subcategories"][number], group?: { isOpen: boolean }) => (
    <tr key={line.id} className={group ? "group-row" : "sub-row"}>
      <th scope="row">
        {group
          ? <button type="button" className="category-toggle" aria-expanded={group.isOpen} onClick={() => toggle(line.id)}>
              <span aria-hidden="true">{group.isOpen ? "▾" : "▸"}</span>{line.name}
            </button>
          : line.name}
        <span className="meter" aria-hidden="true">
          <span className={line.spentCents > line.planCents ? "is-over" : undefined} style={{ width: `${meterPercent(line)}%` }} />
        </span>
      </th>
      <td data-label={t.money.colPlan}>
        {isEditing && !group
          ? <input className="plan-input" inputMode="decimal" autoComplete="off" disabled={isSaving} data-category-id={line.id} data-planned-cents={line.planCents} aria-label={fillTemplate(t.money.planLabel, { name: line.name })}
              defaultValue={formatAmountInput(line.planCents / CENTS_PER_EURO, language)}
              onChange={({ target }) => {
                if (isAmountDraft(target.value)) target.dataset.draft = target.value;
                else target.value = target.dataset.draft ?? target.defaultValue;
                target.setCustomValidity("");
              }} />
          : euro(line.planCents)}
      </td>
      <td data-label={t.money.colSpent}>{euro(line.spentCents)}</td>
      <td data-label={t.money.colLeft} className={line.leftCents < 0 ? "is-over" : undefined}>{euro(line.leftCents)}</td>
    </tr>
  );

  const monthNav = (
    <nav className="month-nav" aria-label={t.money.monthNav}>
      {monthLink(money.previous, t.money.previousMonth, "‹")}
      <p aria-live="polite">{monthName}</p>
      {monthLink(money.next, t.money.nextMonth, "›")}
    </nav>
  );

  if (money.history) return <HistoryBudget monthNav={monthNav} budget={budget} />;

  return (
    <div className="budget-split">
      {monthNav}
      {isCurrent && <BillReminders reminders={money.billReminders} onEnterBill={onEnterBill} />}
      <BudgetSummary budget={budget} isCurrent={isCurrent} plannedThingsCents={money.plannedThingsCents} />
      <div className="budget-details">
        <form className="panel" aria-labelledby="budget-categories-title" onSubmit={(event) => void savePlan(event)}>
          <div className="panel-head">
            <h2 id="budget-categories-title">{t.money.categories}</h2>
            {isEditing ? (
              <div className="row-wrap">
                <button type="submit" className="button-primary" disabled={isSaving}>{t.money.savePlan}</button>
                <button type="button" className="button-quiet" disabled={isSaving} onClick={() => setIsEditing(false)}>{t.money.cancel}</button>
              </div>
            ) : <button type="button" className="button-quiet" onClick={() => setIsEditing(true)}>{t.money.editPlan}</button>}
          </div>
          <table className="budget-table">
            <thead>
              <tr><th scope="col">{t.money.colCategory}</th><th scope="col">{t.money.colPlan}</th><th scope="col">{t.money.colSpent}</th><th scope="col">{t.money.colLeft}</th></tr>
            </thead>
            <tbody>
              {budget.groups.map((group) => {
                const isOpen = isEditing || openGroups.has(group.id);
                return (
                  <React.Fragment key={group.id}>
                    {row(group, { isOpen })}
                    {isOpen && group.subcategories.map((sub) => row(sub))}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </form>
        <MonthExpenses money={money} onEdit={onEdit} onOpenCategories={onOpenCategories} />
      </div>
    </div>
  );
}

/** On Today it sits inside the block's card, so it drops the panel look and its heading goes one level down. */
export function BudgetSummary({ budget, isCurrent, plannedThingsCents, isInCard = false }: {
  budget: ReturnType<typeof monthBudget>; isCurrent: boolean; plannedThingsCents: number; isInCard?: boolean;
}) {
  const { t, language } = useLanguage();
  const euro = (cents: number) => formatCents(cents, language);
  const daysPassed = budget.daysInMonth - budget.daysLeft;
  const note = isCurrent
    ? fillTemplate(t.money.dayNote, { day: daysPassed + 1, days: budget.daysInMonth, left: budget.daysLeft })
    : budget.daysLeft ? fillTemplate(t.money.futureNote, { days: budget.daysInMonth }) : t.money.pastNote;
  const isOver = budget.leftCents < 0;
  const Heading = isInCard ? "h3" : "h2";
  return (
    <section className={isInCard ? "today-budget" : "panel budget-summary"} aria-labelledby="budget-left-title">
      <Heading id="budget-left-title" className={isOver ? "is-over" : undefined}>{isOver ? t.money.overBy : t.money.leftTitle}</Heading>
      <p className={`figure${isOver ? " is-over" : ""}`}>{euro(Math.abs(budget.leftCents))}</p>
      {budget.perDayCents !== undefined && (
        <p className="per-day"><span>{t.money.perDay}</span><strong className="amount">{euro(budget.perDayCents)}</strong></p>
      )}
      <div className="day-tiles" aria-hidden="true">
        {Array.from({ length: budget.daysInMonth }, (_, index) => (
          <i key={index} className={index < daysPassed ? "past" : index === daysPassed && isCurrent ? "now" : undefined} />
        ))}
      </div>
      <small className="meter-note">{note}</small>
      <dl className="summary-list">
        <div><dt>{t.money.planned}</dt><dd>{euro(budget.planCents)}</dd></div>
        <div><dt>{t.money.spent}</dt><dd>{euro(budget.spentCents)}</dd></div>
      </dl>
      {isCurrent && plannedThingsCents > 0 && (
        <a className="inline-link" href="?tab=shopping">{fillTemplate(t.money.plannedThings, { amount: euro(plannedThingsCents) })}</a>
      )}
    </section>
  );
}

/** An Excel month's total in zł; on Today it sits inside the block's card like `BudgetSummary`. */
export function HistorySpent({ budget, isInCard = false }: { budget: ReturnType<typeof monthBudget>; isInCard?: boolean }) {
  const { t, language } = useLanguage();
  const Heading = isInCard ? "h3" : "h2";
  return (
    <section className={isInCard ? "today-budget" : "panel"} aria-labelledby="budget-spent-title">
      <Heading id="budget-spent-title">{t.money.spent}</Heading>
      <p className="figure">{formatPln(budget.spentCents, language)}</p>
      <small className="meter-note">{t.money.historyNote}</small>
    </section>
  );
}

function HistoryBudget({ monthNav, budget }: { monthNav: React.ReactNode; budget: ReturnType<typeof monthBudget> }) {
  const { t, language } = useLanguage();
  const zloty = (cents: number) => formatPln(cents, language);
  return (
    <div className="budget-details">
      {monthNav}
      <HistorySpent budget={budget} />
      <section className="panel" aria-labelledby="budget-categories-title">
        <h2 id="budget-categories-title">{t.money.categories}</h2>
        <table className="budget-table">
          <thead>
            <tr><th scope="col">{t.money.colCategory}</th><th scope="col">{t.money.colSpent}</th></tr>
          </thead>
          <tbody>
            {budget.groups.flatMap((group) => [group, ...group.subcategories].filter((line) => line.spentCents !== 0).map((line) => (
              <tr key={line.id} className={line === group ? "group-row" : "sub-row"}>
                <th scope="row">{line.name}</th>
                <td data-label={t.money.colSpent}>{zloty(line.spentCents)}</td>
              </tr>
            )))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export function BillReminders({ reminders, onEnterBill, isInCard = false }: { reminders: BillReminder[]; onEnterBill: (bill: BillReminder) => void; isInCard?: boolean }) {
  const { t, language } = useLanguage();
  if (!reminders.length) return null;
  const Heading = isInCard ? "h3" : "h2";
  return (
    <section className={isInCard ? "today-bills" : "panel bills-due"} aria-labelledby="bills-due-title">
      <Heading id="bills-due-title">{t.money.billsDue}</Heading>
      <ul className="expense-list">
        {reminders.map((bill) => (
          <li key={`${bill.billId}-${bill.dueOn}`} className="category-row">
            <span>{bill.name} · {formatShortDate(bill.dueOn, language)}</span>
            <button type="button" className="button-quiet" aria-label={fillTemplate(t.money.enterAmountLabel, { name: bill.name, date: formatShortDate(bill.dueOn, language) })}
              onClick={() => onEnterBill(bill)}>{t.money.enterAmount}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
