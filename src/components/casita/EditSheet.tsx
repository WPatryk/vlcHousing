"use client";

import React, { useRef } from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";

type FormControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** Every control of the form, named or not, so a chip-driven select counts too. */
const formState = (form: HTMLFormElement) => JSON.stringify(Array.from(form.querySelectorAll<FormControl>("input, select, textarea"),
  (control) => control instanceof HTMLInputElement && (control.type === "checkbox" || control.type === "radio") ? control.checked : control.value));

interface EditSheetProps {
  labelledBy: string;
  className?: string;
  onClose: () => void;
  children: React.ReactNode;
}

/** The side panel for editing one entry: a click beside it or Esc closes it, after asking when a form in it was changed. */
export function EditSheet({ labelledBy, className = "", onClose, children }: EditSheetProps) {
  const { t } = useLanguage();
  const openedState = useRef(new WeakMap<HTMLFormElement, string>()).current;

  // Runs after every render, so a form that mounts later (another idea type) gets its own starting state before anyone types.
  const rememberForms = (dialog: HTMLDialogElement | null) => {
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    dialog.querySelectorAll("form").forEach((form) => { if (!openedState.has(form)) openedState.set(form, formState(form)); });
  };

  const closeUnlessKept = (dialog: HTMLDialogElement) => {
    const isChanged = Array.from(dialog.querySelectorAll("form")).some((form) => openedState.get(form) !== formState(form));
    if (!isChanged || window.confirm(t.shell.discardChanges)) onClose();
  };

  return (
    <dialog
      ref={rememberForms}
      aria-labelledby={labelledBy}
      className={`expense-sheet ${className}`.trim()}
      onClose={onClose}
      // Esc never reaches the browser's own close, which may skip the cancel event on a repeated Esc; cancel stays for the Android back gesture.
      onKeyDown={(event) => { if (event.key !== "Escape") return; event.preventDefault(); closeUnlessKept(event.currentTarget); }}
      onCancel={(event) => { event.preventDefault(); closeUnlessKept(event.currentTarget); }}
      onClick={(event) => {
        const panel = event.currentTarget.getBoundingClientRect();
        const isOutside = event.clientX < panel.left || event.clientX > panel.right || event.clientY < panel.top || event.clientY > panel.bottom;
        if (event.target === event.currentTarget && isOutside) closeUnlessKept(event.currentTarget);
      }}
    >
      {children}
    </dialog>
  );
}
