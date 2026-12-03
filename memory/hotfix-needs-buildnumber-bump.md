---
name: hotfix-needs-buildnumber-bump
description: "Never change BuildNumber/ReleaseStage on a feature branch, hotfixes included - whoever releases sets them on the release branch (Joe, 30 Nov 2026); a released branch needs BuildNumber +1 before its next release build or the tag step fails"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-30T17:30:28.069Z
---

**Never bump a release build number on a feature branch** (`BuildNumber`, `ReleaseStage`, `MajorVersion` in modGlobal.vb / ModGlobal.vb), hotfixes into an older release included. The person who releases (Joe) sets them on the release branch itself.

Background, still true: a release branch that has already shipped (ReleaseStage "R") needs `BuildNumber` raised by one before its next release build. 0 = initial, 1 = .01, and so on. A repeated number fails the build at "Tag commit with build number" ("Tag ... already exists on a different commit"). That bump is the releaser's job, not part of a feature branch. Mention it in the PR description for them instead.

**Why:**
- On 26 Nov 2026 the 21009 hotfix (PR 4057) went into releases/1120 without the bump, and build 6628 failed on the tag step. This memory then said to include the bump in the hotfix PR.
- On 30 Nov Joe corrected that. The 24944 11.20 hotfix branch had bumped the Sync Tool's BuildNumber, and he said: "he shouldn't be incrementing release build numbers in feature branches".

**How to apply:**
- A hotfix PR carries the fix only.
- Its description says "release build needs BuildNumber N and ReleaseStage R set on the release branch".

Related: [[branch-names-start-with-card-number]].
