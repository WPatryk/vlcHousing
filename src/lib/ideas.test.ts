import { describe, expect, it } from "vitest";
import { listIdeas, placeUrl } from "./ideas";

describe("placeUrl", () => {
  it("opens a Google Maps search for a plain place name", () => {
    expect(placeUrl("Mercado de Colón & Ruzafa, Walencja")).toBe("https://www.google.com/maps/search/?api=1&query=Mercado%20de%20Col%C3%B3n%20%26%20Ruzafa%2C%20Walencja");
  });

  it("uses a pasted http(s) link as it is", () => {
    expect(placeUrl("  https://maps.app.goo.gl/AbC123  ")).toBe("https://maps.app.goo.gl/AbC123");
  });

  it("searches for anything that is not an http(s) link", () => {
    expect(placeUrl("javascript:alert(1)")).toBe("https://www.google.com/maps/search/?api=1&query=javascript%3Aalert(1)");
  });
});

const idea = (id: number, type: "jedzenie" | "targ", doneOn: string | null = null, plannedOn: string | null = null, plannedTime: string | null = null) => ({ id, type, doneOn, plannedOn, plannedTime });

describe("listIdeas", () => {
  it("lists open ideas newest first and done ones by latest done date", () => {
    const ideas = [idea(1, "jedzenie"), idea(3, "targ"), idea(2, "targ", "2026-11-10"), idea(4, "jedzenie", "2026-11-20")];

    expect(listIdeas(ideas)).toEqual({ open: [idea(3, "targ"), idea(1, "jedzenie")], done: [idea(4, "jedzenie", "2026-11-20"), idea(2, "targ", "2026-11-10")] });
  });

  it("keeps only the chosen type among open ideas and every done one", () => {
    const ideas = [idea(1, "jedzenie"), idea(3, "targ"), idea(2, "targ", "2026-11-10"), idea(4, "jedzenie", "2026-11-20")];

    expect(listIdeas(ideas, "targ")).toEqual({ open: [idea(3, "targ")], done: [idea(4, "jedzenie", "2026-11-20"), idea(2, "targ", "2026-11-10")] });
  });

  it("lists planned ideas first, soonest date then all-day before timed, past dates included, then the rest newest first", () => {
    const ideas = [
      idea(1, "targ"), idea(2, "targ", null, "2026-12-05", "18:00"), idea(3, "targ"), idea(4, "targ", null, "2026-12-05"),
      idea(5, "targ", null, "2026-11-01"), idea(6, "targ", null, "2026-12-05", "10:30"),
    ];

    expect(listIdeas(ideas).open.map(({ id }) => id)).toEqual([5, 4, 6, 2, 3, 1]);
  });
});
