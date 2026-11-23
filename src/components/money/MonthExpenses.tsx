"use client";

import React, { useState } from "react";
import { restoreExpenseAction } from "@/app/money_actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatShortDate } from "@/lib/i18n/trip_format";
import { translations } from "@/lib/i18n/translations";
import { showToast } from "@/lib/ui/toast_store";
import { formatCents, isOtherCategory } from "@/lib/money/expense_rules";
import { type MoneyData, type MoneyExpense, usePayerLabel } from "./ExpenseSheet";

export function MonthExpenses({ money, onEdit, onOpenCategories }: { money: MoneyData; onEdit: (expense: MoneyExpense) => void; onOpenCategories: () => void }) {
  const { t, language } = useLanguage();
  const payerLabel = usePayerLabel();
  const nameOf = (id: number) => money.categories.find((category) => category.id === id)?.name ?? "";
  const [isRestoring, setIsRestoring] = useState(false);
  const title = (expense: MoneyExpense) => expense.note || nameOf(expense.categoryId);
  const details = (expense: MoneyExpense) => (
    <>
      <span className="expense-row-text">
        <strong>{title(expense)}</strong>
        <small>{`${formatShortDate(expense.spentOn, language)} · ${nameOf(expense.categoryId)} · ${payerLabel(expense.paidBy)}`}</small>
      </span>
      <span className="amount">{formatCents(expense.amountCents, language)}</span>
    </>
  );
  const shown = money.expenses.filter((expense) => !expense.isDeleted);
  const deleted = money.expenses.filter((expense) => expense.isDeleted);
  const other = shown.filter((expense) => isOtherCategory(nameOf(expense.categoryId)));

  const restore = async (expense: MoneyExpense) => {
    setIsRestoring(true);
    const result = await restoreExpenseAction({ id: expense.id }).catch(() => ({ success: false }));
    setIsRestoring(false);
    showToast(result.success
      ? { type: "success", message: (lang) => translations[lang].money.restored }
      : { type: "error", message: (lang) => translations[lang].money.saveFailed });
  };

  return (
    <section className="panel" aria-labelledby="month-expenses-title">
      <h2 id="month-expenses-title">{t.money.thisMonth}</h2>
      {shown.length ? (
        <ul className="expense-list">
          {shown.map((expense) => (
            <li key={expense.id}><button type="button" className="expense-row" aria-haspopup="dialog" onClick={() => onEdit(expense)}>{details(expense)}</button></li>
          ))}
        </ul>
      ) : <p className="text-muted">{t.money.noExpenses}</p>}
      {other.length > 0 && (
        <details>
          <summary>{fillTemplate(t.money.otherThisMonth, { count: other.length })}</summary>
          <p className="text-muted">{t.money.otherHint}</p>
          <ul className="expense-list">
            {other.map((expense) => (
              <li key={expense.id}><button type="button" className="expense-row" aria-haspopup="dialog" onClick={() => onEdit(expense)}>{details(expense)}</button></li>
            ))}
          </ul>
          <button type="button" className="button-quiet" onClick={onOpenCategories}>{t.money.manageCategories}</button>
        </details>
      )}
      {deleted.length > 0 && (
        <details>
          <summary>{fillTemplate(t.money.deletedThisMonth, { count: deleted.length })}</summary>
          <ul className="expense-list">
            {deleted.map((expense) => (
              <li key={expense.id} className="expense-row">
                {details(expense)}
                <button type="button" className="button-quiet" aria-label={fillTemplate(t.money.restoreLabel, { name: title(expense) })}
                  disabled={isRestoring} onClick={() => void restore(expense)}>
                  {t.money.restore}
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
