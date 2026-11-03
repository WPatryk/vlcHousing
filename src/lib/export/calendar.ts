import { Milestone } from "@/db/schema";
import { translations, type Language, type Translations } from "@/lib/i18n/translations";
import { fillTemplate } from "@/lib/i18n/trip_format";

export interface CalendarExportOptions {
  partner?: string; // 'Patryk' | 'Marlena' | 'Both' | 'all'
  includeAlarms?: boolean;
  language?: Language;
}

const TRACK_KEY: Record<string, keyof Translations["timeline"]> = {
  housing: "trackHousing",
  cargo: "trackCargo",
  pet_transit: "trackPetTransit",
  road_trip: "trackRoadTrip",
  admin_legal: "trackAdminLegal",
  finance: "trackFinance",
};
const PHASE_KEY: Record<number, keyof Translations["phases"]> = { 1: "phase1", 2: "phase2", 3: "phase3", 4: "phase4" };
const STATUS_KEY: Record<string, "pending" | "inProgress" | "completed"> = { pending: "pending", in_progress: "inProgress", completed: "completed" };

/**
 * Escapes characters for RFC 5545 format.
 */
function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

/**
 * Formats a YYYY-MM-DD string to YYYYMMDD for iCalendar all-day events.
 */
function formatDateToIcs(dateStr: string): string {
  return dateStr.replace(/-/g, "");
}

/** Saved titles and descriptions are inserted as entered; only app-written labels follow the language. */
function describeMilestone(m: Milestone, t: Translations) {
  const owner = !m.assignedTo || m.assignedTo === "Both" ? t.common.both : m.assignedTo;
  const track = TRACK_KEY[m.track] ? t.timeline[TRACK_KEY[m.track]] : m.track;
  const phase = PHASE_KEY[m.phaseId] ? `${fillTemplate(t.timeline.phaseNumber, { id: m.phaseId })}: ${t.phases[PHASE_KEY[m.phaseId]]}` : m.phase;
  const status = STATUS_KEY[m.status ?? ""] ? t.common[STATUS_KEY[m.status ?? ""]] : m.status;
  return {
    summary: `[${owner}] ${m.title}`,
    description: `${m.description || ""}\n\n${t.timeline.colTrack}: ${track}\n${phase}\n${t.common.status}: ${status}`,
  };
}

/**
 * Generates an RFC 5545 standard .ics file string from milestone records.
 */
export function generateIcsCalendar(
  milestones: Milestone[],
  options: CalendarExportOptions = {}
): string {
  const { partner = "all", includeAlarms = true, language = "en" } = options;
  const t = translations[language];

  const normalizedPartner = partner.toLowerCase();
  const filteredMilestones = milestones.filter((m) => {
    if (normalizedPartner === "all") return true;
    const assigned = (m.assignedTo || "Both").toLowerCase();
    return assigned === normalizedPartner || assigned === "both";
  });

  const nowStr = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Warsaw Valencia Relocation//Housing Command Center//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(t.calendarHub.calendarName)}`,
    "X-WR-TIMEZONE:Europe/Madrid",
  ];

  for (const m of filteredMilestones) {
    const uid = m.icsUid || `milestone-${m.id}-${m.targetDate}@vlchousing.app`;
    const dtstart = formatDateToIcs(m.targetDate);
    const { summary, description } = describeMilestone(m, t);
    const location = m.location ? escapeIcsText(m.location) : "";

    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${uid}`);
    lines.push(`DTSTAMP:${nowStr}`);
    lines.push(`DTSTART;VALUE=DATE:${dtstart}`);
    lines.push(`SUMMARY:${escapeIcsText(summary)}`);
    lines.push(`DESCRIPTION:${escapeIcsText(description)}`);
    lines.push(`CATEGORIES:${escapeIcsText(m.track.toUpperCase())}`);
    lines.push(`STATUS:${m.status === "completed" ? "CONFIRMED" : "TENTATIVE"}`);

    if (location) {
      lines.push(`LOCATION:${location}`);
    }

    if (includeAlarms) {
      // 24-hour prior reminder alarm
      lines.push("BEGIN:VALARM");
      lines.push("ACTION:DISPLAY");
      lines.push(`DESCRIPTION:${escapeIcsText(t.calendarHub.reminder.replace("{title}", () => summary))}`);
      lines.push("TRIGGER:-P1D");
      lines.push("END:VALARM");

      // 2-hour morning reminder
      lines.push("BEGIN:VALARM");
      lines.push("ACTION:DISPLAY");
      lines.push(`DESCRIPTION:${escapeIcsText(t.calendarHub.dueToday.replace("{title}", () => summary))}`);
      lines.push("TRIGGER:-PT2H");
      lines.push("END:VALARM");
    }

    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");

  return lines.join("\r\n");
}
