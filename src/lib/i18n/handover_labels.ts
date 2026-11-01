import { Translations } from "./translations";

export function handoverLabel(value: string, t: Translations): string {
  return (t.handoverLabels as Record<string, string>)[value] ?? value;
}
