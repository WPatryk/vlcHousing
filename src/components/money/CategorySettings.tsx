"use client";

import React, { useState } from "react";
import { addCategoryAction, renameCategoryAction, setCategoryHiddenAction } from "@/app/money_actions";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { fillTemplate } from "@/lib/i18n/trip_format";
import { translations } from "@/lib/i18n/translations";
import { CATEGORY_NAME_MAX_LENGTH, CATEGORY_NAME_TAKEN } from "@/lib/money/expense_rules";
import { showToast } from "@/lib/ui/toast_store";
import type { MoneyCategory } from "./ExpenseSheet";

export function CategorySettings({ categories }: { categories: MoneyCategory[] }) {
  const { t } = useLanguage();
  const [renamingId, setRenamingId] = useState<number>();
  const [isSaving, setIsSaving] = useState(false);

  const run = async (save: () => Promise<{ success: boolean; error?: string }>) => {
    setIsSaving(true);
    const result = await save().catch(() => ({ success: false, error: undefined }));
    setIsSaving(false);
    const error = result.success ? undefined : result.error;
    showToast(result.success
      ? { type: "success", message: (lang) => translations[lang].money.categorySaved }
      : { type: "error", message: (lang) => translations[lang].money[error === CATEGORY_NAME_TAKEN ? "categoryNameTaken" : "saveFailed"] });
    return result.success;
  };

  const submit = (event: React.FormEvent<HTMLFormElement>, save: (name: string) => Promise<{ success: boolean }>, onSaved: () => void) => {
    event.preventDefault();
    const form = event.currentTarget;
    void run(() => save(String(new FormData(form).get("name")))).then((isSaved) => isSaved && onSaved());
  };

  const nameInput = (label: string, defaultValue?: string) => (
    <label className="field">
      {label}
      <input name="name" required maxLength={CATEGORY_NAME_MAX_LENGTH} autoComplete="off" defaultValue={defaultValue} autoFocus={defaultValue !== undefined} />
    </label>
  );

  const row = (category: MoneyCategory) => renamingId === category.id ? (
    <form className="category-form" onSubmit={(event) => submit(event, (name) => renameCategoryAction({ id: category.id, name }), () => setRenamingId(undefined))}>
      {nameInput(fillTemplate(t.money.newName, { name: category.name }), category.name)}
      <div className="row-wrap">
        <button type="submit" className="button-primary" disabled={isSaving}>{t.money.saveChanges}</button>
        <button type="button" className="button-quiet" onClick={() => setRenamingId(undefined)}>{t.money.cancel}</button>
      </div>
    </form>
  ) : (
    <div className="category-row">
      <span className={category.isHidden ? "text-muted" : undefined}>{category.name}{category.isHidden && ` · ${t.money.hiddenTag}`}</span>
      <div className="row-wrap">
        <button type="button" className="button-quiet" aria-label={fillTemplate(t.money.renameLabel, { name: category.name })} onClick={() => setRenamingId(category.id)}>
          {t.money.rename}
        </button>
        <button type="button" className="button-quiet" disabled={isSaving}
          aria-label={fillTemplate(category.isHidden ? t.money.showLabel : t.money.hideLabel, { name: category.name })}
          onClick={() => void run(() => setCategoryHiddenAction({ id: category.id, isHidden: !category.isHidden }))}>
          {category.isHidden ? t.money.show : t.money.hide}
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-3">
      <p className="text-fs-sm text-muted">{t.money.categoriesIntro}</p>
      {categories.filter((group) => !group.parentId).map((group) => (
        <details key={group.id} className="category-group">
          <summary>{group.name}</summary>
          <ul className="expense-list">
            {categories.filter((sub) => sub.parentId === group.id).map((sub) => <li key={sub.id}>{row(sub)}</li>)}
          </ul>
          <form className="category-form" onSubmit={(event) => {
            const form = event.currentTarget;
            submit(event, (name) => addCategoryAction({ parentId: group.id, name }), () => form.reset());
          }}>
            {nameInput(fillTemplate(t.money.newSubcategory, { group: group.name }))}
            <button type="submit" className="button-quiet" disabled={isSaving}>{t.money.addSubcategory}</button>
          </form>
        </details>
      ))}
    </div>
  );
}
