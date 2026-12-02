"use client";

import React, { useCallback, useEffect, useState } from "react";
import { addShoppingItemAction, deleteShoppingItemAction, editShoppingItemAction, listShoppingAction, tickShoppingItemAction } from "@/app/shopping_actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate } from "@/lib/i18n/trip_format";
import { translations } from "@/lib/i18n/translations";
import { VALIDATION_FAILED } from "@/lib/actions/safe_action";
import { ALREADY_ON_LIST, ITEM_DETAIL_MAX_LENGTH, isBoughtToday, isOpenDuplicate, ITEM_NAME_MAX_LENGTH, todaysShopsNote } from "@/lib/shopping/items";
import { madridDate } from "@/lib/money/expense_rules";
import { applyPending, listedItems, type ListItem, type PendingAction } from "@/lib/shopping/pending";
import { showToast } from "@/lib/ui/toast_store";
import type { ShoppingThing } from "@/db/schema";
import { CasitaIcon } from "../casita/CasitaIcon";
import { EditSheet } from "../casita/EditSheet";
import { ThingsToBuy, type BuyThing } from "./ThingsToBuy";

const REFRESH_INTERVAL_MS = 5_000;
const SHOPS_LIST_ID = "shopping-shops";
const QUEUE_KEY = "casita.shopping.queue";
const LIST_KEY = "casita.shopping.list";
const QUEUE_EVENT = "casita:shopping-queue";
const PERMANENT_REFUSALS = [ALREADY_ON_LIST, VALIDATION_FAILED];

type ShoppingList = { items: ListItem[]; shops: string[]; usual: string[]; things: ShoppingThing[] };

function readStored<T>(key: string): T | undefined {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : undefined;
  } catch {
    return undefined;
  }
}

function store(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage blocked or full: the queue still works for this visit.
  }
}

let queue: PendingAction[] = readStored<PendingAction[]>(QUEUE_KEY) ?? [];
let sentCount = 0;
let confirmed: PendingAction[] = [];
let flushing: Promise<void> | undefined;

function setQueue(next: PendingAction[]) {
  queue = next;
  store(QUEUE_KEY, queue);
  window.dispatchEvent(new Event(QUEUE_EVENT));
}

function send(action: PendingAction) {
  switch (action.type) {
    case "add": return addShoppingItemAction(action.item);
    case "edit": return editShoppingItemAction(action.item);
    case "tick": return tickShoppingItemAction({ id: action.id, isBought: action.isBought });
    case "delete": return deleteShoppingItemAction({ id: action.id });
  }
}

export function flushQueue() {
  flushing ??= (async () => {
    while (queue.length) {
      const result = await send(queue[0]).catch(() => undefined);
      if (!result || (!result.success && !PERMANENT_REFUSALS.includes(result.error))) return;
      if (result.success) confirmed = [...confirmed, queue[0]];
      else {
        const key = result.error === ALREADY_ON_LIST ? "alreadyOnList" : "saveFailed";
        showToast({ type: "error", message: (lang) => translations[lang].shopping[key] });
      }
      sentCount++;
      setQueue(queue.slice(1));
    }
  })().finally(() => { flushing = undefined; });
  return flushing;
}

export function enqueue(action: PendingAction) {
  setQueue([...queue, action]);
  void flushQueue();
}

if (typeof window !== "undefined") window.addEventListener("online", () => void flushQueue());

interface ItemFormProps {
  item?: ListItem;
  items: ListItem[];
  shops: string[];
  onDone: () => void;
  onCancel?: () => void;
}

function itemDefaults(item: ListItem | undefined) {
  if (!item) return { name: undefined, amount: "", shop: "" };
  return { name: item.name, amount: item.amount ?? "", shop: item.shop ?? "" };
}

function wouldDuplicateOpenItem(items: ListItem[], name: string, item: ListItem | undefined) {
  if (item?.boughtAt) return false;
  return isOpenDuplicate(items, name, item?.id);
}

function ItemForm({ item, items, shops, onDone, onCancel }: ItemFormProps) {
  const { t } = useLanguage();
  const defaults = itemDefaults(item);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const field = (name: string) => (form.elements.namedItem(name) as HTMLInputElement).value;
    const nameInput = form.elements.namedItem("name") as HTMLInputElement;
    nameInput.setCustomValidity(nameInput.value.trim() ? "" : t.shopping.nameRequired);
    if (!form.reportValidity()) return;
    const values = { id: item?.id ?? crypto.randomUUID(), name: field("name"), amount: field("amount"), shop: field("shop") };
    if (wouldDuplicateOpenItem(items, values.name, item)) {
      return showToast({ type: "error", message: (lang) => translations[lang].shopping.alreadyOnList });
    }
    enqueue(item ? { type: "edit", item: values } : { type: "add", item: values });
    if (!item) {
      form.reset();
      showToast({ type: "success", message: (lang) => translations[lang].shopping.added });
    }
    onDone();
  };

  const remove = () => {
    enqueue({ type: "delete", id: item!.id });
    onDone();
  };

  return (
    <form className="shopping-form" aria-label={item ? t.shopping.editTitle : t.shopping.addTitle} onSubmit={submit}>
      <label className="field">{t.shopping.name}
        <input name="name" required maxLength={ITEM_NAME_MAX_LENGTH} autoComplete="off" defaultValue={defaults.name} onChange={(event) => event.target.setCustomValidity("")} />
      </label>
      <div className="form-pair">
        <label className="field">{t.shopping.amount}
          <input name="amount" maxLength={ITEM_DETAIL_MAX_LENGTH} autoComplete="off" defaultValue={defaults.amount} />
        </label>
        <label className="field">{t.shopping.shop}
          <input name="shop" maxLength={ITEM_DETAIL_MAX_LENGTH} autoComplete="off" list={SHOPS_LIST_ID} defaultValue={defaults.shop} />
        </label>
      </div>
      {!item && <datalist id={SHOPS_LIST_ID}>{shops.map((shop) => <option key={shop} value={shop} />)}</datalist>}
      <div className="row-wrap">
        <button type="submit" className="button-primary">{item ? t.shopping.save : t.shopping.add}</button>
        {onCancel && <button type="button" className="button-quiet" onClick={onCancel}>{t.shopping.cancel}</button>}
        {item && <button type="button" className="button-quiet" onClick={remove}>{t.shopping.delete}</button>}
      </div>
    </form>
  );
}

export function AddShoppingItemDialog({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const { t } = useLanguage();
  const [list, setList] = useState(() => readStored<ShoppingList>(LIST_KEY));
  useEffect(() => {
    void listShoppingAction().then((result) => { if (result.success) setList(result.data); }).catch(() => undefined);
  }, []);
  return (
    <EditSheet labelledBy="shopping-add-title" className="shell-menu shopping-dialog" onClose={onClose}>
      <div className="shell-menu-inner">
        <h2 id="shopping-add-title" className="shopping-dialog-title">{t.shopping.addTitle}</h2>
        <ItemForm items={applyPending(list?.items ?? [], queue)} shops={list?.shops ?? []} onDone={onAdded} onCancel={onClose} />
      </div>
    </EditSheet>
  );
}

export function splitByBought(items: ListItem[]) {
  return { toBuy: items.filter((item) => !item.boughtAt), bought: items.filter((item) => item.boughtAt) };
}

export function useShoppingList() {
  const [list, setList] = useState<ShoppingList>();
  const [pending, setPending] = useState<PendingAction[]>([]);
  const refresh = useCallback(async () => {
    await flushQueue();
    const sentBefore = sentCount;
    const result = await listShoppingAction().catch(() => undefined);
    if (!result?.success || sentCount !== sentBefore) return;
    confirmed = [];
    setList(result.data);
    setPending(queue);
    store(LIST_KEY, result.data);
  }, []);
  useEffect(() => {
    const cached = readStored<ShoppingList>(LIST_KEY);
    if (cached) setList((current) => current ?? { ...cached, usual: cached.usual ?? [], things: cached.things ?? [] });
    const syncPending = () => setPending([...confirmed, ...queue]);
    syncPending();
    const refreshIfVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    refreshIfVisible();
    const timer = window.setInterval(refreshIfVisible, REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", refreshIfVisible);
    window.addEventListener("online", refreshIfVisible);
    window.addEventListener(QUEUE_EVENT, syncPending);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshIfVisible);
      window.removeEventListener("online", refreshIfVisible);
      window.removeEventListener(QUEUE_EVENT, syncPending);
    };
  }, [refresh]);
  const today = madridDate(new Date().toISOString());
  return { list: list && { ...list, items: listedItems(list.items, pending, today) }, today, refresh };
}

export function ShoppingList({ onLogExpense, onBuyThing }: { onLogExpense: (note: string) => void; onBuyThing: BuyThing }) {
  const { t } = useLanguage();
  const { list, today, refresh } = useShoppingList();
  const [shopFilter, setShopFilter] = useState("");
  const [editingId, setEditingId] = useState<string>();
  if (!list) return null;

  const listShops = [...new Set(list.items.flatMap((item) => (item.shop ? [item.shop] : [])))].sort();
  const shop = listShops.includes(shopFilter) ? shopFilter : "";
  const { toBuy, bought } = splitByBought(list.items.filter((item) => !shop || item.shop === shop));
  const closeEditor = () => { setEditingId(undefined); void refresh(); };

  const tick = (item: ListItem, { isBought }: { isBought: boolean }) => {
    enqueue({ type: "tick", id: item.id, isBought, at: new Date().toISOString() });
    void refresh();
  };

  const addUsual = (name: string) => {
    enqueue({ type: "add", item: { id: crypto.randomUUID(), name, amount: "", shop: "" } });
    showToast({ type: "success", message: (lang) => translations[lang].shopping.added });
    void refresh();
  };

  const rows = (items: ListItem[]) => (items.length ? (
    <ul>
      {items.map((item) => (
        <li key={item.id} className={`shopping-row${item.boughtAt ? " is-bought" : ""}`}>
          <label className="shopping-check">
            <input type="checkbox" checked={Boolean(item.boughtAt)} aria-label={item.name} onChange={(event) => tick(item, { isBought: event.target.checked })} />
          </label>
          <button type="button" className="shopping-name" aria-expanded={editingId === item.id}
            aria-label={fillTemplate(t.shopping.editLabel, { name: item.name })} onClick={() => setEditingId(editingId === item.id ? undefined : item.id)}>
            {item.name}{item.shop && <small>{item.shop}</small>}
          </button>
          <span className="shopping-amount">{item.amount}</span>
          {editingId === item.id && <div className="shopping-editor"><ItemForm item={item} items={list.items} shops={list.shops} onDone={closeEditor} onCancel={() => setEditingId(undefined)} /></div>}
        </li>
      ))}
    </ul>
  ) : <p className="meter-note">{t.shopping.empty}</p>);

  return (
    <>
      <p className="meter-note">{fillTemplate(t.shopping.summary, { open: toBuy.length, bought: bought.length })}</p>
      <div className="shopping-split">
        <div className="shopping-side">
          <section className="panel" aria-labelledby="shopping-shops-title">
            <h2 id="shopping-shops-title">{t.shopping.shops}</h2>
            <div role="group" aria-label={t.shopping.shopFilter} className="row-wrap">
              {["", ...listShops].map((name) => (
                <button key={name} type="button" className="chip" aria-pressed={shop === name} onClick={() => setShopFilter(name)}>{name || t.shopping.allShops}</button>
              ))}
            </div>
          </section>
          {list.usual.length > 0 && (
            <section className="panel shopping-usual" aria-labelledby="shopping-usual-title">
              <h2 id="shopping-usual-title">{t.shopping.usual}</h2>
              <div className="row-wrap">
                {list.usual.map((name) => {
                  const isListed = isOpenDuplicate(list.items, name);
                  return (
                    <button key={name} type="button" className="chip usual-chip" disabled={isListed} onClick={() => addUsual(name)}>
                      <CasitaIcon name={isListed ? "check" : "plus"} />{name}
                    </button>
                  );
                })}
              </div>
            </section>
          )}
          <ThingsToBuy things={list.things} onChanged={() => void refresh()} onBuyThing={onBuyThing} />
        </div>
        <div className="shopping-main">
          <section className="panel">
            <ItemForm items={list.items} shops={list.shops} onDone={() => void refresh()} />
          </section>
          <section className="panel" aria-labelledby="shopping-to-buy-title">
            <h2 id="shopping-to-buy-title">{t.shopping.toBuy}</h2>
            {rows(toBuy)}
          </section>
          <section className="panel" aria-labelledby="shopping-bought-title">
            <h2 id="shopping-bought-title">{t.shopping.boughtToday}</h2>
            {rows(bought)}
            <button type="button" className="button-primary w-full mt-3" disabled={!list.items.some((item) => isBoughtToday(item, today))}
              onClick={() => onLogExpense(todaysShopsNote(list.items, today))}>{t.shopping.logExpense}</button>
          </section>
        </div>
      </div>
    </>
  );
}
