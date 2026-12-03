---
name: subagent-brief-no-prescribed-fix
description: Never prescribe a fix technique in a subagent brief - name the house helper instead; the CleanString/Replace correction on card 18473
metadata:
  type: feedback
---

When briefing an implementation subagent (or fixing code myself), describe the symptom and the failing
statement, then require the fix to use whatever helper the surrounding code already uses. Do not
prescribe a technique, and never tell a subagent to avoid an existing pattern whose source I have not
read.

On card 18473 (2026-09-08) I told the subagent to escape apostrophes with `Replace("'", "''")` and
explicitly *not* to copy "the ugly pattern of replacing `'` with a backtick" seen nearby. That pattern
was `CleanString`, the house convention on ~640 call sites, and Joe Fisk had to correct both files
after the pull request merged.

**Why:** an invented sanitiser compiles and reads as correct, so it survives to review or past it. Here
it was also wrong on the merits - values are cleaned on the way in, so an escaped apostrophe searches
for text the database never holds.

**How to apply:** before writing the brief, grep for how the area already handles the same problem and
name that helper in the brief. If a nearby pattern looks wrong, read its definition before ruling it
out - "ugly" is usually a convention I have not understood yet. The codebase rule itself now lives in
`.github/copilot-instructions.md`; see [[ncompass-backlog-queue]] for the run loop that carries briefs.
