"use client";

import React, { useState } from "react";
import type { paperItems, papers } from "@/db/schema";
import {
  addPaperAction, addPaperItemAction, deletePaperAction, deletePaperItemAction, editPaperAction, renamePaperItemAction, togglePaperAction, togglePaperItemAction,
} from "@/app/papers_actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatShortDate } from "@/lib/i18n/trip_format";
import { translations } from "@/lib/i18n/translations";
import { NOTE_MAX_LENGTH, OWNERS, TITLE_MAX_LENGTH } from "@/lib/calendar";
import { EXPENSE_CHANGED, madridDate } from "@/lib/money/expense_rules";
import { ADDRESS_MAX_LENGTH, LINK_MAX_LENGTH, PAPER_ITEM_MAX_LENGTH, PAPER_KINDS, PRINTOUT_KINDS, padronJoinAppointment, type PaperKind } from "@/lib/papers/templates";
import { showToast } from "@/lib/ui/toast_store";
import { CasitaIcon } from "../casita/CasitaIcon";
import { CitaPreviaModal } from "../landing/CitaPreviaModal";
import { SipHealthcareModal } from "../landing/SipHealthcareModal";
import { SepaMigrationModal } from "../landing/SepaMigrationModal";
import { RiviaRegistryModal } from "../landing/RiviaRegistryModal";
import { SpanishTaxSimulatorCard } from "../landing/SpanishTaxSimulatorCard";
import { DgtMatriculationModal } from "../transit/DgtMatriculationModal";

export type Paper = typeof papers.$inferSelect;
export type PaperItem = typeof paperItems.$inferSelect;
export interface PaperData { today: string; papers: Paper[]; items: PaperItem[] }
type Result = { success: boolean; error?: string };
type ToastKey = "added" | "saved" | "deleted";
type Owner = Paper["assignedTo"];

async function save(action: () => Promise<Result>, done?: ToastKey) {
  const result: Result = await action().catch(() => ({ success: false }));
  if (!result.success) showToast({ type: "error", message: (language) => translations[language].papers[result.error === EXPENSE_CHANGED ? "changed" : "failed"] });
  else if (done) showToast({ type: "success", message: (language) => translations[language].papers[done] });
  return result.success;
}

function useOwnerLabel() {
  const { t } = useLanguage();
  return (owner: Owner) => ({ Patryk: t.common.patryk, Marlena: t.common.marlena, Both: t.common.both })[owner];
}

const firstDate = (paper: Paper) => [paper.appointmentOn, paper.deadlineOn].filter((date) => date !== null).sort()[0];
const byDate = (a: Paper, b: Paper) => Number(!firstDate(a)) - Number(!firstDate(b)) || (firstDate(a) ?? "").localeCompare(firstDate(b) ?? "") || a.id - b.id;
const mapsUrl = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
const asPartner = (owner: Owner) => owner === "Marlena" ? "Marlena" : "Patryk";

export function PapersView({ data, partner }: { data: PaperData; partner: string }) {
  const { t } = useLanguage();
  const [sheet, setSheet] = useState<{ id?: number }>();
  const [printout, setPrintout] = useState<Paper>();
  const [tool, setTool] = useState<"sepa" | "rivia">();
  const shown = data.papers.filter((paper) => partner === "all" || paper.assignedTo === partner || paper.assignedTo === "Both");
  const open = shown.filter((paper) => !paper.doneAt).sort(byDate);
  const done = shown.filter((paper) => paper.doneAt).sort((a, b) => b.doneAt!.localeCompare(a.doneAt!));
  const card = (paper: Paper) => (
    <PaperCard key={paper.id} paper={paper} data={data} onOpen={() => setSheet({ id: paper.id })} onPrint={() => setPrintout(paper)} />
  );
  const isPadronDone = (owner: Owner) => data.papers.some((paper) => paper.kind === "padron" && paper.doneAt && (paper.assignedTo === owner || paper.assignedTo === "Both"));
  const padronStatus = printout && isPadronDone(printout.assignedTo) ? "completed" : "pending";
  const toolPartner = partner === "Marlena" ? "Marlena" : "Patryk";
  const closePrintout = () => setPrintout(undefined);

  return (
    <div className="space-y-3">
      <button type="button" className="button-primary" onClick={() => setSheet({})}>{t.papers.add}</button>
      {open.length ? <ul className="todo-list">{open.map(card)}</ul> : <p className="text-fs-base text-muted">{t.papers.empty}</p>}
      {done.length > 0 && (
        <details className="category-group">
          <summary>{fillTemplate(t.papers.done, { count: done.length })}</summary>
          <ul className="todo-list">{done.map(card)}</ul>
        </details>
      )}
      <details className="category-group">
        <summary>{t.papers.tools}</summary>
        <div className="space-y-3">
          <div className="row-wrap">
            <button type="button" className="button-quiet" onClick={() => setTool("sepa")}>{t.valenciaLanding.sepaBankingBtn}</button>
            <button type="button" className="button-quiet" onClick={() => setTool("rivia")}>{t.valenciaLanding.riviaPetBtn}</button>
          </div>
          <SpanishTaxSimulatorCard />
        </div>
      </details>
      {sheet && <PaperSheet key={sheet.id ?? "new"} data={data} paperId={sheet.id} onClose={() => setSheet(undefined)} />}
      <CitaPreviaModal isOpen={printout?.kind === "padron" || printout?.kind === "nie"} onClose={closePrintout}
        initialTab={printout?.kind === "nie" ? "nie-verde" : "padron"} padronStatus={padronStatus} />
      <SipHealthcareModal isOpen={printout?.kind === "sip"} onClose={closePrintout} partner={printout && asPartner(printout.assignedTo)} padronStatus={padronStatus} />
      <DgtMatriculationModal isOpen={printout?.kind === "dgt"} onClose={closePrintout} />
      <SepaMigrationModal isOpen={tool === "sepa"} onClose={() => setTool(undefined)} partner={toolPartner} />
      <RiviaRegistryModal isOpen={tool === "rivia"} onClose={() => setTool(undefined)} partner={toolPartner} />
    </div>
  );
}

function PaperCard({ paper, data, onOpen, onPrint }: { paper: Paper; data: PaperData; onOpen: () => void; onPrint: () => void }) {
  const { t, language } = useLanguage();
  const ownerLabel = useOwnerLabel();
  const items = data.items.filter((item) => item.paperId === paper.id);
  const isOverdue = !paper.doneAt && paper.deadlineOn !== null && paper.deadlineOn < data.today;
  const join = padronJoinAppointment(paper, data.papers, data.today);
  const details = [
    ownerLabel(paper.assignedTo),
    paper.doneAt && fillTemplate(t.papers.doneOn, { date: formatShortDate(madridDate(paper.doneAt), language) }),
    !paper.doneAt && paper.appointmentOn && fillTemplate(t.papers.appointmentOn, { date: [formatShortDate(paper.appointmentOn, language), paper.appointmentTime].filter(Boolean).join(" ") }),
    !paper.doneAt && paper.deadlineOn && fillTemplate(t.papers.deadlineOn, { date: formatShortDate(paper.deadlineOn, language) }),
    items.length > 0 && fillTemplate(t.papers.progress, { done: items.filter((item) => item.isDone).length, total: items.length }),
  ].filter(Boolean).join(" · ");
  const isPrintable = paper.kind !== null && PRINTOUT_KINDS.includes(paper.kind);

  return (
    <li className="todo-card paper-card">
      <label className="todo-tick">
        <input type="checkbox" checked={Boolean(paper.doneAt)} aria-label={fillTemplate(paper.doneAt ? t.papers.markNotDone : t.papers.markDone, { title: paper.title })}
          onChange={() => void save(() => togglePaperAction({ id: paper.id, updatedAt: paper.updatedAt }))} />
      </label>
      <button type="button" className="todo-open" aria-label={fillTemplate(t.papers.open, { title: paper.title })} onClick={onOpen}>
        <strong className={paper.doneAt ? "line-through text-muted" : undefined}>{paper.title}</strong>
        <small>{isOverdue && <span className="is-overdue">{t.papers.overdue} · </span>}{details}</small>
      </button>
      {(join || isPrintable) && (
        <div className="paper-extra">
          {join && <p className="paper-hint">{fillTemplate(join.partner === "Patryk" ? t.papers.padronHintPatryk : t.papers.padronHintMarlena, {
            date: [formatShortDate(join.on, language), join.time].filter(Boolean).join(" "),
          })}</p>}
          {isPrintable && <button type="button" className="button-quiet" aria-label={fillTemplate(t.papers.printoutFor, { title: paper.title })} onClick={onPrint}>{t.papers.printout}</button>}
        </div>
      )}
    </li>
  );
}

function PaperSheet({ data, paperId, onClose }: { data: PaperData; paperId?: number; onClose: () => void }) {
  const { t, language } = useLanguage();
  const ownerLabel = useOwnerLabel();
  const paper = data.papers.find((candidate) => candidate.id === paperId);
  const [kind, setKind] = useState<PaperKind | "">("");
  const [title, setTitle] = useState(paper?.title ?? "");
  const [isSaving, setIsSaving] = useState(false);

  const run = async (action: () => Promise<Result>, done?: ToastKey) => {
    setIsSaving(true);
    const isSaved = await save(action, done);
    setIsSaving(false);
    return isSaved;
  };

  const chooseKind = (next: PaperKind | "") => {
    setKind(next);
    setTitle(next ? t.papers[next] : "");
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const field = (name: string) => String(fields.get(name) ?? "");
    const values = {
      title, assignedTo: field("assignedTo"), deadlineOn: field("deadlineOn"), appointmentOn: field("appointmentOn"), appointmentTime: field("appointmentTime"),
      appointmentAddress: field("appointmentAddress"), appointmentLink: field("appointmentLink"), note: field("note"),
    };
    void run(() => paper ? editPaperAction({ ...values, id: paper.id, updatedAt: paper.updatedAt }) : addPaperAction({ ...values, kind, language }), paper ? "saved" : "added")
      .then((isSaved) => { if (isSaved) onClose(); });
  };

  const remove = () => {
    if (paper && window.confirm(fillTemplate(t.papers.deleteConfirm, { title: paper.title }))) {
      void run(() => deletePaperAction({ id: paper.id }), "deleted").then((isDeleted) => { if (isDeleted) onClose(); });
    }
  };

  return (
    <dialog ref={(dialog) => { if (dialog && !dialog.open) dialog.showModal(); }} aria-labelledby="paper-sheet-title" className={paper ? "expense-sheet paper-sheet" : "expense-sheet"} onClose={onClose}>
      <div className="expense-form">
        <div className="shell-menu-head">
          <h2 id="paper-sheet-title">{paper ? t.papers.edit : t.papers.add}</h2>
          <button type="button" className="icon-button" aria-label={t.shell.close} onClick={onClose}><CasitaIcon name="close" /></button>
        </div>
        <div className="paper-columns">
          <form className="category-form" onSubmit={submit}>
            {!paper && (
              <label className="field">
                {t.papers.template}
                <select value={kind} onChange={(event) => chooseKind(event.target.value as PaperKind | "")}>
                  <option value="">{t.papers.other}</option>
                  {PAPER_KINDS.map((option) => <option key={option} value={option}>{t.papers[option]}</option>)}
                </select>
              </label>
            )}
            {kind && <p className="text-fs-sm text-muted">{t.papers.templateHint}</p>}
            <label className="field">{t.papers.name}<input name="title" required maxLength={TITLE_MAX_LENGTH} autoComplete="off" value={title} onChange={(event) => setTitle(event.target.value)} /></label>
            <fieldset>
              <legend>{t.papers.for}</legend>
              <div className="row-wrap">
                {OWNERS.map((owner) => (
                  <label key={owner} className="choice">
                    <input type="radio" name="assignedTo" value={owner} defaultChecked={owner === (paper?.assignedTo ?? "Both")} />
                    <span>{ownerLabel(owner)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="field">{t.papers.deadline}<input type="date" name="deadlineOn" defaultValue={paper?.deadlineOn ?? ""} /></label>
            <fieldset className="paper-appointment">
              <legend>{t.papers.appointment}</legend>
              <div className="form-pair">
                <label className="field">{t.papers.appointmentDate}<input type="date" name="appointmentOn" defaultValue={paper?.appointmentOn ?? ""} /></label>
                <label className="field">{t.papers.appointmentTime}<input type="time" name="appointmentTime" defaultValue={paper?.appointmentTime ?? ""} /></label>
              </div>
              <label className="field">{t.papers.address}<input name="appointmentAddress" maxLength={ADDRESS_MAX_LENGTH} autoComplete="off" defaultValue={paper?.appointmentAddress ?? ""} /></label>
              <label className="field">{t.papers.link}<input type="url" name="appointmentLink" maxLength={LINK_MAX_LENGTH} autoComplete="off" defaultValue={paper?.appointmentLink ?? ""} /></label>
              {(paper?.appointmentAddress || paper?.appointmentLink) && (
                <div className="paper-links">
                  {paper.appointmentAddress && <a className="button-quiet" href={mapsUrl(paper.appointmentAddress)} target="_blank" rel="noopener noreferrer">{t.papers.openMap}</a>}
                  {paper.appointmentLink && <a className="button-quiet" href={paper.appointmentLink} target="_blank" rel="noopener noreferrer">{t.papers.openLink}</a>}
                </div>
              )}
            </fieldset>
            <label className="field">{t.papers.note}<textarea name="note" maxLength={NOTE_MAX_LENGTH} defaultValue={paper?.note ?? ""} /></label>
            <div className="row-wrap">
              <button type="submit" className="button-primary" disabled={isSaving}>{paper ? t.papers.save : t.papers.addButton}</button>
              <button type="button" className="button-quiet" onClick={onClose}>{t.papers.cancel}</button>
            </div>
            {paper && <div><button type="button" className="button-quiet" disabled={isSaving} onClick={remove}>{t.papers.delete}</button></div>}
          </form>
          {paper && <Checklist paperId={paper.id} items={data.items.filter((item) => item.paperId === paper.id)} run={run} />}
        </div>
      </div>
    </dialog>
  );
}

function Checklist({ paperId, items, run }: { paperId: number; items: PaperItem[]; run: (action: () => Promise<Result>) => Promise<boolean> }) {
  const { t } = useLanguage();

  const add = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const title = String(new FormData(form).get("title"));
    void run(() => addPaperItemAction({ paperId, title })).then((isAdded) => { if (isAdded) form.reset(); });
  };

  return (
    <section aria-labelledby="paper-checklist-title" className="todo-checklist">
      <h3 id="paper-checklist-title">{t.papers.checklist}</h3>
      <ul>
        {items.map((item) => (
          <li key={item.id} className="todo-item">
            <label className="todo-tick">
              <input type="checkbox" checked={item.isDone} aria-label={fillTemplate(t.papers.tickItem, { title: item.title })}
                onChange={() => void run(() => togglePaperItemAction({ id: item.id }))} />
            </label>
            <input aria-label={fillTemplate(t.papers.itemName, { title: item.title })} maxLength={PAPER_ITEM_MAX_LENGTH} defaultValue={item.title}
              onBlur={(event) => { const title = event.target.value.trim(); if (title && title !== item.title) void run(() => renamePaperItemAction({ id: item.id, title })); }} />
            <button type="button" className="icon-button" aria-label={fillTemplate(t.papers.deleteItem, { title: item.title })} onClick={() => void run(() => deletePaperItemAction({ id: item.id }))}>
              <CasitaIcon name="close" />
            </button>
          </li>
        ))}
      </ul>
      <form className="todo-item" onSubmit={add}>
        <input name="title" aria-label={t.papers.newItem} placeholder={t.papers.newItem} required maxLength={PAPER_ITEM_MAX_LENGTH} autoComplete="off" />
        <button type="submit" className="button-quiet">{t.papers.addItem}</button>
      </form>
    </section>
  );
}
