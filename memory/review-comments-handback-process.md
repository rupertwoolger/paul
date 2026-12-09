---
name: review-comments-handback-process
description: "Team process (Rupert, Neil, Ian, 9 Dec 2026): PR review comments wait for a 'Coding - Review Comments' task; hand the reviewer's own Code Review back (In Progress if they had started it); overnight nudge; Teams message to opted-in people"
metadata:
  node_type: memory
  type: project
  originSessionId: dd813615-3a85-46ff-bdb6-ca180e66aff8
  modified: 2026-12-09T13:51:48.290Z
---

Agreed in chat with Rupert on 9 Dec 2026, after Neil said cards were collecting too many tasks:

- **PR comments never start a round.** The reviewer finishes commenting, sets their Code Review task to To Do and raises `Coding - Review Comments - <card>` (Ready to Start, Copilot Coding). Any title that plainly asks for PR changes counts (e.g. "Review changes - <card>", 25665). People may **reopen** an old send-back instead: only what was added after its last Done is the new round.
- In the round: `devops-link pr inbox --pr <prId>` lists every thread still owed an answer (nudged ones included). Reply on each with `pr reply`, and never resolve a thread. **Don't @-mention anyone in these replies** (Rupert, 9 Dec): the reviewer is @-mentioned once, in the Code Review hand-back comment. Only the overnight nudge tags the person.
- **Hand-back**: reuse the reviewer's open Code Review task and keep its assignee. `devops-link state-history <id>` gives `reviewHandBackState`: **In Progress** if they had ever started it, else Ready to Start. The round comment @-mentions them. Create a new Code Review task (for whoever raised the send-back) only when none is open.
- **Overnight nudge**: backlog-watch.js runs `ncompass-backlog\pr-nudge.js` once after 01:00. It replies once to unanswered threads with no task, tagging the author (`pr reply --awaiting-task --mention <id>`). The watcher no longer wakes on PR comments.
- **Watcher acks are keyed on task id + changedDate** (fixed 9 Dec), so a task handed back to the bot a second time wakes the session at once rather than waiting for the heartbeat.
- **Teams**: `ncompass-backlog\teams-notify.js` on every hand-back that puts a task on someone's list. It is opt-in through `teams-notify.json` (Neil, Ian). It does nothing until Rupert creates the Power Automate workflow and sets the User env var `TEAMS_NOTIFY_WEBHOOK`, which was **not set as of 9 Dec**.
- Written into: the live backlog-run SKILL.md (2b, 2c, 3b, 5a "Handing the review back"), agent-brief.md (5.3, 5.4, 10.1, 10.2), wi.md and devops-work-item tasks.md (repo and installed copies), and the DevOps-Link docs/working-from-devops-cards.md. CLI changes pushed as DevOps-Link a774ed0 (feature/swtch-to-cocoder-and-support-estimates); live files in the Paul backup 21aa163.

**Why:** reviewers wanted fewer tasks per card, wanted their review to resume where they left it, and Neil and Ian wanted Teams notifications.

**How to apply:** any new fix-round or hand-back brief follows this. Related: [[fix-rounds-comment-dont-add-tasks]], [[task-code-review-reuse-changes-state]].
