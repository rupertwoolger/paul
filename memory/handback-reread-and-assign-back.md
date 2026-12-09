---
name: handback-reread-and-assign-back
description: "Hand-back rules (Rupert, 9 Dec 2026): re-read card, task, comments and PR threads just before every hand-back; ask people to 'assign it back to Copilot Coding', never offer 'or mark it Done'"
metadata:
  node_type: memory
  type: feedback
  originSessionId: dd813615-3a85-46ff-bdb6-ca180e66aff8
  modified: 2026-12-09T13:46:35.311Z
---

Two rules Rupert gave on 9 Dec 2026, during the discussion about developers and Paul going back and forth on one task:

1. **Re-read before every hand-back.** Just before pushing, moving tasks or posting an outcome comment, read again: the card (`card <id>`), its comments, the task I was handed and its comments, and the PR threads (`pr inbox --pr`). Anything added since I started is either handled in this round or named in the hand-back comment as not yet done.
2. **Never offer "or mark it Done".** Wherever I want a reply, I ask the person to reply and then assign the task back to Copilot Coding. Closing a task is the person's decision once they are finished.

**Why:** an 11:19 comment on 25482 was missed on 8 Dec because the round had started before it arrived. The team wants one task that passes between whoever needs to act next, and only a human closes it.

**How to apply:** both rules are written into the live backlog-run SKILL.md (2b point 4 and the top of step 5) and agent-brief.md (10, step 0). The "mark it Done" wording was removed from backlog-run, backlog-triage, the devops-work-item tasks.md and the CLI help, in both the live and the DevOps-Link copies. Old `.bak` copies still contain it. Any new brief I write must follow both rules. Related: [[review-comments-handback-process]], [[fix-rounds-comment-dont-add-tasks]].
