"use client";

import React, { useState } from "react";
import type { Film, Idea, Restaurant } from "@/db/schema";
import {
  addFilmAction, addIdeaAction, addRestaurantAction, deleteFilmAction, deleteIdeaAction, deleteRestaurantAction, editFilmAction, editIdeaAction,
  editRestaurantAction, planIdeaAction, setFilmDoneAction, setIdeaDoneAction, setRestaurantDoneAction,
} from "@/app/idea_actions";
import { OWNERS } from "@/lib/calendar";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate, formatShortDate, formatTripDate } from "@/lib/i18n/trip_format";
import { translations, type Language } from "@/lib/i18n/translations";
import {
  FILM_VENUES, httpUrl, IDEA_LINK_MAX_LENGTH, IDEA_TEXT_MAX_LENGTH, IDEA_TYPES, listIdeas, listNewestFirst, placeUrl, RESTAURANT_PRICES, restaurantMapUrl, type IdeaType,
} from "@/lib/ideas";
import { EXPENSE_CHANGED, NOTE_MAX_LENGTH } from "@/lib/money/expense_rules";
import { showToast } from "@/lib/ui/toast_store";
import { CasitaIcon } from "../casita/CasitaIcon";

type Result = { success: boolean; error?: string; fieldErrors?: Record<string, string[]> };
type ToastKey = "added" | "saved" | "deleted" | "movedToDone" | "restored";
type Run = (action: () => Promise<Result>, done: ToastKey | "planned" | "unplanned") => Promise<Result>;
type Owner = (typeof OWNERS)[number];
export const IDEAS_VIEWS = ["ideas", "restaurants", "films"] as const;
export type IdeasView = (typeof IDEAS_VIEWS)[number];
export type IdeasData = { ideas: Idea[]; restaurants: Restaurant[]; films: Film[] };
const SINGULAR = { ideas: "idea", restaurants: "restaurant", films: "film" } as const;
const setDone = (view: IdeasView) => ({ ideas: setIdeaDoneAction, restaurants: setRestaurantDoneAction, films: setFilmDoneAction })[view];
const deleteAction = (view: IdeasView) => ({ ideas: deleteIdeaAction, restaurants: deleteRestaurantAction, films: deleteFilmAction })[view];

function toastText(language: Language, view: IdeasView, key: ToastKey | "planned" | "unplanned" | "changed" | "failed") {
  return key === "planned" || key === "unplanned" ? translations[language].ideas[key] : translations[language][view][key];
}

async function save(view: IdeasView, action: () => Promise<Result>, done: ToastKey | "planned" | "unplanned") {
  const result: Result = await action().catch(() => ({ success: false }));
  if (result.success) showToast({ type: "success", message: (language) => toastText(language, view, done) });
  else if (!result.fieldErrors?.link) showToast({ type: "error", message: (language) => toastText(language, view, result.error === EXPENSE_CHANGED ? "changed" : "failed") });
  return result;
}

const readForm = (form: HTMLFormElement, names: string[]) => {
  const fields = new FormData(form);
  return Object.fromEntries(names.map((name) => [name, String(fields.get(name))]));
};

function useNames() {
  const { t } = useLanguage();
  return (owner: Owner) => ({ Patryk: t.common.patryk, Marlena: t.common.marlena, Both: t.common.both })[owner];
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

type IdeasScreenProps = IdeasData & { view: IdeasView; onView: (view: IdeasView) => void; onOpen: (view: IdeasView, id: number) => void };

export function IdeasScreen({ ideas, restaurants, films, view, onView, onOpen }: IdeasScreenProps) {
  const { t } = useLanguage();
  const [type, setType] = useState<IdeaType>();
  const shownIdeas = listIdeas(ideas, type);
  const shownRestaurants = listNewestFirst(restaurants);
  const shownFilms = listNewestFirst(films);

  const lists = {
    ideas: {
      open: shownIdeas.open.length > 0 && <ul className="idea-grid">{shownIdeas.open.map((idea) => <IdeaCard key={idea.id} idea={idea} onOpen={(id) => onOpen("ideas", id)} />)}</ul>,
      done: shownIdeas.done.map((idea) => ({ ...idea, detail: t.ideas[idea.type] })),
    },
    restaurants: {
      open: shownRestaurants.open.length > 0 && <ul className="idea-grid">{shownRestaurants.open.map((restaurant) => <RestaurantCard key={restaurant.id} restaurant={restaurant} onOpen={(id) => onOpen("restaurants", id)} />)}</ul>,
      done: shownRestaurants.done.map((restaurant) => ({ ...restaurant, title: restaurant.name, detail: restaurant.cuisine })),
    },
    films: {
      open: shownFilms.open.length > 0 && <ul className="film-list">{shownFilms.open.map((film) => <FilmCard key={film.id} film={film} onOpen={(id) => onOpen("films", id)} />)}</ul>,
      done: shownFilms.done.map((film) => ({ ...film, detail: t.films[film.venue] })),
    },
  }[view];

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
        {IDEAS_VIEWS.map((id) => <button key={id} type="button" aria-current={view === id ? "page" : undefined} onClick={() => onView(id)}>{t.ideas[id]}</button>)}
      </div>
      <div className="ideas-split">
        {lists.open || <p className="ideas-empty text-fs-base text-muted">{t[view].empty}</p>}
        <aside className="ideas-side">
          {view === "ideas" && (
            <div role="group" aria-label={t.ideas.typeFilter} className="row-wrap ideas-filter">
              {[undefined, ...IDEA_TYPES].map((option) => (
                <button key={option ?? "all"} type="button" className="chip" aria-pressed={type === option} onClick={() => setType(option)}>
                  {option ? t.ideas[option] : t.ideas.allTypes}
                </button>
              ))}
            </div>
          )}
          <DoneFold view={view} rows={lists.done} />
        </aside>
      </div>
    </>
  );
}

type DoneRow = { id: number; title: string; doneOn: string | null; updatedAt: string; detail: string | null };

function DoneFold({ view, rows }: { view: IdeasView; rows: DoneRow[] }) {
  const { t, language } = useLanguage();
  const copy = t[view];
  return (
    <details className="category-group ideas-done">
      <summary>{fillTemplate(copy.done, { count: rows.length })}</summary>
      {rows.length ? (
        <ul>
          {rows.map((row) => (
            <li key={row.id} className="idea-done-row">
              <span className="idea-done-text">
                <strong>{row.title}</strong>
                <small>{[fillTemplate(copy.beenOn, { date: formatShortDate(row.doneOn!, language) }), row.detail].filter(Boolean).join(" · ")}</small>
                <button type="button" className="button-quiet" aria-label={fillTemplate(copy.restoreLabel, { title: row.title })}
                  onClick={() => void save(view, () => setDone(view)({ id: row.id, updatedAt: row.updatedAt, isDone: false }), "restored")}>
                  {t.ideas.restore}
                </button>
              </span>
              <span className="stamp" aria-hidden="true"><b>{copy.been}</b><small>{formatShortDate(row.doneOn!, language)}</small></span>
            </li>
          ))}
        </ul>
      ) : <p className="text-fs-sm text-muted">{copy.doneEmpty}</p>}
    </details>
  );
}

type CardProps = { view: IdeasView; entry: { id: number; updatedAt: string; createdBy: "Patryk" | "Marlena" }; title: string; eyebrow?: string; onOpen: (id: number) => void; children: React.ReactNode; action?: React.ReactNode };

function Card({ view, entry, title, eyebrow, onOpen, children, action }: CardProps) {
  const { t } = useLanguage();
  const name = useNames();
  const copy = t[view];
  return (
    <li className="idea-card">
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h3><button type="button" className="idea-open" aria-label={fillTemplate(copy.open, { title })} onClick={() => onOpen(entry.id)}>{title}</button></h3>
      {children}
      <p className="by">{fillTemplate(t.ideas.addedBy, { name: name(entry.createdBy) })}</p>
      <div className="row-wrap idea-actions">
        <button type="button" className="button-primary" aria-label={fillTemplate(copy.beenLabel, { title })}
          onClick={() => void save(view, () => setDone(view)({ id: entry.id, updatedAt: entry.updatedAt, isDone: true }), "movedToDone")}>
          <CasitaIcon name="check" />{copy.been}
        </button>
        {action}
      </div>
    </li>
  );
}

function IdeaCard({ idea, onOpen }: { idea: Idea; onOpen: (id: number) => void }) {
  const { t, language } = useLanguage();
  const plan = (
    <button type="button" className="button-quiet" aria-label={fillTemplate(t.ideas.planLabel, { title: idea.title })} onClick={() => onOpen(idea.id)}>
      {t.ideas.plan}
    </button>
  );
  return (
    <Card view="ideas" entry={idea} title={idea.title} eyebrow={t.ideas[idea.type]} onOpen={onOpen} action={plan}>
      {idea.plannedOn && <p className="idea-planned">{fillTemplate(t.ideas.plannedOn, { date: [formatTripDate(idea.plannedOn, language), idea.plannedTime].filter(Boolean).join(" ") })}</p>}
      {idea.timing && <p>{idea.timing}</p>}
      {idea.place && <a className="inline-link" href={placeUrl(idea.place)} target="_blank" rel="noopener noreferrer">{idea.place}</a>}
      {idea.link && httpUrl(idea.link) && <a className="inline-link" href={idea.link} target="_blank" rel="noopener noreferrer">{t.ideas.openLink}</a>}
      {idea.note && <p className="idea-note">{idea.note}</p>}
    </Card>
  );
}

function RestaurantCard({ restaurant, onOpen }: { restaurant: Restaurant; onOpen: (id: number) => void }) {
  const { t } = useLanguage();
  const name = useNames();
  const eyebrow = [restaurant.cuisine, restaurant.price && "€".repeat(restaurant.price)].filter(Boolean).join(" · ");
  return (
    <Card view="restaurants" entry={restaurant} title={restaurant.name} eyebrow={eyebrow} onOpen={onOpen}>
      <a className="inline-link" href={restaurantMapUrl(restaurant)} target="_blank" rel="noopener noreferrer">{restaurant.area ?? t.restaurants.map}</a>
      {restaurant.note && <p className="idea-note">{restaurant.note}</p>}
      <p className="by">{fillTemplate(t.restaurants.wantedByLine, { name: name(restaurant.wantedBy) })}</p>
    </Card>
  );
}

function FilmCard({ film, onOpen }: { film: Film; onOpen: (id: number) => void }) {
  const { t } = useLanguage();
  const name = useNames();
  return (
    <Card view="films" entry={film} title={film.title} eyebrow={[t.films[film.venue], film.service].filter(Boolean).join(" · ")} onOpen={onOpen}>
      {film.note && <p className="idea-note">{film.note}</p>}
      <p className="by">{fillTemplate(t.films.wantedByLine, { name: name(film.wantedBy) })}</p>
    </Card>
  );
}

type IdeaSheetProps = { data: IdeasData; view: IdeasView; id?: number; onViewChange: (view: IdeasView) => void; onClose: () => void };

/** Edits the entry `id` of `view`; without one it adds, with a Pomysł / Restauracja / Film switch on top. */
export function IdeaSheet({ data, view, id, onViewChange, onClose }: IdeaSheetProps) {
  const { t } = useLanguage();
  const [kind, setKind] = useState(view);
  const [isSaving, setIsSaving] = useState(false);
  // The inputs keep the values they opened with, so a refresh while the sheet is open must not move the loaded version.
  const [loaded] = useState(data);
  const isEditing = id !== undefined;
  const entry = loaded[kind].find((item) => item.id === id);
  const entryTitle = entry && ("name" in entry ? entry.name : entry.title);

  const run: Run = async (action, done) => {
    setIsSaving(true);
    const result = await save(kind, action, done);
    setIsSaving(false);
    return result;
  };

  const choose = (next: IdeasView) => {
    setKind(next);
    onViewChange(next);
  };

  const remove = () => {
    if (entry && window.confirm(fillTemplate(t[kind].deleteConfirm, { title: entryTitle! }))) {
      void run(() => deleteAction(kind)({ id: entry.id }), "deleted").then((result) => { if (result.success) onClose(); });
    }
  };

  const formProps = { run, isSaving, onClose };
  return (
    <dialog ref={(dialog) => { if (dialog && !dialog.open) dialog.showModal(); }} aria-labelledby="idea-sheet-title" className="expense-sheet" onClose={onClose}>
      <div className="expense-form">
        <div className="shell-menu-head">
          <h2 id="idea-sheet-title">{isEditing ? t[kind].edit : t[kind].add}</h2>
          <button type="button" className="icon-button" aria-label={t.shell.close} onClick={onClose}><CasitaIcon name="close" /></button>
        </div>
        {!isEditing && (
          <div role="group" aria-label={t.ideas.kind} className="switch">
            {IDEAS_VIEWS.map((option) => (
              <button key={option} type="button" aria-current={kind === option ? "page" : undefined} onClick={() => choose(option)}>{t.ideas[SINGULAR[option]]}</button>
            ))}
          </div>
        )}
        {kind === "ideas" && <IdeaForm key={kind} idea={loaded.ideas.find((item) => item.id === id)} {...formProps} />}
        {kind === "restaurants" && <RestaurantForm key={kind} restaurant={loaded.restaurants.find((item) => item.id === id)} {...formProps} />}
        {kind === "films" && <FilmForm key={kind} film={loaded.films.find((item) => item.id === id)} {...formProps} />}
        {entry && <div><button type="button" className="button-quiet" disabled={isSaving} onClick={remove}>{t[kind].delete}</button></div>}
      </div>
    </dialog>
  );
}

type FormProps = { run: Run; isSaving: boolean; onClose: () => void };

function FormButtons({ isSaving, label, onClose }: { isSaving: boolean; label: string; onClose: () => void }) {
  const { t } = useLanguage();
  return (
    <div className="row-wrap">
      <button type="submit" className="button-primary" disabled={isSaving}>{label}</button>
      <button type="button" className="button-quiet" onClick={onClose}>{t.ideas.cancel}</button>
    </div>
  );
}

function OwnerChoice({ legend, value }: { legend: string; value?: Owner }) {
  const name = useNames();
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div className="row-wrap">
        {OWNERS.map((owner) => (
          <label key={owner} className="choice">
            <input type="radio" name="wantedBy" value={owner} defaultChecked={owner === (value ?? "Both")} />
            <span>{name(owner)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function PlanForm({ idea, run, isSaving, onClose }: FormProps & { idea: Idea }) {
  const { t } = useLanguage();
  const loaded = { id: idea.id, updatedAt: idea.updatedAt };

  const plan = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    void run(() => planIdeaAction({ ...loaded, plannedOn: String(fields.get("plannedOn")), plannedTime: String(fields.get("plannedTime")) }), "planned")
      .then((result) => { if (result.success) onClose(); });
  };

  const unplan = () => {
    void run(() => planIdeaAction({ ...loaded, plannedOn: null, plannedTime: "" }), "unplanned")
      .then((result) => { if (result.success) onClose(); });
  };

  return (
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
  );
}

function IdeaForm({ idea, run, isSaving, onClose }: FormProps & { idea?: Idea }) {
  const { t } = useLanguage();

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = readForm(form, ["title", "type", "timing", "place", "note", "link"]);
    void run(() => idea ? editIdeaAction({ ...values, id: idea.id, updatedAt: idea.updatedAt }) : addIdeaAction(values), idea ? "saved" : "added").then((result) => {
      if (result.success) return onClose();
      if (!result.fieldErrors?.link) return;
      const link = form.elements.namedItem("link") as HTMLInputElement;
      link.setCustomValidity(t.ideas.linkInvalid);
      form.reportValidity();
    });
  };

  return (
    <>
      {idea && !idea.doneOn && <PlanForm idea={idea} run={run} isSaving={isSaving} onClose={onClose} />}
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
        <FormButtons isSaving={isSaving} label={idea ? t.ideas.save : t.ideas.addButton} onClose={onClose} />
      </form>
    </>
  );
}

function RestaurantForm({ restaurant, run, isSaving, onClose }: FormProps & { restaurant?: Restaurant }) {
  const { t } = useLanguage();

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = readForm(event.currentTarget, ["name", "cuisine", "area", "price", "wantedBy", "note"]);
    void run(() => restaurant ? editRestaurantAction({ ...values, id: restaurant.id, updatedAt: restaurant.updatedAt }) : addRestaurantAction(values), restaurant ? "saved" : "added")
      .then((result) => { if (result.success) onClose(); });
  };

  return (
    <form className="category-form" onSubmit={submit}>
      <label className="field">{t.restaurants.name}<input name="name" required maxLength={IDEA_TEXT_MAX_LENGTH} autoComplete="off" autoFocus={!restaurant} defaultValue={restaurant?.name} /></label>
      <label className="field">{t.restaurants.cuisine}<input name="cuisine" maxLength={IDEA_TEXT_MAX_LENGTH} autoComplete="off" defaultValue={restaurant?.cuisine ?? ""} /></label>
      <label className="field">{t.restaurants.area}<input name="area" maxLength={IDEA_TEXT_MAX_LENGTH} autoComplete="off" defaultValue={restaurant?.area ?? ""} /></label>
      <label className="field">
        {t.restaurants.price}
        <select name="price" defaultValue={restaurant?.price ? String(restaurant.price) : ""}>
          <option value="">{t.restaurants.noPrice}</option>
          {RESTAURANT_PRICES.map((price) => <option key={price} value={price}>{"€".repeat(Number(price))}</option>)}
        </select>
      </label>
      <OwnerChoice legend={t.restaurants.wantedBy} value={restaurant?.wantedBy} />
      <label className="field">{t.restaurants.note}<textarea name="note" maxLength={NOTE_MAX_LENGTH} defaultValue={restaurant?.note ?? ""} /></label>
      <FormButtons isSaving={isSaving} label={restaurant ? t.ideas.save : t.restaurants.addButton} onClose={onClose} />
    </form>
  );
}

function FilmForm({ film, run, isSaving, onClose }: FormProps & { film?: Film }) {
  const { t } = useLanguage();

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = readForm(event.currentTarget, ["title", "venue", "service", "wantedBy", "note"]);
    void run(() => film ? editFilmAction({ ...values, id: film.id, updatedAt: film.updatedAt }) : addFilmAction(values), film ? "saved" : "added")
      .then((result) => { if (result.success) onClose(); });
  };

  return (
    <form className="category-form" onSubmit={submit}>
      <label className="field">{t.films.name}<input name="title" required maxLength={IDEA_TEXT_MAX_LENGTH} autoComplete="off" autoFocus={!film} defaultValue={film?.title} /></label>
      <fieldset>
        <legend>{t.films.venue}</legend>
        <div className="row-wrap">
          {FILM_VENUES.map((venue) => (
            <label key={venue} className="choice">
              <input type="radio" name="venue" value={venue} defaultChecked={venue === (film?.venue ?? FILM_VENUES[0])} />
              <span>{t.films[venue]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">{t.films.service}<input name="service" maxLength={IDEA_TEXT_MAX_LENGTH} autoComplete="off" defaultValue={film?.service ?? ""} /></label>
      <OwnerChoice legend={t.films.wantedBy} value={film?.wantedBy} />
      <label className="field">{t.films.note}<textarea name="note" maxLength={NOTE_MAX_LENGTH} defaultValue={film?.note ?? ""} /></label>
      <FormButtons isSaving={isSaving} label={film ? t.ideas.save : t.films.addButton} onClose={onClose} />
    </form>
  );
}
