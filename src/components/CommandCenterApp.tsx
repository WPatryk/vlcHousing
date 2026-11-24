"use client";

import { OfflineStatusBar } from "./pwa/OfflineStatusBar";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Milestone, PetTransitStep } from "@/db/schema";
import { SettingsSection } from "./wizard/SettingsSection";
import { RelocationProfileData, DEFAULT_RELOCATION_PROFILE } from "@/lib/calculators/relocation_profile";
import { ToastContainer } from "./ui/ToastContainer";
import { TimelineWorkspace } from "./workspaces/TimelineWorkspace";
import { PetTransitWorkspace } from "./workspaces/PetTransitWorkspace";
import { ValenciaLandingWorkspace } from "./workspaces/ValenciaLandingWorkspace";
import { AppNav, ScreenId } from "./casita/AppNav";
import { PartnerChips } from "./casita/PartnerChips";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { ExpenseSheet, type BillReminder, type MoneyData, type MoneyExpense } from "./money/ExpenseSheet";
import { MonthBudget } from "./money/MonthBudget";
import { IncomeView, type IncomeData } from "./money/IncomeView";
import { SettleUpView, type SettleData } from "./money/SettleUpView";

interface CommandCenterAppProps {
  milestones: Milestone[];
  petSteps: PetTransitStep[];
  initialProfile?: RelocationProfileData;
  money: MoneyData;
  income: IncomeData;
  settle: SettleData;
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
  const { milestones, petSteps, initialProfile, money, income, settle } = props;
  const profile = initialProfile ?? DEFAULT_RELOCATION_PROFILE;
  const { t } = useLanguage();
  const router = useRouter();
  const [screen, setScreen] = useState<ScreenId>("tasks");
  const [addTaskRequest, setAddTaskRequest] = useState(0);
  const [selectedPartner, setSelectedPartner] = useState<string>("all");
  const [activePhaseId] = useState<number>(2);
  const [expenseSheet, setExpenseSheet] = useState<{ expense?: MoneyExpense; bill?: BillReminder }>();
  const [moneyView, setMoneyView] = useState<MoneyView>("budget");
  const [settingsTab, setSettingsTab] = useState<"categories" | "bills">();

  const navigate = (next: ScreenId) => {
    setScreen(next);
    setSettingsTab(undefined);
    setAddTaskRequest(0);
    writeTabToUrl(next);
    // The page may have been open since yesterday; Money needs today's bills and reminders from the server.
    if (next === "money") router.refresh();
  };

  const addTask = () => {
    setScreen("tasks");
    setAddTaskRequest((count) => count + 1);
    writeTabToUrl("tasks");
  };

  const showMoneyView = (view: MoneyView) => {
    setMoneyView(view);
    writeTabToUrl("money", view);
  };

  const openCategories = () => {
    navigate("settings");
    setSettingsTab("categories");
  };

  useEffect(() => {
    const params = new URL(window.location.href).searchParams;
    const tab = params.get("tab");
    if (!tab) return;
    const fromUrl = screenFromTab(tab) ?? "tasks";
    const view = tab === "runway" ? "settle" : fromUrl === "money" ? MONEY_VIEWS.find((id) => id === params.get("view")) ?? "budget" : "budget";
    setScreen(fromUrl);
    setMoneyView(view);
    if (fromUrl !== tab) writeTabToUrl(fromUrl, view);
  }, []);

  const moneyViewTitles: Record<MoneyView, string> = { budget: t.money.budgetView, income: t.money.incomeView, settle: t.money.settleView };
  const comingSoon = <p className="text-fs-base text-muted">{t.shell.comingSoon}</p>;
  const partnerChips = <PartnerChips value={selectedPartner} onChange={setSelectedPartner} />;
  const placeholder = (title: string) => <><SectionHeading title={title} />{comingSoon}</>;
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
    today: () => placeholder(t.shell.today),
    shopping: () => placeholder(t.shell.shopping),
    ideas: () => placeholder(t.shell.ideas),
    calendar: () => calendar(comingSoon),
    tasks: () => calendar(<>
      {partnerChips}
      <TimelineWorkspace milestones={milestones} selectedPartner={selectedPartner} activePhaseId={activePhaseId} addTaskRequest={addTaskRequest} />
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
    papers: () => <><HiddenHeading title={t.shell.papers} />{partnerChips}<ValenciaLandingWorkspace selectedPartner={selectedPartner} /></>,
    pets: () => <><HiddenHeading title={t.shell.pets} /><PetTransitWorkspace petSteps={petSteps} selectedPartner={selectedPartner} profile={profile} /></>,
    settings: () => <SettingsSection key={settingsTab} profile={profile} categories={money.categories} bills={money.bills} today={money.today} initialTab={settingsTab} />,
  };

  return (
    <>
      <OfflineStatusBar />
      <div className="plaster casita-shell text-text font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-paper focus:px-4 focus:py-3 focus:rounded-control">
          {t.shell.skipToContent}
        </a>
        <AppNav section={screen === "tasks" ? "calendar" : screen} onNavigate={navigate} onAddTask={addTask} onAddExpense={() => setExpenseSheet({})} />
        <main id="main" tabIndex={-1} className="casita-main space-y-5">
          {screens[screen]()}
        </main>
        {expenseSheet && <ExpenseSheet money={money} expense={expenseSheet.expense} bill={expenseSheet.bill} onClose={() => setExpenseSheet(undefined)} />}
        <ToastContainer />
      </div>
    </>
  );
}
