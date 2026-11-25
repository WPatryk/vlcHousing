export const IDEA_TYPES = ["jedzenie", "targ", "wycieczka", "kultura", "ruch"] as const;
export type IdeaType = (typeof IDEA_TYPES)[number];
export const IDEA_TEXT_MAX_LENGTH = 200;
export const IDEA_LINK_MAX_LENGTH = 2_000;

const MAPS_SEARCH_URL = "https://www.google.com/maps/search/?api=1&query=";

function httpUrl(text: string) {
  try {
    const url = new URL(text);
    return url.protocol === "http:" || url.protocol === "https:" ? text : undefined;
  } catch {
    return undefined;
  }
}

/** A pasted http(s) link opens as it is; any other text opens a Google Maps search. */
export function placeUrl(place: string) {
  const text = place.trim();
  return httpUrl(text) ?? MAPS_SEARCH_URL + encodeURIComponent(text);
}

/** Open ideas of the chosen type newest first; every done idea by latest done date. */
export function listIdeas<T extends { id: number; type: IdeaType; doneOn: string | null }>(ideas: T[], type?: IdeaType) {
  return {
    open: ideas.filter((idea) => !idea.doneOn && (!type || idea.type === type)).sort((a, b) => b.id - a.id),
    done: ideas.filter((idea) => idea.doneOn).sort((a, b) => b.doneOn!.localeCompare(a.doneOn!) || b.id - a.id),
  };
}
