---
name: cocoder-run-log-artifact
description: "The Cocoder Run Log page: where the backlog loop writes one row per card outcome so Rupert need not scroll the session; he ticks rows off on the page (reviews/ collection, loop never touches it)"
metadata:
  node_type: memory
  type: reference
  originSessionId: 7aa649d6-8565-4418-9154-bc98458c4649
  modified: 2026-10-14T08:37:40.032Z
---

**Artifact:** https://claude.ai/artifact/9tBf7omhk3aG7Xup5hv2nC ("Cocoder Run Log"). Source `run-log.html` and the URL in `config.runLog` under `~\.claude\ncompass-backlog\`. Created 2026-10-10 because Rupert was scrolling back through the session history to see what the loop had done and wanted a page he could keep an eye on and clear down.

- The page is static over the artifact database: the loop writes `entries/<yyyyMMdd-HHmm>-<cardId>` with `ArtifactData` at step 7 of every tick (fields and kinds in `skills/backlog-run/references/run-log.md`); it never republishes the HTML unless the page itself changes.
- Rupert's "Reviewed" buttons write `reviews/<entryId>`. **Never write, read for decisions, or delete anything in `reviews`**, and never update an existing entry: a correction is a new `note` entry. That split is the guarantee that a later tick cannot un-review something.
- Every card exit gets an entry (delivered, fix round, PR comments, inbox, spec, questions, other-dev, already-fixed, skipped, parked, decision, error, note), with the subagent's summary as `summary`, the step 7 chat line as `outcome`, and `handedTo` naming the person now holding it.
- `status/queue` is one loop-owned document replaced every queue tick (get for version, set with if_version): the "Up next" strip - every ready card in pick order (no cap, Rupert 2026-10-10) and every `untriaged` card, waiting counts, pause. Rupert does not tick it off; it must be truthful at tick end.
- Since 19 Oct the page opens with a link strip ABOVE the title: a filled "Decision Queue: waiting on you" button, then the Release Runway (Rupert asked for the decision page to be linked from the top). A Decision Queue answer actioned is also a `decision` entry here.
- Since 14 Oct it also links to the Release Runway (https://claude.ai/code/artifact/28dd2726-cbe0-4ed2-b3bc-721673c833f7). Rupert does not want a link back from the runway.
