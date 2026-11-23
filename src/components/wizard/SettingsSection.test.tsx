// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { updateRelocationProfileAction } from "@/app/actions";
import { SettingsSection } from "./SettingsSection";
import { DEFAULT_RELOCATION_PROFILE } from "@/lib/calculators/relocation_profile";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/actions", () => ({ updateRelocationProfileAction: vi.fn() }));
afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });

it("starts a backup from an attached link and releases its URL after the download handoff", async () => {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    if (url !== "/api/export/backup") throw new TypeError("Status unavailable");
    return new Response("{}", { headers: { "Content-Disposition": 'attachment; filename="saved-backup.json"' } });
  }));
  const revoke = vi.fn();
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:backup");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(revoke);
  let isAttached = false;
  let filename = "";
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    isAttached = this.isConnected;
    filename = this.download;
  });
  render(<LanguageProvider><SettingsSection /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: /Download.*backup/i }));
  await vi.waitFor(() => expect(filename).toBe("saved-backup.json"));
  expect(isAttached).toBe(true);
  expect(revoke).not.toHaveBeenCalled();
  expect(document.querySelector('a[href="blob:backup"]')).toBeNull();
  await vi.waitFor(() => expect(revoke).toHaveBeenCalledWith("blob:backup"), { timeout: 2000 });
});

it("saves and resets only the pet fields, so a stale profile cannot overwrite the fixed exchange rate", async () => {
  vi.mocked(updateRelocationProfileAction).mockResolvedValue({ success: true, data: undefined });
  render(<LanguageProvider initialLanguage="en"><SettingsSection profile={{ ...DEFAULT_RELOCATION_PROFILE, petsCount: 1, petsType: "dogs", petNames: "Burek", exchangeRateEurPln: 4.1 }} /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  await vi.waitFor(() => expect(updateRelocationProfileAction).toHaveBeenCalledWith({ petsCount: 1, petsType: "dogs", petNames: "Burek" }));

  const save = await screen.findByRole("button", { name: "Save changes" });
  fireEvent.click(screen.getByRole("button", { name: "Use default values" }));
  fireEvent.click(save);
  await vi.waitFor(() => expect(updateRelocationProfileAction).toHaveBeenLastCalledWith({ petsCount: 2, petsType: "cats", petNames: "Mimi & Gucio" }));
});
