"use client";

import React, { useState } from "react";
import type { Idea } from "@/db/schema";
import { addIdeaAction, deleteIdeaAction, editIdeaAction, planIdeaAction, setIdeaDoneAction } from "@/app/idea_actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatShortDate, formatTripDate } from "@/lib/i18n/trip_format";
import { translations } from "@/lib/i18n/translations";
import { IDEA_LINK_MAX_LENGTH, IDEA_TEXT_MAX_LENGTH, IDEA_TYPES, listIdeas, placeUrl, type IdeaType } from "@/lib/ideas";
import { EXPENSE_CHANGED, NOTE_MAX_LENGTH } from "@/lib/money/expense_rules";
import { showToast } from "@/lib/ui/toast_store";
import { CasitaIcon } from "../casita/CasitaIcon";

type Result = { success: boolean; error?: string; fieldErrors?: Record<string, string[]> };
type ToastKey = "added" | "saved" | "deleted" | "movedToDone" | "restored" | "planned" | "unplanned";
const VIEWS = ["ideas", "restaurants", "films"] as const;

async function save(action: () => Promise<Result>, done: ToastKey) {
  const result: Result = await action().catch(() => ({ success: false }));
  if (result.success) showToast({ type: "success", message: (language) => translations[language].ideas[done] });
  else if (!result.fieldErrors?.link) showToast({ type: "error", message: (language) => translations[language].ideas[result.error === EXPENSE_CHANGED ? "changed" : "failed"] });
  return result;
}

function Mural() {
  return (
    <svg className="mural" viewBox="0 0 360 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect className="m-sky" width="360" height="150" />
      <circle className="m-sun" cx="250" cy="74" r="30" />
      <path className="m-ray" d="M250 26v-12M205 74h-12M307 74h12M218 42l-8-8M282 42l8-8" />
      <path className="m-sea" d="M0 96h360v54H0z" />
      <path className="m-wave" d="M10 108c12 0 12-6 24-6s12 6 24 6 12-6 24-6 12 6 24 6M150 116c12 0 12-6 24-6s12 6 24 6 12-6 24-6 12 6 24 6 12-6 24-6 12 6 24 6M60 132c12 0 12-6 24-6s12 6 24 6 12-6 24-6 12 6 24 6M230 136c12 0 12-6 24-6s12 6 24 6 12-6 24-6 12 6 24 6" />
      <path className="m-roof" d="M40 96V74l26-30 26 30v22Z" />
      <path className="m-line" d="M40 74l26-30 26 30M47 66h38M53 58h26M66 44v-6M58 96V82a8 8 0 0 1 16 0v14" />
      <path className="m-hull" d="M180 98h54l-8 10h-38Z" />
      <path className="m-sail" d="M206 42l24 52h-24Z" />
      <path className="m-line" d="M206 98V40M206 42l24 52h-24M202 50l-18 44h18" />
      <path className="m-grout" d="M60 0v150M120 0v150M180 0v150M240 0v150M300 0v150M0 50h360M0 100h360" />
    </svg>
  );
}

export function IdeasScreen({ ideas, onOpen }: { ideas: Idea[]; onOpen: (id: number) => void }) {
  const { t, language } = useLanguage();
  const [view, setView] = useState<(typeof VIEWS)[number]>("ideas");
  const [type, setType] = useState<IdeaType>();
  const { open, done } = listIdeas(ideas, type);

  return (
    <>
      <header className="co-hero">
        <Mural />
        <div className="plaque">
          <h1>{t.shell.ideas}</h1>
          <p>{t.ideas.subtitle}</p>
        </div>
        <div className="cenefa" aria-hidden="true" />
      </header>
      <div role="group" aria-label={t.ideas.views} className="switch">
        {VIEWS.map((id) => <button key={id} type="button" aria-current={view === id ? "page" : undefined} onClick={() => setView(id)}>{t.ideas[id]}</button>)}
      </div>
      {view !== "ideas" ? <p className="text-fs-base text-muted">{t.shell.comingSoon}</p> : (
        <div className="ideas-split">
          {open.length
            ? <ul className="idea-grid">{open.map((idea) => <IdeaCard key={idea.id} idea={idea} onOpen={onOpen} />)}</ul>
            : <p className="ideas-empty text-fs-base text-muted">{t.ideas.empty}</p>}
          <aside className="ideas-side">
            <div role="group" aria-label={t.ideas.typeFilter} className="row-wrap ideas-filter">
              {[undefined, ...IDEA_TYPES].map((option) => (
                <button key={option ?? "all"} type="button" className="chip" aria-pressed={type === option} onClick={() => setType(option)}>
                  {option ? t.ideas[option] : t.ideas.allTypes}
                </button>
              ))}
            </div>
            <details className="category-group ideas-done">
              <summary>{fillTemplate(t.ideas.done, { count: done.length })}</summary>
              {done.length ? (
                <ul>
                  {done.map((idea) => (
                    <li key={idea.id} className="idea-done-row">
                      <span className="idea-done-text">
                        <strong>{idea.title}</strong>
                        <small>{fillTemplate(t.ideas.beenOn, { date: formatShortDate(idea.doneOn!, language) })} · {t.ideas[idea.type]}</small>
                        <button type="button" className="button-quiet" aria-label={fillTemplate(t.ideas.restoreLabel, { title: idea.title })}
                          onClick={() => void save(() => setIdeaDoneAction({ id: idea.id, updatedAt: idea.updatedAt, isDone: false }), "restored")}>
                          {t.ideas.restore}
                        </button>
                      </span>
                      <span className="stamp" aria-hidden="true"><b>{t.ideas.been}</b><small>{formatShortDate(idea.doneOn!, language)}</small></span>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-fs-sm text-muted">{t.ideas.doneEmpty}</p>}
            </details>
          </aside>
        </div>
      )}
    </>
  );
}

function IdeaCard({ idea, onOpen }: { idea: Idea; onOpen: (id: number) => void }) {
  const { t, language } = useLanguage();
  return (
    <li className="idea-card">
      <span className="eyebrow">{t.ideas[idea.type]}</span>
      <h3><button type="button" className="idea-open" aria-label={fillTemplate(t.ideas.open, { title: idea.title })} onClick={() => onOpen(idea.id)}>{idea.title}</button></h3>
      {idea.plannedOn && <p className="idea-planned">{fillTemplate(t.ideas.plannedOn, { date: [formatTripDate(idea.plannedOn, language), idea.plannedTime].filter(Boolean).join(" ") })}</p>}
      {idea.timing && <p>{idea.timing}</p>}
      {idea.place && <a className="inline-link" href={placeUrl(idea.place)} target="_blank" rel="noopener noreferrer">{idea.place}</a>}
      {idea.link && <a className="inline-link" href={idea.link} target="_blank" rel="noopener noreferrer">{t.ideas.openLink}</a>}
      {idea.note && <p className="idea-note">{idea.note}</p>}
      <p className="by">{fillTemplate(t.ideas.addedBy, { name: idea.createdBy === "Patryk" ? t.common.patryk : t.common.marlena })}</p>
      <div className="row-wrap idea-actions">
        <button type="button" className="button-primary" aria-label={fillTemplate(t.ideas.beenLabel, { title: idea.title })}
          onClick={() => void save(() => setIdeaDoneAction({ id: idea.id, updatedAt: idea.updatedAt, isDone: true }), "movedToDone")}>
          <CasitaIcon name="check" />{t.ideas.been}
        </button>
        <button type="button" className="button-quiet" aria-label={fillTemplate(t.ideas.planLabel, { title: idea.title })} onClick={() => onOpen(idea.id)}>
          {t.ideas.plan}
        </button>
      </div>
    </li>
  );
}

export function IdeaSheet({ idea, onClose }: { idea?: Idea; onClose: () => void }) {
  const { t } = useLanguage();
  const [isSaving, setIsSaving] = useState(false);

  const run = async (action: () => Promise<Result>, done: ToastKey) => {
    setIsSaving(true);
    const result = await save(action, done);
    setIsSaving(false);
    return result;
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const values = Object.fromEntries(["title", "type", "timing", "place", "note", "link"].map((name) => [name, String(fields.get(name))]));
    void run(() => idea ? editIdeaAction({ ...values, id: idea.id, updatedAt: idea.updatedAt }) : addIdeaAction(values), idea ? "saved" : "added").then((result) => {
      if (result.success) return onClose();
      if (!result.fieldErrors?.link) return;
      const link = form.elements.namedItem("link") as HTMLInputElement;
      link.setCustomValidity(t.ideas.linkInvalid);
      form.reportValidity();
    });
  };

  const plan = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    void run(() => planIdeaAction({ id: idea!.id, updatedAt: idea!.updatedAt, plannedOn: String(fields.get("plannedOn")), plannedTime: String(fields.get("plannedTime")) }), "planned")
      .then((result) => { if (result.success) onClose(); });
  };

  const unplan = () => {
    void run(() => planIdeaAction({ id: idea!.id, updatedAt: idea!.updatedAt, plannedOn: null, plannedTime: "" }), "unplanned")
      .then((result) => { if (result.success) onClose(); });
  };

  const remove = () => {
    if (idea && window.confirm(fillTemplate(t.ideas.deleteConfirm, { title: idea.title }))) {
      void run(() => deleteIdeaAction({ id: idea.id }), "deleted").then((result) => { if (result.success) onClose(); });
    }
  };

  return (
    <dialog ref={(dialog) => { if (dialog && !dialog.open) dialog.showModal(); }} aria-labelledby="idea-sheet-title" className="expense-sheet" onClose={onClose}>
      <div className="expense-form">
        <div className="shell-menu-head">
          <h2 id="idea-sheet-title">{idea ? t.ideas.edit : t.ideas.add}</h2>
          <button type="button" className="icon-button" aria-label={t.shell.close} onClick={onClose}><CasitaIcon name="close" /></button>
        </div>
        {idea && !idea.doneOn && (
          <form className="category-form" aria-label={t.ideas.plan} onSubmit={plan}>
            <div className="form-pair">
              <label className="field">{t.ideas.planDay}<input type="date" name="plannedOn" required defaultValue={idea.plannedOn ?? ""} /></label>
              <label className="field">{t.ideas.planTime}<input type="time" name="plannedTime" defaultValue={idea.plannedTime ?? ""} /></label>
            </div>
            <div className="row-wrap">
              <button type="submit" className="button-primary" disabled={isSaving}>{idea.plannedOn ? t.ideas.move : t.ideas.plan}</button>
              {idea.plannedOn && <button type="button" className="button-quiet" disabled={isSaving} onClick={unplan}>{t.ideas.unplan}</button>}
            </div>
          </form>
        )}
        <form className="category-form" onSubmit={submit}>
          <label className="field">{t.ideas.name}<input name="title" required maxLength={IDEA_TEXT_MAX_LENGTH} autoComplete="off" autoFocus={!idea} defaultValue={idea?.title} /></label>
          <label className="field">
            {t.ideas.type}
            <select name="type" defaultValue={idea?.type ?? IDEA_TYPES[0]}>
              {IDEA_TYPES.map((option) => <option key={option} value={option}>{t.ideas[option]}</option>)}
            </select>
          </label>
          <label className="field">{t.ideas.timing}<input name="timing" maxLength={IDEA_TEXT_MAX_LENGTH} autoComplete="off" defaultValue={idea?.timing ?? ""} /></label>
          <label className="field">{t.ideas.place}<input name="place" maxLength={IDEA_LINK_MAX_LENGTH} autoComplete="off" defaultValue={idea?.place ?? ""} /></label>
          <label className="field">{t.ideas.link}
            <input name="link" type="url" maxLength={IDEA_LINK_MAX_LENGTH} autoComplete="off" defaultValue={idea?.link ?? ""} onChange={(event) => event.target.setCustomValidity("")} />
          </label>
          <label className="field">{t.ideas.note}<textarea name="note" maxLength={NOTE_MAX_LENGTH} defaultValue={idea?.note ?? ""} /></label>
          <div className="row-wrap">
            <button type="submit" className="button-primary" disabled={isSaving}>{idea ? t.ideas.save : t.ideas.addButton}</button>
            <button type="button" className="button-quiet" onClick={onClose}>{t.ideas.cancel}</button>
          </div>
        </form>
        {idea && <div><button type="button" className="button-quiet" disabled={isSaving} onClick={remove}>{t.ideas.delete}</button></div>}
      </div>
    </dialog>
  );
}
