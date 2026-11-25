"use client";

import React, { useState } from "react";
import type { Pet } from "@/db/schema";
import { addPetAction, deletePetAction, editPetAction, savePetTravelAction } from "@/app/actions";
import { CHIP_NUMBER_MAX_LENGTH, rabiesStatus, type RabiesStatus } from "@/lib/calculators/pet_transit_compliance";
import { TITLE_MAX_LENGTH } from "@/lib/calendar";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatTripDate } from "@/lib/i18n/trip_format";
import { translations, type Language } from "@/lib/i18n/translations";
import { EXPENSE_CHANGED } from "@/lib/money/expense_rules";
import { showToast } from "@/lib/ui/toast_store";
import { CasitaIcon } from "../casita/CasitaIcon";
import { PetTransitDossierModal } from "./PetTransitDossierModal";

export interface PetTravelData { flightOn: string; updatedAt: string }
type Result = { success: boolean; error?: string };

/** Refusals stay codes until drawn, so the toast follows a language switch. */
export async function savePet(action: () => Promise<Result>) {
  const result: Result = await action().catch(() => ({ success: false }));
  if (!result.success) showToast({ type: "error", message: (language) => translations[language].petTransit[result.error === EXPENSE_CHANGED ? "changed" : "failed"] });
  return result.success;
}

export function rabiesStatusText(status: RabiesStatus, language: Language) {
  const copy = translations[language].petTransit;
  if (status.code === "tooSoon") return fillTemplate(copy.rabiesTooSoon, { date: formatTripDate(status.validFrom, language) });
  return copy[({ valid: "rabiesValid", noData: "rabiesNoData", chipAfterVaccine: "rabiesChipAfterVaccine", vaccineAfterFlight: "rabiesVaccineAfterFlight", expiresBeforeFlight: "rabiesExpiresBeforeFlight" } as const)[status.code]];
}

export function FlightCard({ travel }: { travel: PetTravelData }) {
  const { t } = useLanguage();
  const [isSaving, setIsSaving] = useState(false);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const flightOn = String(new FormData(event.currentTarget).get("flightOn"));
    setIsSaving(true);
    void savePet(() => savePetTravelAction({ flightOn, updatedAt: travel.updatedAt })).finally(() => setIsSaving(false));
  };

  return (
    <section aria-labelledby="pet-flight-title" className="todo-card pet-flight">
      <form className="category-form" onSubmit={submit}>
        <h3 id="pet-flight-title">{t.petTransit.flightTitle}</h3>
        <label className="field">{t.petTransit.flightLabel}<input key={travel.flightOn} type="date" name="flightOn" required defaultValue={travel.flightOn} /></label>
        <p className="text-fs-sm text-muted">{t.petTransit.flightHint}</p>
        <div><button type="submit" className="button-primary" disabled={isSaving}>{t.petTransit.flightSave}</button></div>
      </form>
    </section>
  );
}

export function PetList({ pets, flightOn }: { pets: Pet[]; flightOn: string }) {
  const { t, language } = useLanguage();
  const [sheet, setSheet] = useState<{ id?: number }>();
  const [passPet, setPassPet] = useState<Pet>();

  return (
    <section aria-labelledby="pet-list-title" className="space-y-3">
      <h3 id="pet-list-title">{t.petTransit.petsTitle}</h3>
      {pets.length === 0 && <p className="text-fs-base text-muted">{t.petTransit.noPets}</p>}
      <ul className="todo-list">
        {pets.map((pet) => {
          const status = rabiesStatus(pet, flightOn);
          return (
            <li key={pet.id} className="todo-card pet-card">
              <button type="button" className="todo-open" aria-label={fillTemplate(t.petTransit.openPet, { name: pet.name })} onClick={() => setSheet({ id: pet.id })}>
                <strong>{pet.name}</strong>
                <small>
                  {t.petTransit.rabiesLabel}: <span className={status.code === "valid" ? undefined : "is-overdue"}>{rabiesStatusText(status, language)}</span>
                </small>
              </button>
              <div className="paper-extra">
                <button type="button" className="button-quiet" onClick={() => setPassPet(pet)}>{fillTemplate(t.petTransit.petPass, { name: pet.name })}</button>
              </div>
            </li>
          );
        })}
      </ul>
      <button type="button" className="button-quiet" onClick={() => setSheet({})}>{t.petTransit.addPet}</button>
      {sheet && <PetSheet key={sheet.id ?? "new"} pet={pets.find((pet) => pet.id === sheet.id)} onClose={() => setSheet(undefined)} />}
      {passPet && <PetTransitDossierModal isOpen pet={passPet} flightOn={flightOn} onClose={() => setPassPet(undefined)} />}
    </section>
  );
}

/** The pet is kept from when the sheet opened, so a change or delete made meanwhile by the other partner is refused, not overwritten or re-added. */
function PetSheet({ pet: openedPet, onClose }: { pet?: Pet; onClose: () => void }) {
  const { t } = useLanguage();
  const copy = t.petTransit;
  const [isSaving, setIsSaving] = useState(false);
  const [pet] = useState(openedPet);

  const run = async (action: () => Promise<Result>) => {
    setIsSaving(true);
    const isSaved = await savePet(action);
    setIsSaving(false);
    if (isSaved) onClose();
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const field = (name: string) => String(fields.get(name) ?? "");
    const values = {
      name: field("name"), chipNumber: field("chipNumber"), chipOn: field("chipOn"), rabiesOn: field("rabiesOn"), rabiesValidUntil: field("rabiesValidUntil"),
      isRabiesBooster: fields.get("isRabiesBooster") === "on",
    };
    void run(() => pet ? editPetAction({ ...values, id: pet.id, updatedAt: pet.updatedAt }) : addPetAction(values));
  };

  const remove = () => {
    if (pet && window.confirm(fillTemplate(t.tasksUI.deleteConfirm, { title: pet.name }))) void run(() => deletePetAction({ id: pet.id }));
  };

  return (
    <dialog ref={(dialog) => { if (dialog && !dialog.open) dialog.showModal(); }} aria-labelledby="pet-sheet-title" className="expense-sheet" onClose={onClose}>
      <div className="expense-form">
        <div className="shell-menu-head">
          <h2 id="pet-sheet-title">{pet ? fillTemplate(copy.editPet, { name: pet.name }) : copy.addPet}</h2>
          <button type="button" className="icon-button" aria-label={t.shell.close} onClick={onClose}><CasitaIcon name="close" /></button>
        </div>
        <form className="category-form" onSubmit={submit}>
          <label className="field">{copy.petName}<input name="name" required maxLength={TITLE_MAX_LENGTH} autoComplete="off" defaultValue={pet?.name ?? ""} /></label>
          <label className="field">{copy.chipNumber}<input name="chipNumber" inputMode="numeric" maxLength={CHIP_NUMBER_MAX_LENGTH} autoComplete="off" defaultValue={pet?.chipNumber ?? ""} /></label>
          <div className="form-pair">
            <label className="field">{copy.chipOn}<input type="date" name="chipOn" defaultValue={pet?.chipOn ?? ""} /></label>
            <label className="field">{copy.rabiesOn}<input type="date" name="rabiesOn" defaultValue={pet?.rabiesOn ?? ""} /></label>
          </div>
          <label className="field">{copy.rabiesValidUntil}<input type="date" name="rabiesValidUntil" defaultValue={pet?.rabiesValidUntil ?? ""} /></label>
          <label className="choice"><input type="checkbox" name="isRabiesBooster" defaultChecked={pet?.isRabiesBooster ?? false} /><span>{copy.isRabiesBooster}</span></label>
          <div className="row-wrap">
            <button type="submit" className="button-primary" disabled={isSaving}>{t.common.save}</button>
            <button type="button" className="button-quiet" onClick={onClose}>{t.common.cancel}</button>
          </div>
          {pet && <div><button type="button" className="button-quiet" disabled={isSaving} onClick={remove}>{t.common.delete}</button></div>}
        </form>
      </div>
    </dialog>
  );
}
