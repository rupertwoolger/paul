---
name: ncompass-sibling-repos
description: "The calculus/ncompass.api sibling clones - where they are, their install state, and the agreed way an unattended run delivers a card that spans them"
metadata: 
  node_type: memory
  type: project
  originSessionId: 95da72a3-eaef-4a12-9069-bb38b51ebd02
  modified: 2026-09-11T08:18:11.655Z
---

Cloned 2026-09-07 alongside the NCompass checkout in `C:\Users\RupertWoolger\source\repos\`:
`ncompass.api` and `calculus.ng` (ADO project *Libraries*, branch `master`) and `calculus.cli`
(ADO project *App developer tools*, branch `main`). All three are **fresh clones with no
`node_modules`**, and `calculus.cli` has no `.env` and is not built or `npm link`ed — so `css update`
does not work yet. The procedure is in the NCompass repo at `.claude/rules/calculus-packages.md`;
the repo-wide pointer is in its root `CLAUDE.md`.

**Cocoder's bot credential can reach `ncompass.api`** — verified 2026-09-11 by `git ls-remote` on
`Libraries/_git/ncompass.api`, exit 0. No permissions need granting; do not send anyone to ask.

**Why:** a developer had to unpick time spent working *around* the missing TypeScript types instead
of changing them at source, and put part of card 19304 (Additional Reports) on hold until the
ncompass.api route was understood. See [[ncompass-ado-command-timeout-trap]].

**How to apply:** a card whose change reaches the WebUI's API types needs two repos and two
branches. **Neil Cumpstey settled how an unattended run delivers that on 2026-09-11 (card 20623):
build both halves, raise the draft PR in NCompass, and push the `ncompass.api` branch *without* a
PR, naming that branch in the code review task so the reviewer raises it.** This replaces the
earlier rule that such a card must be flagged for a human at triage — it is workable by
[[ncompass-backlog-queue]] after all, with that shape.

**His ordering rule, which generalises beyond this card:** always create a PR for changes in
*NCompass Advanced Retail* first, then `ncompass.was2` or `ncompass.mobile11` if not already, then
`calculus.ng`, then `ncompass.api`. So the further down that list a repo sits, the more acceptable a
pushed branch without a PR is.

`projects.data.ts` in calculus.cli also lists packages whose repos are *not* cloned here
(`calculus.soap-service`, `calculus.localized-strings`, `calculus.shade-blend-color`,
`calculus.watermarkjs`, `ionic-selectable`, `Capacitor plugins/saf-log-writer`) — clone one before
trying to update it.

**Never work round a missing `@calculus/ncompass.api` type with a local extension type** (Neil, 2026-09-24, task 21431): "that just takes additional human effort to sort out". Always change the type in ncompass.api (pushed branch) and rebuild the tarball into the NCompass PR.

**Lock-file traps (24173, 30 Nov 2026):** calculus.ng master's package-lock.json is out of sync - `npm ci` fails; use `npm install --legacy-peer-deps` then restore the lock, and build app-info, pouchdb-storage and data-wedge before `ng build ncompass.core` (tsconfig paths point at dist). WAS (ncompass.was2): `npm i --legacy-peer-deps` for a tarball strips ~650 peer lines from package-lock.json - restore the lock from HEAD and change only the tarball's file name and integrity.
