---
name: rules-check-run-new-sql
description: "Before RULES-CHECK CLEAR, any new or changed SQL must have been run once on a test DB - 21009 round 2 shipped a query on a column that does not exist"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-25T17:21:25.623Z
---

Before sending RULES-CHECK CLEAR, confirm every new or changed SQL statement in the range was actually executed against a restored test database (builder's report or my own `sqlcmd` on a copy), not just compiled and unit-tested.

**Why:** 25 Nov 2026, card 21009 round 2: the Argos vat lookup joined `ListedItem.VATRateCode`, which does not exist (the column is `VATCode`). It compiled, 2212 tests passed, I checked only the VATRate.Rate units and cleared it; it was pushed and would have failed every Argos offer sync. The round-3 agent found it only because Joe's review forced a rewrite.

**How to apply:** in my own small-change checks, grep the diff for SQL text and either run it (read-only, on a test copy - never NCompassDev writes) or ask the builder to; in briefs for independent checkers, include "were the new queries executed on a test DB?". Related: [[rules-check-before-push]].
