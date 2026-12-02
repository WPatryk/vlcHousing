"use client";

import React, { useEffect, useState } from "react";
import { calendarEntries, overdueTodos, type CalendarItem, type CalendarSources } from "@/lib/calendar";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatLongDate, formatShortDate } from "@/lib/i18n/trip_format";
import { petStepDueOn } from "@/lib/calculators/pet_transit_compliance";
import { daysBefore } from "@/lib/money/expense_rules";
import { nextPaper, nextPetStep, repairOrder, TODAY_BLOCKS, type TodayBlock } from "@/lib/today";
import { AgendaDays, byDate } from "../calendar/Calendar";
import { AzulejoTiles } from "../casita/AzulejoTiles";
import { openPaperDates } from "../papers/Papers";
import { CasitaIcon } from "../casita/CasitaIcon";
import { useOwnerLabel } from "../casita/PartnerChips";
import type { BillReminder, MoneyData } from "../money/ExpenseSheet";
import type { IncomeData } from "../money/IncomeView";
import { JointOwedText } from "../money/JointAccount";
import { BillReminders, BudgetSummary, budgetOf, HistorySpent } from "../money/MonthBudget";
import { BalanceText, settleUpOf, type SettleData } from "../money/SettleUpView";
import { splitByBought, useShoppingList } from "../shopping/ShoppingList";

const ORDER_KEY = "casita.today.order";
const WEEK_LAST_DAY_OFFSET = 6;
const SHOPPING_PREVIEW_COUNT = 5;

interface TodayProps {
  today: string;
  sources: CalendarSources;
  money: MoneyData;
  income: IncomeData;
  settle: SettleData;
  onOpen: (item: CalendarItem) => void;
  onEnterBill: (bill: BillReminder) => void;
  onOpenMoney: (view: "budget" | "settle") => void;
  onNavigate: (screen: "tasks" | "pets" | "papers" | "shopping") => void;
}

function readOrder() {
  try {
    return repairOrder(JSON.parse(localStorage.getItem(ORDER_KEY) ?? "null"));
  } catch {
    return [...TODAY_BLOCKS];
  }
}

function saveOrder(order: TodayBlock[]) {
  try {
    localStorage.setItem(ORDER_KEY, JSON.stringify(order));
  } catch {
    // The order is a per-device convenience; without storage it lasts until reload.
  }
}

export function Today({ today, sources, money, income, settle, onOpen, onEnterBill, onOpenMoney, onNavigate }: TodayProps) {
  const { t, language } = useLanguage();
  const [order, setOrder] = useState<TodayBlock[]>([...TODAY_BLOCKS]);
  useEffect(() => setOrder(readOrder()), []);
  const { list: shoppingList } = useShoppingList();

  const move = (index: number, step: -1 | 1) => {
    const next = [...order];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    setOrder(next);
    saveOrder(next);
  };

  const owner = useOwnerLabel();
  const day = (date: string) => formatShortDate(date, language);

  const overdue = overdueTodos(sources.todos, today);
  const week = byDate(calendarEntries(sources, today, daysBefore(today, -WEEK_LAST_DAY_OFFSET)));
  const undatedCount = sources.todos.filter((todo) => !todo.dueOn && !todo.doneAt).length;

  const pet = nextPetStep(sources.petSteps, sources.flightOn);
  const petDueOn = pet && petStepDueOn(pet, sources.flightOn);
  const paper = nextPaper(sources.papers);
  const nextRow = (icon: "pets" | "papers", step: { title: string; detail: React.ReactNode } | undefined) => (
    <button type="button" className="next-step" onClick={() => onNavigate(icon)}>
      <CasitaIcon name={icon} />
      {step ? <span><strong>{step.title}</strong><small>{step.detail}</small></span> : <span><strong>{t.shell[icon]}</strong><small>{t.today.nothingOpen}</small></span>}
    </button>
  );
  const openLink = (label: string, onClick: () => void) => <button type="button" className="inline-link" onClick={onClick}>{label}</button>;

  const isCurrentMonth = money.month === money.today.slice(0, 7);
  const shopping = shoppingList && splitByBought(shoppingList.items);
  const moreToBuy = shopping ? shopping.toBuy.length - SHOPPING_PREVIEW_COUNT : 0;

  const bodies: Record<TodayBlock, React.ReactNode> = {
    week: (
      <div className="today-week">
        {overdue.length + week.size === 0 && <p className="text-fs-base text-muted">{t.today.weekEmpty}</p>}
        <AgendaDays today={today} overdue={overdue} days={week} onOpen={onOpen} isInCard />
        {undatedCount > 0 && (
          <button type="button" className="inline-link" onClick={() => onNavigate("tasks")}>{fillTemplate(t.today.undated, { count: undatedCount })}</button>
        )}
      </div>
    ),
    budget: (
      <div className="today-block">
        {isCurrentMonth && (money.history ? <HistorySpent budget={budgetOf(money)} isInCard /> : (
          <>
            <BudgetSummary budget={budgetOf(money)} isCurrent plannedThingsCents={money.plannedThingsCents} isInCard />
            <BillReminders reminders={money.billReminders} onEnterBill={onEnterBill} isInCard />
          </>
        ))}
        {openLink(t.today.openBudget, () => onOpenMoney("budget"))}
      </div>
    ),
    settle: (
      <div className="today-block">
        <BalanceText balance={settleUpOf({ settle, income }).balance} rate={income.latestRate} />
        <JointOwedText jointDebts={settle.jointDebts} />
        {openLink(t.today.openSettle, () => onOpenMoney("settle"))}
      </div>
    ),
    shopping: (
      <div className="today-block">
        {shopping && (
          <>
            <p className="meter-note">{fillTemplate(t.shopping.summary, { open: shopping.toBuy.length, bought: shopping.bought.length })}</p>
            {shopping.toBuy.length > 0 && (
              <p className="today-items">
                {shopping.toBuy.slice(0, SHOPPING_PREVIEW_COUNT).map((item) => item.name).join(" · ")}
                {moreToBuy > 0 && ` ${fillTemplate(t.today.moreItems, { count: moreToBuy })}`}
              </p>
            )}
          </>
        )}
        {openLink(t.today.openShopping, () => onNavigate("shopping"))}
      </div>
    ),
    next: (
      <div className="today-next">
        {nextRow("pets", pet && { title: pet.title, detail: [petDueOn && day(petDueOn), owner(pet.assignedTo)].filter(Boolean).join(" · ") })}
        {nextRow("papers", paper && { title: paper.title, detail: [...openPaperDates(paper, language), owner(paper.assignedTo)].filter(Boolean).join(" · ") })}
      </div>
    ),
  };

  return (
    <>
      <header className="hero">
        <AzulejoTiles />
        <div className="plaque">
          <h1>{t.shell.today}</h1>
          <p>{formatLongDate(today, language)}</p>
        </div>
      </header>
      <div className="today-grid">
        {order.map((block, index) => (
          <article key={block} className="today-card" data-block={block} aria-labelledby={`today-${block}`}>
            <header className="today-header">
              <span className="tile-no" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <h2 id={`today-${block}`}>{t.today[block]}</h2>
              <div className="reorder">
                <button type="button" className="icon-button" aria-label={fillTemplate(t.today.moveUp, { block: t.today[block] })} disabled={index === 0} onClick={() => move(index, -1)}>↑</button>
                <button type="button" className="icon-button" aria-label={fillTemplate(t.today.moveDown, { block: t.today[block] })} disabled={index === order.length - 1} onClick={() => move(index, 1)}>↓</button>
              </div>
            </header>
            {bodies[block]}
          </article>
        ))}
      </div>
    </>
  );
}
