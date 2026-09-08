import { describe, it, expect } from "vitest";
import { translations } from "./translations";

describe("i18n Translation Dictionaries", () => {
  it("has complete section and key parity between English and Polish dictionaries", () => {
    const enSections = Object.keys(translations.en).sort();
    const plSections = Object.keys(translations.pl).sort();

    expect(enSections).toEqual(plSections);

    for (const section of enSections as (keyof typeof translations.en)[]) {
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

  it("translates all 9 core navigation labels distinctly in Polish and English", () => {
    expect(translations.en.nav.missionControl).toBe("Overview");
    expect(translations.pl.nav.missionControl).toBe("Pulpit Główny");

    expect(translations.en.nav.housing).toBe("Housing Hunter");
    expect(translations.pl.nav.housing).toBe("Mieszkania Walencja");

    expect(translations.en.nav.cargo).toBe("Cargo Logistics");
    expect(translations.pl.nav.cargo).toBe("Logistyka i Bagaż");

    expect(translations.en.nav.warsawHandover).toBe("Warsaw Handover");
    expect(translations.pl.nav.warsawHandover).toBe("Zdanie Mieszkania WAW");

    expect(translations.en.nav.timeline).toBe("Timeline & Tasks");
    expect(translations.pl.nav.timeline).toBe("Oś Czasu i Zadania");

    expect(translations.en.nav.petTransit).toBe("Pet Documents & Travel");
    expect(translations.pl.nav.petTransit).toBe("Koty: Dokumenty i Podróż");

    expect(translations.en.nav.roadTrip).toBe("Route A Transit");
    expect(translations.pl.nav.roadTrip).toBe("Trasa Samochodowa A");

    expect(translations.en.nav.runway).toBe("Budget & Runway");
    expect(translations.pl.nav.runway).toBe("Budżet i Wydatki");

    expect(translations.en.nav.valenciaLanding).toBe("Valencia Landing");
    expect(translations.pl.nav.valenciaLanding).toBe("Lądowanie w Walencji");
  });

  it("translates relocation phases accurately", () => {
    expect(translations.en.phases.phase1).toBe("Warsaw Exit");
    expect(translations.pl.phases.phase1).toBe("Wyjazd z Warszawy");

    expect(translations.en.phases.phase2).toBe("Cargo & Housing");
    expect(translations.pl.phases.phase2).toBe("Bagaż i Mieszkanie");

    expect(translations.en.phases.phase3).toBe("Road & Cat Transit");
    expect(translations.pl.phases.phase3).toBe("Trasa i Podróż Kotów");

    expect(translations.en.phases.phase4).toBe("Valencia Landing");
    expect(translations.pl.phases.phase4).toBe("Lądowanie w Walencji");
  });

  it("contains partner attribution and joint terminology", () => {
    expect(translations.en.common.addedByPatryk).toBe("Added by Patryk");
    expect(translations.pl.common.addedByPatryk).toBe("Dodane przez: Patryk");

    expect(translations.en.common.addedByMarlena).toBe("Added by Marlena");
    expect(translations.pl.common.addedByMarlena).toBe("Dodane przez: Marlena");

    expect(translations.en.common.jointBoth).toBe("Joint (Both)");
    expect(translations.pl.common.jointBoth).toBe("Wspólne (Razem)");
  });

  it("has matching placeholder variables ({count}, {days}, etc.) across languages", () => {
    const placeholderRegex = /\{([a-zA-Z0-9_]+)\}/g;

    for (const section of Object.keys(translations.en) as (keyof typeof translations.en)[]) {
      const enSection = translations.en[section] as Record<string, string>;
      const plSection = translations.pl[section] as Record<string, string>;

      for (const key of Object.keys(enSection)) {
        const enMatches = Array.from(enSection[key].matchAll(placeholderRegex)).map((m) => m[1]).sort();
        const plMatches = Array.from(plSection[key].matchAll(placeholderRegex)).map((m) => m[1]).sort();

        expect(plMatches).toEqual(enMatches);
      }
    }
  });
});
