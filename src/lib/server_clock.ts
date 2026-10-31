/** Server "now" for trip-plan checks. Only the isolated E2E server (`e2e/server.ts`) may fix it, so browser journeys do not depend on the real date. */
export function serverNow(): string {
  const testNow = process.env.E2E_DATABASE_PATH && process.env.NODE_ENV !== "production" ? process.env.E2E_NOW : undefined;
  return new Date(testNow || Date.now()).toISOString();
}
