---
name: ncompass-team-working-pattern
description: "Who works which days and hours on the NCompass team, and who is dedicated to dev/testing versus fitting tasks around other jobs (Rupert, 2026-09-30)"
metadata:
  node_type: memory
  type: project
  originSessionId: 8035327d-25ad-40b6-bb13-06684d035bda
  modified: 2026-12-06T17:41:49.766Z
---

Normal working pattern (Rupert, 2026-09-30):

- **Neil Cumpstey** — 08:00–16:30, **Monday–Thursday** (not Fridays).
- **Ian Woodcock** — 07:00–15:30, **Wednesday–Friday** (not Mondays or Tuesdays).
- **David Fogarty** — 09:00–17:30, Monday–Friday. **Off all of Mon 7 – Fri 11 Dec 2026** (Rupert, 6 Dec); recorded in release-runway-steering.json scheduleExceptions.
- **Joe Fisk** — 09:00–17:30, Monday–Friday.

Those four are **dedicated** to development and testing (Joe was added later on 30 Sep, when Rupert
gave his hours). Everyone else fits dev/test tasks around their other jobs.

**Why:** a plan that gives Ian work on a Monday, or makes David's test wait on Neil's review on a
Friday, cannot happen; and a "planned X but did Y" callout is only fair for people whose day is meant
to be the plan.

**One-off changes** (Rupert, 14 Oct 2026):
- Ian was away and came back on Wed 14 Oct.
- Ian works all five days w/c 19 Oct (adds Mon 19 and Tue 20).
- Neil and Ian are both off Mon 26 – Fri 30 Oct.

These are recorded in the steering file's `people.scheduleExceptions` (`off`/`extra`, with ISO dates), which `build.js` and `dayreview.js` honour.

**How to apply:** never plan work for someone on a day they do not work, and never make an item wait
on someone who is off that day (a review by Ian gates nothing on Mon/Tue; by Neil, nothing on Fri).
Plan-vs-actual discrepancy callouts cover only the dedicated four; for everyone else, list what is
needed from them without judging the day. The release-runway steering file holds the same schedule
as `people.schedule` / `people.dedicated`. Related: [[ncompass-release-capacity-fields]].

- 22 Oct 2026 (Rupert): Joe off Fri 30 Oct as well; Mon 26 and Tue 27 Oct Joe works on the Clover integration first (no card found on 22 Oct). Neil and Ian off all w/c 26 Oct.

- One-off (told 26 Oct 2026): Rupert is off Wed 28 and Thu 29 Oct 2026 (holiday); added to the runway steering as scheduleExceptions.
