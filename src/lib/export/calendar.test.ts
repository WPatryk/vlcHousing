import { describe, it, expect } from "vitest";
import { generateIcsCalendar } from "./calendar";
import { Milestone } from "@/db/schema";

describe("RFC 5545 iCalendar Generator", () => {
  const sampleMilestones: Milestone[] = [
    {
      id: 1,
      phase: "Phase 2: Cargo & Rentals",
      phaseId: 2,
      track: "pet_transit",
      title: "Pre-Flight Polish Vet Clinical Check",
      description: "Vet stamps Section X in EU Pet Passport.",
      targetDate: "2026-11-10",
      completedDate: null,
      priority: "high",
      status: "in_progress",
      assignedTo: "Marlena",
      isPriorityT30: true,
      icsUid: "pet-check-20261110@vlchousing.app",
      location: "Warsaw, Poland",
      createdAt: "2026-08-27 12:00:00",
    },
    {
      id: 2,
      phase: "Phase 2: Cargo & Rentals",
      phaseId: 2,
      track: "road_trip",
      title: "Order Bip&Go Electronic Toll Transponder",
      description: "For French and Spanish highways.",
      targetDate: "2026-11-01",
      completedDate: null,
      priority: "high",
      status: "pending",
      assignedTo: "Patryk",
      isPriorityT30: true,
      icsUid: "toll-badge-20261101@vlchousing.app",
      location: null,
      createdAt: "2026-08-27 12:00:00",
    },
    {
      id: 3,
      phase: "Phase 4: Valencia Landing",
      phaseId: 4,
      track: "admin_legal",
      title: "Empadronamiento Appointment",
      description: "Register at Ayuntamiento de Valencia.",
      targetDate: "2026-11-20",
      completedDate: null,
      priority: "high",
      status: "pending",
      assignedTo: "Both",
      isPriorityT30: true,
      icsUid: "padron-20261120@vlchousing.app",
      location: "Ajuntament de València",
      createdAt: "2026-08-27 12:00:00",
    },
  ];

  it("generates a valid RFC 5545 iCalendar stream with VALARM and metadata", () => {
    const ics = generateIcsCalendar(sampleMilestones);

    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("VERSION:2.0");
    expect(ics).toContain("PRODID:-//Warsaw Valencia Relocation//Housing Command Center//EN");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("SUMMARY:[Marlena] Pre-Flight Polish Vet Clinical Check");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261110");
    expect(ics).toContain("LOCATION:Warsaw\\, Poland");
    expect(ics).toContain("BEGIN:VALARM");
    expect(ics).toContain("TRIGGER:-P1D"); // 24h prior alarm
    expect(ics).toContain("END:VALARM");
    expect(ics).toContain("END:VEVENT");
    expect(ics).toContain("END:VCALENDAR");
  });

  it("writes app labels in Polish and inserts saved text, including $& and {title}, exactly as entered", () => {
    const saved = { ...sampleMilestones[2], title: "Pay $& deposit {title}", description: "Bring {rent}, cash $1" };
    const ics = generateIcsCalendar([saved], { language: "pl" });
    expect(ics).toContain("X-WR-CALNAME:🇪🇸 Przeprowadzka Warszawa → Walencja: terminy i zadania");
    expect(ics).toContain("SUMMARY:[Razem] Pay $& deposit {title}");
    expect(ics).toContain("DESCRIPTION:Bring {rent}\\, cash $1\\n\\nTemat: Sprawy na miejscu\\nEtap 4: Pierwsze sprawy w Walencji\\nStatus: Do zrobienia");
    expect(ics).toContain("DESCRIPTION:Przypomnienie: [Razem] Pay $& deposit {title}");
    expect(ics).toContain("DESCRIPTION:Termin dziś: [Razem] Pay $& deposit {title}");
    for (const token of ["PRODID:-//Warsaw Valencia Relocation//Housing Command Center//EN", "UID:padron-20261120@vlchousing.app", "DTSTART;VALUE=DATE:20261120", "CATEGORIES:ADMIN_LEGAL", "STATUS:TENTATIVE", "TRIGGER:-PT2H"]) expect(ics).toContain(token);
    for (const english of ["Track:", "Phase:", "Reminder:", "Due Today:", "Relocation Timeline"]) expect(ics).not.toContain(english);
  });

  it("describes tasks in plain English by default instead of internal codes", () => {
    const ics = generateIcsCalendar([sampleMilestones[0]]);
    expect(ics).toContain("DESCRIPTION:Vet stamps Section X in EU Pet Passport.\\n\\nTopic: Pet travel\\nStage 2: Packing and housing\\nStatus: In progress");
    for (const code of ["Track: pet_transit", "Status: in_progress"]) expect(ics).not.toContain(code);
  });

  it("filters milestones by assigned partner", () => {
    const patrykIcs = generateIcsCalendar(sampleMilestones, { partner: "Patryk" });

    // Should contain Patryk task and Both task, but NOT Marlena-only task
    expect(patrykIcs).toContain("Order Bip&Go");
    expect(patrykIcs).toContain("Empadronamiento");
    expect(patrykIcs).not.toContain("Pre-Flight Polish Vet Clinical Check");
  });
});
