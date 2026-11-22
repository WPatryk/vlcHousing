// @vitest-environment jsdom
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { SettingsModal } from "./SettingsModal";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/app/actions", () => ({ updateRelocationProfileAction: vi.fn() }));
afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });

it("starts a backup from an attached link and releases its URL after the download handoff", async () => {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    if (url !== "/api/export/backup") throw new TypeError("Status unavailable");
    return new Response("{}", { headers: { "Content-Disposition": 'attachment; filename="saved-backup.json"' } });
  }));
  const revoke = vi.fn();
  URL.createObjectURL = vi.fn().mockReturnValue("blob:backup");
  URL.revokeObjectURL = revoke;
  let isAttached = false;
  let filename = "";
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    isAttached = this.isConnected;
    filename = this.download;
  });
  render(<LanguageProvider><SettingsModal isOpen onClose={() => {}} /></LanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: /Download.*backup/i }));
  await vi.waitFor(() => expect(filename).toBe("saved-backup.json"));
  expect(isAttached).toBe(true);
  expect(revoke).not.toHaveBeenCalled();
  expect(document.querySelector('a[download]')).toBeNull();
  await vi.waitFor(() => expect(revoke).toHaveBeenCalledWith("blob:backup"), { timeout: 2000 });
});
