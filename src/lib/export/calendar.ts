import { Milestone } from "@/db/schema";

export interface CalendarExportOptions {
  partner?: string; // 'Patryk' | 'Marlena' | 'Both' | 'all'
  includeAlarms?: boolean;
}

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

/**
 * Generates an RFC 5545 standard .ics file string from milestone records.
 */
export function generateIcsCalendar(
  milestones: Milestone[],
  options: CalendarExportOptions = {}
): string {
  const { partner = "all", includeAlarms = true } = options;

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
    "X-WR-CALNAME:🇪🇸 Warsaw ➔ Valencia Relocation Timeline",
    "X-WR-TIMEZONE:Europe/Madrid",
  ];

  for (const m of filteredMilestones) {
    const uid = m.icsUid || `milestone-${m.id}-${m.targetDate}@vlchousing.app`;
    const dtstart = formatDateToIcs(m.targetDate);
    const summary = `[${m.assignedTo || "Both"}] ${m.title}`;
    const description = `${m.description || ""}\n\nTrack: ${m.track}\nPhase: ${m.phase}\nStatus: ${m.status}`;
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
      lines.push(`DESCRIPTION:${escapeIcsText(`Reminder: ${summary}`)}`);
      lines.push("TRIGGER:-P1D");
      lines.push("END:VALARM");

      // 2-hour morning reminder
      lines.push("BEGIN:VALARM");
      lines.push("ACTION:DISPLAY");
      lines.push(`DESCRIPTION:${escapeIcsText(`Due Today: ${summary}`)}`);
      lines.push("TRIGGER:-PT2H");
      lines.push("END:VALARM");
    }

    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");

  return lines.join("\r\n");
}
