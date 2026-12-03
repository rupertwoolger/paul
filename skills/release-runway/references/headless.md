# Headless jobs - prepared, not in use (2 Nov 2026)

The plan was to run the evening refresh and the BAW refresh from Task Scheduler with `claude -p`, outside any session.
Everything for that is in the state folder, but **it cannot publish yet**: a `claude -p` started the way Task Scheduler
starts it (CLI 2.1.314) is offered no `Artifact`, `ArtifactData` or `ArtifactComments` tool at all. The tools appeared
only when the process carried the VS Code extension's `CLAUDE_CODE_ENTRYPOINT`; the job does not set that. So the
in-session crons stay: `/release-runway` at 18:03 (the main session starts one subagent) and the BAW refresh at 08:02,
12:02 and 15:02.

| File (state folder) | What |
|---|---|
| `release-runway-headless.ps1` | `-Mode evening` (Opus builds; a Haiku session publishes; then save-back), `-Mode baw` (script only; a model only on a change), `-Mode publish`, `-Mode smoke` (harmless check). Probes for the Artifact tools first and stops with exit 5 when they are missing. Logs to `release-runway-headless.log`; raw results in `triage-tmp\headless\`. |
| `release-runway-headless-settings.json` | the allow and deny lists it passes as `--allowedTools` / `--disallowedTools` with `--permission-mode dontAsk` (read-only towards DevOps and git) |
| `release-runway-register-tasks.ps1` | registers the two weekday tasks (18:03; 08:00, 12:00, 15:00). Not run. `-Remove` removes them. |

Re-test after a CLI update: `pwsh -NoProfile -File release-runway-headless.ps1 -Mode smoke`, then read the last lines of
`release-runway-headless.log`. Also found on 2 Nov: a session that did not publish the live version must Read every line
of it before a changed page is accepted (about 320k characters for the runway), which is why the evening mode publishes
through a separate Haiku session; and under `dontAsk` the PowerShell rules in the settings file were still refused in
the smoke test - prove them before relying on the evening mode.
