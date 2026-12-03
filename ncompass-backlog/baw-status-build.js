#!/usr/bin/env node
// BAW Development Status - page builder.
//   node baw-status-build.js [--cards baw-cards.json] [--tasks baw-tasks.json]
//                            [--summaries baw-status-summaries.json] [--out baw-status.html]
// Reads the gather output + the hand-written summaries, derives each card's customer-facing stage
// from its child tasks, and writes the page. Exit 0 = every card has a summary; exit 2 = page built
// but some cards have none (their ids are printed as MISSING SUMMARY - write them, then rebuild).
const fs = require('fs');
const path = require('path');
// the "Next Release After Tested OK" placeholder (a card coded against the schema branch, release chosen when its
// Merge task is completed) comes from backlog.json via the shared config; the page never shows the raw value
const RR = require(fs.existsSync(path.join(__dirname, 'release-runway-config.js')) ? path.join(__dirname, 'release-runway-config.js') : path.join(require('os').homedir(), '.claude', 'ncompass-backlog', 'release-runway-config.js'));

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => {
  if (v.startsWith('--')) a.push([v.slice(2), arr[i + 1]]);
  return a;
}, []));
const here = __dirname;
const P = (k, d) => path.resolve(args[k] || path.join(here, d));
const cardsFile = P('cards', 'baw-cards.json');
const tasksFile = P('tasks', 'baw-tasks.json');
const sumFile = P('summaries', 'baw-status-summaries.json');
const outFile = P('out', 'baw-status.html');

const stripWarn = s => s.replace(/^﻿/, '').split('\n').filter(l => !/DeprecationWarning|trace-deprecation/.test(l)).join('\n');
const load = f => JSON.parse(stripWarn(fs.readFileSync(f, 'utf8')));
const cards = load(cardsFile).items.filter(i => i.workItemType !== 'Task');
const tasks = load(tasksFile).items;
const summaries = load(sumFile);
const titles = summaries._titles || {};

// ---- task kinds -------------------------------------------------------------------------------
// "merge" (since 5 Oct 2026, test-then-merge): the developer's "Merge after Testing Completed
// Successfully - <card>" task, or the hand-typed "Merge After Testing" on four older cards, plus the
// older hand-typed spellings of the same step ("Merge and build", "Merge pull request and build once
// tested"). It is the only task that closes when the pull request is merged. "Merge Schema Branch" is a
// different, older kind - a schema-branch hand-off to the developer - and stays coding.
const MERGE_RE = /^M[ae]rge (after testing|and (build|compile)|(open )?pull request)/i;
function kind(title) {
  const x = title.replace(/^\d+[:\s-]*/, '');
  if (/^(Code Review|Review Changes|Review suggested)/i.test(x)) return 'review';
  if (MERGE_RE.test(x)) return 'merge';
  if (/^(Coding|Recoding|Compile|Merge Schema|New Salesperson roles)/i.test(x)) return 'coding';
  if (/^Test\b/i.test(x)) return 'test';
  if (/^(Update release notes|Documentation|Update KB|Internal Release Notes|Update Procedure|Docs Review)/i.test(x)) return 'docs';
  if (/^(Queries|Spec Review|Plan Review|.*Suggestion for implementation)/i.test(x)) return 'spec';
  return 'other';
}
const CLOSED = new Set(['Done', 'Removed']);

// ---- stage ------------------------------------------------------------------------------------
// Customer statuses (Rupert, 27 Oct 2026): Not started / In review / Coding / Testing / Finalising / Docs / Done,
// plus On hold. Keys stay internal; labels are in STAGES.
// done  : "Done"        - the card is Done
// docs  : "Docs"        - coded, tested and merged; only documentation / release-note tasks remain
// merge : "Finalising"  - tested, and the developer's Merge task is still open
// test  : "Testing"     - a Test task is open and no coding / review task is
// dev   : "Coding"      - a Coding or Code Review task is open (or a childless card is In Progress)
// spec  : "In review"   - only queries / spec-review tasks open and nothing coded yet, or the card sits in Queries
// new   : "Not started" - New, Queued for Sprint or Approved, nothing started
// hold  : "On hold"     - Coding Version says DO NOT START
function stage(card, kids) {
  const ver = String(card.fields['Custom.CodingVersion'] || '');
  if (/DO NOT START/i.test(ver)) return 'hold';
  if (/^(Done|Released|Closed)$/i.test(card.state)) return 'done';
  const open = kids.filter(k => !CLOSED.has(k.state));
  const openKinds = open.map(k => kind(k.title));
  const everCoded = kids.some(k => ['coding', 'review', 'test'].includes(kind(k.title)) && k.state === 'Done');
  if (kids.length === 0) {
    if (/Queries/i.test(card.state)) return 'spec';
    if (/In Progress/i.test(card.state)) return 'dev';
    return 'new';   // New, Queued for Sprint, Approved: not started
  }
  if (openKinds.includes('coding') || openKinds.includes('review')) return 'dev';
  if (openKinds.includes('test')) return 'test';
  // an open Merge task alone is not Complete: the pull request is still active (5 Oct 2026)
  if (openKinds.includes('merge')) return 'merge';
  if (openKinds.includes('spec') && !everCoded) return 'spec';
  if (!everCoded && openKinds.every(k => k === 'docs' || k === 'other')) {
    // nothing was ever coded and nothing codeable is open: treat as not started
    if (/Queries/i.test(card.state)) return 'spec';
    return /In Progress/i.test(card.state) ? 'dev' : 'new';
  }
  // coded, tested and merged; only documentation / release notes left ("Docs", 27 Oct 2026)
  if (openKinds.every(k => k === 'docs')) return 'docs';
  if (openKinds.every(k => k === 'docs' || k === 'other' || k === 'spec')) return 'docs';
  return 'dev';
}

// ---- grouping ---------------------------------------------------------------------------------
// numbered releases, then Sync Tool releases, then "Next release" (the placeholder: tested work that is
// scheduled into a release when it is merged), then Unscheduled, then On hold
const NEXT = 'Next release';
function group(card) {
  const ver = String(card.fields['Custom.CodingVersion'] || '').trim();
  if (!ver) return 'Unscheduled';
  if (RR.isPlaceholder(ver)) return NEXT;
  if (/DO NOT START/i.test(ver)) return 'On hold';
  if (/^51\./.test(ver)) return 'Sync Tool ' + ver;
  return ver;
}
function groupSort(a, b) {
  const rank = g => /^\d/.test(g) ? 0 : /^Sync Tool/.test(g) ? 1 : g === NEXT ? 2 : g === 'Unscheduled' ? 3 : 4;
  if (rank(a) !== rank(b)) return rank(a) - rank(b);
  return a.localeCompare(b, undefined, { numeric: true });
}
const GROUP_NOTE = { [NEXT]: 'Not yet assigned to a release; the release is chosen once it has passed testing', 'Unscheduled': 'Not yet assigned to a release', 'On hold': 'Parked by agreement' };

function cleanTitle(card) {
  if (titles[card.id]) return titles[card.id];
  return card.title
    .replace(/^BAW\s*NCM\s*-\s*/i, 'NCM - ')
    .replace(/^(GLM\s*\/\s*)?BAW\s*-\s*/i, '')
    .replace(/\s*DO NOT START.*$/i, '')
    .trim();
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const missing = [];
const items = cards.map(c => {
  const kids = tasks.filter(t => t.fields['System.Parent'] === c.id);
  // Customer Summary on the card wins (27 Oct 2026); the old hand-written file is the fallback
  const s = String(c.fields['Custom.CustomerSummary'] || '').trim() || summaries[String(c.id)];
  if (!s) missing.push(`${c.id} ${c.title}`);
  return {
    id: c.id,
    type: c.workItemType === 'Bug' ? 'Issue' : 'Change',
    group: group(c),
    stage: stage(c, kids),
    title: cleanTitle(c),
    summary: s || 'Summary to follow.'
  };
});

const groups = [...new Set(items.map(i => i.group))].sort(groupSort);
const asAt = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const asAtTime = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

const html = `<title>BAW Development Status</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap">
<style>
:root{
  --bg:#f6f7f9;--surface:#ffffff;--ink:#1c2230;--muted:#5d6675;--line:#dde1e8;--line-soft:#eceef2;
  --accent:#1f4e8c;--accent-ink:#ffffff;--row-alt:#fafbfc;
  --s-done:#1f7a4d;--s-done-bg:#e3f3ea;
  --s-merge:#0f6f6b;--s-merge-bg:#dcf1ef;
  --s-test:#8a5a00;--s-test-bg:#fdf1d6;
  --s-dev:#1f4e8c;--s-dev-bg:#e3ebf7;
  --s-spec:#6b3fa0;--s-spec-bg:#eee6f7;
  --s-wait:#4a5260;--s-wait-bg:#e9ebef;
  --s-hold:#7a2e2e;--s-hold-bg:#f7e4e4;
}
@media (prefers-color-scheme: dark){
  :root:not([data-theme="light"]){
    color-scheme:dark;
    --bg:#141821;--surface:#1c2130;--ink:#e7eaf0;--muted:#9aa3b2;--line:#2d3444;--line-soft:#252b39;
    --accent:#7fa8e0;--accent-ink:#0f1522;--row-alt:#1a1f2d;
    --s-done:#7fd4a6;--s-done-bg:#17352a;
    --s-merge:#7ad6cf;--s-merge-bg:#143634;
    --s-test:#f0c56a;--s-test-bg:#3b2f14;
    --s-dev:#8fb6ef;--s-dev-bg:#1b2b45;
    --s-spec:#c9aef0;--s-spec-bg:#2f2443;
    --s-wait:#b3bac6;--s-wait-bg:#2a3040;
    --s-hold:#f0a0a0;--s-hold-bg:#3f2222;
  }
}
:root[data-theme="dark"]{
  color-scheme:dark;
  --bg:#141821;--surface:#1c2130;--ink:#e7eaf0;--muted:#9aa3b2;--line:#2d3444;--line-soft:#252b39;
  --accent:#7fa8e0;--accent-ink:#0f1522;--row-alt:#1a1f2d;
  --s-done:#7fd4a6;--s-done-bg:#17352a;
  --s-merge:#7ad6cf;--s-merge-bg:#143634;
  --s-test:#f0c56a;--s-test-bg:#3b2f14;
  --s-dev:#8fb6ef;--s-dev-bg:#1b2b45;
  --s-spec:#c9aef0;--s-spec-bg:#2f2443;
  --s-wait:#b3bac6;--s-wait-bg:#2a3040;
  --s-hold:#f0a0a0;--s-hold-bg:#3f2222;
}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 "IBM Plex Sans",system-ui,Segoe UI,sans-serif}
.wrap{max-width:1180px;margin:0 auto;padding:32px 16px 64px}
header h1{font-size:clamp(24px,3.2vw,32px);font-weight:600;margin:0 0 6px;letter-spacing:-.01em;text-wrap:balance}
header p{margin:0;color:var(--muted);max-width:68ch}
.meta{color:var(--muted);font-size:13px;margin-top:10px}
.mono{font-family:"IBM Plex Mono",ui-monospace,Consolas,monospace;font-variant-numeric:tabular-nums}
.summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:28px 0 8px}
.tile{background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:12px 14px;text-align:left;cursor:pointer;font:inherit;color:inherit;display:flex;flex-direction:column;gap:2px}
.tile:hover{border-color:var(--accent)}
.tile.active{outline:2px solid var(--accent);outline-offset:-1px}
.tile .n{font-size:26px;font-weight:600;line-height:1.1;font-variant-numeric:tabular-nums}
.tile .l{font-size:13px;color:var(--muted);display:flex;align-items:center;gap:6px}
.dot{width:9px;height:9px;border-radius:50%;display:inline-block;flex:none}
.hint{font-size:13px;color:var(--muted);margin:0 0 20px}
section{margin-top:30px}
section h2{font-size:17px;font-weight:600;margin:0 0 4px;display:flex;align-items:baseline;gap:10px}
section h2 small{font-weight:400;color:var(--muted);font-size:13px}
.tablewrap{overflow-x:auto;border:1px solid var(--line);border-radius:6px;background:var(--surface)}
table{border-collapse:collapse;width:100%;min-width:720px}
th{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);text-align:left;padding:10px 12px;border-bottom:1px solid var(--line);font-weight:500;white-space:nowrap}
td{padding:10px 12px;border-bottom:1px solid var(--line-soft);vertical-align:top}
tbody tr:nth-child(even) td{background:var(--row-alt)}
tbody tr:last-child td{border-bottom:0}
td.ref{white-space:nowrap;font-size:13px}
td.ref a{color:var(--accent);text-decoration:none;border-bottom:1px solid transparent}
td.ref a:hover{border-bottom-color:var(--accent)}
td.title{font-weight:500;min-width:220px}
td.sum{min-width:300px;max-width:60ch}
td.type{white-space:nowrap;color:var(--muted);font-size:13px}
.badge{display:inline-flex;align-items:center;gap:6px;padding:3px 9px 3px 7px;border-radius:999px;font-size:12.5px;font-weight:500;white-space:nowrap;background:var(--sb);color:var(--sc)}
.badge .dot{background:currentColor}
tr.hide{display:none}
section.empty{display:none}
.legend{margin-top:36px;padding-top:18px;border-top:1px solid var(--line);color:var(--muted);font-size:13px}
.legend dl{display:grid;grid-template-columns:max-content 1fr;gap:6px 14px;margin:10px 0 0}
.legend dt{white-space:nowrap}
.legend dd{margin:0}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
@media (max-width:600px){.tile .n{font-size:22px}}
</style>

<div class="wrap">
<header>
  <h1>BAW Development Status</h1>
  <p>Requested changes and reported issues currently with the NCompass development team, grouped by the release they are planned for. The status shows how far each item has progressed through specification, development and testing.</p>
  <div class="meta">Status as at ${asAt}, ${asAtTime} &middot; <span id="total"></span> items &middot; refreshed each weekday morning, midday and mid-afternoon</div>
</header>

<div class="summary" id="summary"></div>
<p class="hint">Select a status to show only those items. Select it again to clear the filter.</p>

<div id="groups"></div>

<div class="legend">
  <strong>How to read the status</strong>
  <dl>
    <dt>Not started</dt><dd>Logged and waiting to be scheduled; work has not begun.</dd>
    <dt>In review</dt><dd>Requirements are being confirmed or a design is being agreed before development starts.</dd>
    <dt>Coding</dt><dd>The change is being written or its code is being reviewed.</dd>
    <dt>Testing</dt><dd>Development is finished and our team is testing the change.</dd>
    <dt>Finalising</dt><dd>Testing has passed. The change is being added to the release build.</dd>
    <dt>Docs</dt><dd>The change is built, tested and in the release. Only the written documentation and release notes remain.</dd>
    <dt>Done</dt><dd>Finished and closed.</dd>
    <dt>On hold</dt><dd>Parked by agreement; not currently being progressed.</dd>
  </dl>
</div>
</div>

<script>
const STAGES = {
  new:{label:"Not started",c:"var(--s-wait)",bg:"var(--s-wait-bg)"},
  spec:{label:"In review",c:"var(--s-spec)",bg:"var(--s-spec-bg)"},
  dev:{label:"Coding",c:"var(--s-dev)",bg:"var(--s-dev-bg)"},
  test:{label:"Testing",c:"var(--s-test)",bg:"var(--s-test-bg)"},
  merge:{label:"Finalising",c:"var(--s-merge)",bg:"var(--s-merge-bg)"},
  docs:{label:"Docs",c:"var(--s-done)",bg:"var(--s-done-bg)"},
  done:{label:"Done",c:"var(--s-done)",bg:"var(--s-done-bg)"},
  hold:{label:"On hold",c:"var(--s-hold)",bg:"var(--s-hold-bg)"}
};
const ITEMS = ${JSON.stringify(items.map(i => [i.id, i.type, i.group, i.stage, i.title, i.summary]))};
const ORDER = ${JSON.stringify(groups)};
const GROUP_NOTE = ${JSON.stringify(GROUP_NOTE)};
const WI = "https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_workitems/edit/";
let filter = null;
function badge(stage){const s=STAGES[stage];return '<span class="badge" style="--sb:'+s.bg+';--sc:'+s.c+'"><span class="dot"></span>'+s.label+'</span>';}
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
function render(){
  const groups=document.getElementById("groups");groups.innerHTML="";
  ORDER.forEach(v=>{
    const rows=ITEMS.filter(i=>i[2]===v); if(!rows.length) return;
    const vis=rows.filter(i=>!filter||i[3]===filter);
    const sec=document.createElement("section"); if(!vis.length) sec.className="empty";
    const label=/^\\d/.test(v)?"Release "+v:v;   // "Next release", "Unscheduled" and "On hold" are printed as they are
    const note=GROUP_NOTE[v]?GROUP_NOTE[v]+" &middot; ":"";
    sec.innerHTML='<h2>'+label+'<small>'+note+vis.length+' item'+(vis.length===1?"":"s")+'</small></h2>'+
      '<div class="tablewrap"><table><thead><tr><th>Ref</th><th>Type</th><th>Title</th><th>Summary</th><th>Status</th></tr></thead><tbody>'+
      rows.map(i=>'<tr class="'+((!filter||i[3]===filter)?"":"hide")+'"><td class="ref mono"><a href="'+WI+i[0]+'" target="_blank" rel="noopener">'+i[0]+'</a></td><td class="type">'+i[1]+'</td><td class="title">'+esc(i[4])+'</td><td class="sum">'+esc(i[5])+'</td><td>'+badge(i[3])+'</td></tr>').join("")+
      '</tbody></table></div>';
    groups.appendChild(sec);
  });
}
function renderSummary(){
  const sum=document.getElementById("summary");
  sum.innerHTML=Object.keys(STAGES).map(k=>{
    const n=ITEMS.filter(i=>i[3]===k).length, s=STAGES[k];
    return '<button class="tile'+(filter===k?" active":"")+'" data-stage="'+k+'" aria-pressed="'+(filter===k)+'"><span class="n" style="color:'+s.c+'">'+n+'</span><span class="l"><span class="dot" style="background:'+s.c+'"></span>'+s.label+'</span></button>';
  }).join("");
  sum.querySelectorAll(".tile").forEach(b=>b.addEventListener("click",()=>{filter=filter===b.dataset.stage?null:b.dataset.stage;renderSummary();render();}));
}
document.getElementById("total").textContent=ITEMS.length;
renderSummary(); render();
</script>
`;

fs.writeFileSync(outFile, html, 'utf8');
const counts = items.reduce((a, i) => (a[i.stage] = (a[i.stage] || 0) + 1, a), {});
console.log(`built ${outFile}: ${items.length} items`, JSON.stringify(counts));
if (missing.length) {
  console.log('MISSING SUMMARY (write these into baw-status-summaries.json, then rebuild):');
  missing.forEach(m => console.log('  ' + m));
  process.exit(2);
}
