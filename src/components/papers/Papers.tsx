"use client";

import React, { useState } from "react";
import type { paperItems, papers } from "@/db/schema";
import {
  addPaperAction, addPaperItemAction, deletePaperAction, deletePaperItemAction, editPaperAction, renamePaperItemAction, togglePaperAction, togglePaperItemAction,
} from "@/app/papers_actions";
import { httpUrl } from "@/lib/ideas";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatShortDate } from "@/lib/i18n/trip_format";
import { translations, type Language } from "@/lib/i18n/translations";
import { NOTE_MAX_LENGTH, OWNERS, TITLE_MAX_LENGTH } from "@/lib/calendar";
import { EXPENSE_CHANGED, madridDate } from "@/lib/money/expense_rules";
import { ADDRESS_MAX_LENGTH, LINK_MAX_LENGTH, PAPER_ITEM_MAX_LENGTH, PAPER_KINDS, PRINTOUT_KINDS, byPaperDate, padronJoinAppointment, type PaperKind } from "@/lib/papers/templates";
import { showToast } from "@/lib/ui/toast_store";
import { CasitaIcon } from "../casita/CasitaIcon";
import { CitaPreviaModal } from "../landing/CitaPreviaModal";
import { SipHealthcareModal } from "../landing/SipHealthcareModal";
import { SepaMigrationModal } from "../landing/SepaMigrationModal";
import { SpanishTaxSimulatorCard } from "../landing/SpanishTaxSimulatorCard";
import { DgtMatriculationModal } from "../transit/DgtMatriculationModal";

export type Paper = typeof papers.$inferSelect;
export type PaperItem = typeof paperItems.$inferSelect;
export interface PaperData { today: string; papers: Paper[]; items: PaperItem[] }
type Result = { success: boolean; error?: string };
type ToastKey = "added" | "saved" | "deleted";
type Owner = Paper["assignedTo"];
type Run = (action: () => Promise<Result>, done?: ToastKey) => Promise<boolean>;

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

const byDoneAt = (a: Paper, b: Paper) => (b.doneAt ?? "").localeCompare(a.doneAt ?? "");
const mapsUrl = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
const asPartner = (owner: Owner) => owner === "Marlena" ? "Marlena" : "Patryk";
const isFor = (paper: Paper, owner: string) => paper.assignedTo === owner || paper.assignedTo === "Both";
const isPadronDone = (all: Paper[], owner: Owner) => all.some((paper) => paper.kind === "padron" && paper.doneAt !== null && isFor(paper, owner));

/** An open row's appointment and deadline, as Dokumenty and Dziś show them. */
export function openPaperDates(paper: Pick<Paper, "appointmentOn" | "appointmentTime" | "deadlineOn">, language: Language) {
  const copy = translations[language].papers;
  const day = (date: string) => formatShortDate(date, language);
  return [
    paper.appointmentOn && fillTemplate(copy.appointmentOn, { date: [day(paper.appointmentOn), paper.appointmentTime].filter(Boolean).join(" ") }),
    paper.deadlineOn && fillTemplate(copy.deadlineOn, { date: day(paper.deadlineOn) }),
  ];
}

function paperDetails(paper: Paper, items: PaperItem[], owner: string, language: Language) {
  const copy = translations[language].papers;
  const dates = paper.doneAt ? [fillTemplate(copy.doneOn, { date: formatShortDate(madridDate(paper.doneAt), language) })] : openPaperDates(paper, language);
  const progress = items.length > 0 && fillTemplate(copy.progress, { done: items.filter((item) => item.isDone).length, total: items.length });
  return [owner, ...dates, progress].filter(Boolean).join(" · ");
}

export function PapersView({ data, partner }: { data: PaperData; partner: string }) {
  const { t } = useLanguage();
  const [sheet, setSheet] = useState<{ id?: number }>();
  const [printout, setPrintout] = useState<Paper>();
  const [sipPaper, setSipPaper] = useState<Paper>();
  const print = (paper: Paper) => {
    setPrintout(paper);
    if (paper.kind === "sip") setSipPaper(paper);
  };
  const shown = data.papers.filter((paper) => partner === "all" || isFor(paper, partner));
  const open = shown.filter((paper) => !paper.doneAt).sort(byPaperDate);
  const done = shown.filter((paper) => paper.doneAt).sort(byDoneAt);
  const card = (paper: Paper) => (
    <PaperCard key={paper.id} paper={paper} data={data} onOpen={() => setSheet({ id: paper.id })} onPrint={() => print(paper)} />
  );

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
      <PaperTools partner={partner} />
      {sheet && <PaperSheet key={sheet.id ?? "new"} data={data} paperId={sheet.id} onClose={() => setSheet(undefined)} />}
      <Printouts printout={printout} sipPaper={sipPaper} papers={data.papers} onClose={() => setPrintout(undefined)} />
    </div>
  );
}

function PaperTools({ partner }: { partner: string }) {
  const { t } = useLanguage();
  const [isSepaOpen, setIsSepaOpen] = useState(false);

  return (
    <>
      <details className="category-group">
        <summary>{t.papers.tools}</summary>
        <div className="space-y-3">
          <div className="row-wrap">
            <button type="button" className="button-quiet" onClick={() => setIsSepaOpen(true)}>{t.valenciaLanding.sepaBankingBtn}</button>
          </div>
          <SpanishTaxSimulatorCard />
        </div>
      </details>
      <SepaMigrationModal isOpen={isSepaOpen} onClose={() => setIsSepaOpen(false)} partner={partner === "Marlena" ? "Marlena" : "Patryk"} />
    </>
  );
}

/**
 * The padrón/NIE and DGT windows mount only while open, so they start fresh on the row they were opened from.
 * SIP stays mounted and keeps the last SIP row it was opened from, so closing it does not change its inputs and reset typed form input.
 */
function Printouts({ printout, sipPaper, papers: all, onClose }: { printout?: Paper; sipPaper?: Paper; papers: Paper[]; onClose: () => void }) {
  const kind = printout?.kind;
  const padronStatus = (paper?: Paper) => paper && isPadronDone(all, paper.assignedTo) ? "completed" : "pending";

  return (
    <>
      {(kind === "padron" || kind === "nie") && (
        <CitaPreviaModal isOpen onClose={onClose} initialTab={kind === "nie" ? "nie-verde" : "padron"} padronStatus={padronStatus(printout)} />
      )}
      <SipHealthcareModal isOpen={kind === "sip"} onClose={onClose} partner={sipPaper && asPartner(sipPaper.assignedTo)} padronStatus={padronStatus(sipPaper)} />
      {kind === "dgt" && <DgtMatriculationModal isOpen onClose={onClose} />}
    </>
  );
}

function PaperCard({ paper, data, onOpen, onPrint }: { paper: Paper; data: PaperData; onOpen: () => void; onPrint: () => void }) {
  const { t, language } = useLanguage();
  const ownerLabel = useOwnerLabel();
  const items = data.items.filter((item) => item.paperId === paper.id);
  const isOverdue = !paper.doneAt && paper.deadlineOn !== null && paper.deadlineOn < data.today;

  return (
    <li className="todo-card paper-card">
      <label className="todo-tick">
        <input type="checkbox" checked={Boolean(paper.doneAt)} aria-label={fillTemplate(paper.doneAt ? t.papers.markNotDone : t.papers.markDone, { title: paper.title })}
          onChange={() => void save(() => togglePaperAction({ id: paper.id, updatedAt: paper.updatedAt }))} />
      </label>
      <button type="button" className="todo-open" aria-label={fillTemplate(t.papers.open, { title: paper.title })} onClick={onOpen}>
        <strong className={paper.doneAt ? "line-through text-muted" : undefined}>{paper.title}</strong>
        <small>{isOverdue && <span className="is-overdue">{t.papers.overdue} · </span>}{paperDetails(paper, items, ownerLabel(paper.assignedTo), language)}</small>
      </button>
      <PaperExtra paper={paper} data={data} onPrint={onPrint} />
    </li>
  );
}

function PaperExtra({ paper, data, onPrint }: { paper: Paper; data: PaperData; onPrint: () => void }) {
  const { t, language } = useLanguage();
  const join = padronJoinAppointment(paper, data.papers, data.today);
  const isPrintable = paper.kind !== null && PRINTOUT_KINDS.includes(paper.kind);
  if (!join && !isPrintable) return null;

  return (
    <div className="paper-extra">
      {join && <p className="paper-hint">{fillTemplate(join.partner === "Patryk" ? t.papers.padronHintPatryk : t.papers.padronHintMarlena, {
        date: [formatShortDate(join.on, language), join.time].filter(Boolean).join(" "),
      })}</p>}
      {isPrintable && <button type="button" className="button-quiet" aria-label={fillTemplate(t.papers.printoutFor, { title: paper.title })} onClick={onPrint}>{t.papers.printout}</button>}
    </div>
  );
}

/** The row is kept from when the sheet opened, so a change or delete made meanwhile by the other partner is refused, not overwritten or re-added. */
function PaperSheet({ data, paperId, onClose }: { data: PaperData; paperId?: number; onClose: () => void }) {
  const { t, language } = useLanguage();
  const [paper] = useState(() => data.papers.find((candidate) => candidate.id === paperId));
  const [kind, setKind] = useState<PaperKind | "">("");
  const [title, setTitle] = useState(paper?.title ?? "");
  const [isSaving, setIsSaving] = useState(false);

  const run: Run = async (action, done) => {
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
    const action = paper ? () => editPaperAction({ ...values, id: paper.id, updatedAt: paper.updatedAt }) : () => addPaperAction({ ...values, kind, language });
    void run(action, paper ? "saved" : "added").then((isSaved) => { if (isSaved) onClose(); });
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
            {!paper && <TemplatePicker kind={kind} onChoose={chooseKind} />}
            <PaperFields paper={paper} title={title} onTitle={setTitle} />
            <SheetButtons isEdit={Boolean(paper)} isSaving={isSaving} onCancel={onClose} onDelete={remove} />
          </form>
          {paper && <Checklist paperId={paper.id} items={data.items.filter((item) => item.paperId === paper.id)} run={run} />}
        </div>
      </div>
    </dialog>
  );
}

function TemplatePicker({ kind, onChoose }: { kind: PaperKind | ""; onChoose: (kind: PaperKind | "") => void }) {
  const { t } = useLanguage();
  return (
    <>
      <label className="field">
        {t.papers.template}
        <select value={kind} onChange={(event) => onChoose(event.target.value as PaperKind | "")}>
          <option value="">{t.papers.other}</option>
          {PAPER_KINDS.map((option) => <option key={option} value={option}>{t.papers[option]}</option>)}
        </select>
      </label>
      {kind && <p className="text-fs-sm text-muted">{t.papers.templateHint}</p>}
    </>
  );
}

function PaperFields({ paper, title, onTitle }: { paper?: Paper; title: string; onTitle: (title: string) => void }) {
  const { t } = useLanguage();
  const ownerLabel = useOwnerLabel();
  const assignedTo = paper?.assignedTo ?? "Both";

  return (
    <>
      <label className="field">{t.papers.name}<input name="title" required maxLength={TITLE_MAX_LENGTH} autoComplete="off" value={title} onChange={(event) => onTitle(event.target.value)} /></label>
      <fieldset>
        <legend>{t.papers.for}</legend>
        <div className="row-wrap">
          {OWNERS.map((owner) => (
            <label key={owner} className="choice">
              <input type="radio" name="assignedTo" value={owner} defaultChecked={owner === assignedTo} />
              <span>{ownerLabel(owner)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">{t.papers.deadline}<input type="date" name="deadlineOn" defaultValue={paper?.deadlineOn ?? ""} /></label>
      <AppointmentFields paper={paper} />
      <label className="field">{t.papers.note}<textarea name="note" maxLength={NOTE_MAX_LENGTH} defaultValue={paper?.note ?? ""} /></label>
    </>
  );
}

/** A time needs its date, like the server refusal, so the form asks before sending. */
function AppointmentFields({ paper }: { paper?: Paper }) {
  const { t } = useLanguage();
  const [time, setTime] = useState(paper?.appointmentTime ?? "");

  return (
    <fieldset className="paper-appointment">
      <legend>{t.papers.appointment}</legend>
      <div className="form-pair">
        <label className="field">{t.papers.appointmentDate}<input type="date" name="appointmentOn" required={time !== ""} defaultValue={paper?.appointmentOn ?? ""} /></label>
        <label className="field">{t.papers.appointmentTime}<input type="time" name="appointmentTime" value={time} onChange={(event) => setTime(event.target.value)} /></label>
      </div>
      <label className="field">{t.papers.address}<input name="appointmentAddress" maxLength={ADDRESS_MAX_LENGTH} autoComplete="off" defaultValue={paper?.appointmentAddress ?? ""} /></label>
      <label className="field">{t.papers.link}<input type="url" name="appointmentLink" maxLength={LINK_MAX_LENGTH} autoComplete="off" defaultValue={paper?.appointmentLink ?? ""} /></label>
      {paper && <AppointmentLinks address={paper.appointmentAddress} link={paper.appointmentLink} />}
    </fieldset>
  );
}

function AppointmentLinks({ address, link }: { address: string | null; link: string | null }) {
  const { t } = useLanguage();
  if (!address && !(link && httpUrl(link))) return null;

  return (
    <div className="paper-links">
      {address && <a className="button-quiet" href={mapsUrl(address)} target="_blank" rel="noopener noreferrer">{t.papers.openMap}</a>}
      {link && httpUrl(link) && <a className="button-quiet" href={link} target="_blank" rel="noopener noreferrer">{t.papers.openLink}</a>}
    </div>
  );
}

function SheetButtons({ isEdit, isSaving, onCancel, onDelete }: { isEdit: boolean; isSaving: boolean; onCancel: () => void; onDelete: () => void }) {
  const { t } = useLanguage();
  return (
    <>
      <div className="row-wrap">
        <button type="submit" className="button-primary" disabled={isSaving}>{isEdit ? t.papers.save : t.papers.addButton}</button>
        <button type="button" className="button-quiet" onClick={onCancel}>{t.papers.cancel}</button>
      </div>
      {isEdit && <div><button type="button" className="button-quiet" disabled={isSaving} onClick={onDelete}>{t.papers.delete}</button></div>}
    </>
  );
}

function Checklist({ paperId, items, run }: { paperId: number; items: PaperItem[]; run: Run }) {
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
