"use client";

import { OfflineStatusBar } from "./pwa/OfflineStatusBar";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { Film, Idea, Pet, PetTransitStep, Restaurant } from "@/db/schema";
import { SettingsSection } from "./wizard/SettingsSection";
import type { PetTravelData } from "./pet/PetTravel";
import { ToastContainer } from "./ui/ToastContainer";
import { PetTransitWorkspace } from "./workspaces/PetTransitWorkspace";
import { PapersView, type PaperData } from "./papers/Papers";
import { AppNav, ScreenId } from "./casita/AppNav";
import { PartnerChips } from "./casita/PartnerChips";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { ExpenseSheet, type BillReminder, type ExpenseDraft, type MoneyData, type MoneyExpense } from "./money/ExpenseSheet";
import { MonthBudget } from "./money/MonthBudget";
import { IncomeView, type IncomeData } from "./money/IncomeView";
import { SettleUpView, type SettleData } from "./money/SettleUpView";
import { TodoList, TodoSheet, type TodoData } from "./todos/Todos";
import { CalendarView, EventSheet, type CalendarEvent } from "./calendar/Calendar";
import type { CalendarItem } from "@/lib/calendar";
import { AddShoppingItemDialog, ShoppingList } from "./shopping/ShoppingList";
import { IdeaSheet, IdeasScreen, type IdeasView } from "./ideas/Ideas";
import { Today } from "./today/Today";

interface CommandCenterAppProps {
  todos: TodoData;
  papers: PaperData;
  events: CalendarEvent[];
  ideas: Idea[];
  restaurants: Restaurant[];
  films: Film[];
  petSteps: PetTransitStep[];
  pets: Pet[];
  petTravel: PetTravelData;
  money: MoneyData;
  income: IncomeData;
  settle: SettleData;
  calendarToken?: string;
}

const SCREEN_IDS: ScreenId[] = ["today", "money", "shopping", "calendar", "tasks", "ideas", "papers", "pets", "settings"];
const OLD_TAB_IDS = new Map<string, ScreenId>([["timeline", "tasks"], ["runway", "money"], ["pet-transit", "pets"], ["valencia-landing", "papers"]]);

function screenFromTab(tab: string | null): ScreenId | undefined {
  return tab ? OLD_TAB_IDS.get(tab) ?? SCREEN_IDS.find((id) => id === tab) : undefined;
}

const MONEY_VIEWS = ["budget", "income", "settle"] as const;
type MoneyView = (typeof MONEY_VIEWS)[number];

function writeTabToUrl(screen: ScreenId, view: MoneyView = "budget") {
  const url = new URL(window.location.href);
  url.searchParams.set("tab", screen);
  // Only Money reads `month` (page.tsx), so the URL keeps it only there and a refresh elsewhere never shows another month.
  if (screen !== "money") url.searchParams.delete("month");
  if (view !== "budget") url.searchParams.set("view", view);
  else url.searchParams.delete("view");
  window.history.replaceState({}, "", url.toString());
}

function SectionHeading({ title }: { title: string }) {
  return <h1 className="font-serif text-fs-xl text-cobalt leading-[1.12] text-balance">{title}</h1>;
}

function HiddenHeading({ title }: { title: string }) {
  return <h1 className="sr-only">{title}</h1>;
}

export function CommandCenterApp(props: CommandCenterAppProps) {
  const { todos, papers, events, ideas, restaurants, films, petSteps, pets, petTravel, money, income, settle, calendarToken } = props;
  const { t } = useLanguage();
  const router = useRouter();
  const [screen, setScreen] = useState<ScreenId>("today");
  const [selectedPartner, setSelectedPartner] = useState<string>("all");
  const [todoSheet, setTodoSheet] = useState<{ id?: number }>();
  const [eventSheet, setEventSheet] = useState<{ id?: number }>();
  const [ideaSheet, setIdeaSheet] = useState<{ view: IdeasView; id?: number }>();
  const [ideasView, setIdeasView] = useState<IdeasView>("ideas");
  const [expenseSheet, setExpenseSheet] = useState<{ expense?: MoneyExpense; bill?: BillReminder; draft?: ExpenseDraft; onSaved?: (expenseId: number) => Promise<{ success: boolean }> }>();
  const [moneyView, setMoneyView] = useState<MoneyView>("budget");
  const [settingsTab, setSettingsTab] = useState<"categories" | "bills">();
  const [isAddingShoppingItem, setIsAddingShoppingItem] = useState(false);

  const navigate = (next: ScreenId) => {
    setScreen(next);
    setSettingsTab(undefined);
    writeTabToUrl(next);
    // The page may have been open since yesterday; Money and Today need today's bills and reminders, and ideas have no polling, so all three reload on entry.
    if (next === "money" || next === "ideas" || next === "today") router.refresh();
  };

  const openIdea = (id?: number) => {
    navigate("ideas");
    setIdeasView("ideas");
    setIdeaSheet({ view: "ideas", id });
  };
  const openCalendarItem = ({ kind, id }: CalendarItem) => ({
    bill: openBills, todo: () => setTodoSheet({ id }), event: () => setEventSheet({ id }), idea: () => openIdea(id),
    appointment: () => navigate("papers"), deadline: () => navigate("papers"), petStep: () => navigate("pets"), flight: () => navigate("pets"),
  })[kind]();

  const addTask = () => {
    setScreen("tasks");
    setTodoSheet({});
    writeTabToUrl("tasks");
  };

  const addEvent = () => {
    setScreen("calendar");
    setEventSheet({});
    writeTabToUrl("calendar");
  };

  const openBills = () => {
    navigate("settings");
    setSettingsTab("bills");
  };

  const showMoneyView = (view: MoneyView) => {
    setMoneyView(view);
    writeTabToUrl("money", view);
  };

  const openMoney = (view: MoneyView) => {
    navigate("money");
    showMoneyView(view);
  };

  const logShopping = (note: string) => {
    const food = money.categories.find((category) => !category.parentId && category.name === "Jedzenie");
    const groceries = money.categories.find((category) => category.parentId === food?.id && category.name === "Zakupy spożywcze");
    setExpenseSheet({ draft: { categoryId: groceries?.id ?? money.quickCategoryIds[0], note } });
  };

  const openCategories = () => {
    navigate("settings");
    setSettingsTab("categories");
  };

  useEffect(() => {
    const params = new URL(window.location.href).searchParams;
    const tab = params.get("tab");
    const fromUrl = screenFromTab(tab) ?? "today";
    const view = tab === "runway" ? "settle" : fromUrl === "money" ? MONEY_VIEWS.find((id) => id === params.get("view")) ?? "budget" : "budget";
    setScreen(fromUrl);
    setMoneyView(view);
    // A month left in the URL would follow Today's "open" links into Money and show another month there.
    if ((tab && fromUrl !== tab) || (fromUrl !== "money" && params.has("month"))) writeTabToUrl(fromUrl, view);
  }, []);

  const moneyViewTitles: Record<MoneyView, string> = { budget: t.money.budgetView, income: t.money.incomeView, settle: t.money.settleView };
  const calendarSources = { events, todos: todos.todos, bills: money.bills, ideas, papers: papers.papers, petSteps, flightOn: petTravel.flightOn };
  const partnerChips = <PartnerChips value={selectedPartner} onChange={setSelectedPartner} />;
  const calendar = (body: React.ReactNode) => (
    <>
      <SectionHeading title={t.shell.calendar} />
      <div role="group" aria-label={t.shell.calendarViews} className="switch">
        <button type="button" aria-current={screen === "calendar" ? "page" : undefined} onClick={() => navigate("calendar")}>{t.shell.calendar}</button>
        <button type="button" aria-current={screen === "tasks" ? "page" : undefined} onClick={() => navigate("tasks")}>{t.shell.tasks}</button>
      </div>
      {body}
    </>
  );

  const screens: Record<ScreenId, () => React.ReactNode> = {
    today: () => <Today today={todos.today} sources={calendarSources} money={money} income={income} settle={settle} onOpen={openCalendarItem}
      onEnterBill={(bill) => setExpenseSheet({ bill })} onOpenMoney={openMoney} onNavigate={navigate} />,
    shopping: () => <><SectionHeading title={t.shopping.title} /><ShoppingList onLogExpense={logShopping} onBuyThing={(draft, onSaved) => setExpenseSheet({ draft, onSaved })} /></>,
    ideas: () => <IdeasScreen ideas={ideas} restaurants={restaurants} films={films} view={ideasView} onView={setIdeasView} onOpen={(view, id) => setIdeaSheet({ view, id })} />,
    calendar: () => calendar(<>
      {partnerChips}
      <CalendarView today={todos.today} sources={calendarSources}
        partner={selectedPartner} onOpen={openCalendarItem} />
    </>),
    tasks: () => calendar(<>
      {partnerChips}
      <TodoList data={todos} partner={selectedPartner} onOpen={(id) => setTodoSheet({ id })} />
    </>),
    money: () => (
      <>
        <SectionHeading title={moneyViewTitles[moneyView]} />
        <div role="group" aria-label={t.money.moneyViews} className="switch">
          {MONEY_VIEWS.map((view) => (
            <button key={view} type="button" aria-current={moneyView === view ? "page" : undefined} onClick={() => showMoneyView(view)}>{moneyViewTitles[view]}</button>
          ))}
        </div>
        {moneyView === "settle" && <SettleUpView money={money} income={income} settle={settle} />}
        {moneyView === "income" && <IncomeView income={income} />}
        {moneyView === "budget" && <MonthBudget key={money.month} money={money} onEdit={(expense) => setExpenseSheet({ expense })} onEnterBill={(bill) => setExpenseSheet({ bill })} onOpenCategories={openCategories} />}
      </>
    ),
    papers: () => <><SectionHeading title={t.shell.papers} />{partnerChips}<PapersView data={papers} partner={selectedPartner} /></>,
    pets: () => <><HiddenHeading title={t.shell.pets} /><PetTransitWorkspace petSteps={petSteps} pets={pets} travel={petTravel} /></>,
    settings: () => <SettingsSection key={settingsTab} categories={money.categories} bills={money.bills} today={money.today} initialTab={settingsTab} calendarToken={calendarToken} />,
  };

  return (
    <>
      <OfflineStatusBar />
      <div className="plaster casita-shell text-text font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-paper focus:px-4 focus:py-3 focus:rounded-control">
          {t.shell.skipToContent}
        </a>
        <AppNav section={screen === "tasks" ? "calendar" : screen} onNavigate={navigate} onAddTask={addTask} onAddExpense={() => setExpenseSheet({})} onAddShoppingItem={() => setIsAddingShoppingItem(true)} onAddEvent={addEvent} onAddIdea={() => openIdea()} />
        <main id="main" tabIndex={-1} className="casita-main space-y-5">
          {screens[screen]()}
        </main>
        {todoSheet && <TodoSheet key={todoSheet.id ?? "new"} data={todos} todoId={todoSheet.id} onClose={() => setTodoSheet(undefined)} />}
        {eventSheet && <EventSheet key={eventSheet.id ?? "new"} event={events.find((event) => event.id === eventSheet.id)} onClose={() => setEventSheet(undefined)} />}
        {ideaSheet && <IdeaSheet key={`${ideaSheet.view}-${ideaSheet.id ?? "new"}`} data={{ ideas, restaurants, films }} view={ideaSheet.view} id={ideaSheet.id} onViewChange={setIdeasView} onClose={() => setIdeaSheet(undefined)} />}
        {expenseSheet && <ExpenseSheet money={money} expense={expenseSheet.expense} bill={expenseSheet.bill} draft={expenseSheet.draft} onSaved={expenseSheet.onSaved} onClose={() => setExpenseSheet(undefined)} />}
        {isAddingShoppingItem && <AddShoppingItemDialog onClose={() => setIsAddingShoppingItem(false)} onAdded={() => { setIsAddingShoppingItem(false); navigate("shopping"); }} />}
        <ToastContainer />
      </div>
    </>
  );
}
