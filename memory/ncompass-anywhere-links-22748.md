---
name: ncompass-anywhere-links-22748
description: "Anywhere deep links from overtime/holiday emails and Task calendar events: PBIs 22748-22751 raised 2026-10-19, settled decisions, code facts (recon file), what Rupert still sets"
metadata:
  node_type: memory
  type: project
  originSessionId: b18fa1fe-1050-432d-b922-297b83364fd3
  modified: 2026-10-19T16:40:53.479Z
---

On 19 Oct 2026 Rupert asked for NCompass Anywhere links in the overtime and holiday approval emails and in the Outlook calendar entries for Tasks. Four Related PBIs were raised, all with Owner Rupert:

- **22748:** an Off/Test/Live setting, links in the overtime emails, opening a request with `?code=`, a tenant check, and tightening GetOvertimeRequest.
- **22749:** holiday approval API and screens, plus "My holiday/overtime requests" pages.
- **22750:** links in the holiday emails, and fixing who is notified.
- **22751:** a link in the Task calendar footer. It waits for 20104's task-detail page.

**Settled decisions (do not re-ask):**
- Test is the staging front end `https://icy-ground-0b3b2e203-staging.7.azurestaticapps.net`; Live is `anywhere.findesolutions.com`. Both are constants. Test still uses live data, because the tenant is chosen at login.
- The link carries the system code, and a mismatch forces a re-login.
- The employee decision emails link to the My requests pages.
- The new pages work in Anywhere AND in the desktop WebUI shell. That includes restoring the commented-out overtime approve/decline handlers in the WebView controller.
- The notification defects are fixed inside the cards, not as separate bugs. The defects are:
  - HR overtime decisions send no email;
  - managers are told about HR-only leave types;
  - HR is never told a holiday request is waiting.

The code facts, with file:line references, are in `~\.claude\ncompass-backlog\triage-tmp\anywhere-links\recon.md`; each card's Coding Notes also carry its sections.

**Why it matters:** the Anywhere routes must be in the live Anywhere build before any site picks Live.

**How to apply:** Area, Coding Version, Billing and Priority are left for Rupert, on Decision Queue card `k22748`. Nothing is tagged ready.
