"use client";

import React, { useState } from "react";
import type { events } from "@/db/schema";
import { addEventAction, deleteEventAction, editEventAction } from "@/app/event_actions";
import { calendarEntries, overdueTodos, NOTE_MAX_LENGTH, OWNERS, REMINDERS, REPEATS, TITLE_MAX_LENGTH, type CalendarItem, type CalendarSources } from "@/lib/calendar";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatMonthName, formatShortDate, formatWeekday } from "@/lib/i18n/trip_format";
import { translations, type Language } from "@/lib/i18n/translations";
import { daysBefore, EXPENSE_CHANGED, formatCents } from "@/lib/money/expense_rules";
import { addMonths, daysInMonth, shiftMonths } from "@/lib/money/month_budget";
import { showToast } from "@/lib/ui/toast_store";
import { CasitaIcon } from "../casita/CasitaIcon";

export type CalendarEvent = typeof events.$inferSelect;
type Open = (item: CalendarItem) => void;

const DAYS_PER_WEEK = 7;
const FIRST_MONDAY = "2024-01-01";
export const byDate = (items: CalendarItem[]) => items.reduce((days, item) => days.set(item.date, [...(days.get(item.date) ?? []), item]), new Map<string, CalendarItem[]>());
const isForPartner = (who: CalendarItem["who"], partner: string) => partner === "all" || who === partner || who === "Both";
const dayTitle = (date: string, language: Language) => `${formatWeekday(date, language)} ${formatShortDate(date, language)}`;
const ENTRY_COLOURS: Partial<Record<CalendarItem["kind"], string>> = { bill: "is-clay", appointment: "is-clay", deadline: "is-clay", petStep: "is-green", flight: "is-green" };

export function EntryButton({ item, onOpen, isDateShown = false }: { item: CalendarItem; onOpen: Open; isDateShown?: boolean }) {
  const { t, language } = useLanguage();
  const time = isDateShown ? formatShortDate(item.date, language) : item.time;
  const detail = item.kind === "bill" ? (item.amountCents == null ? t.money.enterAmount : formatCents(item.amountCents, language)) : time;
  return (
    <button type="button" className={`calendar-entry ${ENTRY_COLOURS[item.kind] ?? ""}`} onClick={() => onOpen(item)}>
      {detail && <span>{detail}</span>} {item.kind === "flight" ? t.petTransit.flightTitle : item.title}
    </button>
  );
}

/** Overdue to-dos on top, then one section per day that has entries. */
export function AgendaDays({ today, overdue, days, onOpen, isInCard = false }: { today: string; overdue: CalendarItem[]; days: Map<string, CalendarItem[]>; onOpen: Open; isInCard?: boolean }) {
  const { t, language } = useLanguage();
  const Heading = isInCard ? "h3" : "h2";
  return (
    <>
      {overdue.length > 0 && (
        <section className="calendar-day" aria-label={t.calendar.overdue}>
          <Heading className="is-overdue">{t.calendar.overdue}</Heading>
          <ul>{overdue.map((item) => <li key={item.id}><EntryButton item={item} onOpen={onOpen} isDateShown /></li>)}</ul>
        </section>
      )}
      {[...days].map(([date, items]) => (
        <section key={date} className="calendar-day" aria-label={dayTitle(date, language)}>
          <Heading aria-current={date === today ? "date" : undefined}>{dayTitle(date, language)}</Heading>
          <ul>{items.map((item) => <li key={`${item.kind}-${item.id}`}><EntryButton item={item} onOpen={onOpen} /></li>)}</ul>
        </section>
      ))}
    </>
  );
}

export function CalendarView({ today, sources, partner, onOpen }: { today: string; sources: CalendarSources; partner: string; onOpen: Open }) {
  const { t, language } = useLanguage();
  const [monthsShown, setMonthsShown] = useState(1);
  const [month, setMonth] = useState(today.slice(0, 7));
  const entries = (from: string, until: string) => calendarEntries(sources, from, until).filter((item) => isForPartner(item.who, partner));
  const overdue = overdueTodos(sources.todos, today).filter((item) => isForPartner(item.who, partner));
  const agenda = byDate(entries(today, daysBefore(shiftMonths(today, monthsShown), 1)));

  const monthStart = `${month}-01`;
  const inMonth = byDate(entries(monthStart, `${month}-${daysInMonth(month)}`));
  const leadingBlanks = (new Date(monthStart).getUTCDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;
  const days = Array.from({ length: daysInMonth(month) }, (_, index) => daysBefore(monthStart, -index));

  return (
    <>
      <div className="calendar-agenda space-y-4">
        <AgendaDays today={today} overdue={overdue} days={agenda} onOpen={onOpen} />
        {agenda.size === 0 && <p className="text-fs-base text-muted">{t.calendar.empty}</p>}
        <button type="button" className="button-quiet" onClick={() => setMonthsShown(monthsShown + 1)}>{t.money.nextMonth}</button>
      </div>

      <div className="calendar-month space-y-3">
        <nav className="month-nav" aria-label={t.money.monthNav}>
          <button type="button" className="icon-button" aria-label={t.money.previousMonth} onClick={() => setMonth(addMonths(month, -1))}>‹</button>
          <p aria-live="polite">{formatMonthName(month, language)}</p>
          <button type="button" className="icon-button" aria-label={t.money.nextMonth} onClick={() => setMonth(addMonths(month, 1))}>›</button>
        </nav>
        <div className="calendar-grid">
          {Array.from({ length: DAYS_PER_WEEK }, (_, index) => <b key={index} aria-hidden="true">{formatWeekday(daysBefore(FIRST_MONDAY, -index), language)}</b>)}
          {Array.from({ length: leadingBlanks }, (_, index) => <span key={`blank-${index}`} />)}
          {days.map((date) => (
            <section key={date} className="calendar-cell" aria-label={dayTitle(date, language)} aria-current={date === today ? "date" : undefined}>
              <span>{Number(date.slice(8))}</span>
              {inMonth.get(date)?.map((item) => <EntryButton key={`${item.kind}-${item.id}`} item={item} onOpen={onOpen} />)}
            </section>
          ))}
        </div>
      </div>
    </>
  );
}

export function EventSheet({ event, onClose }: { event?: CalendarEvent; onClose: () => void }) {
  const { t } = useLanguage();
  const [isSaving, setIsSaving] = useState(false);
  const ownerLabel = (owner: CalendarEvent["assignedTo"]) => ({ Patryk: t.common.patryk, Marlena: t.common.marlena, Both: t.common.both })[owner];

  const run = async (action: () => Promise<{ success: boolean; error?: string }>, done: (language: keyof typeof translations) => string) => {
    setIsSaving(true);
    const result: { success: boolean; error?: string } = await action().catch(() => ({ success: false }));
    setIsSaving(false);
    if (!result.success) return showToast({ type: "error", message: (language) => translations[language].events[result.error === EXPENSE_CHANGED ? "changed" : "failed"] });
    showToast({ type: "success", message: done });
    onClose();
  };

  const submit = (formEvent: React.FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    const values = Object.fromEntries(new FormData(formEvent.currentTarget));
    void run(() => event ? editEventAction({ ...values, id: event.id, updatedAt: event.updatedAt }) : addEventAction(values),
      (language) => event ? translations[language].todos.saved : translations[language].events.added);
  };

  const remove = () => {
    if (event && window.confirm(fillTemplate(t.events.deleteConfirm, { title: event.title }))) {
      void run(() => deleteEventAction({ id: event.id }), (language) => translations[language].events.deleted);
    }
  };

  return (
    <dialog ref={(dialog) => { if (dialog && !dialog.open) dialog.showModal(); }} aria-labelledby="event-sheet-title" className="expense-sheet" onClose={onClose}>
      <div className="expense-form">
        <div className="shell-menu-head">
          <h2 id="event-sheet-title">{event ? t.events.edit : t.events.add}</h2>
          <button type="button" className="icon-button" aria-label={t.shell.close} onClick={onClose}><CasitaIcon name="close" /></button>
        </div>
        <form className="category-form" onSubmit={submit}>
          <label className="field">{t.events.name}<input name="title" required maxLength={TITLE_MAX_LENGTH} autoComplete="off" autoFocus={!event} defaultValue={event?.title} /></label>
          <fieldset>
            <legend>{t.todos.for}</legend>
            <div className="row-wrap">
              {OWNERS.map((owner) => (
                <label key={owner} className="choice">
                  <input type="radio" name="assignedTo" value={owner} defaultChecked={owner === (event?.assignedTo ?? "Both")} />
                  <span>{ownerLabel(owner)}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="form-pair">
            <label className="field">{t.todos.date}<input type="date" name="date" required defaultValue={event?.date} /></label>
            <label className="field">{t.events.time}<input type="time" name="startTime" defaultValue={event?.startTime ?? ""} /></label>
          </div>
          <div className="form-pair">
            <label className="field">
              {t.todos.repeat}
              <select name="repeat" defaultValue={event?.repeat ?? ""}>
                <option value="">{t.todos.repeatNone}</option>
                {REPEATS.map((option) => <option key={option} value={option}>{t.todos[option]}</option>)}
              </select>
            </label>
            <label className="field">
              {t.events.reminder}
              <select name="reminder" defaultValue={event?.reminder ?? "1d"}>
                {REMINDERS.map((option) => <option key={option} value={option}>{t.events[option]}</option>)}
              </select>
            </label>
          </div>
          <label className="field">{t.todos.note}<textarea name="note" maxLength={NOTE_MAX_LENGTH} defaultValue={event?.note ?? ""} /></label>
          <div className="row-wrap">
            <button type="submit" className="button-primary" disabled={isSaving}>{event ? t.todos.save : t.events.addButton}</button>
            <button type="button" className="button-quiet" onClick={onClose}>{t.todos.cancel}</button>
          </div>
        </form>
        {event && <div><button type="button" className="button-quiet" disabled={isSaving} onClick={remove}>{t.events.delete}</button></div>}
      </div>
    </dialog>
  );
}
