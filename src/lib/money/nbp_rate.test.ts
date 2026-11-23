import { afterEach, expect, it, vi } from "vitest";
import { incomeRateDate, nbpRate } from "./nbp_rate";

const FRIDAY_RATES = { rates: [{ effectiveDate: "2026-08-27", mid: 4.2401 }, { effectiveDate: "2026-08-28", mid: 4.2512 }] };
const respond = (status: number, body?: unknown) => vi.fn().mockResolvedValue(new Response(body === undefined ? null : JSON.stringify(body), { status }));

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it("pre-fills an income month with the rate of the working day before its last day, falling back over a weekend", async () => {
  const fetch = respond(200, FRIDAY_RATES);
  vi.stubGlobal("fetch", fetch);

  expect(incomeRateDate("2026-08", "2026-11-23")).toBe("2026-08-30");
  expect(await nbpRate(incomeRateDate("2026-08", "2026-11-23"))).toEqual({ rate: 4.2512, date: "2026-08-28" });
  expect(fetch.mock.calls[0][0]).toBe("https://api.nbp.pl/api/exchangerates/rates/a/eur/2026-08-20/2026-08-30/?format=json");
});

it("never asks NBP for a day after today", () => {
  expect(incomeRateDate("2026-11", "2026-11-23")).toBe("2026-11-23");
  expect(incomeRateDate("2028-02", "2028-03-05")).toBe("2028-02-28");
});

it.each([
  ["NBP has no table in the range", respond(404)],
  ["NBP cannot be reached", vi.fn().mockRejectedValue(new TypeError("fetch failed"))],
  ["NBP answers with something else", respond(200, { rates: [{ effectiveDate: "2026-08-28", mid: "4,25" }] })],
])("gives no rate when %s", async (_name, fetch) => {
  vi.stubGlobal("fetch", fetch);

  expect(await nbpRate("2026-08-30")).toBeUndefined();
});

it("uses the fixed test rate only on the isolated E2E server, without calling NBP", async () => {
  const fetch = respond(200, FRIDAY_RATES);
  vi.stubGlobal("fetch", fetch);
  vi.stubEnv("E2E_NBP_RATE", "4.3");
  vi.stubEnv("E2E_DATABASE_PATH", ".e2e/properties.db");

  expect(await nbpRate("2026-08-30")).toEqual({ rate: 4.3, date: "2026-08-30" });
  expect(fetch).not.toHaveBeenCalled();
});
