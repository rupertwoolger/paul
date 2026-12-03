---
name: release-notes-right-first-time
description: "How to measure how often Cocoder's Draft Release Notes survive Rupert's final pass (fields, scripts, 2026-10-07 baseline) and the house-style gaps the first audit found"
metadata:
  node_type: memory
  type: project
  originSessionId: f6fd3293-9070-44ee-9f5f-1b08d648dba5
  modified: 2026-10-07T15:48:50.946Z
---

**Fields.** Cocoder writes `Custom.DraftReleaseNotes`; Rupert's final is `Custom.ReleaseNotesContent`
(the release merge uses Content when set, else generates from Draft). He never edits the Draft field
itself - the comparison is Draft (last bot revision) vs Content, both via `/updates` on the parent of
each Done `Update release notes` task (`Microsoft.VSTS.Common.ClosedBy`/`ClosedDate` on the task).

**Scripts** (session scratchpad 2026-10-07, copy before reuse): `rn-history.ps1` pulls parents +
field revisions to `rn-history.json`; `rn-analyse.js` writes before/after pairs; `rn-period.js`
gives kept/edited/rewritten bands by draft date (word-bag similarity ≥0.9 kept, ≥0.6 edited).

**Baseline 2026-10-07** (147 cards with a bot draft and a final, closed 7 Sep-7 Oct): kept 32,
edited 36, rewritten 79. Drafts dated after 14 Sep were *worse* (14/86 kept). 50 drafts carried a
date/run/"Draft Release Notes - #id" header or a stacked round; 23 of 41 recent Bug drafts were
prose not a bullet; 11 finals gained a backtick product tag line; ~10 gained a closing `>` callout;
6 integration PBIs were cut to <45 words + "contact Calculus Sales".

**Why:** release notes are Rupert's closure bottleneck ([[ncompass-release-capacity-fields]]); every
rewrite is his time.

**Applied 2026-10-07** (user approved): reference rewritten (devops-work-item/references/draft-release-notes.md - heading = screen name, ATX `##` only, backtick product tag line, one `>` callout, commercial gating, "We've" allowed, shape check); backlog-run SKILL.md step 4/5 now keeps Draft Release Notes out of the apply manifest and writes it at hand-back with `update --format text --mode overwrite`, no heading, only into an empty field; env.md updated. Edited in ~/.claude AND copied to the DevOps-Link repo working tree (branch feature/swtch-to-cocoder-and-support-estimates, NOT committed - other WIP there). 43 open cards' drafts rewritten the same day (20050 left: internal tool).

**How to apply:** re-run the three scripts after a few weeks and compare the kept rate against 32/147. `storedFormat` is `markdown` on some cards (13613, 14028, 14453, 14802, 18785, 19568, 19970, 20062) - ADO field-level markdown mode; text-format overwrite worked on both.
