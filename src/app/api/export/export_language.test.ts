import { expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { AUTH_COOKIE_NAME, signCookie } from "@/lib/auth";

vi.mock("@/db", () => ({ db: {} }));

import { GET as getCalendar } from "./calendar/route";
import { GET as getTodoist } from "./todoist/route";
import { GET as getBackup } from "./backup/route";

function signedOut(path: string, language?: string) {
  return new NextRequest(`http://localhost${path}`, { headers: language ? { cookie: `vlc_lang=${language}` } : {} });
}

it("refuses signed-out downloads in the language saved in the vlc_lang cookie", async () => {
  const cases = [
    [getCalendar, "/api/export/calendar", "Zaloguj się albo użyj ważnego linku do kalendarza.", "Sign in, or use a valid calendar link."],
    [getTodoist, "/api/export/todoist", "Zaloguj się, aby pobrać ten plik.", "Sign in to download this file."],
    [getBackup, "/api/export/backup", "Zaloguj się, aby pobrać ten plik.", "Sign in to download this file."],
  ] as const;
  for (const [get, path, polish, english] of cases) {
    const polishResponse = await get(signedOut(path, "pl"));
    expect(polishResponse.status).toBe(401);
    await expect(polishResponse.json()).resolves.toEqual({ error: polish });
    await expect((await get(signedOut(path))).json()).resolves.toEqual({ error: english });
  }
});

it("reports a failed download in the language saved in the vlc_lang cookie", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const session = `${AUTH_COOKIE_NAME}=${await signCookie("Patryk")}; vlc_lang=pl`;
  const cases = [
    [getCalendar, "/api/export/calendar", "Nie udało się utworzyć pliku kalendarza. Spróbuj ponownie."],
    [getTodoist, "/api/export/todoist", "Nie udało się utworzyć pliku dla Todoist. Spróbuj ponownie."],
    [getBackup, "/api/export/backup", "Nie udało się utworzyć kopii zapasowej. Spróbuj ponownie."],
  ] as const;
  for (const [get, path, polish] of cases) {
    const response = await get(new NextRequest(`http://localhost${path}`, { headers: { cookie: session } }));
    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({ error: polish });
  }
});
