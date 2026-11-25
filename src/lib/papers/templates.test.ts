import { describe, expect, it } from "vitest";
import { PAPER_ITEM_MAX_LENGTH, PAPER_KINDS, padronJoinAppointment, templateChecklist } from "./templates";

describe("templateChecklist", () => {
  it("copies the padrón documents in Polish", () => {
    expect(templateChecklist("padron", "pl")).toEqual([
      "Oryginały paszportów (Patryk i Marlena)",
      "Umowa najmu głównego mieszkania (Contrato de Arrendamiento de Vivienda Habitual) na co najmniej 6 miesięcy, podpisana przez wszystkich najemców",
      "Kopia DNI/NIE wynajmującego",
      "Formularz zameldowania (Hoja de Empadronamiento), wypełniony i podpisany",
    ]);
  });

  it("copies the documents for the DGT registration visit in English", () => {
    expect(templateChecklist("dgt", "en")).toEqual(["DGT application form", "NIE and passport", "ITV technical sheet", "Modelo 06 exemption proof", "IVTM A601 receipt"]);
  });

  it.each(PAPER_KINDS.flatMap((kind) => [[kind, "en"], [kind, "pl"]] as const))("keeps every %s line (%s) within the checklist item limit", (kind, language) => {
    const lines = templateChecklist(kind, language);
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.filter((line) => line.length > PAPER_ITEM_MAX_LENGTH)).toEqual([]);
  });
});

describe("padronJoinAppointment", () => {
  const patrykPadron = { id: 1, kind: "padron", assignedTo: "Patryk", doneAt: null, appointmentOn: "2026-11-27", appointmentTime: "12:30" } as const;
  const marlenaPadron = { id: 2, kind: "padron", assignedTo: "Marlena", doneAt: null, appointmentOn: null, appointmentTime: null } as const;
  const today = "2026-11-25";

  it("points Marlena's open padrón to Patryk's coming appointment", () => {
    expect(padronJoinAppointment(marlenaPadron, [patrykPadron, marlenaPadron], today)).toEqual({ partner: "Patryk", on: "2026-11-27", time: "12:30" });
  });

  it.each([
    ["Patryk's padrón is done", [{ ...patrykPadron, doneAt: "2026-11-24T10:00:00Z" }, marlenaPadron], marlenaPadron],
    ["Patryk's appointment has passed", [{ ...patrykPadron, appointmentOn: "2026-11-24" }, marlenaPadron], marlenaPadron],
    ["Marlena has her own appointment", [patrykPadron, { ...marlenaPadron, appointmentOn: "2026-12-02" }], { ...marlenaPadron, appointmentOn: "2026-12-02" }],
    ["Marlena's padrón is done", [patrykPadron, { ...marlenaPadron, doneAt: "2026-11-24T10:00:00Z" }], { ...marlenaPadron, doneAt: "2026-11-24T10:00:00Z" }],
    ["the row is not a padrón", [patrykPadron, { ...marlenaPadron, kind: "sip" }], { ...marlenaPadron, kind: "sip" }],
  ] as const)("gives no hint when %s", (_case, papers, paper) => {
    expect(padronJoinAppointment(paper, papers, today)).toBeUndefined();
  });
});
