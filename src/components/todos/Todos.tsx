"use client";

import React, { useState } from "react";
import type { todoItems, todos } from "@/db/schema";
import {
  addTodoAction, addTodoItemAction, deleteTodoAction, deleteTodoItemAction, editTodoAction, renameTodoItemAction, toggleTodoAction, toggleTodoItemAction,
} from "@/app/todo_actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatShortDate } from "@/lib/i18n/trip_format";
import { translations } from "@/lib/i18n/translations";
import { NOTE_MAX_LENGTH, OWNERS, REPEATS, TITLE_MAX_LENGTH, type Repeat } from "@/lib/calendar";
import { EXPENSE_CHANGED } from "@/lib/money/expense_rules";
import { showToast } from "@/lib/ui/toast_store";
import { CasitaIcon } from "../casita/CasitaIcon";

export type Todo = typeof todos.$inferSelect;
export type TodoItem = typeof todoItems.$inferSelect;
export interface TodoData { today: string; todos: Todo[]; items: TodoItem[] }
type Result = { success: boolean; error?: string };
type ToastKey = "added" | "saved" | "deleted";

async function save(action: () => Promise<Result>, done?: ToastKey) {
  const result: Result = await action().catch(() => ({ success: false }));
  if (!result.success) showToast({ type: "error", message: (language) => translations[language].todos[result.error === EXPENSE_CHANGED ? "changed" : "failed"] });
  else if (done) showToast({ type: "success", message: (language) => translations[language].todos[done] });
  return result.success;
}

function useOwnerLabel() {
  const { t } = useLanguage();
  return (owner: Todo["assignedTo"]) => ({ Patryk: t.common.patryk, Marlena: t.common.marlena, Both: t.common.both })[owner];
}

const byDate = (a: Todo, b: Todo) => Number(!a.dueOn) - Number(!b.dueOn) || (a.dueOn ?? "").localeCompare(b.dueOn ?? "") || a.id - b.id;

export function TodoList({ data, partner, onOpen }: { data: TodoData; partner: string; onOpen: (id: number) => void }) {
  const { t } = useLanguage();
  const shown = data.todos.filter((todo) => partner === "all" || todo.assignedTo === partner || todo.assignedTo === "Both");
  const open = shown.filter((todo) => !todo.doneAt).sort(byDate);
  const done = shown.filter((todo) => todo.doneAt).sort((a, b) => b.doneAt!.localeCompare(a.doneAt!));
  const card = (todo: Todo) => <TodoCard key={todo.id} todo={todo} items={data.items.filter((item) => item.todoId === todo.id)} today={data.today} onOpen={onOpen} />;

  return (
    <div className="space-y-3">
      {open.length ? <ul className="todo-list">{open.map(card)}</ul> : <p className="text-fs-base text-muted">{t.todos.empty}</p>}
      {done.length > 0 && (
        <details className="category-group">
          <summary>{fillTemplate(t.todos.done, { count: done.length })}</summary>
          <ul className="todo-list">{done.map(card)}</ul>
        </details>
      )}
    </div>
  );
}

function TodoCard({ todo, items, today, onOpen }: { todo: Todo; items: TodoItem[]; today: string; onOpen: (id: number) => void }) {
  const { t, language } = useLanguage();
  const ownerLabel = useOwnerLabel();
  const isDone = Boolean(todo.doneAt);
  const isOverdue = !isDone && todo.dueOn !== null && todo.dueOn < today;
  const details = [
    ownerLabel(todo.assignedTo),
    todo.dueOn ? formatShortDate(todo.dueOn, language) : t.todos.noDate,
    todo.repeat && t.todos[todo.repeat],
    items.length > 0 && fillTemplate(t.todos.progress, { done: items.filter((item) => item.isDone).length, total: items.length }),
  ].filter(Boolean).join(" · ");

  return (
    <li className="todo-card">
      <label className="todo-tick">
        <input type="checkbox" checked={isDone} aria-label={fillTemplate(isDone ? t.todos.markNotDone : t.todos.markDone, { title: todo.title })}
          onChange={() => void save(() => toggleTodoAction({ id: todo.id, updatedAt: todo.updatedAt }))} />
      </label>
      <button type="button" className="todo-open" aria-label={fillTemplate(t.todos.open, { title: todo.title })} onClick={() => onOpen(todo.id)}>
        <strong className={isDone ? "line-through text-muted" : undefined}>{todo.title}</strong>
        <small>{isOverdue && <span className="is-overdue">{t.todos.overdue} · </span>}{details}</small>
      </button>
    </li>
  );
}

export function TodoSheet({ data, todoId, onClose }: { data: TodoData; todoId?: number; onClose: () => void }) {
  const { t } = useLanguage();
  const ownerLabel = useOwnerLabel();
  // The inputs keep the values they opened with, so a refresh while the sheet is open must not move the loaded version.
  const [todo] = useState(() => data.todos.find((candidate) => candidate.id === todoId));
  const [repeat, setRepeat] = useState<Repeat | "">(todo?.repeat ?? "");
  const [isSaving, setIsSaving] = useState(false);

  const run = async (action: () => Promise<Result>, done?: ToastKey) => {
    setIsSaving(true);
    const isSaved = await save(action, done);
    setIsSaving(false);
    return isSaved;
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const values = {
      title: String(fields.get("title")), assignedTo: String(fields.get("assignedTo")), dueOn: String(fields.get("dueOn")), repeat, note: String(fields.get("note")),
    };
    void run(() => todo ? editTodoAction({ ...values, id: todo.id, updatedAt: todo.updatedAt }) : addTodoAction(values), todo ? "saved" : "added").then((isSaved) => { if (isSaved) onClose(); });
  };

  const remove = () => {
    if (todo && window.confirm(fillTemplate(t.todos.deleteConfirm, { title: todo.title }))) {
      void run(() => deleteTodoAction({ id: todo.id }), "deleted").then((isDeleted) => { if (isDeleted) onClose(); });
    }
  };

  return (
    <dialog ref={(dialog) => { if (dialog && !dialog.open) dialog.showModal(); }} aria-labelledby="todo-sheet-title" className="expense-sheet" onClose={onClose}>
      <div className="expense-form">
        <div className="shell-menu-head">
          <h2 id="todo-sheet-title">{todo ? t.todos.edit : t.todos.add}</h2>
          <button type="button" className="icon-button" aria-label={t.shell.close} onClick={onClose}><CasitaIcon name="close" /></button>
        </div>
        <form className="category-form" onSubmit={submit}>
          <label className="field">{t.todos.name}<input name="title" required maxLength={TITLE_MAX_LENGTH} autoComplete="off" autoFocus={!todo} defaultValue={todo?.title} /></label>
          <fieldset>
            <legend>{t.todos.for}</legend>
            <div className="row-wrap">
              {OWNERS.map((owner) => (
                <label key={owner} className="choice">
                  <input type="radio" name="assignedTo" value={owner} defaultChecked={owner === (todo?.assignedTo ?? "Both")} />
                  <span>{ownerLabel(owner)}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="form-pair">
            <label className="field">{t.todos.date}<input type="date" name="dueOn" required={repeat !== ""} defaultValue={todo?.dueOn ?? ""} /></label>
            <label className="field">
              {t.todos.repeat}
              <select value={repeat} onChange={(event) => setRepeat(event.target.value as Repeat | "")}>
                <option value="">{t.todos.repeatNone}</option>
                {REPEATS.map((option) => <option key={option} value={option}>{t.todos[option]}</option>)}
              </select>
            </label>
          </div>
          {repeat && <p className="text-fs-sm text-muted">{t.todos.repeatNeedsDate}</p>}
          <label className="field">{t.todos.note}<textarea name="note" maxLength={NOTE_MAX_LENGTH} defaultValue={todo?.note ?? ""} /></label>
          <div className="row-wrap">
            <button type="submit" className="button-primary" disabled={isSaving}>{todo ? t.todos.save : t.todos.addButton}</button>
            <button type="button" className="button-quiet" onClick={onClose}>{t.todos.cancel}</button>
          </div>
        </form>
        {todo && <Checklist todoId={todo.id} items={data.items.filter((item) => item.todoId === todo.id)} run={run} />}
        {todo && <div><button type="button" className="button-quiet" disabled={isSaving} onClick={remove}>{t.todos.delete}</button></div>}
      </div>
    </dialog>
  );
}

function Checklist({ todoId, items, run }: { todoId: number; items: TodoItem[]; run: (action: () => Promise<Result>) => Promise<boolean> }) {
  const { t } = useLanguage();

  const add = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const title = String(new FormData(form).get("title"));
    void run(() => addTodoItemAction({ todoId, title })).then((isAdded) => { if (isAdded) form.reset(); });
  };

  return (
    <section aria-labelledby="todo-checklist-title" className="todo-checklist">
      <h3 id="todo-checklist-title">{t.todos.checklist}</h3>
      <ul>
        {items.map((item) => (
          <li key={item.id} className="todo-item">
            <label className="todo-tick">
              <input type="checkbox" checked={item.isDone} aria-label={fillTemplate(t.todos.tickItem, { title: item.title })}
                onChange={() => void run(() => toggleTodoItemAction({ id: item.id }))} />
            </label>
            <input aria-label={fillTemplate(t.todos.itemName, { title: item.title })} maxLength={TITLE_MAX_LENGTH} defaultValue={item.title}
              onBlur={(event) => { const title = event.target.value.trim(); if (title && title !== item.title) void run(() => renameTodoItemAction({ id: item.id, title })); }} />
            <button type="button" className="icon-button" aria-label={fillTemplate(t.todos.deleteItem, { title: item.title })} onClick={() => void run(() => deleteTodoItemAction({ id: item.id }))}>
              <CasitaIcon name="close" />
            </button>
          </li>
        ))}
      </ul>
      <form className="todo-item" onSubmit={add}>
        <input name="title" aria-label={t.todos.newItem} placeholder={t.todos.newItem} required maxLength={TITLE_MAX_LENGTH} autoComplete="off" />
        <button type="submit" className="button-quiet">{t.todos.addItem}</button>
      </form>
    </section>
  );
}
