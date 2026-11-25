import type { ShoppingItem } from "@/db/schema";
import { isBoughtToday } from "./items";

export type ListItem = Pick<ShoppingItem, "id" | "name" | "amount" | "shop" | "boughtAt">;
export type ItemValues = { id: string; name: string; amount: string; shop: string };
export type PendingAction =
  | { type: "add"; item: ItemValues }
  | { type: "edit"; item: ItemValues }
  | { type: "tick"; id: string; isBought: boolean; at: string }
  | { type: "delete"; id: string };

const shown = ({ id, name, amount, shop }: ItemValues) => ({ id, name: name.trim(), amount: amount.trim() || null, shop: shop.trim() || null });

function applyOne(items: ListItem[], action: PendingAction): ListItem[] {
  switch (action.type) {
    case "add":
      return items.some((item) => item.id === action.item.id) ? items : [...items, { ...shown(action.item), boughtAt: null }];
    case "edit":
      return items.map((item) => (item.id === action.item.id ? { ...item, ...shown(action.item) } : item));
    case "tick":
      return items.map((item) => (item.id === action.id ? { ...item, boughtAt: action.isBought ? action.at : null } : item));
    case "delete":
      return items.filter((item) => item.id !== action.id);
  }
}

export const applyPending = (items: ListItem[], pending: PendingAction[]) => pending.reduce(applyOne, items);

export const listedItems = (items: ListItem[], pending: PendingAction[], today: string) =>
  applyPending(items, pending).filter((item) => item.boughtAt === null || isBoughtToday(item, today));
