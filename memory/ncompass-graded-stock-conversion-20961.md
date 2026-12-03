---
name: ncompass-graded-stock-conversion-20961
description: "PBI 20961 Graded Stock Conversion - spec agreed with Rupert 2026-10-01 and written to the card; no code, branch or state change yet"
metadata:
  node_type: memory
  type: project
  originSessionId: d5915766-34f3-48b9-bce8-a937900a30dd
  modified: 2026-10-02T11:28:26.874Z
---

PBI 20961 (Bunny, CV 11.18, Billing "No charge", owner Charlie Reeves) got its specification on
2026-10-01: customer spec in **Acceptance Criteria**, brief plan appended to **Description**,
technical plan in **Coding Notes**. Card left in "Queued for Sprint", no branch, no estimates set.

Decisions Rupert made interactively (all recorded in Coding Notes, do not re-ask): star graded
products on the New product via existing `ProductLink` type -6 (fix `EnsureCopyAsGrade`'s one-way
lookup); retired item gets a fresh auto stock number (10-char limit rules out suffixes); new item
keeps the original date into stock; eligibility = active assignment type 1/5 only; copy every
SpecificItem field + move stock location; prompt to price a created product; **new ncFunctionCode
only, no config setting** (Rupert overrode my function+setting default); Edit Item only, routine
bulk-ready.

**Why:** the spec is the contract for whoever codes it (likely `/backlog-run`); the card fields
hold the detail, this note only says they exist and that the questions are settled.

**How to apply:** when the card is picked up, start from Coding Notes; ask which schema branch
before reserving AssignmentDesc 23, `SpecificItem.GradeChangedFromSICode` and the function code.
Related: [[ncompass-enum-pool-collisions]], [[ncompass-backlog-queue]].
