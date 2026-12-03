---
name: ncompass-schema-ledger-design
description: "2026-10-12 planning for replacing the single-integer schema Case loop with a ledger of applied steps; decisions so far, no code yet"
metadata:
  node_type: memory
  type: project
  originSessionId: f20d66e1-1079-4890-87b4-a4021655a3e2
  modified: 2026-10-12T16:37:12.925Z
---

**PBI 22413** created 2026-10-12 (Owner/Assigned rhw, CV 11.19, Billing defaulted No charge, area left at root, tagged `cocoder-ready-fable`): Description, Acceptance Criteria = full spec, Coding Notes = technical plan. Overview artifact https://claude.ai/artifact/8PjG94VG8kcVrfCscCoLbD. No code yet. Goal: schema changes can live on feature branches and be reviewed/tested before release, instead of being reserved on the schema branch first ([[ncompass-enum-pool-collisions]]).

Shape agreed in discussion: ledger table of applied step IDs; steps discovered by reflection via an attribute; ID = `yyyyMMdd-<card>-<nn>`; correctness never depends on ID order (DependsOn + idempotent helpers); merged steps are immutable; unknown steps in a DB warn unless flagged Breaking.

Rupert's decisions:
- SQL Server only - the new runner has no JET path.
- Starts on 11.19 once it is promoted to the schema branch; legacy `Case` steps keep being added and run *before* the ledger steps on every startup (so a legacy step must never depend on a ledger step).
- One file per database object so each object's history is in one file. Procs/views/functions are numbered steps per object too (Rupert rejected repeatable current-definition files). INSERT/UPDATE (data/seed) steps go in the file of the table they write - no per-card Data folder; a fix writing two tables is two steps, one per table file.
- After 11.19, legacy `Case` steps only for changes that must back-port to pre-11.19 releases; new work uses ledger steps.
- Hand-edited proc/view/function (definition fingerprint differs): overwrite and save the site's text in the log - not hold, not stop. Explicit Support hold still prevents it.
- Support controls are SQL only for now (no screen): hold / rerun / mark done via ledger state; proposed guarded procs so Support never writes raw state; runner enforces rerun safety.
- Steps use the EXISTING helpers only (Rupert): AddColumn, CreateTable, EnsureQuery (views/procs/functions), RunQuery (inserts/updates/other DDL), EnsureIndex. Step files are `Partial Class DatabaseMigration` so they are in scope. Decided: AddColumn/CreateTable change to log and return True when the column/table already exists (helps legacy steps too); CreateTable must still ensure the merge article on replicated sites.
- Trap found: on replicated SQL sites EnsureQuery queues its drop/create in ncDbScript keyed on the numeric step (`myStepBeingApplied`), and each database replays by a (Code, SubStep) high-water mark (ncDbScript_LastApplied). Two interleaved sequences (legacy + ledger) break it. Rupert confirmed the purpose: ncDbScript (a table) replicates, views/procs do not, and ncDbScript_LastApplied (a local view, so it never replicates) is each remote server's "views applied up to here" mark - the new system must keep that. Proposal: ncDbScript gains Seq (publisher assigns MAX+1 under the schema lock, no identity column) + StepId; LastApplied holds a Seq; replay in Seq order, stopping at a gap; one-off conversion of each server's (Code, SubStep) mark to Seq.
- Ordering matters (add column, then a view uses it): same card = sequence number orders it; across cards = explicit DependsOn; a CI fresh-DB run catches a missing DependsOn.
- David Fogarty provides the replicated SQL test system.

**Why:** the single integer forces a global order and a central number allocator (the schema branch).
**How to apply:** don't re-ask these; check this note before writing a spec or card for it.
