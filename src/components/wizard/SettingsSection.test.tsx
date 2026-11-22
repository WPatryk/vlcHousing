// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { updateRelocationProfileAction } from "@/app/actions";
import { SettingsSection } from "./SettingsSection";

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

it("saves a 0 % split for Patryk instead of resetting it to half", async () => {
  vi.mocked(updateRelocationProfileAction).mockResolvedValue({ success: false, error: "stop" });
  render(<LanguageProvider><SettingsSection /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Income and rent" }));
  fireEvent.change(screen.getByRole("slider"), { target: { value: "0" } });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  await vi.waitFor(() => expect(updateRelocationProfileAction).toHaveBeenCalledWith(expect.objectContaining({ splitRatioPatrykPercent: 0 })));
});
