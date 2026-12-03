---
name: schema-ledger-from-1120
description: "From 11.20 (22413 merged into releases/1120 on 12 Nov 2026) every new schema change is a schema step ledger step - no Case NNNN, no version bump, no step reservation; enums are still reserved"
metadata:
  node_type: memory
  type: project
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-12T16:33:50.790Z
---

**The change:** Joe merged the schema step ledger (card 22413, PR 3717) into releases/1120 on 12 Nov 2026. Rupert said every new schema change must now follow that pattern.

**What a new schema change looks like:**
- one file per database object under `Libraries/NCompassLib/DatabaseMigration/Steps/<Tables|Views|Procedures|Functions>/<Object>.vb`;
- a step is `<SchemaStep("yyyyMMdd-<card>-<nn>", "<Object>")> Private Function <Object>_<What>() As Boolean`;
- the ID is never reserved;
- **the step lives only on the card's feature branch.** Never commit it to the schema branch or through `schema commit`. It reaches the release when the feature merges, which is the whole point of the ledger (Rupert, 12 Nov 2026);
- `DependsOn` when a step needs another card's step first; `Rerunnable` for views, procedures and functions; `Breaking` only when older builds would break.

**Closed:** `Case NNNN`, `lngDatabaseSchemaVersion` bumps (it stays 6619 on 1120), `ApplySchemaChanges_NNN00` and step reservations. The one exception is a change that must back-port to 11.19 or older.

**Still reserved on the schema branch:** `ncSettingID`, `ncSettingType`, `ncFunctionCode` and `EntityType`.

**Tooling gaps:**
- `devops-link schema touched` only reads SchemaChanges.vb, so it misses ledger steps. Add the SchemaChange tag by hand until the tool is fixed.
- `schema next` still offers 6619.

**Steps already on 1120:** 6612-6618 (Clover, 20106, 21715, 22383, 23800, 21700) stay as legacy steps. Further schema work on those cards is a ledger step.

**Where it is written down:** `agent-brief.md` 6b; full guide in `ncompass-backlog\triage-tmp\ledger\PATTERN.md`. Supersedes the schema-step half of [[ncompass-enum-pool-collisions]].
