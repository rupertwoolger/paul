$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"; $env:DEVOPS_LINK_PAT=[Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User'); Set-Location C:\Work\nc-agent; $H="$env:USERPROFILE\.claude\ncompass-backlog"; $t="$H\tick"
$lp = node -e "console.log(require('$($H -replace '\\','/')/backlog.json').lastPrInboxAt)"
devops-link inbox 1> "$t\inbox.json"; "inbox $LASTEXITCODE"
devops-link pr inbox --since $lp 1> "$t\prinbox.json"; "prinbox $LASTEXITCODE"
devops-link query --wiql "select [System.Id] from WorkItems where [System.WorkItemType] = 'Task' and [System.AssignedTo] = @Me and [System.State] = 'In Progress' and [System.Tags] not contains 'paul-questions' and [System.Tags] not contains 'merge-hold'" 1> "$t\botinprog.json"
# Bot-raised tasks waiting on the bot (Resume - ; Failed Testing raised with the bot PAT): devops-link inbox never lists a task the bot changed last (2 Dec 2026: 25264 and seven Resume tasks sat unseen for days).
devops-link query --wiql "select [System.Id] from WorkItems where [System.WorkItemType] = 'Task' and [System.AssignedTo] = @Me and [System.State] = 'Ready to Start' and [System.Tags] not contains 'paul-questions'" 1> "$t\botrts.json"
devops-link query --wiql "select [System.Id] from WorkItems where [System.TeamProject] = 'NCompass Advanced Retail' and [System.Tags] contains 'cocoder-in-progress' and [System.State] not in ('Removed')" 1> "$t\inprog.json"
devops-link query --id bed6d905-9f31-43c1-b452-0b7c4c4bd1c3 --fields "Custom.CodingVersion,Custom.EstimatedCodeReviewMins,Custom.EstimatedTestMins,Custom.EstimatedTokenLoadinThousands" 1> "$H\query-latest.json"
devops-link query --wiql "select [System.Id] from WorkItems where [System.TeamProject] = 'NCompass Advanced Retail' and [System.Tags] contains 'cocoder-questions' and [System.State] not in ('Done','Removed')" 1> "$H\questions-latest.json"
devops-link done-check --brief --since 2026-09-29 1> "$t\donecheck.json"; node "$t\donefix.js"
devops-link pending-version sweep --brief 1> "$t\pendingversion.json"; "pendingversion $LASTEXITCODE"
devops-link query --wiql "select [System.Id] from WorkItems where [System.TeamProject] = 'NCompass Advanced Retail' and [System.WorkItemType] = 'Task' and [System.Title] contains 'Merge Schema Branch' and [System.State] = 'Done' and [System.ChangedDate] >= @Today - 30" --fields "System.Parent" 1> "$t\msdone.json"
node "$t\kbgate.js"
& "$t\tidy-worktrees.ps1"
node "$t\watch.js"
node "$t\tickproj.js"
node "$H\coding-version-sweep.js" --tick
node "$H\done-sweep.js" --tick
# 9 Dec 2026: cards sharing a branch merge only when all have passed testing - hold tasks (tag merge-hold), Merge tasks kept in To Do (MERGEGATE lines).
node "$H\merge-gate.js" --tick
# 30 Nov 2026: holds are recorded against the blocking work item/PR in holds.json (node holds.js add|remove|list) - UNHELD lines
# once every blocker has cleared; cocoder-questions cards with no open question task print ANSWERED / ANSWERED-QSTATE (24173 waited 14 days).
node "$H\holds.js" tick
node "$H\answered-check.js"
node -e "const fs=require('fs'),H=process.env.USERPROFILE+'/.claude/ncompass-backlog/';const d=JSON.parse(fs.readFileSync(H+'tick/donecheck.json','utf8'));const p=JSON.parse(fs.readFileSync(H+'tick/prinbox.json','utf8'));console.log('donecheck flagged',d.flagged,JSON.stringify(d.cards));const b=JSON.parse(fs.readFileSync(H+'backlog.json','utf8'));if(p.ok&&!(p.items||[]).length)b.lastPrInboxAt=p.checkedAt;if(d.ok)b.lastDoneCheckAt=d.checkedAt;b.lastTickAt=new Date().toISOString();fs.writeFileSync(H+'backlog.json',JSON.stringify(b,null,2))"; Get-Date -Format "ddd HH:mm"
# 26 Nov 2026: Paula (Copilot Support) runs on its own; show what it did since the last tick (QUERY-PAULA lines, silent if nothing).
node "$env:USERPROFILE\.claude\ncompass-support\paula-digest.js"
# 27 Nov 2026: warn when the testers' questions lane is down while questions wait (QUERY-LANE, silent otherwise).
devops-link questions --json 1> "$t\questions.json"; node "$t\lanecheck.js"
# 9 Dec 2026: the DEV Status dashboard block is written by the "Paul status" scheduled task (paul-status.js), never by the session.
# QUERY-PAULSTATUS only when it has not written for 15+ minutes: check Get-ScheduledTaskInfo 'Paul status' and paul-status\paul-status.log.
node -e "const fs=require('fs'),f=process.env.USERPROFILE+'/.claude/ncompass-backlog/paul-status/last-write.json';let a=null;try{a=Date.parse(JSON.parse(fs.readFileSync(f,'utf8')).at)}catch(e){};const m=a?Math.round((Date.now()-a)/60000):null;if(m===null||m>=15)console.log('QUERY-PAULSTATUS dashboard status not written for '+(m===null?'ever':m+' min')+' - check the Paul status scheduled task')"
# Rupert's one-week review of the front-desk change (agreed 9 Dec 2026), from 16 Dec until paul-status\review-done.txt exists.
node -e "const fs=require('fs'),d=process.env.USERPROFILE+'/.claude/ncompass-backlog/paul-status/';if(Date.now()>=Date.parse('2026-12-16T09:00:00Z')&&!fs.existsSync(d+'review-done.txt'))console.log('QUERY-REVIEW one-week review of Paul status/front desk is due: node paul-status/latency.js <ids.json> <out.json> (ids from a WIQL of tasks AssignedTo ever @Me changed in the last 7 days; compare with 25 Nov-9 Dec: pickup p50 19, p75 146, p90 1092 min) plus busy-turn lengths from paul-status/events-*.jsonl, report to Rupert, then write paul-status/review-done.txt')"
# 23 Nov 2026: the Run Log status/queue and Cocoder Now status/now went stale for a week (16 Nov / 10 Nov) because a resumed
# session ran this script but never wrote the pages. This line starts with QUERY so the standing tick grep always shows it.
node -e "const fs=require('fs'),f=process.env.USERPROFILE+'/.claude/ncompass-backlog/tick/statuspages.json';let s={};try{s=JSON.parse(fs.readFileSync(f,'utf8'))}catch(e){};const age=s.at?Math.round((Date.now()-Date.parse(s.at))/60000):null;console.log('QUERY-STATUS write Run Log status/queue this tick (Cocoder Now is retired - the DEV Status dashboard is written by paul-status.js), then stamp: node tick/stamp-status.js | last stamped '+(s.at||'never')+(age===null?'':' ('+age+' min ago)'))"
