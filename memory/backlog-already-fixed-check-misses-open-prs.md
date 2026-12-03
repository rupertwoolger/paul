---
name: backlog-already-fixed-check-misses-open-prs
description: backlog-run step 3c's git-log check cannot see unmerged PRs, and defect PRs are linked to the child task id, not the card id
metadata:
  type: project
---

`/backlog-run` step 3c checks "is this already fixed?" with
`git log origin/<release> --oneline --grep "<id>"`. That has **two blind spots**, and on
2026-09-02 all three cards asked for (15195, 18473, 8375) fell into them:

1. **An unmerged PR is invisible to `git log`.** The fix exists on `origin/feature/...` and in an
   open PR, but nothing is on the release branch, so the grep returns nothing and the card looks
   unworked.
2. **The PR is usually linked to the defect *child task* id, not the parent card id.** PRs 3327 and
   3328 are titled `19437:` / `19479:` and linked to those tasks; grepping `15195` or `18473`
   finds only the original, long-merged card work and misses the follow-up entirely.

**Do this instead, before spawning any subagent:**

```
az repos pr list --organization <org> --project <p> --repository <r> --status all --top 400 \
  --query "[?contains(sourceRefName,'<cardId>') || contains(sourceRefName,'<taskId>')]..."
git ls-remote origin | Select-String "<cardId>|<taskId>"
```

Include **every child task id** from the step 3b `card` output, not just the card id. Also read
`~\.claude\ncompass-backlog\items\<taskId>.md` — a previous run writes its note under the **task**
id, so `items\<cardId>.md` being absent proves nothing.

**Why:** three cards' worth of subagent work (~370k tokens) would have rebuilt fixes that already
existed in open, mergeable PRs. The board gives no hint: the explanatory comment is posted on the
child task, so the parent card looks untouched.

**How to apply:** treat "card In Progress, coding task Done, one defect child task still open" as
the signature of this situation — the outstanding work is almost always already in a draft PR
waiting for a reviewer. See [[ncompass-backlog-queue]].
