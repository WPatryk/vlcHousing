"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { AzulejoTiles } from "./AzulejoTiles";
import { CasitaIcon, CasitaIconName } from "./CasitaIcon";

export type ScreenId = "today" | "money" | "shopping" | "calendar" | "tasks" | "ideas" | "papers" | "pets" | "settings";
export type SectionId = Exclude<ScreenId, "tasks">;

const MAIN_SECTIONS: SectionId[] = ["today", "money", "shopping", "calendar", "ideas"];
const HOME_SECTIONS: SectionId[] = ["papers", "pets", "settings"];
const SIDE_MENU_ICON_SIZE_PX = 44;
const PHONE_HEADER_ICON_SIZE_PX = 34;

interface AppNavProps {
  section: SectionId;
  onNavigate: (screen: ScreenId) => void;
  onAddTask: () => void;
  onAddExpense: () => void;
  onAddShoppingItem: () => void;
  onAddEvent: () => void;
  onAddIdea: () => void;
}

export function AppNav({ section, onNavigate, onAddTask, onAddExpense, onAddShoppingItem, onAddEvent, onAddIdea }: AppNavProps) {
  const { t } = useLanguage();
  const [openMenu, setOpenMenu] = useState<"add" | "more" | null>(null);
  const closeMenu = () => setOpenMenu(null);
  const navItems = (ids: SectionId[]) => ids.map((id) => (
    <MenuButton key={id} className="nav-item" icon={id} label={t.shell[id]} isCurrent={id === section} onClick={() => onNavigate(id)} />
  ));

  return (
    <>
      <aside className="side-menu" aria-label={t.shell.mainMenu}>
        <div className="side-menu-head">
          <AzulejoTiles />
          <div className="plaque brand"><AppIcon size={SIDE_MENU_ICON_SIZE_PX} /><span>La Casita</span></div>
        </div>
        <div className="cenefa" aria-hidden="true" />
        <button type="button" className="add-wide" aria-haspopup="dialog" onClick={() => setOpenMenu("add")}>
          <CasitaIcon name="plus" />{t.shell.add}
        </button>
        <nav aria-label={t.shell.sections}>
          {navItems(MAIN_SECTIONS)}
          <p className="nav-label">{t.shell.homeGroup}</p>
          {navItems(HOME_SECTIONS)}
        </nav>
      </aside>

      <header className="phone-header">
        <div className="brand"><AppIcon size={PHONE_HEADER_ICON_SIZE_PX} /><span>La Casita</span></div>
        <button
          type="button"
          className="icon-button"
          aria-label={t.shell.moreLabel}
          aria-haspopup="dialog"
          data-active={HOME_SECTIONS.includes(section) || undefined}
          aria-current={HOME_SECTIONS.includes(section) ? "true" : undefined}
          onClick={() => setOpenMenu("more")}
        >
          <CasitaIcon name="menu" />
        </button>
        <div className="cenefa" aria-hidden="true" />
      </header>

      <nav className="phone-tabs" aria-label={t.shell.mainMenu}>{navItems(MAIN_SECTIONS)}</nav>

      <button type="button" className="add-fab" aria-label={t.shell.add} aria-haspopup="dialog" onClick={() => setOpenMenu("add")}>
        <CasitaIcon name="plus" />
      </button>

      {openMenu === "add" && (
        <ShellMenu title={t.shell.add} className="add-menu" onClose={closeMenu}>
          <MenuButton type="submit" className="menu-choice" icon="money" label={t.shell.expense} onClick={(event) => { event.currentTarget.closest("dialog")?.close(); onAddExpense(); }} />
          <MenuButton type="submit" className="menu-choice" icon="shopping" label={t.shell.shoppingItem} onClick={(event) => { event.currentTarget.closest("dialog")?.close(); onAddShoppingItem(); }} />
          <MenuButton type="submit" className="menu-choice" icon="tasks" label={t.shell.task} onClick={(event) => { event.currentTarget.closest("dialog")?.close(); onAddTask(); }} />
          <MenuButton type="submit" className="menu-choice" icon="calendar" label={t.shell.event} onClick={(event) => { event.currentTarget.closest("dialog")?.close(); onAddEvent(); }} />
          <MenuButton type="submit" className="menu-choice" icon="ideas" label={t.shell.idea} onClick={(event) => { event.currentTarget.closest("dialog")?.close(); onAddIdea(); }} />
        </ShellMenu>
      )}
      {openMenu === "more" && (
        <ShellMenu title={t.shell.moreTitle} className="more-menu" onClose={closeMenu}>
          {HOME_SECTIONS.map((id) => (
            <MenuButton key={id} type="submit" className="menu-choice" icon={id} label={t.shell[id]} isCurrent={id === section} onClick={() => onNavigate(id)} />
          ))}
        </ShellMenu>
      )}
    </>
  );
}

interface MenuButtonProps {
  type?: "button" | "submit";
  className: string;
  icon: CasitaIconName;
  label: string;
  isCurrent?: boolean;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

function MenuButton({ type = "button", className, icon, label, isCurrent, onClick }: MenuButtonProps) {
  return (
    <button type={type} className={className} aria-current={isCurrent ? "page" : undefined} onClick={onClick}>
      <CasitaIcon name={icon} />
      <span>{label}</span>
    </button>
  );
}

function AppIcon({ size }: { size: number }) {
  return <Image src="/icons/icon.svg" alt="" width={size} height={size} unoptimized />;
}

const openModal = (dialog: HTMLDialogElement | null) => {
  if (dialog && !dialog.open) dialog.showModal();
};

interface ShellMenuProps {
  title: string;
  className: string;
  onClose: () => void;
  children: React.ReactNode;
}

function ShellMenu({ title, className, onClose, children }: ShellMenuProps) {
  const { t } = useLanguage();
  return (
    <dialog
      ref={openModal}
      aria-label={title}
      className={`shell-menu ${className}`}
      onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
    >
      <form method="dialog" className="shell-menu-inner">
        <div className="shell-menu-head">
          <h2>{title}</h2>
          <button type="submit" className="icon-button" aria-label={t.shell.close}><CasitaIcon name="close" /></button>
        </div>
        {children}
      </form>
    </dialog>
  );
}
