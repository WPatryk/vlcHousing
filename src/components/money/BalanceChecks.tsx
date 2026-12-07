"use client";

import React, { useState } from "react";
import { addBalanceCheckAction, deleteBalanceCheckAction } from "@/app/money_actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatAmountInput, formatMoney } from "@/lib/i18n/trip_format";
import { translations } from "@/lib/i18n/translations";
import { paidInPrefillCents, type BalanceCheck, type PaidInPayment } from "@/lib/money/balance_checks";
import { CENTS_PER_EURO, formatCents, MAX_EXPENSE_CENTS, parsePlanCents } from "@/lib/money/expense_rules";
import { showToast } from "@/lib/ui/toast_store";
import { onAmountChange } from "./amount_field";

export interface BalanceData {
  today: string;
  checks: (BalanceCheck & { expectedCents?: number; differenceCents?: number })[];
  paidInSuggestions?: { month: string; cents: number }[];
  paidInPayments: PaidInPayment[];
}
type Saved = "balanceCheckSaved" | "balanceCheckDeleted";

async function run(action: () => Promise<{ success: boolean }>, saved: Saved) {
  const result = await action().catch(() => ({ success: false }));
  showToast(result.success
    ? { type: "success", message: (lang) => translations[lang].money[saved] }
    : { type: "error", message: (lang) => translations[lang].money.saveFailed });
  return result.success;
}

function BalanceForm({ balance, previousOn }: { balance: BalanceData; previousOn?: string }) {
  const { t, language } = useLanguage();
  const prefillText = (date: string) => {
    const prefillCents = previousOn && paidInPrefillCents(previousOn, date, balance.paidInPayments, balance.paidInSuggestions);
    return typeof prefillCents === "number" ? formatAmountInput(prefillCents / CENTS_PER_EURO, language) : "";
  };
  const [checkedOn, setCheckedOn] = useState(balance.today);
  const [balanceText, setBalanceText] = useState("");
  const [paidInText, setPaidInText] = useState(() => prefillText(balance.today));
  const [isSaving, setIsSaving] = useState(false);
  const amountField = (value: string, setValue: (text: string) => void) => ({
    value, inputMode: "decimal" as const, autoComplete: "off", required: true,
    onChange: onAmountChange(setValue),
  });
  const cents = (input: HTMLInputElement) => {
    const value = parsePlanCents(input.value.trim());
    input.setCustomValidity(value === undefined || value > MAX_EXPENSE_CENTS ? t.money.planInvalid : "");
    return value ?? 0;
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
    const values = { checkedOn, balanceCents: cents(field("balance")), paidInCents: previousOn ? cents(field("paidIn")) : 0 };
    if (!form.reportValidity()) return;
    setIsSaving(true);
    if (await run(() => addBalanceCheckAction(values), "balanceCheckSaved")) setBalanceText("");
    setIsSaving(false);
  };

  return (
    <form className="income-form income-setup" aria-labelledby="new-balance-check" onSubmit={(event) => void submit(event)}>
      <h3 id="new-balance-check">{t.money.newBalanceCheck}</h3>
      <div className="form-pair">
        <label className="field">{t.money.date}
          <input type="date" name="checkedOn" required max={balance.today} value={checkedOn}
            onChange={(event) => { setCheckedOn(event.target.value); setPaidInText(prefillText(event.target.value)); }} />
        </label>
        <label className="field">{t.money.balanceAmount}<input name="balance" {...amountField(balanceText, setBalanceText)} /></label>
        {previousOn && (
          <label className="field">{t.money.paidInSinceLast}
            <input name="paidIn" {...amountField(paidInText, setPaidInText)} placeholder={balance.paidInSuggestions ? undefined : t.money.nbpUnavailable} />
          </label>
        )}
      </div>
      <button type="submit" className="button-quiet" disabled={isSaving}>{t.money.saveBalanceCheck}</button>
    </form>
  );
}

export function BalanceChecks({ balance }: { balance: BalanceData }) {
  const { t, language } = useLanguage();
  const [isDeleting, setIsDeleting] = useState(false);
  const eur = (cents: number) => formatCents(cents, language);
  const remove = async (id: number) => {
    if (!window.confirm(t.money.deleteBalanceCheckConfirm)) return;
    setIsDeleting(true);
    await run(() => deleteBalanceCheckAction({ id }), "balanceCheckDeleted");
    setIsDeleting(false);
  };
  const latest = balance.checks.at(-1);
  return (
    <details className="panel">
      <summary>{t.money.balanceChecks}</summary>
      <p className="meter-note">{t.money.balanceChecksIntro}</p>
      {balance.checks.length ? (
        <ul className="balance-checks">
          {[...balance.checks].reverse().map((check) => (
            <li key={check.id}>
              <div>
                <p><strong>{check.checkedOn}</strong> · {eur(check.balanceCents)}</p>
                {check.differenceCents === undefined
                  ? <p className="meter-note">{t.money.balanceStart}</p>
                  : (
                    <p className="meter-note">
                      {fillTemplate(t.money.balancePaidIn, { amount: eur(check.paidInCents) })} · {fillTemplate(t.money.balanceExpected, { amount: eur(check.expectedCents!) })} ·{" "}
                      <span className={check.differenceCents ? "is-bad" : "is-good"}>
                        {fillTemplate(t.money.balanceDifference, { amount: formatMoney(check.differenceCents / CENTS_PER_EURO, language, { isSigned: true, fractionDigits: 2, isAlwaysGrouped: true }) })}
                      </span>
                    </p>
                  )}
              </div>
              <button type="button" className="button-quiet" disabled={isDeleting} aria-label={fillTemplate(t.money.deleteBalanceCheckLabel, { date: check.checkedOn })}
                onClick={() => void remove(check.id)}>{t.money.deleteBalanceCheck}</button>
            </li>
          ))}
        </ul>
      ) : <p className="meter-note">{t.money.noBalanceChecks}</p>}
      <BalanceForm key={`${latest?.id ?? 0}-${balance.paidInPayments.length}`} balance={balance} previousOn={latest?.checkedOn} />
    </details>
  );
}
