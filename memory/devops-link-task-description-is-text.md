---
name: devops-link-task-description-is-text
description: "devops-link task --description stores its argument as literal text, not a file - a path lands on the task as its description"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-09T10:00:09.335Z
---

`devops-link task <kind> <id> --description <x>` writes `x` itself as the task description. Passing a file path (as backlog-run SKILL.md line ~908 suggests) puts the path on the task. Create the task without a long description, then write it with `devops-link update <taskId> --field System.Description --file <file.md> --mode overwrite` - and the file must be Markdown (HTML is refused for that field).

**Why:** 9 Dec 2026 - Queries 25748 (Dan, 25746) and Code Review 25751 (Ian, 25738) both went out showing a local path; fixed by update. Also: devops-link only runs from PowerShell here, not the Git Bash tool (module path is mangled and the call fails silently behind a grep).

**How to apply:** for any task description longer than a line, use update --file with Markdown and read it back. See [[ncompass-devops-link-env]].
