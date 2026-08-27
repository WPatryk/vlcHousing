import { Milestone } from "@/db/schema";

export interface TodoistExportOptions {
  partner?: string;
}

/**
 * Generates a Todoist-compatible CSV export string from milestones.
 */
export function generateTodoistCsv(
  milestones: Milestone[],
  options: TodoistExportOptions = {}
): string {
  const { partner = "all" } = options;
  const normalizedPartner = partner.toLowerCase();

  const filtered = milestones.filter((m) => {
    if (normalizedPartner === "all") return true;
    const assigned = (m.assignedTo || "Both").toLowerCase();
    return assigned === normalizedPartner || assigned === "both";
  });

  const headers = [
    "TYPE",
    "CONTENT",
    "DESCRIPTION",
    "PRIORITY",
    "INDENT",
    "RESPONSIBLE",
    "DATE",
    "DATE_LANG",
    "TIMEZONE",
  ];

  const rows: string[] = [headers.join(",")];

  for (const m of filtered) {
    const priorityNum = m.priority === "high" ? 4 : m.priority === "medium" ? 3 : 1;
    const safeTitle = `"${m.title.replace(/"/g, '""')}"`;
    const safeDesc = `"${(m.description || "").replace(/"/g, '""')}"`;
    const safePartner = `"${(m.assignedTo || "Both").replace(/"/g, '""')}"`;

    const row = [
      "task",
      safeTitle,
      safeDesc,
      priorityNum,
      1,
      safePartner,
      m.targetDate,
      "en",
      "Europe/Madrid",
    ];

    rows.push(row.join(","));
  }

  return rows.join("\n");
}
