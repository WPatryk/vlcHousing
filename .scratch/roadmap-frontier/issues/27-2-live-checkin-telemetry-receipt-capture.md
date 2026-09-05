# 27.2: Live Check-in Telemetry & Receipt Capture Engine

**What to build:**
A real-time road trip waypoint check-in logger allowing driver/navigator to log exact GPS arrival times, fuel fill-ups (liters, cost, station), toll receipts (PL A2, FR A36/A9, ES AP-7), and calculate live pace telemetry with variance alerts against the €662.33 transit runway.

**Blocked by:**
Ticket 27.1: Service Worker & Pyrenees Offline PWA Cache

**Status:**
done

- [x] Driver stint logger with 1-click arrival timestamping and odometer logging.
- [x] Toll and fuel receipt expense logger updating `relocationExpenses` under `fuel_tolls`.
- [x] Stint pace calculation (km/h) and live ETA recalculation across remaining legs.
- [x] Visual indicator of runway budget variance (under/over budget in EUR and PLN).
- [x] Schema tables `transitLogs` and `transitReceipts` in SQLite/LibSQL with offline queuing.
- [x] Full unit test coverage for telemetry calculations.
