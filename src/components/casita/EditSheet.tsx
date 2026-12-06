"use client";

import React, { useRef } from "react";
import { useLanguage } from "@/lib/i18n/LanguageContext";

type FormControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** Every control of the form, named or not, so a chip-driven select counts too. */
const formState = (form: HTMLFormElement) => JSON.stringify(Array.from(form.querySelectorAll<FormControl>("input, select, textarea"),
  (control) => control instanceof HTMLInputElement && (control.type === "checkbox" || control.type === "radio") ? control.checked : control.value));

/** Only the dialog itself, never its content, is the target when the pointer is on the backdrop. */
const isOnBackdrop = (event: React.MouseEvent<HTMLDialogElement>) => {
  const panel = event.currentTarget.getBoundingClientRect();
  const isOutside = event.clientX < panel.left || event.clientX > panel.right || event.clientY < panel.top || event.clientY > panel.bottom;
  return event.target === event.currentTarget && isOutside;
};

interface EditSheetProps {
  labelledBy: string;
  /** Replaces the side-panel look (`expense-sheet`), e.g. for a centred dialog. */
  className?: string;
  onClose: () => void;
  children: React.ReactNode;
}

/** The side panel for editing one entry: a click beside it or Esc closes it, after asking when a form in it was changed. */
export function EditSheet({ labelledBy, className = "expense-sheet", onClose, children }: EditSheetProps) {
  const { t } = useLanguage();
  const openedState = useRef(new WeakMap<HTMLFormElement, string>()).current;
  // A text selection dragged out of the panel ends in a click on the backdrop; only a press that started there closes.
  const isPressedOnBackdrop = useRef(false);

  // Runs after every render, so a form that mounts later (another idea type) gets its own starting state before anyone types.
  const rememberForms = (dialog: HTMLDialogElement | null) => {
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    dialog.querySelectorAll("form").forEach((form) => { if (!openedState.has(form)) openedState.set(form, formState(form)); });
  };

  const closeUnlessKept = (dialog: HTMLDialogElement) => {
    // A form that is saving keeps the panel: closing it would drop the save's answer and its request id.
    if (dialog.querySelector('form[aria-busy="true"]')) return;
    const isChanged = Array.from(dialog.querySelectorAll("form")).some((form) => openedState.get(form) !== formState(form));
    if (isChanged && !window.confirm(t.shell.discardChanges)) return;
    // Checklist renames save on blur and sit outside the forms; unmounting a focused field never fires blur. Blur only now, so a kept panel keeps focus for the next Esc.
    if (document.activeElement instanceof HTMLElement && dialog.contains(document.activeElement)) document.activeElement.blur();
    onClose();
  };

  return (
    <dialog
      ref={rememberForms}
      aria-labelledby={labelledBy}
      className={className}
      // A click on blank space inside keeps focus here, so Esc still reaches onKeyDown.
      tabIndex={-1}
      // A repeated Esc or Android back can close the dialog without cancel; a saving form reopens it.
      onClose={(event) => { if (event.currentTarget.querySelector('form[aria-busy="true"]')) event.currentTarget.showModal(); else onClose(); }}
      // Esc never reaches the browser's own close, which may skip the cancel event on a repeated Esc; cancel stays for the Android back gesture.
      onKeyDown={(event) => { if (event.key !== "Escape") return; event.preventDefault(); closeUnlessKept(event.currentTarget); }}
      onCancel={(event) => { event.preventDefault(); closeUnlessKept(event.currentTarget); }}
      onPointerDown={(event) => { isPressedOnBackdrop.current = isOnBackdrop(event); }}
      onClick={(event) => { if (isPressedOnBackdrop.current && isOnBackdrop(event)) closeUnlessKept(event.currentTarget); }}
    >
      {children}
    </dialog>
  );
}
