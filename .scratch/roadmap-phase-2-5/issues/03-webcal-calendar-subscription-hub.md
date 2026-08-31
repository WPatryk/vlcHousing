# 03: Webcal Calendar Subscription Hub

**What to build:**
Deliver an interactive modal in the UI for subscribing to the live RFC 5545 calendar feed. The hub allows Patryk and Marlena to generate personalized `webcal://` and `https://` feed URLs, view a scannable QR code to subscribe directly from their mobile devices, and filter events by partner ownership with native alarms.

**Blocked by:** 01: Turso Cloud DB Readiness & Migration Tooling

**Status:** ready-for-agent

- [ ] Calendar subscription modal accessible from HeaderHUD and Timeline workspace
- [ ] 1-click `webcal://` launch intent for Apple Calendar on iOS / macOS
- [ ] Direct clipboard copy for Google Calendar and other feed readers with `token` authentication
- [ ] Dynamic QR code generator rendering live subscription URLs for instant mobile scanning
- [ ] Unit tests for token verification and partner-filtered `.ics` URL construction
