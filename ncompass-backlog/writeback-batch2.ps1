$ErrorActionPreference = 'Stop'
$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
Set-Location C:\Work\nc-agent
$s = 'C:\Users\RupertWoolger\.claude\ncompass-backlog'
function DL { $o = (devops-link @args 2>&1 | Where-Object { $_ -notmatch 'Deprecation|trace-deprecation' } | Out-String); try { $o | ConvertFrom-Json } catch { Write-Output "RAW: $o"; $null } }
Add-Content "$s\usage-log.jsonl" ('{"ts":"' + (Get-Date).ToUniversalTime().ToString('o') + '","ids":[21477,21697,7370,1229,1242,20565,21791,12075],"model":"opus","kind":"triage","subagent_tokens":158895}')

$foot = '<p>Reply in a comment on this card, then assign the Queries task to Copilot Coding (or mark it Done) - that hand-over is what gets the card picked up. Remove the cocoder-questions tag to take the card away from Cocoder entirely.</p>'

$questions = @(
  [pscustomobject]@{ Id = 21477; Tier = 'opus'; R = 20; T = 45; K = 70; Html = @'
<p><b>Cocoder triage - questions before building.</b> The setting <i>Sales Enquiry Default To Advanced Mode For Items View</i> only switches the Items grid into advanced mode (extra columns and stock levels). It has never chosen which tab Sales Enquiry opens on, so this card asks for new behaviour, not a fix.</p>
<ol>
<li>Do you want Sales Enquiry to be able to open on the Items tab? Proposed: yes, through a <b>new</b> Yes/No setting, <i>Sales Enquiry Opens On Items Tab</i> (default No), leaving the existing setting as it is.</li>
<li>Or should Yes on the existing advanced-mode setting also open the Items tab? Proposed: no. Sites using the advanced columns today would see a change they did not ask for.</li>
<li>Or should the window remember the last tab used, per operator? Proposed: no; the setting only.</li>
</ol>
'@ },
  [pscustomobject]@{ Id = 7370; Tier = 'fable'; R = 120; T = 180; K = 250; Html = @'
<p><b>Cocoder triage - questions before building.</b> The Xero export already fetches the chart of accounts, but it never sends an Accounts Receivable or Accounts Payable account code today. So the "special nominals" this card mentions are not defined anywhere in NCompass.</p>
<ol>
<li>Which Xero accounts are the special AR/AP nominals, and what does NCompass post to them? Proposed: identify them by Xero's system account type (Debtors/Creditors), not by code, so no new settings are needed.</li>
<li>If settings are wanted, should they be two free-text account codes defaulting to Xero's standard 610 and 800? Proposed: yes, two text settings in the Accounts group.</li>
<li>Which mapped nominals should be validated? Proposed: every account code the pending export batch would send (department/category sale and purchase nominals, payment method bank accounts, VAT mappings) plus the purchase-prepayments nominal setting, each checked against Xero for existence and Active status.</li>
<li>When a check fails, should the whole export stop, or only the affected documents be skipped? Proposed: stop before anything is sent, and list each missing or archived code with where it is mapped in NCompass.</li>
</ol>
'@ },
  [pscustomobject]@{ Id = 1229; Tier = 'opus'; R = 15; T = 45; K = 50; Html = @'
<p><b>Cocoder triage - questions before building.</b> Z Report Re-prints already re-runs the grid on every filter change (code from 2016-2020). The grid and <i>Show Summary</i> therefore always use the same Workstation, Group and Date filters, so "disable Show Summary until Search is pressed" would never trigger.</p>
<ol>
<li>What discrepancy did Service Job 207266 actually report: which totals differed, and on which site? Proposed: close as no change needed unless a repro can be supplied.</li>
<li>The grid lists X and Z runs according to the Show X/Z ticks, while Show Summary always totals every matching Z run. Should the summary follow those ticks too? Proposed: no change, because for Z runs the two are already the same set.</li>
</ol>
'@ }
)
foreach ($v in $questions) {
  ($v.Html + $foot) | Set-Content -Encoding utf8 "$s\q-$($v.Id).html"
  $e = DL estimate $v.Id --review-mins $v.R --test-mins $v.T --token-load $v.K --overwrite
  $c = DL comment $v.Id --file "$s\q-$($v.Id).html"
  '<p>Cocoder has posted questions as a <b>comment on this card</b> (2026-10-06). Please reply there, then assign this task to <b>Copilot Coding</b> (or mark it Done).</p>' | Set-Content -Encoding utf8 "$s\qt-$($v.Id).html"
  $t = DL task queries $v.Id --state "To Do" --description-file "$s\qt-$($v.Id).html"
  if ($t.id) { $x = DL task queries $v.Id --state "Ready to Start" }
  $g = DL tag $v.Id --add cocoder-questions
  "$($v.Id) questions: comment=$($c.ok) task=$($t.id) $($t.assignedTo) tags=$($g.tags -join ';')"
  "# $($v.Id)`n- Triaged 2026-10-06: cocoder-questions (tier when answered: $($v.Tier)). Estimates $($v.R)/$($v.T)/$($v.K). Queries task $($t.id)." | Set-Content -Encoding utf8 "$s\items\$($v.Id).md"
}

$ready = @(
  [pscustomobject]@{ Id = 21697; Tier = 'opus';  R = 15; T = 45;  K = 60;  Slug = 'feature/21697-sales-history-closed-task-error'; Why = 'frmProductSalesPerformance.vb:440-631 LoadSalesHistoryByPeriod DoWithInvoke without SuppressError:=True (:339/:870 already True); Joe b3415a51e2 fixed the monthly view.' },
  [pscustomobject]@{ Id = 1242;  Tier = 'fable'; R = 20; T = 90;  K = 80;  Slug = 'feature/1242-xero-export-special-char-invoice-number'; Why = 'NCALink_Xero.vb:1423 unescaped InvoiceNumbers= (# cuts URL); :1619 same + deserialises responseString not getResponseString; :1362-1390 retry loop; :1488 attachment FileName.' },
  [pscustomobject]@{ Id = 20565; Tier = 'fable'; R = 60; T = 120; K = 180; Slug = 'feature/20565-fieldcallprint-duplicate-rows'; Why = 'SchemaChanges.vb Case 5544 CTE assrj joins per repair job on same SpecificItem (:32488/:32536); new view step needed; prefer WHERE EXISTS over the card extra join.' },
  [pscustomobject]@{ Id = 21791; Tier = 'fable'; R = 90; T = 180; K = 250; Slug = 'feature/21791-collection-only-delivery-options'; Why = 'Hypothesis: negative refund line fails ItemQuantity/TotalSaleValue rules (FieldCalls.vb:4466-4486, :4584-4596); confirm with IncludeShippingOptionRejectionsInResponse (:4361). Low confidence.' }
)
foreach ($v in $ready) {
  $e = DL estimate $v.Id --review-mins $v.R --test-mins $v.T --token-load $v.K --overwrite
  $g = DL tag $v.Id --add "cocoder-ready-$($v.Tier)"
  "$($v.Id) ready: tags=$($g.tags -join ';')"
  "# $($v.Id)`n- Triaged 2026-10-06: cocoder-ready-$($v.Tier). Estimates $($v.R)/$($v.T)/$($v.K). Slug $($v.Slug).`n- Recon: $($v.Why)" | Set-Content -Encoding utf8 "$s\items\$($v.Id).md"
}

$e = DL estimate 12075 --review-mins 0 --test-mins 15 --token-load 20 --overwrite
@'
<p><b>Cocoder triage: this looks already done.</b> Additional Reports now open in the NCompass Anywhere report page. That page has a <b>Reload data</b> button: the refresh icon in the toolbar, and also in the menu. It re-runs the query in place without reopening the window, so column sizing is kept. It came in with commit e0a8af34f4 (25/11/2024) and is on releases/1118 onwards, which matches Neil's comment of 03/09. If that is what was wanted, this card can be closed. If the request was for the older desktop report window, please say so here.</p>
'@ | Set-Content -Encoding utf8 "$s\c12075.html"
$c = DL comment 12075 --file "$s\c12075.html"; $g = DL tag 12075 --add cocoder-review
"12075 already-done: comment=$($c.ok) tags=$($g.tags -join ';')"
"# 12075`n- Triaged 2026-10-06: already fixed (WebUI report-settings Reload data, e0a8af34f4 2024-11-25). Commented; tagged cocoder-review; no PR/tasks." | Set-Content -Encoding utf8 "$s\items\12075.md"

node -e "const fs=require('fs');const p='C:/Users/RupertWoolger/.claude/ncompass-backlog/backlog.json';const b=JSON.parse(fs.readFileSync(p,'utf8'));const now=new Date().toISOString();const set=(id,o)=>{b.items[id]=Object.assign(b.items[id]||{},o,{triagedAt:now});b.lastSeenChangedDate[id]=now};for(const id of [21477,7370,1229])set(id,{status:'awaiting-answers',category:'cocoder-questions'});set(21697,{status:'ready',category:'cocoder-ready-opus',tier:'opus'});for(const id of [1242,20565,21791])set(id,{status:'ready',category:'cocoder-ready-fable',tier:'fable'});set(12075,{status:'already-fixed',category:'cocoder-review',commit:'e0a8af34f4'});b.alreadyFixedSkips=(Array.isArray(b.alreadyFixedSkips)?b.alreadyFixedSkips:[]).concat([{id:12075,commit:'e0a8af34f4',at:now}]);fs.writeFileSync(p,JSON.stringify(b,null,2));console.log('backlog ok')"
