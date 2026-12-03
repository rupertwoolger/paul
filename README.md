# Paul and Paula tooling backup

A backup of the code and config behind Cocoder ("Paul", the unattended DevOps backlog runner) and Paula
(the Copilot Support service-job assistant), copied from `%USERPROFILE%\.claude`: `ncompass-backlog`
(scripts only), `ncompass-support`, `skills` and the project `memory` folder. Card data, service-job state
and run output (customer content), downloads, drafts, screenshots, logs, backups, databases, archives,
`node_modules` and anything holding a credential are left out; tokens and passwords live only in User-level
environment variables, which the scripts read by name.

To refresh it, run `powershell -ExecutionPolicy Bypass -File C:\Work\paul-backup\refresh-backup.ps1`. It
re-copies the four folders with the same exclusions (the live folders are only read), then warns about any
file over 5 MB and any line that looks like a secret value. Review those warnings and `git status`, then
`git add -A`, commit and `git push`. To keep a file out, add it to `$excludeFiles` in the script and to
`.gitignore`.
