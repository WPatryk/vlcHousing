"use client";

import React, { useState } from "react";
import Link from "next/link";
import { closeMonthAction, reopenMonthAction, saveContributionSettingsAction, saveIncomeAction, saveIncomeSetupAction, saveWarsawRentAction } from "@/app/money_actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatAmountInput, formatMoney, formatMonthName, formatShortDateTime } from "@/lib/i18n/trip_format";
import { translations, type Language } from "@/lib/i18n/translations";
import { convertPlnToEur } from "@/lib/calculators/currency_converter";
import { CENTS_PER_EURO, formatCents, MAX_EXPENSE_CENTS, parsePlanCents, trimToCents } from "@/lib/money/expense_rules";
import { INCOME_CURRENCIES, monthIncome, PERSONS, TAX_FORMS, type IncomeEntry, type IncomeSetup, type Person } from "@/lib/money/income";
import { MONTH_PATTERN } from "@/lib/money/month_budget";
import { currentSplit, SPLIT_BASES, suggestedContributions, warsawNetRentCents, type SplitBasis, type WarsawRent } from "@/lib/money/contributions";
import { showToast } from "@/lib/ui/toast_store";

export interface IncomeData {
  month: string; previous?: string; next?: string; setups: IncomeSetup[]; entries: IncomeEntry[]; fixedRate: number;
  splitBasis: SplitBasis; warsawRent: WarsawRent[]; planCents: number;
  closed?: NonNullable<ReturnType<typeof currentSplit>> & { basis: SplitBasis; closedBy: Person; closedAt: string };
}

const formatPln = (cents: number, language: Language) => formatMoney(cents / CENTS_PER_EURO, language, { currency: "PLN", fractionDigits: 2, isAlwaysGrouped: true });
const rateText = (rate: number, language: Language) => String(rate).replace(".", language === "pl" ? "," : ".");
const parseNumber = (text: string) => (/^\d+([.,]\d+)?$/.test(text.trim()) ? Number(text.trim().replace(",", ".")) : undefined);

const centsInput = (input: HTMLInputElement, invalid: string) => {
  const cents = parsePlanCents(input.value);
  input.setCustomValidity(cents === undefined || cents > MAX_EXPENSE_CENTS ? invalid : "");
  return cents ?? 0;
};
const positiveInput = (input: HTMLInputElement, invalid: string, max = Infinity) => {
  const value = parseNumber(input.value);
  input.setCustomValidity(value && value <= max ? "" : invalid);
  return value ?? 0;
};
const amountProps = { inputMode: "decimal" as const, autoComplete: "off", onChange: (event: React.ChangeEvent<HTMLInputElement>) => { event.target.value = trimToCents(event.target.value); event.target.setCustomValidity(""); } };

function useSaving() {
  const [isSaving, setIsSaving] = useState(false);
  const save = async (action: () => Promise<{ success: boolean }>, saved: (lang: Language) => string) => {
    setIsSaving(true);
    const result = await action().catch(() => ({ success: false }));
    setIsSaving(false);
    showToast(result.success ? { type: "success", message: saved } : { type: "error", message: (lang) => translations[lang].money.saveFailed });
  };
  return { isSaving, save };
}

function PersonIncome({ income, person }: { income: IncomeData; person: Person }) {
  const { t, language } = useLanguage();
  const { isSaving, save } = useSaving();
  const { setup, entry, result } = monthIncome({ month: income.month, person, setups: income.setups, entries: income.entries });
  const previous = income.entries.filter((row) => row.person === person && row.month < income.month).at(-1);
  const pln = (cents: number) => formatPln(cents, language);
  const id = `income-${person}`;

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | null;
    const grossCents = centsInput(field("gross")!, t.money.planInvalid);
    const rate = field("rate");
    const costs = field("costs");
    const social = field("social");
    const values = {
      month: income.month, person, grossCents,
      ...(rate && { exchangeRate: positiveInput(rate, t.money.rateInvalid) }),
      ...(costs && { costsCents: centsInput(costs, t.money.planInvalid) }),
      ...(social && { socialZusCents: centsInput(social, t.money.planInvalid) }),
    };
    if (!form.reportValidity()) return;
    await save(() => saveIncomeAction(values), (lang) => translations[lang].money.incomeSaved);
  };

  return (
    <section className="panel" aria-labelledby={id}>
      <h2 id={id}>{person}</h2>
      {!setup ? <p>{t.money.noIncomeSetup}</p> : (
        <>
          <p className="meter-note">{setup.taxForm === "ryczalt" ? fillTemplate(t.money.ryczaltForm, { rate: rateText(setup.ryczaltRatePercent ?? 0, language) }) : t.money.skalaForm} · {setup.currency}</p>
          <form className="income-form" onSubmit={(event) => void submit(event)}>
            <div className="form-pair">
              <label className="field">{fillTemplate(t.money.grossIn, { currency: setup.currency })}
                <input name="gross" required {...amountProps} defaultValue={entry ? formatAmountInput(entry.grossCents / CENTS_PER_EURO, language) : ""} />
              </label>
              {setup.currency === "EUR" && (
                <label className="field">{t.money.exchangeRate}
                  <input name="rate" required inputMode="decimal" autoComplete="off" defaultValue={rateText(entry?.exchangeRate ?? income.fixedRate, language)} onChange={(event) => event.target.setCustomValidity("")} />
                </label>
              )}
            </div>
            {setup.taxForm === "skala" && (
              <div className="form-pair">
                <label className="field">{t.money.businessCosts}
                  <input name="costs" {...amountProps} defaultValue={formatAmountInput(((entry ?? previous)?.costsCents ?? 0) / CENTS_PER_EURO, language)} />
                </label>
                <label className="field">{t.money.socialZusPaid}
                  <input name="social" {...amountProps} defaultValue={formatAmountInput(((entry ?? previous)?.socialZusCents ?? 0) / CENTS_PER_EURO, language)} />
                </label>
              </div>
            )}
            <button type="submit" className="button-primary" disabled={isSaving}>{t.money.saveIncome}</button>
          </form>
          {result ? (
            <dl className="summary-list" aria-label={`${person}: ${t.money.netIncome}`}>
              <div><dt>{t.money.grossPln}</dt><dd>{pln(result.grossPlnCents)}</dd></div>
              {setup.taxForm === "skala" && <div><dt>{t.money.costs}</dt><dd>− {pln(result.costsCents)}</dd></div>}
              <div><dt>{t.money.socialZus}</dt><dd>− {pln(result.socialZusCents)}</dd></div>
              <div><dt>{t.money.health}</dt><dd>− {pln(result.healthCents)}</dd></div>
              <div><dt>{t.money.incomeTax}</dt><dd>− {pln(result.taxCents)}</dd></div>
              <div className="income-net">
                <dt>{t.money.netIncome}</dt>
                <dd>{pln(result.netCents)}<small>{fillTemplate(t.money.fixedRateNote, {
                  eur: formatCents(Math.round(convertPlnToEur(result.netCents / CENTS_PER_EURO, income.fixedRate) * CENTS_PER_EURO), language),
                  rate: rateText(income.fixedRate, language),
                })}</small></dd>
              </div>
            </dl>
          ) : <p className="meter-note">{t.money.noIncomeYet}</p>}
        </>
      )}
    </section>
  );
}

function Contributions({ income }: { income: IncomeData }) {
  const { t, language } = useLanguage();
  const { isSaving, save } = useSaving();
  const { closed } = income;
  const basis = closed?.basis ?? income.splitBasis;
  const split = closed ?? currentSplit({ month: income.month, basis, setups: income.setups, entries: income.entries });
  const netRentPlnCents = warsawNetRentCents(income.warsawRent, income.month);
  const pln = (cents: number) => formatPln(cents, language);
  const eur = (cents: number) => formatCents(cents, language);
  const suggestion = split && suggestedContributions({ planCents: income.planCents, netRentPlnCents, rate: income.fixedRate, shares: split.shares });
  return (
    <section className="panel" aria-labelledby="contributions">
      <h2 id="contributions">{t.money.contributions}</h2>
      {!split || !suggestion ? <p className="meter-note">{t.money.noSplit}</p> : (
        <>
          <p className="meter-note">{basis === "average12" ? fillTemplate(t.money.splitAverage, { count: String(split.monthCount) }) : t.money.splitLastMonth}</p>
          <ul className="income-averages">
            {PERSONS.map((person) => <li key={person}>{fillTemplate(t.money.averageNet, { name: person, amount: pln(split.averageNetCents[person]) })}</li>)}
          </ul>
          <dl className="summary-list" aria-label={t.money.contributions}>
            <div><dt>{t.money.planTotal}</dt><dd>{eur(income.planCents)}</dd></div>
            <div><dt>{t.money.warsawNet}</dt><dd>− {eur(suggestion.rentEurCents)} ({pln(netRentPlnCents)})</dd></div>
            <div><dt>{t.money.toCover}</dt><dd>{eur(suggestion.neededCents)}</dd></div>
            {PERSONS.map((person) => (
              <div key={person} className="income-net">
                <dt>{fillTemplate(t.money.personShare, { name: person, percent: Math.round(split.shares[person] * 100).toLocaleString(language) })}</dt>
                <dd>{fillTemplate(t.money.contributionValue, { eur: eur(suggestion[person].eurCents), pln: pln(suggestion[person].plnCents) })}</dd>
              </div>
            ))}
          </dl>
          {closed ? (
            <div>
              <p className="meter-note">{fillTemplate(t.money[`closedBy${closed.closedBy}`], { when: formatShortDateTime(closed.closedAt, language) })}. {t.money.frozenNote}</p>
              <button type="button" className="button-quiet" disabled={isSaving}
                onClick={() => void save(() => reopenMonthAction({ month: income.month }), (lang) => translations[lang].money.monthReopened)}>{t.money.reopenMonth}</button>
            </div>
          ) : (
            <button type="button" className="button-quiet" disabled={isSaving}
              onClick={() => void save(() => closeMonthAction({ month: income.month }), (lang) => translations[lang].money.monthClosed)}>{t.money.closeMonth}</button>
          )}
        </>
      )}
    </section>
  );
}

function SplitSettingsForm({ income }: { income: IncomeData }) {
  const { t, language } = useLanguage();
  const { isSaving, save } = useSaving();
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
    const fixedRate = positiveInput(field("fixedRate"), t.money.rateInvalid);
    if (!form.reportValidity()) return;
    await save(() => saveContributionSettingsAction({ basis: field("basis").value, fixedRate }), (lang) => translations[lang].money.splitSaved);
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
        <label className="field">{t.money.fixedRate}
          <input name="fixedRate" required inputMode="decimal" autoComplete="off" defaultValue={rateText(income.fixedRate, language)} onChange={(event) => event.target.setCustomValidity("")} />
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
  const latest = income.warsawRent.at(-1);
  const cents = (value?: number) => formatAmountInput((value ?? 0) / CENTS_PER_EURO, language);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
    const validFrom = field("validFrom");
    validFrom.setCustomValidity(MONTH_PATTERN.test(validFrom.value) ? "" : t.money.rateInvalid);
    const taxRate = field("taxRate");
    const taxRatePercent = parseNumber(taxRate.value);
    taxRate.setCustomValidity(taxRatePercent !== undefined && taxRatePercent <= 100 ? "" : t.money.rateInvalid);
    const values = {
      validFrom: validFrom.value, rentCents: centsInput(field("rent"), t.money.planInvalid),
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
          <label className="field">{t.money.validFrom}<input name="validFrom" required autoComplete="off" defaultValue={income.month} /></label>
          <label className="field">{t.money.rent}<input name="rent" required {...amountProps} defaultValue={cents(latest?.rentCents)} /></label>
          <label className="field">{t.money.adminFee}<input name="adminFee" required {...amountProps} defaultValue={cents(latest?.adminFeeCents)} /></label>
          <label className="field">{t.money.rentTaxRate}<input name="taxRate" required inputMode="decimal" autoComplete="off" defaultValue={rateText(latest?.taxRatePercent ?? 8.5, language)} onChange={(event) => event.target.setCustomValidity("")} /></label>
        </div>
        <button type="submit" className="button-quiet" disabled={isSaving}>{t.money.saveWarsawRent}</button>
      </form>
    </section>
  );
}

function SetupForm({ person, month, latest }: { person: Person; month: string; latest?: IncomeSetup }) {
  const { t, language } = useLanguage();
  const { isSaving, save } = useSaving();
  const [taxForm, setTaxForm] = useState(latest?.taxForm ?? "skala");
  const cents = (value?: number) => formatAmountInput((value ?? 0) / CENTS_PER_EURO, language);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
    const validFrom = field("validFrom");
    validFrom.setCustomValidity(MONTH_PATTERN.test(validFrom.value) ? "" : t.money.rateInvalid);
    const rate = taxForm === "ryczalt" ? positiveInput(field("rate"), t.money.rateInvalid, 100) : null;
    const values = {
      person, validFrom: validFrom.value, taxForm, currency: field("currency").value, ryczaltRatePercent: rate,
      socialZusCents: taxForm === "ryczalt" ? centsInput(field("social"), t.money.planInvalid) : 0, healthCents: centsInput(field("health"), t.money.planInvalid),
    };
    if (!form.reportValidity()) return;
    await save(() => saveIncomeSetupAction(values), (lang) => translations[lang].money.setupSaved);
  };

  return (
    <form className="income-form" aria-labelledby={`new-setup-${person}`} onSubmit={(event) => void submit(event)}>
      <h4 id={`new-setup-${person}`}>{fillTemplate(t.money.newSetupFor, { name: person })}</h4>
      <div className="form-pair">
        <label className="field">{t.money.validFrom}<input name="validFrom" required autoComplete="off" defaultValue={month} /></label>
        <label className="field">{t.money.taxForm}
          <select name="taxForm" value={taxForm} onChange={(event) => setTaxForm(event.target.value as typeof taxForm)}>
            {TAX_FORMS.map((form) => <option key={form} value={form}>{form === "ryczalt" ? t.money.ryczaltName : t.money.skalaForm}</option>)}
          </select>
        </label>
        <label className="field">{t.money.currency}
          <select name="currency" defaultValue={latest?.currency ?? "PLN"}>{INCOME_CURRENCIES.map((currency) => <option key={currency}>{currency}</option>)}</select>
        </label>
        {taxForm === "ryczalt" && <label className="field">{t.money.ryczaltRate}<input name="rate" required inputMode="decimal" autoComplete="off" defaultValue={rateText(latest?.ryczaltRatePercent ?? 12, language)} /></label>}
        {taxForm === "ryczalt" && <label className="field">{t.money.setupSocial}<input name="social" required {...amountProps} defaultValue={cents(latest?.socialZusCents)} /></label>}
        <label className="field">{taxForm === "ryczalt" ? t.money.setupHealthFixed : t.money.setupHealthMinimum}<input name="health" required {...amountProps} defaultValue={cents(latest?.healthCents)} /></label>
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
                  currency: setup.currency, social: pln(setup.socialZusCents), health: pln(setup.healthCents),
                })}</li>
              ))}
            </ul>
            <SetupForm person={person} month={income.month} latest={rows.at(-1)} />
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
    </div>
  );
}
