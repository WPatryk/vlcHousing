// @vitest-environment jsdom
import React from "react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { HeaderHUD } from "./HeaderHUD";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

afterEach(() => vi.useRealTimers());

const serverHtml = () => renderToString(<LanguageProvider initialLanguage="en"><HeaderHUD selectedPartner="all" onSelectPartner={() => undefined} /></LanguageProvider>);

it("renders the same server markup whatever the clock says, so hydration cannot mismatch", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-10-20T08:00:00Z"));
  const beforeDeparture = serverHtml();
  vi.setSystemTime(new Date("2026-11-05T08:00:00Z"));
  expect(serverHtml()).toBe(beforeDeparture);
});
