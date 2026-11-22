import React from "react";

const PATHS = {
  today: <><path d="M4 11.5 12 5l8 6.5M6 10v9.5h12V10" /><path d="M10 19.5v-3a2 2 0 0 1 4 0v3" /></>,
  money: <><ellipse cx="12" cy="6.5" rx="6.5" ry="2.5" /><path d="M5.5 6.5v4c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-4M5.5 10.5v4c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-4M5.5 14.5v3c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5v-3" /></>,
  shopping: <><path d="M4 10h16l-1.6 8.3a2 2 0 0 1-2 1.7H7.6a2 2 0 0 1-2-1.7Z" /><path d="M8 10a4 4 0 0 1 8 0M9.5 13.5v3M14.5 13.5v3" /></>,
  calendar: <><rect x="4" y="5.5" width="16" height="14.5" rx="2.5" /><path d="M8 3.5v4M16 3.5v4M4 10h16" /><path d="m12 13 2 2-2 2-2-2Z" fill="currentColor" /></>,
  tasks: <><rect x="4" y="4" width="16" height="16" rx="2.5" /><path d="m7.5 9 1.5 1.5 2.5-2.5M14 9.5h2.5M7.5 15l1.5 1.5 2.5-2.5M14 15.5h2.5" /></>,
  ideas: <><path d="M5.5 15a6.5 6.5 0 0 1 13 0M12 4.5v2M5.8 8.3l1.4 1.4M18.2 8.3l-1.4 1.4M3.5 15h17" /><path d="M5 19c1.2 0 1.8-.9 3.5-.9s2.3.9 3.5.9 1.8-.9 3.5-.9 2.3.9 3.5.9" /></>,
  papers: <><path d="M6.5 3.5H14l4 4v13H6.5Z" /><path d="M14 3.5v4h4M9.5 12h5M9.5 15.5h5" /></>,
  pets: <><path d="M5 10V4.5l4 3h6l4-3V10" /><path d="M5 10c0 5 3 8.5 7 8.5s7-3.5 7-8.5M3 14.5l3 .5M21 14.5l-3 .5" /><path d="m12 13.2 1 1-1 1-1-1Z" fill="currentColor" /><circle cx="9.3" cy="11.5" r=".9" fill="currentColor" /><circle cx="14.7" cy="11.5" r=".9" fill="currentColor" /></>,
  settings: <><path d="M4.5 7h9.5M18 7h1.5M4.5 12h3M11.5 12h8M4.5 17h7.5M16 17h3.5" /><circle cx="16" cy="7" r="2" /><circle cx="9.5" cy="12" r="2" /><circle cx="14" cy="17" r="2" /></>,
  menu: <><rect x="4" y="4" width="6.8" height="6.8" rx="1.6" /><rect x="13.2" y="4" width="6.8" height="6.8" rx="1.6" /><rect x="4" y="13.2" width="6.8" height="6.8" rx="1.6" /><path d="m16.6 14.2 2.4 2.4-2.4 2.4-2.4-2.4Z" fill="currentColor" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  person: <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" /></>,
  close: <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />,
};

export type CasitaIconName = keyof typeof PATHS;

export function CasitaIcon({ name, className = "" }: { name: CasitaIconName; className?: string }) {
  return (
    <svg className={`casita-icon ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}
