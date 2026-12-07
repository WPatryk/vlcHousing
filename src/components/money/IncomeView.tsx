"use client";

import React, { useState } from "react";
import Link from "next/link";
import { closeMonthAction, reopenMonthAction, saveContributionSettingsAction, saveIncomeAction, saveIncomeSetupAction, saveWarsawRentAction } from "@/app/money_actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatAmountInput, formatMonthName, formatShortDateTime } from "@/lib/i18n/trip_format";
import { translations, type Language, type TranslationSchema } from "@/lib/i18n/translations";
import { convertPlnToEur } from "@/lib/calculators/currency_converter";
import { CENTS_PER_EURO, formatCents, formatPln, MAX_EXPENSE_CENTS, nbpRateText, parsePlanCents, rateText } from "@/lib/money/expense_rules";
import {
  DEFAULT_RYCZALT_RATE_PERCENT, INCOME_CURRENCIES, INCOME_SETUP_MISSING, MAX_EXCHANGE_RATE, MAX_PERCENT, MIN_EXCHANGE_RATE, monthIncome, PERSONS, RATE_ONLY_FOR_EUR,
  TAX_FORM_CHANGE_NOT_JANUARY, TAX_FORMS, ZUS_TOTAL_BELOW_HEALTH, zusTotalCents, type IncomeEntry, type IncomeSetup, type Person,
} from "@/lib/money/income";
import { MONTH_PATTERN } from "@/lib/money/month_budget";
import type { NbpRate } from "@/lib/money/nbp_rate";
import {
  currentSplit, NO_SPLIT, SPLIT_BASES, suggestedContributions, WARSAW_RENT_TAX_RATE_PERCENT, warsawNetRentCents, type SplitBasis, type WarsawRent,
} from "@/lib/money/contributions";
import { showToast } from "@/lib/ui/toast_store";
import { BalanceChecks, type BalanceData } from "./BalanceChecks";
import { ContributionPayments, type PaymentsData } from "./ContributionPayments";

type Split = NonNullable<ReturnType<typeof currentSplit>>;
type Suggestion = ReturnType<typeof suggestedContributions>;
export interface IncomeData {
  month: string; previous?: string; next?: string; setups: IncomeSetup[]; entries: IncomeEntry[]; latestRate?: NbpRate; prefillRate?: NbpRate;
  splitBasis: SplitBasis; warsawRent: WarsawRent[]; planCents: number; balance: BalanceData; payments: PaymentsData;
  closed?: Split & { basis: SplitBasis; closedBy: Person; closedAt: string };
}
type IncomeResult = NonNullable<ReturnType<typeof monthIncome>["result"]>;
type SetupDefaults = Omit<IncomeSetup, "person" | "validFrom">;

const NEW_SETUP: SetupDefaults = { taxForm: "skala", currency: "PLN", ryczaltRatePercent: null, socialZusCents: 0, healthCents: 0 };
const NEW_WARSAW_RENT: Omit<WarsawRent, "validFrom"> = { rentCents: 0, adminFeeCents: 0, taxRatePercent: WARSAW_RENT_TAX_RATE_PERCENT };

const REFUSAL_TEXT = new Map<string | undefined, keyof typeof translations.en.money>([
  [INCOME_SETUP_MISSING, "incomeSetupMissing"], [NO_SPLIT, "noSplitToClose"],
  [RATE_ONLY_FOR_EUR, "rateOnlyForEur"], [TAX_FORM_CHANGE_NOT_JANUARY, "taxFormChangeJanuary"], [ZUS_TOTAL_BELOW_HEALTH, "zusTotalBelowHealth"],
]);
const RATE_PATTERN = /^\d+([.,]\d{1,4})?$/;

const amountText = (cents: number, language: Language) => formatAmountInput(cents / CENTS_PER_EURO, language);
const parseNumber = (text: string) => (/^\d+([.,]\d+)?$/.test(text.trim()) ? Number(text.trim().replace(",", ".")) : undefined);

/** Whole cents of an amount field; an emptied optional field means 0, and a minus sign is refused. */
const centsInput = (input: HTMLInputElement, invalid: string) => {
  const cents = parsePlanCents(input.value.trim() || "0");
  input.setCustomValidity(cents === undefined || cents > MAX_EXPENSE_CENTS ? invalid : "");
  return cents ?? 0;
};
const positiveInput = (input: HTMLInputElement, invalid: string, max: number) => {
  const value = parseNumber(input.value);
  input.setCustomValidity(value && value <= max ? "" : invalid);
  return value ?? 0;
};
const exchangeRateInput = (input: HTMLInputElement, invalid: string) => {
  const rate = Number(input.value.trim().replace(",", "."));
  input.setCustomValidity(RATE_PATTERN.test(input.value.trim()) && rate >= MIN_EXCHANGE_RATE && rate <= MAX_EXCHANGE_RATE ? "" : invalid);
  return rate;
};
const monthInput = (input: HTMLInputElement, invalid: string) => {
  input.setCustomValidity(MONTH_PATTERN.test(input.value) ? "" : invalid);
  return input.value;
};
const textProps = { autoComplete: "off", onChange: (event: React.ChangeEvent<HTMLInputElement>) => event.target.setCustomValidity("") };
const amountProps = { ...textProps, inputMode: "decimal" as const };
const formField = (form: HTMLFormElement) => (name: string) => form.elements.namedItem(name) as HTMLInputElement;

function useSaving() {
  const [isSaving, setIsSaving] = useState(false);
  const save = async (action: () => Promise<{ success: boolean; error?: string }>, saved: (lang: Language) => string) => {
    setIsSaving(true);
    const result: { success: boolean; error?: string } = await action().catch(() => ({ success: false }));
    setIsSaving(false);
    const refusal = REFUSAL_TEXT.get(result.error) ?? "saveFailed";
    showToast(result.success ? { type: "success", message: saved } : { type: "error", message: (lang) => translations[lang].money[refusal] });
  };
  return { isSaving, save };
}

function SetupNote({ setup, entry }: { setup: IncomeSetup; entry?: IncomeEntry }) {
  const { t, language } = useLanguage();
  const form = setup.taxForm === "ryczalt" ? fillTemplate(t.money.ryczaltForm, { rate: rateText(setup.ryczaltRatePercent ?? 0, language) }) : t.money.skalaForm;
  const isOtherCurrency = entry !== undefined && entry.currency !== setup.currency;
  return (
    <>
      <p className="meter-note">{form} · {setup.currency}</p>
      {isOtherCurrency && <p className="meter-note">{fillTemplate(t.money.savedIn, { currency: entry.currency })}</p>}
    </>
  );
}

function CostsAndTaxFields({ income, person, entry, isSkala }: { income: IncomeData; person: Person; entry?: IncomeEntry; isSkala: boolean }) {
  const { t, language } = useLanguage();
  const last = entry ?? income.entries.filter((row) => row.person === person && row.month < income.month).at(-1);
  const lastResult = last && monthIncome({ month: last.month, person, setups: income.setups, entries: income.entries }).result;
  return (
    <div className="form-pair">
      <label className="field">{isSkala ? t.money.businessCosts : t.money.ownCostsField}
        <input name="costs" {...amountProps} defaultValue={amountText(last?.costsCents ?? 0, language)} />
      </label>
      {isSkala
        ? <label key="zusTotal" className="field">{t.money.zusTotalPaid}
          <input name="zusTotal" required {...amountProps} defaultValue={lastResult ? amountText(zusTotalCents(lastResult), language) : ""} />
        </label>
        : <label key="taxPaid" className="field">{t.money.taxPaidField}
          <input name="taxPaid" {...amountProps} placeholder={t.money.taxPaidHint} defaultValue={entry?.taxPaidCents == null ? "" : amountText(entry.taxPaidCents, language)} />
        </label>}
    </div>
  );
}

function ExchangeRateField({ entry, prefillRate }: { entry?: IncomeEntry; prefillRate?: NbpRate }) {
  const { t, language } = useLanguage();
  const rate = entry?.exchangeRate ?? prefillRate?.rate;
  return (
    <label className="field">{t.money.exchangeRate}
      <input name="rate" required {...amountProps} defaultValue={rate === undefined ? "" : rateText(rate, language)} placeholder={rate === undefined ? t.money.nbpUnavailable : undefined} />
    </label>
  );
}

function IncomeForm({ income, person, setup, entry }: { income: IncomeData; person: Person; setup: IncomeSetup; entry?: IncomeEntry }) {
  const { t, language } = useLanguage();
  const { isSaving, save } = useSaving();
  const currency = entry?.currency ?? setup.currency;
  const isEur = currency === "EUR";
  const isSkala = setup.taxForm === "skala";

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const field = formField(form);
    const values = {
      month: income.month, person, grossCents: centsInput(field("gross"), t.money.planInvalid), currency,
      ...(isEur && { exchangeRate: exchangeRateInput(field("rate"), t.money.exchangeRateInvalid) }),
      costsCents: centsInput(field("costs"), t.money.planInvalid),
      ...(isSkala
        ? { zusTotalCents: centsInput(field("zusTotal"), t.money.planInvalid) }
        : { taxPaidCents: field("taxPaid").value.trim() ? centsInput(field("taxPaid"), t.money.planInvalid) : null }),
    };
    if (!form.reportValidity()) return;
    await save(() => saveIncomeAction(values), (lang) => translations[lang].money.incomeSaved);
  };

  return (
    <form className="income-form" onSubmit={(event) => void submit(event)}>
      <div className="form-pair">
        <label className="field">{fillTemplate(t.money.grossIn, { currency })}
          <input name="gross" required {...amountProps} defaultValue={entry ? amountText(entry.grossCents, language) : ""} />
        </label>
        {isEur && <ExchangeRateField entry={entry} prefillRate={income.prefillRate} />}
      </div>
      <CostsAndTaxFields income={income} person={person} entry={entry} isSkala={isSkala} />
      <button type="submit" className="button-primary" disabled={isSaving}>{t.money.saveIncome}</button>
    </form>
  );
}

function NetSummary({ person, result, isSkala, isTaxEntered, rate }: { person: Person; result: IncomeResult; isSkala: boolean; isTaxEntered: boolean; rate?: NbpRate }) {
  const { t, language } = useLanguage();
  const pln = (cents: number) => formatPln(cents, language);
  const netEur = rate && formatCents(Math.round(convertPlnToEur(result.netCents / CENTS_PER_EURO, rate.rate) * CENTS_PER_EURO), language);
  return (
    <dl className="summary-list" aria-label={`${person}: ${t.money.netIncome}`}>
      <div><dt>{t.money.grossPln}</dt><dd>{pln(result.grossPlnCents)}</dd></div>
      {(isSkala || result.costsCents > 0) && <div><dt>{isSkala ? t.money.costs : t.money.ownCosts}</dt><dd>− {pln(result.costsCents)}</dd></div>}
      <div className="income-zus">
        <dt>{t.money.zus}</dt>
        <dd>− {pln(zusTotalCents(result))}<small>{fillTemplate(t.money.zusSplit, { social: pln(result.socialZusCents), health: pln(result.healthCents) })}</small></dd>
      </div>
      <div><dt>{t.money.incomeTax}{isTaxEntered && <small className="text-muted"> · {t.money.taxEntered}</small>}</dt><dd>−&nbsp;{pln(result.taxCents)}</dd></div>
      <div className="income-net">
        <dt>{t.money.netIncome}</dt>
        <dd>{pln(result.netCents)}<small>{netEur && `≈ ${netEur} · `}{nbpRateText(rate, language)}</small></dd>
      </div>
    </dl>
  );
}

function PersonIncome({ income, person }: { income: IncomeData; person: Person }) {
  const { t } = useLanguage();
  const { setup, entry, result } = monthIncome({ month: income.month, person, setups: income.setups, entries: income.entries });
  const id = `income-${person}`;
  if (!setup) {
    return <section className="panel" aria-labelledby={id}><h2 id={id}>{person}</h2><p>{t.money.noIncomeSetup}</p></section>;
  }
  return (
    <section className="panel" aria-labelledby={id}>
      <h2 id={id}>{person}</h2>
      <SetupNote setup={setup} entry={entry} />
      <IncomeForm income={income} person={person} setup={setup} entry={entry} />
      {result
        ? <NetSummary person={person} result={result} isSkala={setup.taxForm === "skala"} isTaxEntered={setup.taxForm === "ryczalt" && entry?.taxPaidCents != null} rate={income.latestRate} />
        : <p className="meter-note">{t.money.noIncomeYet}</p>}
    </section>
  );
}

function CloseMonth({ income }: { income: IncomeData }) {
  const { t, language } = useLanguage();
  const { isSaving, save } = useSaving();
  const { closed, month } = income;
  if (!closed) {
    return (
      <button type="button" className="button-quiet" disabled={isSaving}
        onClick={() => void save(() => closeMonthAction({ month }), (lang) => translations[lang].money.monthClosed)}>{t.money.closeMonth}</button>
    );
  }
  return (
    <div>
      <p className="meter-note">{fillTemplate(t.money[`closedBy${closed.closedBy}`], { when: formatShortDateTime(closed.closedAt, language) })}. {t.money.frozenNote}</p>
      <button type="button" className="button-quiet" disabled={isSaving}
        onClick={() => void save(() => reopenMonthAction({ month }), (lang) => translations[lang].money.monthReopened)}>{t.money.reopenMonth}</button>
    </div>
  );
}

function ContributionSummary({ income, split, suggestion }: { income: IncomeData; split: Split; suggestion?: Suggestion }) {
  const { t, language } = useLanguage();
  const pln = (cents: number) => formatPln(cents, language);
  const eur = (cents: number) => formatCents(cents, language);
  const netRentPlnCents = warsawNetRentCents(income.warsawRent, income.month);
  const rentSign = netRentPlnCents < 0 ? "+" : "−";
  const planRow = <div><dt>{t.money.planTotal}</dt><dd>{eur(income.planCents)}</dd></div>;
  if (!suggestion) {
    return (
      <dl className="summary-list" aria-label={t.money.contributions}>
        {planRow}
        <div><dt>{t.money.warsawNet}</dt><dd>{rentSign} {pln(Math.abs(netRentPlnCents))}</dd></div>
      </dl>
    );
  }
  return (
    <dl className="summary-list" aria-label={t.money.contributions}>
      {planRow}
      <div><dt>{t.money.warsawNet}</dt><dd>{rentSign} {eur(Math.abs(suggestion.rentEurCents))} ({pln(Math.abs(netRentPlnCents))})</dd></div>
      <div><dt>{t.money.toCover}</dt><dd>{eur(suggestion.neededCents)}</dd></div>
      {PERSONS.map((person) => (
        <div key={person} className="income-net">
          <dt>{fillTemplate(t.money.personShare, { name: person, percent: Math.round(split.shares[person] * MAX_PERCENT).toLocaleString(language) })}</dt>
          <dd>{fillTemplate(t.money.contributionValue, { eur: eur(suggestion[person].eurCents), pln: pln(suggestion[person].plnCents) })}</dd>
        </div>
      ))}
    </dl>
  );
}

function Contributions({ income }: { income: IncomeData }) {
  const { t, language } = useLanguage();
  const basis = income.closed?.basis ?? income.splitBasis;
  const split = income.closed ?? currentSplit({ month: income.month, basis, setups: income.setups, entries: income.entries });
  if (!split) {
    return (
      <section className="panel" aria-labelledby="contributions">
        <h2 id="contributions">{t.money.contributions}</h2><p className="meter-note">{t.money.noSplit}</p>
        <ContributionPayments key={income.month} income={income} />
      </section>
    );
  }
  const suggestion = income.latestRate && suggestedContributions({
    planCents: income.planCents, netRentPlnCents: warsawNetRentCents(income.warsawRent, income.month), rate: income.latestRate.rate, shares: split.shares,
  });
  return (
    <section className="panel" aria-labelledby="contributions">
      <h2 id="contributions">{t.money.contributions}</h2>
      <p className="meter-note">{basis === "average12" ? fillTemplate(t.money.splitAverage, { count: String(split.monthCount) }) : t.money.splitLastMonth}</p>
      <ul className="income-averages">
        {PERSONS.map((person) => <li key={person}>{fillTemplate(t.money.averageNet, { name: person, amount: formatPln(split.averageNetCents[person], language) })}</li>)}
      </ul>
      <p className="meter-note">{nbpRateText(income.latestRate, language)}</p>
      <ContributionSummary income={income} split={split} suggestion={suggestion} />
      <ContributionPayments key={income.month} income={income}
        targetCents={suggestion && { Patryk: suggestion.Patryk.eurCents, Marlena: suggestion.Marlena.eurCents }} />
      <CloseMonth income={income} />
    </section>
  );
}

function SplitSettingsForm({ income }: { income: IncomeData }) {
  const { t } = useLanguage();
  const { isSaving, save } = useSaving();
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const basis = formField(event.currentTarget)("basis").value;
    await save(() => saveContributionSettingsAction({ basis }), (lang) => translations[lang].money.splitSaved);
  };
  return (
    <form className="income-form income-setup" aria-labelledby="split-settings" onSubmit={(event) => void submit(event)}>
      <h3 id="split-settings">{t.money.splitSettings}</h3>
      <div className="form-pair">
        <label className="field">{t.money.splitBasis}
          <select name="basis" defaultValue={income.splitBasis}>
            {SPLIT_BASES.map((basis) => <option key={basis} value={basis}>{t.money[basis]}</option>)}
          </select>
        </label>
      </div>
      <button type="submit" className="button-quiet" disabled={isSaving}>{t.money.saveSplitSettings}</button>
    </form>
  );
}

function WarsawRentSettings({ income }: { income: IncomeData }) {
  const { t, language } = useLanguage();
  const { isSaving, save } = useSaving();
  const pln = (cents: number) => formatPln(cents, language);
  const latest = income.warsawRent.at(-1) ?? NEW_WARSAW_RENT;
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const field = formField(form);
    const taxRate = field("taxRate");
    const taxRatePercent = parseNumber(taxRate.value);
    taxRate.setCustomValidity(taxRatePercent !== undefined && taxRatePercent <= MAX_PERCENT ? "" : t.money.rateInvalid);
    const values = {
      validFrom: monthInput(field("validFrom"), t.money.monthInvalid), rentCents: centsInput(field("rent"), t.money.planInvalid),
      adminFeeCents: centsInput(field("adminFee"), t.money.planInvalid), taxRatePercent: taxRatePercent ?? 0,
    };
    if (!form.reportValidity()) return;
    await save(() => saveWarsawRentAction(values), (lang) => translations[lang].money.warsawRentSaved);
  };
  return (
    <section className="income-setup" aria-labelledby="warsaw-rent">
      <h3 id="warsaw-rent">{t.money.warsawRent}</h3>
      <ul>
        {income.warsawRent.map((row) => (
          <li key={row.validFrom}>{fillTemplate(t.money.warsawRentRow, {
            month: row.validFrom, rent: pln(row.rentCents), fee: pln(row.adminFeeCents), rate: rateText(row.taxRatePercent, language),
            net: pln(warsawNetRentCents([row], row.validFrom)),
          })}</li>
        ))}
      </ul>
      <form className="income-form" aria-labelledby="new-warsaw-rent" onSubmit={(event) => void submit(event)}>
        <h4 id="new-warsaw-rent">{t.money.newWarsawRent}</h4>
        <div className="form-pair">
          <label className="field">{t.money.validFrom}<input type="month" name="validFrom" required {...textProps} defaultValue={income.month} /></label>
          <label className="field">{t.money.rent}<input name="rent" required {...amountProps} defaultValue={amountText(latest.rentCents, language)} /></label>
          <label className="field">{t.money.adminFee}<input name="adminFee" required {...amountProps} defaultValue={amountText(latest.adminFeeCents, language)} /></label>
          <label className="field">{t.money.rentTaxRate}<input name="taxRate" required {...amountProps} defaultValue={rateText(latest.taxRatePercent, language)} /></label>
        </div>
        <button type="submit" className="button-quiet" disabled={isSaving}>{t.money.saveWarsawRent}</button>
      </form>
    </section>
  );
}

function RyczaltFields({ latest }: { latest: SetupDefaults }) {
  const { t, language } = useLanguage();
  return (
    <>
      <label className="field">{t.money.ryczaltRate}<input name="rate" required {...amountProps} defaultValue={rateText(latest.ryczaltRatePercent ?? DEFAULT_RYCZALT_RATE_PERCENT, language)} /></label>
      <label className="field">{t.money.setupZusTotal}<input name="zusTotal" required {...amountProps} defaultValue={amountText(zusTotalCents(latest), language)} /></label>
    </>
  );
}

const ryczaltZusInput = (total: HTMLInputElement, health: HTMLInputElement, t: TranslationSchema) => {
  const totalCents = centsInput(total, t.money.planInvalid);
  const healthCents = centsInput(health, t.money.planInvalid);
  if (total.validity.valid && health.validity.valid && healthCents > totalCents) health.setCustomValidity(t.money.healthAboveTotal);
  return { socialZusCents: totalCents - healthCents, healthCents };
};

function SetupForm({ person, month, latest }: { person: Person; month: string; latest: SetupDefaults }) {
  const { t, language } = useLanguage();
  const { isSaving, save } = useSaving();
  const [taxForm, setTaxForm] = useState(latest.taxForm);
  const isRyczalt = taxForm === "ryczalt";

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const field = formField(form);
    const values = {
      person, validFrom: monthInput(field("validFrom"), t.money.monthInvalid), taxForm, currency: field("currency").value,
      ryczaltRatePercent: isRyczalt ? positiveInput(field("rate"), t.money.rateInvalid, MAX_PERCENT) : null,
      ...(isRyczalt ? ryczaltZusInput(field("zusTotal"), field("health"), t) : { socialZusCents: 0, healthCents: centsInput(field("health"), t.money.planInvalid) }),
    };
    if (!form.reportValidity()) return;
    await save(() => saveIncomeSetupAction(values), (lang) => translations[lang].money.setupSaved);
  };

  return (
    <form className="income-form" aria-labelledby={`new-setup-${person}`} noValidate onSubmit={(event) => void submit(event)}>
      <h4 id={`new-setup-${person}`}>{fillTemplate(t.money.newSetupFor, { name: person })}</h4>
      <div className="form-pair">
        <label className="field">{t.money.validFrom}<input type="month" name="validFrom" required {...textProps} defaultValue={month} /></label>
        <label className="field">{t.money.taxForm}
          <select name="taxForm" value={taxForm} onChange={(event) => setTaxForm(event.target.value as typeof taxForm)}>
            {TAX_FORMS.map((form) => <option key={form} value={form}>{form === "ryczalt" ? t.money.ryczaltName : t.money.skalaForm}</option>)}
          </select>
        </label>
        <label className="field">{t.money.currency}
          <select name="currency" defaultValue={latest.currency}>{INCOME_CURRENCIES.map((currency) => <option key={currency}>{currency}</option>)}</select>
        </label>
        {isRyczalt && <RyczaltFields latest={latest} />}
        <label className="field">{isRyczalt ? t.money.setupHealthOfWhich : t.money.setupHealthMinimum}<input name="health" required {...amountProps} defaultValue={amountText(latest.healthCents, language)} /></label>
      </div>
      <button type="submit" className="button-quiet" disabled={isSaving}>{t.money.saveSetup}</button>
    </form>
  );
}

function IncomeSettings({ income }: { income: IncomeData }) {
  const { t, language } = useLanguage();
  const pln = (cents: number) => formatPln(cents, language);
  return (
    <details className="panel">
      <summary>{t.money.incomeSetup}</summary>
      <p className="meter-note">{t.money.incomeSetupIntro}</p>
      {PERSONS.map((person) => {
        const rows = income.setups.filter((setup) => setup.person === person);
        return (
          <section key={person} className="income-setup" aria-labelledby={`setup-${person}`}>
            <h3 id={`setup-${person}`}>{person}</h3>
            <ul>
              {rows.map((setup) => (
                <li key={setup.validFrom}>{fillTemplate(t.money.setupRow, {
                  month: setup.validFrom,
                  form: setup.taxForm === "ryczalt" ? fillTemplate(t.money.ryczaltForm, { rate: rateText(setup.ryczaltRatePercent ?? 0, language) }) : t.money.skalaForm,
                  currency: setup.currency,
                  zus: setup.taxForm === "ryczalt"
                    ? fillTemplate(t.money.setupRowZus, { total: pln(zusTotalCents(setup)), split: fillTemplate(t.money.zusSplit, { social: pln(setup.socialZusCents), health: pln(setup.healthCents) }) })
                    : fillTemplate(t.money.setupRowHealthMinimum, { health: pln(setup.healthCents) }),
                })}</li>
              ))}
            </ul>
            <SetupForm person={person} month={income.month} latest={rows.at(-1) ?? NEW_SETUP} />
          </section>
        );
      })}
      <WarsawRentSettings income={income} />
      <SplitSettingsForm income={income} />
    </details>
  );
}

export function IncomeView({ income }: { income: IncomeData }) {
  const { t, language } = useLanguage();
  const monthLink = (month: string | undefined, label: string, arrow: string) => month
    ? <Link className="icon-button" href={`?tab=money&view=income&month=${month}`} scroll={false} aria-label={label}>{arrow}</Link>
    : <span className="icon-button" aria-hidden="true" />;
  return (
    <div className="income-view">
      <nav className="month-nav" aria-label={t.money.monthNav}>
        {monthLink(income.previous, t.money.previousMonth, "‹")}
        <p aria-live="polite">{formatMonthName(income.month, language)}</p>
        {monthLink(income.next, t.money.nextMonth, "›")}
      </nav>
      <div className="income-people">
        {PERSONS.map((person) => <PersonIncome key={`${person}-${income.month}`} income={income} person={person} />)}
      </div>
      <Contributions income={income} />
      <IncomeSettings key={income.month} income={income} />
      <BalanceChecks balance={income.balance} />
    </div>
  );
}
