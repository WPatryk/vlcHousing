import fs from "node:fs";
const p = "src/components/transit/WhereAreWeCard.tsx";
let s = fs.readFileSync(p, "utf8");
const eol = s.includes("\r\n") ? "\r\n" : "\n";
s = s.replace(/\r\n/g, "\n");
const must = (a, b) => { if (!s.includes(a)) throw new Error("missing: " + a.slice(0, 60)); s = s.replace(a, b); };
must('import React, { useState } from "react";', 'import React, { useEffect, useMemo, useState } from "react";');
must('/** Prepared for #41.6; deliberately not mounted in RoadTripWorkspace during W3. */\nexport function WhereAreWeCard({ route, checkins }: { route: RouteDefinition; checkins: TripCheckin[] }) {',
  '/** `onPositionChange` reports the latest position, including check-ins still waiting in the outbox. */\nexport function WhereAreWeCard({ route, checkins, onPositionChange }: { route: RouteDefinition; checkins: TripCheckin[]; onPositionChange?: (position: PositionCheckin | undefined) => void }) {');
must(`  const pending = outbox.queue.filter(item => item.routeKey === routeKey && !item.error);
  const positions = [...outbox.checkins.map(item => ({ ...item, canUndo: true })), ...pending.map(item => ({ ...item.input, id: item.id, canUndo: !item.hasAttempted }))];
  const position = currentPosition(positions);`,
`  const positions = useMemo(() => {
    const pending = outbox.queue.filter(item => item.routeKey === routeKey && !item.error);
    return [...outbox.checkins.map(item => ({ ...item, canUndo: true })), ...pending.map(item => ({ ...item.input, id: item.id, canUndo: !item.hasAttempted }))];
  }, [outbox.checkins, outbox.queue, routeKey]);
  const position = currentPosition(positions);
  useEffect(() => { onPositionChange?.(position); }, [position, onPositionChange]);`);
fs.writeFileSync(p, s.replace(/\n/g, eol));
