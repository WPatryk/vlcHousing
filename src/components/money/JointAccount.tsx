"use client";

import React, { useState } from "react";
import { addJointDebtAction, deleteJointDebtAction, editJointDebtAction, restoreJointDebtAction } from "@/app/money_actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatAmountInput, formatShortDate } from "@/lib/i18n/trip_format";
import { CENTS_PER_EURO, EXPENSE_CHANGED, formatCents, NOTE_MAX_LENGTH, parseAmountCents } from "@/lib/money/expense_rules";
import { PERSONS, type Person } from "@/lib/money/income";
import { JOINT_DEBT_FIELDS, JOINT_DEBT_KINDS, jointOwed, type JointDebtKind } from "@/lib/money/joint_debts";
import { CasitaIcon } from "../casita/CasitaIcon";
import { EditSheet } from "../casita/EditSheet";
import { amountValidity, onAmountChange } from "./amount_field";
import { ACTION_KEY, ChangeHistory, NO_ANSWER, noAnswer, useSheetSave } from "./ExpenseSheet";
import { Entry, runWithToast, type ListChange, type SettleData } from "./SettleUpView";

type JointDebt = SettleData["jointDebts"][number];

const KIND_KEYS = { purchase: "jointPurchase", repayment: "jointRepayment" } as const;
const FIELD_LABEL_KEYS = { paidOn: "fieldSpentOn", person: "fieldJointPerson", amountCents: "fieldAmountCents", note: "fieldNote" } as const;

/** One line per person who owes the joint account; never netted with the partner balance. Rozliczenie and Today both show it. */
export function JointOwedText({ jointDebts }: { jointDebts: JointDebt[] }) {
  const { t, language } = useLanguage();
  const owed = jointOwed(jointDebts);
  return PERSONS.filter((person) => owed[person] > 0).map((person) => (
    <p key={person} className="settle-joint">{fillTemplate(t.money[`jointOwes${person}`], { amount: formatCents(owed[person], language) })}</p>
  ));
}

function JointDebtForm({ today, owedToJoint }: { today: string; owedToJoint: Record<Person, number> }) {
  const { t, language } = useLanguage();
  const [kind, setKind] = useState<JointDebtKind>("purchase");
  const [person, setPerson] = useState<Person>("Patryk");
  const [amountText, setAmountText] = useState("");
  const [clientRequestId, setClientRequestId] = useState(() => crypto.randomUUID());
  const [isSaving, setIsSaving] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const amountInput = form.elements.namedItem("amount") as HTMLInputElement;
    const amountCents = parseAmountCents(amountText);
    amountInput.setCustomValidity(amountValidity(amountCents, t.money, (cents) => formatCents(cents, language)));
    if (!form.reportValidity() || !amountCents) return;
    const fields = new FormData(form);
    setIsSaving(true);
    const isSaved = await runWithToast(() => addJointDebtAction({ kind, paidOn: String(fields.get("paidOn")), person, amountCents, note: String(fields.get("note")), clientRequestId }).catch(noAnswer), "jointAdded");
    setIsSaving(false);
    if (!isSaved) return;
    setAmountText("");
    form.reset();
    setClientRequestId(crypto.randomUUID());
  };

  return (
    <form className="panel income-form" aria-labelledby="add-joint-debt" onSubmit={(event) => void submit(event)}>
      <h2 id="add-joint-debt">{t.money.addJointDebt}</h2>
      {PERSONS.filter((owing) => owedToJoint[owing] > 0).map((owing) => (
        <button key={owing} type="button" className="button-quiet" onClick={(event) => {
          (event.currentTarget.form?.elements.namedItem("amount") as HTMLInputElement).setCustomValidity("");
          setKind("repayment");
          setPerson(owing);
          setAmountText(formatAmountInput(owedToJoint[owing] / CENTS_PER_EURO, language));
        }}>{fillTemplate(t.money.jointSettleAll, { name: owing })}</button>
      ))}
      <fieldset>
        <legend>{t.money.jointKind}</legend>
        <div className="row-wrap">
          {JOINT_DEBT_KINDS.map((option) => (
            <label key={option} className="choice">
              <input type="radio" name="kind" value={option} checked={kind === option} onChange={() => setKind(option)} />
              <span>{t.money[KIND_KEYS[option]]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>{t.money.jointWho}</legend>
        <div className="row-wrap">
          {PERSONS.map((option) => (
            <label key={option} className="choice">
              <input type="radio" name="person" value={option} checked={person === option} onChange={() => setPerson(option)} />
              <span>{option}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="form-pair">
        <label className="field">{t.money.amount} (€)
          <input name="amount" inputMode="decimal" autoComplete="off" required value={amountText} onChange={onAmountChange(setAmountText)} />
        </label>
        <label className="field">{t.money.date}<input type="date" name="paidOn" required max={today} defaultValue={today} /></label>
        <label className="field">{t.money.note}<input name="note" autoComplete="off" maxLength={NOTE_MAX_LENGTH} /></label>
      </div>
      <button type="submit" className="button-quiet" disabled={isSaving}>{t.money.saveJointDebt}</button>
    </form>
  );
}

/** Edits one joint-account entry (always in €); `changes` are every joint-account change, filtered to this row here. */
function JointDebtSheet({ row, changes, today, onClose }: { row: JointDebt; changes: SettleData["jointChanges"]; today: string; onClose: () => void }) {
  const { t, language } = useLanguage();
  const [amountText, setAmountText] = useState(() => formatAmountInput(row.amountCents / CENTS_PER_EURO, language));
  const { failure, isSaving, run } = useSheetSave(onClose);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const amountInput = form.elements.namedItem("amount") as HTMLInputElement;
    const amountCents = parseAmountCents(amountText);
    amountInput.setCustomValidity(amountValidity(amountCents, t.money, (cents) => formatCents(cents, language)));
    if (!form.reportValidity() || !amountCents) return;
    const fields = new FormData(form);
    void run(() => editJointDebtAction({
      id: row.id, updatedAt: row.updatedAt, paidOn: String(fields.get("date")), person: String(fields.get("person")), amountCents, note: String(fields.get("note")),
    }), "saved");
  };

  const show = (field: keyof typeof FIELD_LABEL_KEYS, value: unknown) => {
    if (field === "amountCents") return formatCents(Number(value), language);
    if (field === "paidOn") return formatShortDate(String(value), language);
    return String(value);
  };

  return (
    <EditSheet labelledBy="joint-sheet-title" onClose={onClose}>
      <form className="expense-form" onSubmit={submit}>
        <div className="shell-menu-head">
          <h2 id="joint-sheet-title">{t.money.editJointDebt}</h2>
          <button type="button" className="icon-button" aria-label={t.shell.close} onClick={onClose}><CasitaIcon name="close" /></button>
        </div>
        <p className="meter-note">{t.money[KIND_KEYS[row.kind]]}</p>
        <fieldset>
          <legend>{t.money.jointWho}</legend>
          <div className="row-wrap">
            {PERSONS.map((person) => (
              <label key={person} className="choice">
                <input type="radio" name="person" value={person} defaultChecked={person === row.person} />
                <span>{person}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="field amount-field">{t.money.amount}
          <span className="amount-input">
            <input name="amount" inputMode="decimal" autoComplete="off" required value={amountText} onChange={onAmountChange(setAmountText)} />
            <span aria-hidden="true">€</span>
          </span>
        </label>
        <div className="form-pair">
          <label className="field">{t.money.date}<input type="date" name="date" required max={today} defaultValue={row.paidOn} /></label>
          <label className="field">{t.money.note}<input name="note" autoComplete="off" maxLength={NOTE_MAX_LENGTH} defaultValue={row.note ?? ""} /></label>
        </div>
        {failure !== undefined && <p role="alert" className="text-bad">{t.money[failure === EXPENSE_CHANGED ? "settleChanged" : failure === NO_ANSWER ? "noAnswer" : "saveFailed"]}</p>}
        <button type="submit" className="button-primary" disabled={isSaving}>{t.money.saveChanges}</button>
        <button type="button" className="button-quiet" disabled={isSaving} onClick={() => void run(() => deleteJointDebtAction({ id: row.id }), "jointDeleted")}>{t.money.deleteJoint}</button>
        <ChangeHistory changes={changes.filter((change) => change.rowId === row.id)} fields={JOINT_DEBT_FIELDS}
          fieldLabel={(field) => t.money[FIELD_LABEL_KEYS[field]]} show={show}
          actionText={(change) => t.money[`jointHistory${ACTION_KEY[change.action as keyof typeof ACTION_KEY]}${change.changedBy}`]} />
      </form>
    </EditSheet>
  );
}

/** The joint-account part of Rozliczenie: this month's entries, the deleted ones, the add form and the edit sheet. */
export function JointAccount({ today, settle, isChanging, change }: { today: string; settle: SettleData; isChanging: boolean; change: ListChange }) {
  const { t, language } = useLanguage();
  const [editing, setEditing] = useState<JointDebt>();
  const monthRows = settle.jointDebts.filter((row) => row.paidOn.startsWith(settle.month));
  const deleted = monthRows.filter((row) => row.isDeleted);
  const name = (row: JointDebt) => row.note || t.money[KIND_KEYS[row.kind]];
  const meta = (row: JointDebt) => `${formatShortDate(row.paidOn, language)} · ${t.money[KIND_KEYS[row.kind]]} · ${row.person}`;
  const effect = (row: JointDebt) => fillTemplate(t.money[row.kind === "purchase" ? "settleEffect" : "jointRepaidEffect"], { name: row.person, amount: formatCents(row.amountCents, language) });

  return (
    <>
      <section className="panel" aria-labelledby="joint-entries">
        <h2 id="joint-entries">{t.money.jointAccount}</h2>
        {monthRows.length > deleted.length ? (
          <ul className="settle-entries">
            {monthRows.filter((row) => !row.isDeleted).map((row) => (
              <Entry key={row.id} name={name(row)} meta={meta(row)} effect={effect(row)} onEdit={() => setEditing(row)}>
                <button type="button" className="button-quiet" aria-label={fillTemplate(t.money.deleteJointLabel, { name: name(row) })} disabled={isChanging}
                  onClick={() => void change(() => deleteJointDebtAction({ id: row.id }), "jointDeleted")}>{t.money.deleteJoint}</button>
              </Entry>
            ))}
          </ul>
        ) : <p className="meter-note">{t.money.noJointDebts}</p>}
        {deleted.length > 0 && (
          <details>
            <summary>{fillTemplate(t.money.deletedJointDebts, { count: deleted.length })}</summary>
            <ul>
              {deleted.map((row) => (
                <Entry key={row.id} name={name(row)} meta={meta(row)} effect="">
                  <button type="button" className="button-quiet" aria-label={fillTemplate(t.money.restoreLabel, { name: name(row) })} disabled={isChanging}
                    onClick={() => void change(() => restoreJointDebtAction({ id: row.id }), "jointRestored")}>{t.money.restore}</button>
                </Entry>
              ))}
            </ul>
          </details>
        )}
      </section>
      <JointDebtForm today={today} owedToJoint={jointOwed(settle.jointDebts)} />
      {editing && <JointDebtSheet key={editing.id} row={editing} changes={settle.jointChanges} today={today} onClose={() => setEditing(undefined)} />}
    </>
  );
}
