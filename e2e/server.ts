import { spawn } from "child_process";
import path from "path";
import { FAKE_GEMINI_KEY, startFakeGemini } from "./fake_gemini";

const SERVER_PORT = Number(process.env.E2E_PORT ?? 3000);
const SERVER_URL = `http://localhost:${SERVER_PORT}`;
const STARTUP_TIMEOUT_MS = 120_000;
const POLL_INTERVAL_MS = 250;
const SERVER_NOW = "2026-11-01T10:00:00+01:00";

async function waitForServer() {
  const deadline = Date.now() + STARTUP_TIMEOUT_MS;

  while (Date.now() < deadline) {
    try {
      if ((await fetch(SERVER_URL)).ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }

  throw new Error(`E2E server did not start at ${SERVER_URL}.`);
}

export default async function startE2eServer() {
  const isPortTaken = await fetch(SERVER_URL).then(() => true, () => false);
  if (isPortTaken) throw new Error(`Port ${SERVER_PORT} is already in use by another program. Run with a free port, e.g. E2E_PORT=3117 pnpm test:e2e.`);
  const fakeGemini = await startFakeGemini();
  const server = spawn(process.execPath, [path.join(process.cwd(), "node_modules/next/dist/bin/next"), "dev", "-p", String(SERVER_PORT)], {
    detached: process.platform !== "win32",
    env: {
      ...process.env,
      E2E_DATABASE_PATH: path.join(process.cwd(), ".e2e/properties.db"),
      E2E_NOW: SERVER_NOW,
      E2E_NBP_RATE: "4.3",
      GEMINI_API_BASE_URL: fakeGemini.baseUrl,
      GEMINI_API_KEY: FAKE_GEMINI_KEY,
      APP_PIN_MARLENA: "7496",
      APP_PIN_PATRYK: "0070",
      SESSION_SECRET: "vlc_housing_default_session_secret_2026",
      TURSO_AUTH_TOKEN: "",
      TURSO_DATABASE_URL: "",
    },
    stdio: "inherit",
  });

  const stopServer = async () => {
    await fakeGemini.stop();
    if (!server.pid) return;
    if (process.platform === "win32") {
      await new Promise<void>((resolve) => {
        const cleanup = spawn("taskkill", ["/pid", String(server.pid), "/T", "/F"]);
        cleanup.on("close", resolve);
        cleanup.on("error", resolve);
      });
      return;
    }

    process.kill(-server.pid, "SIGTERM");
  };

  try {
    await waitForServer();
  } catch (error) {
    await stopServer();
    throw error;
  }

  return stopServer;
}
