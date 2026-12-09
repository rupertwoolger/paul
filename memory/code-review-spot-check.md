---
name: code-review-spot-check
description: "Every Code Review task opens with a short spot check (format approved 9 Dec 2026 on 24432) plus spotcheck-<card>.sql / rollback-spotcheck.sql on NCompassSpotTest; the shared template's location is still due from Rupert"
metadata:
  node_type: memory
  type: project
  originSessionId: dd813615-3a85-46ff-bdb6-ca180e66aff8
  modified: 2026-12-09T14:28:49.427Z
---

Rupert approved the format on 9 Dec 2026, using card 24432 as the example. The Code Review description opens with a spot check:
- **Spot check - about N min**, then Set up, Check, Code worth a look and Finish;
- few words, numbered steps, 3 to 6 checks;
- every expected result was seen on this build, and any time is a measured number;
- then `---` and the standing text.

**Scripts**, in `ncompass-backlog\spotcheck\` (see its README):
- `make-spotcheck.js <card> <setup.sql|-> <outDir>` builds `spotcheck-<card>.sql`. That script saves an `NCompassSpotTest_checkpoint` snapshot on its first run and rolls back to it on later runs, then applies the card's `setup-<card>.sql` seed.
- `rollback-spotcheck.sql` restores the database and drops the snapshot.
- Both were proven on 9 Dec on `.\NCOMPASS`, against a stand-in restore that I dropped afterwards.

**Waiting on:** Rupert said "we'll give you the shared template in a bit". Developers restore it as `NCompassSpotTest`. When it arrives:
- record its location in the spotcheck README and the skill (SKILL.md 5a *Spot check*);
- consider replacing the agents' restore source (`NCompassTest_copyonly_20261124c.bak`, see [[ncompass-test-database]]) with it, so seeds are proven on the same database the developers use.

The standing Code Review text (DevOps-Link `STANDING_DIRECTIONS`) now points to the spot check and to the Review Comments process ([[review-comments-handback-process]]).

**Why:** reviewers want to run the change the way they would have if they had written it, quickly and with ready data.

**How to apply:** every first delivery and every fix round (covering this round's change only) writes one. Never estimate an expected result.
