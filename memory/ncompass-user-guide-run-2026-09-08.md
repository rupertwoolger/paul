---
name: ncompass-user-guide-run-2026-09-08
description: Named /backlog-run of user-guide docs cards 20584/20585/20586 + Products 20592-20596 - all eight delivered by 2026-09-14; what is left for the owner and the tooling lessons
metadata:
  type: project
---

Named run (2026-09-08, extended and finished 2026-09-14), fable tier. Documentation cards: no branch/PR/tasks;
pages go straight to BookStack; hand-back = Coding Notes append + `task docs-review` (To Do, Owner) + remove
`cocoder-in-progress`, nothing else. Cards stay In Progress, assigned rhw, until the Owner reviews.

- Getting Started 1085 (20584, task 20697), Sales 1086 (20585 ch.1121 task 20709; 20586 ch.1136 task 20911),
  Products 1091 (20592 ch.1144 t.20930; 20593 ch.1166 t.20958; 20594 ch.1181 t.20985; 20595 ch.1199 t.21007;
  20596 ch.1214 t.21026). Sales 32/32, Products 88/88, shelf 128/568. 116 `guide-finding` bugs, all unconfirmed.
- Owner follow-ups still open on 2026-09-14: delete the garbled tag `guide-covers=<code>review=1y` by hand on
  17 pages (1145, 1146, 1148, 1149, 1151-1154, 1156-1161, 1163-1165); sort the nine Getting Started pages;
  decide the `docs move` of legacy book 978's four pages; screenshots per book; coverage script's
  BOOK_FOR_AREA has no Getting Started row so its two tags never count.
- Tooling lessons: `user-guide-coverage.js` fails transiently with bare `fetch failed` - retry; `--tags "a=b,c=d"`
  must be one quoted comma-joined string and the dry-run `tags` array is where to check it; never name a
  PowerShell variable `$args`; kb.findesolutions.com dropped out for ~10 min once - re-read chapter contents
  before re-creating pages. All eight cards routed "other-repo" (keyword sync tool/magento, no Area) and were
  overridden by the user. Per-card state in `~\.claude\ncompass-backlog\items\<id>.md`, deliverables in `work\<id>\`,
  reusable brief generator `make-guide-brief.js` + `runbook-user-guide-2026-09-14.md` there.

**Why:** the user asked to remember the run so it could be carried on; it is now complete. **How to apply:** the
remaining user-guide cards (Till, Service, Field Calls, Agreements, Reports, Projects, HR, eBusiness,
Administration, Anywhere) can reuse the generator, runbook and briefs pattern. See [[ncompass-backlog-queue]].
