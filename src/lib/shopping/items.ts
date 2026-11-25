import { daysBefore, madridDate } from "@/lib/money/expense_rules";

export const ALREADY_ON_LIST = "ALREADY_ON_LIST";
export const ITEM_NAME_MAX_LENGTH = 80;
export const ITEM_DETAIL_MAX_LENGTH = 40;

export function isBoughtToday({ boughtAt }: { boughtAt: string | null }, today: string) {
  return boughtAt !== null && madridDate(boughtAt) === today;
}

export function todaysShopsNote(items: { shop: string | null; boughtAt: string | null }[], today: string) {
  return [...new Set(items.flatMap((item) => (item.shop && isBoughtToday(item, today) ? [item.shop] : [])))].join(", ");
}

const sameName = (a: string, b: string) => a.trim().toLocaleLowerCase("pl") === b.trim().toLocaleLowerCase("pl");

export function isOpenDuplicate(items: { id: string; name: string; boughtAt: string | null }[], name: string, exceptId?: string) {
  return items.some((item) => item.boughtAt === null && item.id !== exceptId && sameName(item.name, name));
}

export const USUAL_ITEMS_DAYS = 90;
const USUAL_ITEMS_MIN_BUYS = 3;
const USUAL_ITEMS_LIMIT = 12;

export function usualItems(items: { name: string; boughtAt: string | null }[], today: string) {
  const firstDay = daysBefore(today, USUAL_ITEMS_DAYS - 1);
  const byName = new Map<string, { name: string; count: number; lastAt: string }>();
  for (const { name, boughtAt } of items) {
    if (boughtAt === null || madridDate(boughtAt) < firstDay) continue;
    const key = name.trim().toLocaleLowerCase("pl");
    const entry = byName.get(key) ?? { name: name.trim(), count: 0, lastAt: boughtAt };
    byName.set(key, { name: boughtAt >= entry.lastAt ? name.trim() : entry.name, count: entry.count + 1, lastAt: boughtAt > entry.lastAt ? boughtAt : entry.lastAt });
  }
  return [...byName.values()]
    .filter(({ count }) => count >= USUAL_ITEMS_MIN_BUYS)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "pl"))
    .slice(0, USUAL_ITEMS_LIMIT)
    .map(({ name }) => name);
}
