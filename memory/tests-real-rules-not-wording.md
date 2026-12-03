---
name: tests-real-rules-not-wording
description: "Rupert 26 Oct 2026 - too many basic tests (e.g. message moved into a helper, then a test that the wording is unchanged) make code harder to read; test real rules only"
metadata:
  node_type: memory
  type: feedback
  originSessionId: b18fa1fe-1050-432d-b922-297b83364fd3
  modified: 2026-10-26T16:16:55.988Z
---

Rupert (26 Oct 2026): the team noticed Cocoder generates many basic tests - e.g. putting an error message into a helper function, then a test checking the wording has not changed - and it makes the code harder to read.

Rule: test what could break silently (calculations, rules and edge cases, SQL a builder produces, permission gates, parsing/conversion, state changes). Never test wording or constants, trivial getters or one-line mappings; never move a message, label or SQL fragment into a helper only so a test can compare it.

**Why:** test scaffolding and helper indirection cost reviewers (Joe, Neil, Ian) reading time and buy no protection; wording is checked by the tester through Notes for Testing.
**How to apply:** every build brief says "tests for real rules only" instead of "tests for every rule"; review briefs treat trivial tests and test-only helpers as should-fix (remove/inline). Canonical text is in DevOps-Link `claude/skills/backlog-run/references/build-test.md` (a9f4b06) and, with Rupert's yes, in the repo's `.github/copilot-instructions.md` 'Unit tests - real rules only' on releases/1119 (35cffc63cc). Projects 23168 Phase 4 review must clean earlier phases' trivial tests ([[ncompass-projects-webui-23168]]).

**26 Nov 2026 (Joe, card 24818):** it recurred on 24811 - ListFilterSql pulled out of LoadData_ServiceJob purely so four exact-string tests could compare it. Causes: the rule itself says both "test the SQL a builder produces" and "never move a SQL fragment into a helper to test it"; and MY brief asked for "tests - the assigned-to filter SQL"; the independent checker took the same framing and passed it. Never ask for a test of a SQL clause or message in a brief - ask for the SQL to be run on a test DB. In checker briefs, treat exact-string asserts and single-caller test-only helpers as must-fix. Rule rewording proposed to Rupert 26 Nov (pending).
