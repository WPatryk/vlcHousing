"use client";

import React, { useState } from "react";
import type { ShoppingThing } from "@/db/schema";
import { addThingAction, buyThingAction, deleteThingAction, editThingAction } from "@/app/shopping_actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatAmountInput } from "@/lib/i18n/trip_format";
import { translations, type Language } from "@/lib/i18n/translations";
import { CENTS_PER_EURO, formatCents, MAX_EXPENSE_CENTS, NOTE_MAX_LENGTH, parseAmountCents } from "@/lib/money/expense_rules";
import { ITEM_NAME_MAX_LENGTH } from "@/lib/shopping/items";
import { openThingsTotalCents, THING_LINK_MAX_LENGTH, THING_PRIORITIES, thingRequestId } from "@/lib/shopping/things";
import { showToast } from "@/lib/ui/toast_store";
import type { ExpenseDraft } from "../money/ExpenseSheet";

export type BuyThing = (draft: ExpenseDraft, onSaved: (expenseId: number) => Promise<{ success: boolean }>) => void;

const PRIORITY_KEYS = { high: "priorityHigh", medium: "priorityMedium", low: "priorityLow" } as const;
const clearValidity = (event: React.ChangeEvent<HTMLInputElement>) => event.target.setCustomValidity("");
const saveFailed = () => showToast({ type: "error", message: (lang) => translations[lang].shopping.saveFailed });

function isValidPrice(priceCents: number | undefined) {
  if (!priceCents) return false;
  return priceCents <= MAX_EXPENSE_CENTS;
}

function thingDefaults(thing: ShoppingThing | undefined, language: Language) {
  if (!thing) return { name: undefined, price: "", priority: "medium", link: "", note: "" };
  return { name: thing.name, price: formatAmountInput(thing.priceCents / CENTS_PER_EURO, language), priority: thing.priority, link: thing.link ?? "", note: thing.note ?? "" };
}

function ThingForm({ thing, onDone, onCancel }: { thing?: ShoppingThing; onDone: () => void; onCancel: () => void }) {
  const { t, language } = useLanguage();
  const [isSaving, setIsSaving] = useState(false);
  const defaults = thingDefaults(thing, language);

  const saved = () => {
    if (!thing) showToast({ type: "success", message: (lang) => translations[lang].shopping.thingAdded });
    onDone();
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
    const priceCents = parseAmountCents(field("price").value);
    field("price").setCustomValidity(isValidPrice(priceCents) ? "" : t.money.amountInvalid);
    if (!form.reportValidity()) return;
    const values = { name: field("name").value, priceCents, link: field("link").value.trim(), priority: field("priority").value, note: field("note").value };
    setIsSaving(true);
    const result = await (thing ? editThingAction({ id: thing.id, ...values }) : addThingAction(values)).catch(() => undefined);
    setIsSaving(false);
    if (result?.success) return saved();
    if (!result?.fieldErrors?.link) return saveFailed();
    field("link").setCustomValidity(t.shopping.linkInvalid);
    form.reportValidity();
  };

  const remove = async () => {
    if (!thing || !window.confirm(fillTemplate(t.shopping.deleteThingConfirm, { name: thing.name }))) return;
    const result = await deleteThingAction({ id: thing.id }).catch(() => undefined);
    if (!result?.success) saveFailed();
    onDone();
  };

  return (
    <form className="shopping-form" aria-label={thing ? t.shopping.editThing : t.shopping.addThing} onSubmit={(event) => void submit(event)}>
      <label className="field">{t.shopping.name}
        <input name="name" required maxLength={ITEM_NAME_MAX_LENGTH} autoComplete="off" defaultValue={defaults.name} />
      </label>
      <div className="form-pair">
        <label className="field">{t.shopping.price}
          <input name="price" required inputMode="decimal" autoComplete="off" onChange={clearValidity} defaultValue={defaults.price} />
        </label>
        <label className="field">{t.shopping.priority}
          <select name="priority" defaultValue={defaults.priority}>
            {THING_PRIORITIES.map((priority) => <option key={priority} value={priority}>{t.shopping[PRIORITY_KEYS[priority]]}</option>)}
          </select>
        </label>
      </div>
      <label className="field">{t.shopping.link}
        <input name="link" type="url" maxLength={THING_LINK_MAX_LENGTH} autoComplete="off" onChange={clearValidity} defaultValue={defaults.link} />
      </label>
      <label className="field">{t.shopping.note}
        <input name="note" maxLength={NOTE_MAX_LENGTH} autoComplete="off" defaultValue={defaults.note} />
      </label>
      <div className="row-wrap">
        <button type="submit" className="button-primary" disabled={isSaving}>{thing ? t.shopping.save : t.shopping.addThing}</button>
        <button type="button" className="button-quiet" onClick={onCancel}>{t.shopping.cancel}</button>
        {thing && <button type="button" className="button-quiet" onClick={() => void remove()}>{t.shopping.delete}</button>}
      </div>
    </form>
  );
}

export function ThingsToBuy({ things, onChanged, onBuyThing }: { things: ShoppingThing[]; onChanged: () => void; onBuyThing: BuyThing }) {
  const { t, language } = useLanguage();
  const [editing, setEditing] = useState<number | "new">();
  const open = things.filter((thing) => thing.boughtExpenseId === null);
  const bought = things.filter((thing) => thing.boughtExpenseId !== null);
  const euro = (cents: number) => formatCents(cents, language);
  const done = () => { setEditing(undefined); onChanged(); };

  const buy = (thing: ShoppingThing) => onBuyThing({ note: thing.name, amountCents: thing.priceCents, clientRequestId: thingRequestId(thing.id) }, async (expenseId) => {
    const result = await buyThingAction({ id: thing.id, expenseId });
    if (result.success) onChanged();
    return result;
  });

  return (
    <section className="panel shopping-things" aria-labelledby="shopping-things-title">
      <h2 id="shopping-things-title">{t.shopping.things}</h2>
      {open.length ? (
        <ul>
          {open.map((thing) => (
            <li key={thing.id} className="thing-row">
              <button type="button" className="shopping-name" aria-expanded={editing === thing.id}
                aria-label={fillTemplate(t.shopping.editLabel, { name: thing.name })} onClick={() => setEditing(editing === thing.id ? undefined : thing.id)}>
                {thing.name}
                <small><span className={`tag is-${thing.priority}`}>{fillTemplate(t.shopping.priorityTag, { priority: t.shopping[PRIORITY_KEYS[thing.priority]] })}</span>{thing.note && ` ${thing.note}`}</small>
              </button>
              <span className="amount">{euro(thing.priceCents)}</span>
              <div className="row-wrap thing-actions">
                {thing.link && <a className="inline-link" href={thing.link} target="_blank" rel="noopener noreferrer">{t.shopping.seeOffer}</a>}
                <button type="button" className="button-quiet" aria-label={fillTemplate(t.shopping.markBoughtLabel, { name: thing.name })} onClick={() => buy(thing)}>{t.shopping.markBought}</button>
              </div>
              {editing === thing.id && <div className="shopping-editor"><ThingForm thing={thing} onDone={done} onCancel={() => setEditing(undefined)} /></div>}
            </li>
          ))}
        </ul>
      ) : <p className="meter-note">{t.shopping.empty}</p>}
      <p className="thing-total"><strong>{t.shopping.totalPlanned}</strong><strong className="amount">{euro(openThingsTotalCents(things))}</strong></p>
      {editing === "new"
        ? <ThingForm onDone={done} onCancel={() => setEditing(undefined)} />
        : <button type="button" className="button-quiet" onClick={() => setEditing("new")}>{t.shopping.addThing}</button>}
      {bought.length > 0 && (
        <details>
          <summary>{fillTemplate(t.shopping.boughtThings, { count: bought.length })}</summary>
          <ul>
            {bought.map((thing) => <li key={thing.id} className="thing-row is-bought"><span>{thing.name}</span><span className="amount">{euro(thing.priceCents)}</span></li>)}
          </ul>
        </details>
      )}
    </section>
  );
}
