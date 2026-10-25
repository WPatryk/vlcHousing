"use client";

import { useEffect, useState } from "react";

const REFRESH_INTERVAL_MS = 60_000;

/** Undefined until mounted, so server and first client render agree; then the current instant, refreshed every minute. */
export function useNow(): string | undefined {
  const [now, setNow] = useState<string | undefined>(undefined);
  useEffect(() => {
    const tick = () => setNow(new Date().toISOString());
    tick();
    const timer = setInterval(tick, REFRESH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, []);
  return now;
}
