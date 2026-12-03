---
name: ncompass-baw-survey-batches-2026-10-11
description: "BAW survey run 6 (2026-10-11): 37 un-started BAW cards estimated/tagged/linked with coding notes on 25; the four one-day-review/one-day-test batch plans artifact; the batch-file numbering trap; what was not done"
metadata:
  node_type: memory
  type: project
  originSessionId: 5e4600b9-03d2-4c63-9615-4aa51601284a
  modified: 2026-10-11T16:28:34.606Z
---

Rupert asked (2026-10-11) for a survey of every BAW-tagged PBI/Bug not started and not yet surveyed,
clustered by area, then **four batch plans** each sized for one day of code review by one developer
and one day of testing by David, published as an artifact so the team can pick the order.

- **Artifact: https://claude.ai/artifact/Ges8ASr6X68mbGcKyvSX1z** ("BAW Delivery Batches",
  file `~\.claude\ncompass-backlog\baw-batch-plans.html`; republish by the same path). Batches:
  A Sale window 21811/21813/21819/21801; B enquiries 21817/21802/21803/21818; C stock/reorder/SAS
  21816/21868/21609/21805; D field calls/customer/NCM 22220/21780/21799/22219. Each medium-risk
  card carries a stated default the code read could not settle - coding proceeds on it unless the
  card says otherwise. **No card was queued** (no CopilotAuto / cocoder-* tag) - that is Rupert's gate.
- Written to the cards: estimates + `survey-*` tag on all 37; coding notes (HTML, appended under a
  "Survey recon 2026-10-11" heading) on the 25 code-read cards; 9 hub-and-spoke Related groups;
  comments on 21621 (duplicate of 20352) and 21608 (already delivered by 20441 on 11.20 behind a
  setting defaulting No).
- State: `survey/batch-1011-records.json`, `survey/baw-run.json` (full agent output),
  `baw-detail.json`, `baw-links.json`, `baw-comments.json`, `survey.json` `run6`; scripts
  `survey-baw-assemble.js` / `-finalise.js` / `-writeback.js`. Workflow cost 4.3M tokens (39 agents).
- **Trap:** survey batch files are `survey/batch-<n>-records.json` and run 3 used **300-307**; I wrote
  batch-300 and clobbered the 30 Aug file, then `gen-survey-dashboard.js` regenerated the local
  dashboard before recovery. Rebuilt from the published dashboard copy (summary, disposition, three
  estimates only; `_recovered` marker). **Next run: take the number from `_run3-batches.json` /
  `ls survey/batch-*` and use a date-based number (1011 = 11 Oct).**
- Not done: the published NCompass Backlog Survey dashboard (8p77Fv5venmqeXrTLY4MW2) was regenerated
  locally only, not republished; the five August-surveyed BAW cards (19227, 18828, 8225, 14663,
  15365) were not re-read.

See [[ncompass-backlog-queue]], [[ncompass-team-working-pattern]], [[ncompass-pending-version-flow]],
[[ncompass-baw-status-page]].
