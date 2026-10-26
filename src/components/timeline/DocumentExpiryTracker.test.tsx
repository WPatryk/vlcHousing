// @vitest-environment jsdom
import React from "react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { DocumentExpiryTracker } from "./DocumentExpiryTracker";

afterEach(() => vi.useRealTimers());

it("renders the same server markup whatever the clock says, so hydration cannot mismatch", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-10-20T08:00:00Z"));
  const earlier = renderToString(<DocumentExpiryTracker />);
  vi.setSystemTime(new Date("2026-11-05T08:00:00Z"));
  expect(renderToString(<DocumentExpiryTracker />)).toBe(earlier);
});
