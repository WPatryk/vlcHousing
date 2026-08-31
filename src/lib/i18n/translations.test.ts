import { describe, it, expect } from "vitest";
import { translations } from "./translations";

describe("i18n Translation Dictionaries", () => {
  it("has complete key parity between English and Polish dictionaries", () => {
    const enKeys = Object.keys(translations.en).sort();
    const plKeys = Object.keys(translations.pl).sort();

    expect(enKeys).toEqual(plKeys);

    for (const section of enKeys as (keyof typeof translations.en)[]) {
      const enSubKeys = Object.keys(translations.en[section]).sort();
      const plSubKeys = Object.keys(translations.pl[section]).sort();
      expect(enSubKeys).toEqual(plSubKeys);
    }
  });

  it("contains non-empty translated strings across all keys", () => {
    for (const lang of ["en", "pl"] as const) {
      const dict = translations[lang];
      for (const section of Object.keys(dict) as (keyof typeof dict)[]) {
        for (const [key, value] of Object.entries(dict[section])) {
          expect(typeof value).toBe("string");
          expect(value.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("translates core navigation labels distinctly in Polish and English", () => {
    expect(translations.en.nav.missionControl).toBe("Mission Hub");
    expect(translations.pl.nav.missionControl).toBe("Centrum Misji");

    expect(translations.en.nav.housing).toBe("Housing Hunter");
    expect(translations.pl.nav.housing).toBe("Mieszkania Walencja");

    expect(translations.en.nav.cargo).toBe("Cargo Logistics");
    expect(translations.pl.nav.cargo).toBe("Logistyka & Bagaż");
  });

  it("translates flight plan phases accurately", () => {
    expect(translations.en.phases.phase1).toBe("Warsaw Exit");
    expect(translations.pl.phases.phase1).toBe("Wyjazd z Warszawy");

    expect(translations.en.phases.phase4).toBe("Valencia Landing");
    expect(translations.pl.phases.phase4).toBe("Lądowanie w Walencji");
  });
});
