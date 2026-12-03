const fs = require("fs"), path = require("path");
const DIR = "C:/Users/RupertWoolger/.claude/ncompass-backlog/survey";
const rd = (f) => { try { return JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")); } catch { return null; } };

let recs = [];
for (const f of fs.readdirSync(DIR).filter((f) => /^batch-\d+-records\.json$/.test(f))) recs.push(...rd(f));
// Batch 1 (26 Aug) was surveyed before this run and its cards left the query once estimates
// landed, so they are not in the 14 batch files. Carry them so the page never loses them.
// Deliberately named outside the batch-N pattern so the write-back does not re-stamp them.
const prior = rd("prior-batch1-records.json") || [];
const known = new Set(recs.map((r) => r.id));
for (const p of prior) if (!known.has(p.id)) recs.push(p);
const rc = rd("recheck-records.json") || [];
const byRc = new Map(rc.map((r) => [r.id, r]));
for (const r of recs) {
  const o = byRc.get(r.id);
  if (o && o.disposition) r.disposition = o.disposition;
  if (o && o.deliverableCount !== undefined && r.deliverableCount === undefined) r.deliverableCount = o.deliverableCount;
}
const clusters = rd("clusters-computed.json") || { related: [], dupCandidates: [], oversizedReportedNotLinked: [] };
// Batch count and the stale claim are DERIVED, not written in. Both were hardcoded ("all 14
// batches", "no card was judged stale") and were true of 737 cards; a later run that found a
// stale card would have left the page asserting the opposite of its own table.
const BATCH_N = fs.readdirSync(DIR).filter((f) => /^batch-\d+-records\.json$/.test(f)).length;
const STALE_N = recs.filter((r) => r.disposition === "stale").length;
const STALE_CLAIM = STALE_N === 0
  ? "<strong>No card was judged stale.</strong> Age alone never met the rubric's second condition, across all " + BATCH_N + " batches."
  : "<strong>" + STALE_N + " card" + (STALE_N === 1 ? " was" : "s were") + " judged stale</strong> across " + BATCH_N + " batches &mdash; each on evidence in the card text, never on age.";
let recon = [];
for (const g of ["A", "B", "C"]) { const x = rd("recon-" + g + "-records.json"); if (x) recon.push(...x); }
{ const x = rd("recon-run3-records.json"); if (x) recon.push(...x); }
{ const x = rd("recon-closeout-records.json"); if (x) recon.push(...x); }
// Batch 1 ran its own recon on 14082 and found the same pattern this run found five more times.
recon.push({ id: 14082, verdict: "built-not-merged",
  evidence: "feature/14082-FinanceHouseRefunds on origin, last commit 15 Jul 2026, merged to 1116 but in no release branch",
  whereFound: "batch 1, 26 Aug 2026", confidence: "high",
  recommendation: "Revive or re-plan; card's past-tense release notes are misleading" });
const reconBy = new Map(recon.map((r) => [r.id, r]));

// The lead's saved queries group cards by what they must DO, so the chips do too.
const FAM = { "quick-win": "build", standard: "build", project: "decide", "needs-spec": "decide",
  "duplicate-suspect": "decide", "possibly-done": "close", "not-for-cocoder": "close", stale: "close" };
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const U = "https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_workitems/edit/";
const link = (id) => '<a href="' + U + id + '" target="_blank" rel="noopener">' + id + "</a>";
const sum = (a, k) => a.reduce((n, r) => n + (r[k] || 0), 0);
const T = { rev: sum(recs, "reviewMins"), test: sum(recs, "testMins"), tok: sum(recs, "tokenLoad") };
const counts = {};
for (const r of recs) counts[r.disposition] = (counts[r.disposition] || 0) + 1;

const next30 = recs.filter((r) => FAM[r.disposition] === "build" && r.confidence === "high")
  .sort((a, b) => (a.reviewMins + a.testMins) - (b.reviewMins + b.testMins)).slice(0, 30);
const n30 = [sum(next30, "reviewMins"), sum(next30, "testMins"), sum(next30, "tokenLoad")];
const dupPairs = [...new Map((clusters.dupCandidates || []).map((d) => [[d.a, d.b].sort().join("-"), d])).values()];
const rows = recs.slice().sort((a, b) => (a.reviewMins + a.testMins) - (b.reviewMins + b.testMins));

const chip = (d) => '<span class="chip ' + FAM[d] + '">' + esc(d) + "</span>";
const hrs = (m) => (m >= 60 ? (m / 60).toFixed(m >= 600 ? 0 : 1) + "h" : m + "m");

const tableRows = rows.map((r) => {
  const rec = reconBy.get(r.id);
  const v = rec ? '<span class="verdict v-' + esc(rec.verdict) + '">' + esc(rec.verdict) + "</span>" : "";
  return '<tr data-rev="' + r.reviewMins + '" data-test="' + r.testMins + '" data-tok="' + r.tokenLoad + '">' +
    '<td class="id">' + link(r.id) + "</td>" +
    '<td class="sum">' + esc(r.summary) + v + "</td>" +
    "<td>" + chip(r.disposition) + "</td>" +
    '<td class="n">' + r.reviewMins + '</td><td class="n cum" data-c="rev"></td>' +
    '<td class="n">' + r.testMins + '</td><td class="n cum" data-c="test"></td>' +
    '<td class="n">' + r.tokenLoad + '</td><td class="n cum" data-c="tok"></td>' +
    '<td class="c">' + (r.confidence === "low" ? '<span class="lo">low</span>' : "") + "</td></tr>";
}).join("\n");

const clusterRows = (clusters.related || []).filter((c) => c.ids.length >= 3).slice(0, 14).map((c) => {
  const m = c.ids.map((i) => recs.find((r) => r.id === i)).filter(Boolean);
  const sep = sum(m, "reviewMins") + sum(m, "testMins");
  const tog = Math.round(sep * 0.62);
  return "<tr><td class=\"sf\">" + esc(c.surface) + "</td><td>" + c.ids.map(link).join(" ") +
    '</td><td class="n">' + m.length + '</td><td class="n">' + hrs(sep) + '</td><td class="n save">' + hrs(tog) + "</td></tr>";
}).join("\n");

const reconRows = recon.length
  ? recon.map((r) => '<tr><td class="id">' + link(r.id) + '</td><td><span class="verdict v-' + esc(r.verdict) + '">' +
      esc(r.verdict) + "</span></td><td>" + esc(r.evidence) + "</td><td>" + esc(r.recommendation) + "</td></tr>").join("\n")
  : '<tr><td colspan="4" class="muted">Recon still running.</td></tr>';

const next30Rows = next30.map((r) => '<tr><td class="id">' + link(r.id) + '</td><td class="sum">' + esc(r.summary) +
  "</td><td>" + chip(r.disposition) + '</td><td class="n">' + r.reviewMins + '</td><td class="n">' + r.testMins +
  '</td><td class="n">' + r.tokenLoad + "</td></tr>").join("\n");

const dupLine = dupPairs.length
  ? '<p class="sub" style="margin-top:12px"><strong>Duplicate candidates</strong> (shared surface AND shared symptom): ' +
    dupPairs.map((d) => link(d.a) + "&nbsp;&harr;&nbsp;" + link(d.b)).join(" &middot; ") +
    ". Agents reading the cards additionally flagged " + link(16126) + "&nbsp;&harr;&nbsp;" + link(16414) +
    " (adjudicated related-distinct: 16414 is a five-item performance umbrella, 16126 one member with its own repro), " + link(13637) + "&nbsp;&harr;&nbsp;" + link(6177) + ", and " +
    link(1556) + "&nbsp;&harr;&nbsp;" + link(1373) + ".</p>"
  : "";
const overLine = (clusters.oversizedReportedNotLinked || []).map((o) =>
  '<p class="sub muted" style="margin-top:8px">Oversized cluster reported, not linked (cap is 6): <strong>' +
  esc(o.surface) + "</strong> &mdash; " + o.n + " cards.</p>").join("");

const CSS = `
:root{
 --bg:#F7F8FA; --panel:#FFFFFF; --line:#DFE3EA; --ink:#12151A; --dim:#5A6472; --faint:#8A93A1;
 --accent:#1B6B5A; --build:#2E6B45; --build-bg:#E6F1EA; --decide:#8A5A12; --decide-bg:#FBF0DE;
 --close:#4A5768; --close-bg:#E9EDF2; --alarm:#A32E2E; --alarm-bg:#FBE9E9;
}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){
 --bg:#12151A; --panel:#181C23; --line:#2A303A; --ink:#E8EBF0; --dim:#9AA4B2; --faint:#6E7887;
 --accent:#5FBFA8; --build:#7FC79B; --build-bg:#16291F; --decide:#DCA84A; --decide-bg:#2C2416;
 --close:#9FB0C4; --close-bg:#1D232C; --alarm:#E88A8A; --alarm-bg:#2C1818;
}}
:root[data-theme="dark"]{
 --bg:#12151A; --panel:#181C23; --line:#2A303A; --ink:#E8EBF0; --dim:#9AA4B2; --faint:#6E7887;
 --accent:#5FBFA8; --build:#7FC79B; --build-bg:#16291F; --decide:#DCA84A; --decide-bg:#2C2416;
 --close:#9FB0C4; --close-bg:#1D232C; --alarm:#E88A8A; --alarm-bg:#2C1818;
}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:400 15px/1.55 "IBM Plex Sans",system-ui,sans-serif}
.wrap{max-width:1180px;margin:0 auto;padding:40px 24px 80px;display:flex;flex-direction:column;gap:34px}
h1{font:700 30px/1.15 Archivo,system-ui,sans-serif;margin:0;text-wrap:balance;letter-spacing:-.015em}
h2{font:600 17px/1.2 Archivo,system-ui,sans-serif;margin:0 0 10px;letter-spacing:.01em}
.eyebrow{font:500 11px/1 "IBM Plex Mono",monospace;letter-spacing:.16em;text-transform:uppercase;color:var(--accent);margin:0}
.sub{color:var(--dim);margin:6px 0 0;max-width:66ch}
.band{display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:10px;overflow:hidden}
.stat{background:var(--panel);padding:16px 18px;display:flex;flex-direction:column;gap:3px}
.act{width:100%;border-collapse:collapse}
.act th{text-align:left;font:600 11px/1.4 "IBM Plex Sans",system-ui,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:var(--faint);padding:0 12px 8px;border-bottom:1px solid var(--line)}
.act td{padding:13px 12px;border-bottom:1px solid var(--line);vertical-align:top;font-size:14px}
.act tr:last-child td{border-bottom:0}
.act .what{font-weight:600;color:var(--ink)}
.act .why{color:var(--dim);font-size:13px}
.pri{display:inline-block;font:600 10px/1 "IBM Plex Sans",system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;padding:5px 8px;border-radius:5px;white-space:nowrap}
.p-now{background:var(--alarm-bg);color:var(--alarm)}
.p-decide{background:var(--decide-bg);color:var(--decide)}
.p-close{background:var(--close-bg);color:var(--close)}
.p-process{background:var(--build-bg);color:var(--build)}
.act .ids{font-family:"IBM Plex Mono",ui-monospace,monospace;font-size:12.5px;line-height:1.9}
.stat b{font:500 26px/1 "IBM Plex Mono",monospace;font-variant-numeric:tabular-nums}
.stat span{font-size:11px;color:var(--faint);letter-spacing:.05em}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:20px}
.alarm{border-left:3px solid var(--alarm);background:var(--alarm-bg)}
.alarm h2{color:var(--alarm)}
.alarm ul{margin:0;padding-left:18px}
.alarm li{margin:4px 0}
table{width:100%;border-collapse:collapse;font-size:13.5px}
.scroll{overflow-x:auto;border:1px solid var(--line);border-radius:10px;background:var(--panel)}
th{font:600 11px/1 Archivo,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:var(--faint);
 text-align:left;padding:11px 10px;border-bottom:1px solid var(--line);white-space:nowrap;position:sticky;top:0;background:var(--panel)}
th.s{cursor:pointer;user-select:none}
th.s:hover,th.s[aria-sort]{color:var(--accent)}
td{padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top}
tr:last-child td{border-bottom:0}
.n{text-align:right;font-family:"IBM Plex Mono",monospace;font-variant-numeric:tabular-nums;white-space:nowrap}
.cum{color:var(--faint);font-size:12px}
.id a{color:var(--accent);text-decoration:none;font-family:"IBM Plex Mono",monospace}
.id a:hover{text-decoration:underline}
.sum{min-width:280px}
.chip{display:inline-block;padding:2px 8px;border-radius:99px;font:500 11px/1.6 "IBM Plex Mono",monospace;white-space:nowrap}
.chip.build{background:var(--build-bg);color:var(--build)}
.chip.decide{background:var(--decide-bg);color:var(--decide)}
.chip.close{background:var(--close-bg);color:var(--close)}
.lo{color:var(--faint);font-size:11px;font-family:"IBM Plex Mono",monospace}
.verdict{display:inline-block;margin-left:8px;padding:1px 6px;border-radius:4px;font:500 10.5px/1.6 "IBM Plex Mono",monospace;background:var(--close-bg);color:var(--close)}
.v-shipped{background:var(--build-bg);color:var(--build)}
.v-built-not-merged,.v-missed-merge-forward{background:var(--decide-bg);color:var(--decide)}
.save{color:var(--accent);font-weight:500}
.sf{font-family:"IBM Plex Mono",monospace;font-size:12.5px}
.muted{color:var(--faint)}
ul.notes{padding-left:20px;max-width:80ch;margin:0}
ul.notes li{margin:7px 0;color:var(--dim)}
ul.notes strong{color:var(--ink)}
code{font-family:"IBM Plex Mono",monospace;font-size:.9em;background:var(--close-bg);padding:1px 5px;border-radius:4px}
.legend{display:flex;gap:16px;flex-wrap:wrap;align-items:center;margin-bottom:10px;font-size:12px;color:var(--dim)}
footer{color:var(--faint);font-size:12px;border-top:1px solid var(--line);padding-top:16px}
a{color:var(--accent)}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
`;

const JS = `
const tb=document.querySelector("#all tbody");
function recum(){var c={rev:0,test:0,tok:0};
 for(const tr of tb.rows){["rev","test","tok"].forEach(function(k){c[k]+=+tr.dataset[k];
  tr.querySelector('.cum[data-c="'+k+'"]').textContent=k==="tok"
   ?(c[k]>=1000?(c[k]/1000).toFixed(1)+"M":c[k]+"k"):(c[k]/60).toFixed(0)+"h";});}}
document.querySelectorAll("th.s").forEach(function(th){
 th.tabIndex=0;
 function go(){var k=th.dataset.k;
  document.querySelectorAll("th.s").forEach(function(o){o.removeAttribute("aria-sort");});
  th.setAttribute("aria-sort","ascending");
  Array.from(tb.rows).sort(function(a,b){return a.dataset[k]-b.dataset[k];}).forEach(function(r){tb.appendChild(r);});
  recum();}
 th.addEventListener("click",go);
 th.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();go();}});});
recum();
`;

// Everything the survey found that needs a person to DO something, ordered by what happens if
// nobody does. Kept as data so a later run edits rows rather than rewriting prose.
const ACTIONS = [
  { pri: "now", what: "Merge PR 3286 and PR 3292 into releases/1119", ids: [17544, 18433],
    why: "Both are finished code sitting in review. 18433 also <strong>blocks " + link(18829) + "</strong>: <code>PriceService_NCompass_StepEvaluator</code> exists on one feature branch only, and 1117&ndash;1119 still carry the buggy <code>ncMulti_StopAtFirstMatch</code> at line 1364.",
    eff: "Review + merge" },
  { pri: "now", what: "Fix the invoice-email crash", ids: [19468],
    why: "Verified <strong>never shipped</strong>. <code>frmInvoice.vb:8764</code> is still unguarded on 1117, 1118 and 1119, and the card said Done. Reopened to In&nbsp;Progress (it is a Task).",
    eff: "Small" },
  { pri: "now", what: "Rotate the exposed credentials", ids: [2438, 1010, 10888, 18184, 1266, 16438, 12700, 15600, 15178, 19568, 13047, 12915, 12590, 9266, 9749, 14044],
    why: "Live secrets in card text. <strong>" + link(1278) + " is worse in kind</strong> &mdash; credentials compiled into shipped source. " + link(11748) + "'s abandoned WIP branch holds more. " + link(9266) + " quotes a gift card number with its security code.",
    eff: "Security" },
  { pri: "now", what: "Sweep the remaining ~1,900 unread cards for credentials", ids: [],
    why: "The regex found 46 hits outside the surveyed set but has only <strong>39% recall</strong> against a reading pass, so the real figure is likely <strong>120&ndash;140 cards</strong>, not 66. Branch code is unexamined too.",
    eff: "1 run" },
  { pri: "decide", what: "Reject or redesign the request to widen the credential field", ids: [14196],
    why: "It asks to <em>extend</em> the field where support stores customer credentials. 51 of 55 sweep findings are pasted passwords and SOAP envelopes &mdash; this is the process that creates them, pointing the wrong way.",
    eff: "Decision" },
  { pri: "decide", what: "Retest before starting &mdash; the fix may already be in", ids: [6610, 11411, 18183],
    why: link(18602) + " is Done and rewrote <code>ncsp_ReorderingReport2</code>, <code>ncsp_Reordering_PopulateSaleData</code> and added an index. It could not be established whether that shipped product-wide or to one customer's database &mdash; the question that decides whether three cards close.",
    eff: "Test only" },
  { pri: "decide", what: "Write down the agreed reduced scope", ids: [17875],
    why: "Its own title says <em>DO NOT START &mdash; THEY AGREED A MORE BASIC VERSION</em>, but that version is recorded nowhere. 8 deliverables at ~450k. Splitting it now would split the wrong thing.",
    eff: "Decision" },
  { pri: "decide", what: "Re-file two misfiled Areas", ids: [14702, 17643],
    why: "14702 sits in Sync Tool while its counterpart " + link(12692) + " sits in NCompass despite Coding Version 51.11.17; 17643 is under <code>NCM</code> for a product-feed import bug. Both block linking. This tooling never writes Area.",
    eff: "Minutes" },
  { pri: "decide", what: "Check work stranded on an unrelated branch", ids: [13347, 14885],
    why: "A stray commit <code>4bce6d5d99</code> on 14421's branch carries a colour-phrase guard at <code>DigitalPriceTicket.vb:701</code> and has reached no release. No card-to-branch mapping would find it.",
    eff: "Small" },
  { pri: "decide", what: "Sequence the 20083 umbrella", ids: [20083],
    why: "25 deliverables, 16 child cards built, 16 draft PRs open, and schema Cases 6265&ndash;6267 that must merge <em>in order</em>.",
    eff: "Planning" },
  { pri: "close", what: "Close &mdash; already shipped under a sibling card", ids: [10406, 12885, 12803],
    why: "Each was fixed under a different card and raised again afterwards: " + link(10406) + " under 10377 (<code>4052d80409</code>), " + link(12885) + " under 14352 (<code>1e5044dd59</code>), " + link(12803) + " (<code>b19b03d404</code>).",
    eff: "Minutes" },
  { pri: "close", what: "Remove &mdash; empty or title-only", ids: [1372, 5606, 5588, 1588],
    why: link(1372) + " is an empty card titled &ldquo;test&rdquo;; the other three carry a title and nothing else.",
    eff: "Minutes" },
  { pri: "close", what: "Confirm the adjudicated duplicates", ids: [14886, 6610, 19570, 8249, 11374, 1580],
    why: "Each verified by reading both cards: 14886&rarr;" + link(14041) + " (already Removed), 6610&rarr;11411, 19570/19600, 8249/9838, 11374/12271, and 1580/1582 which are <strong>byte-identical, 432 characters</strong>.",
    eff: "Minutes" },
  { pri: "close", what: "Delete a dead branch", ids: [1418],
    why: "Verified: the real delivery went onto the release line long ago (<code>673556a8da</code>, PR 1428, ancestor of 1103&ndash;1119). The branch is an orphan.",
    eff: "Seconds" },
  { pri: "process", what: "Refill the build queue &mdash; tag the next 30 CopilotAuto", ids: [],
    why: "The cheapest 30 buildable cards on human minutes: <strong>" + (n30[0] / 60).toFixed(1) + "h review, " + (n30[1] / 60).toFixed(1) + "h test, " + n30[2] + "k tokens</strong>. Listed in the next section.",
    eff: "Minutes" },
  { pri: "process", what: "Do not build a reopen-flow on <code>git branch --contains</code>", ids: [],
    why: "Measured this week: <strong>98.1% false positives</strong> (52 of 53). Trailing version-stamp and tidy-up commits break ancestry while all code ships, and digit-matching mispairs branches (<code>feature/1028</code> is the 10.28 build branch). 188 unmerged branch tips is <em>tidiness</em>, not undelivered work.",
    eff: "Note" },
  { pri: "process", what: "Recalibrate the token budget on Tuesday", ids: [],
    why: "Wrong three times this week: 9.4M configured, 12.6M estimated, ~15.5M implied. Deliberately not written &mdash; the +50% promo ends with tonight's reset, so measure from a real <code>/usage</code> reading.",
    eff: "Minutes" },
];
const PRI_LABEL = { now: "Do now", decide: "Decide", close: "Close", process: "Process" };
const actionRows = ACTIONS.map((a) =>
  '<tr><td><span class="pri p-' + a.pri + '">' + PRI_LABEL[a.pri] + "</span></td>" +
  '<td><div class="what">' + a.what + '</div><div class="ids">' + (a.ids.length ? a.ids.map(link).join(" ") : "&mdash;") + "</div></td>" +
  '<td class="why">' + a.why + "</td>" +
  '<td class="why" style="white-space:nowrap">' + a.eff + "</td></tr>").join("\n");

const html = '<title>NCompass Backlog Survey</title>\n' +
'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap">\n' +
"<style>" + CSS + "</style>\n" +
'<div class="wrap">\n' +
'<header><p class="eyebrow">Survey &middot; 28 August 2026</p><h1>NCompass Backlog Survey</h1>' +
'<p class="sub">Every un-triaged card estimated in three currencies, so the lead\'s pass is yes/no rather than read-and-think. ' +
recs.length + " cards, none previously reviewed by a person.</p></header>\n" +
'<div class="band">' +
'<div class="stat"><b>' + recs.length + "</b><span>CARDS SURVEYED</span></div>" +
'<div class="stat"><b>' + (T.rev / 60).toFixed(0) + "h</b><span>CODE REVIEW</span></div>" +
'<div class="stat"><b>' + (T.test / 60).toFixed(0) + "h</b><span>TEST &mdash; SCARCEST QUEUE</span></div>" +
'<div class="stat"><b>' + (T.tok / 1000).toFixed(1) + "M</b><span>TOKEN LOAD</span></div>" +
'<div class="stat"><b>' + (counts["possibly-done"] || 0) + "</b><span>MAY ALREADY BE DONE</span></div></div>\n" +
'<section><h2>What to do</h2>' +
'<p class="sub" style="margin-bottom:12px">Everything the survey found that needs a person, ordered by what happens if nobody does it. Card ids link straight to the board. The survey itself never changed a card&rsquo;s State, Area, Billing or Owner &mdash; the one exception is noted in its row.</p>' +
'<div class="scroll"><table class="act"><thead><tr><th style="width:88px">When</th><th style="width:26%">Action</th><th>Why it matters</th><th style="width:92px">Effort</th></tr></thead><tbody>' +
actionRows + "</tbody></table></div></section>\n" +
'<section class="panel alarm"><h2>Credentials in plain text &mdash; needs action</h2>' +
'<p style="margin:0 0 8px"><strong>Sixteen surveyed cards carry live secrets in their card text</strong> &mdash; one in 55. No value was copied into survey state; every agent reported presence and withheld it. Rotating and scrubbing is a human action &mdash; this tooling never edits card content.</p><ul>' +
"<li>" + link(2438) + " &mdash; third-party API key (DAKIS/MIRA)</li>" +
"<li>" + link(1010) + " &mdash; account login and password (GoCardless)</li>" +
"<li>" + link(10888) + " &mdash; DHL API key, secret and portal password</li>" +
"<li>" + link(18184) + " &mdash; username and password inside a SOAP envelope</li>" +
"<li>" + link(1266) + " &mdash; API AuthToken in Repro Steps</li>" +
"<li>" + link(16438) + " &mdash; BigCommerce store login</li>" +
"<li>" + link(12700) + " &mdash; SOAP auth header</li>" +
"<li>" + link(15600) + " &mdash; mailbox password</li>" +
"<li>" + link(15178) + " &mdash; references an attached API key</li>" +
"<li>" + link(19568) + " &mdash; Shopify admin client id, secret AND storefront password</li>" +
"<li>" + link(13047) + " &mdash; supplier web-service account username and password in a pasted SOAP request</li>" +
"<li>" + link(12915) + " &mdash; warranty service auth header, username and password, in a pasted SOAP request</li>" +
"<li>" + link(12590) + " &mdash; NCompass application login and password for a test/support database</li>" +
"<li>" + link(9266) + " &mdash; a gift card number quoted with its security code</li>" +
"<li>" + link(9749) + " &mdash; EFT terminal transaction log: merchant and terminal identifiers, masked card number</li>" +
"<li>" + link(14044) + " &mdash; a real postal address and postcode (personal data) used as a lookup key</li></ul>" +
'<p style="margin:10px 0 6px"><strong>Worse, and different in kind:</strong> ' + link(1278) +
" reports <strong>hard-coded EPI credentials in <code>clsProduct.getBrandImage</code></strong> &mdash; a secret compiled into shipped source, not merely pasted on a board. " +
link(17573) + " quotes live customer names and full addresses (PII). " + link(20010) +
" is the rotation card itself, and " + link(14196) +
" asks to <em>widen</em> the field where support stores customer credentials &mdash; so this is a process, not ten accidents.</p>" +
'<p style="margin:10px 0 6px"><strong>The sweep has now run &mdash; all 2,826 active cards, 0 errors &mdash; and the answer is worse than the estimate.</strong> It found 55 cards; 46 of them sit outside the 885 the survey ever read. <strong>66 cards are confirmed by at least one method.</strong></p>' +
'<p style="margin:8px 0 0" class="muted"><strong>Neither method is sufficient, and that is measured rather than assumed.</strong> On the 885 cards where both ran, the agents found 18 and the regex 9, overlapping on only 7. The regex missed 11 the agents caught &mdash; including ' + link(1278) + ' (credentials compiled into shipped source), ' + link(19568) + ' (Shopify client id, secret and storefront password) and ' + link(9266) + ' (a gift card number with its security code) &mdash; because those are semantic findings, not pattern matches. The agents missed 2 the regex caught (' + link(11795) + ', ' + link(16644) + '). That is <strong>39% regex recall against the agents, 78% agent recall against the regex</strong>. Applying the measured 39% to the 46 hits among 1,941 unread cards suggests <strong>roughly 120&ndash;140 exposed cards backlog-wide</strong> &mdash; a projection from a small sample, so an order of magnitude rather than a count. <strong>The mix matters more than the total:</strong> 31 plaintext password fields and 20 SOAP credential envelopes out of 55 findings. That is overwhelmingly one behaviour &mdash; support staff pasting whole integration requests into cards &mdash; so it is a single process fix, not 66 separate remediations. Full findings are in <code>credential-sweep-findings.json</code>, with every value redacted to its length; no secret was written to any file.</p></section>\n' +
"<section><h2>Refill the queue &mdash; next 30 by human cost</h2>" +
'<p class="sub" style="margin-bottom:12px">Buildable, unambiguous, high confidence, cheapest on review + test minutes. Tagging these <code>CopilotAuto</code> refills the run queue at the least review cost: <strong>' +
(n30[0] / 60).toFixed(1) + "h review + " + (n30[1] / 60).toFixed(1) + "h test for " + n30[2] + "k tokens</strong>.</p>" +
'<div class="scroll"><table><thead><tr><th>Card</th><th>What it asks for</th><th>Disposition</th><th class="n">Rev</th><th class="n">Test</th><th class="n">Tok</th></tr></thead><tbody>' +
next30Rows + "</tbody></table></div></section>\n" +
"<section><h2>Already shipped? &mdash; recon verdicts</h2>" +
'<p class="sub" style="margin-bottom:12px">A card the lead can close outright is the cheapest card there is. Checked against <code>git log</code> on the release branches, which is ground truth for what shipped.</p>' +
'<div class="scroll"><table><thead><tr><th>Card</th><th>Verdict</th><th>Evidence</th><th>Recommendation</th></tr></thead><tbody>' +
reconRows + "</tbody></table></div></section>\n" +
"<section><h2>Work that shares a surface</h2>" +
'<p class="sub" style="margin-bottom:12px">Cards touching the same named form or report. Delivering a cluster together shares one branch, one review pass and one test setup &mdash; the combined figure assumes that shared context.</p>' +
'<div class="scroll"><table><thead><tr><th>Shared surface</th><th>Cards</th><th class="n">N</th><th class="n">Separately</th><th class="n">Together</th></tr></thead><tbody>' +
clusterRows + "</tbody></table></div>" + dupLine + overLine + "</section>\n" +
"<section><h2>Links already on the board</h2>" +
'<p class="sub" style="margin-bottom:12px"><strong>105 Related links now carry survey findings</strong> &mdash; 65 written on 31 August after 125 clusters were adjudicated card-by-card, plus 40 already present. The survey only ever adds a relation, never removes one.<br>The number that matters is what was <em>refused</em>: <strong>63 of those 125 clusters, almost exactly half, did not survive reading.</strong> The mechanical surface index proposed them all on shared-token evidence; linking on that signal alone would have put ~63 wrong relations on the board, each needing manual unpicking against an index-based removal API. Table names (<code>ListedItem</code>, <code>Debits</code>, <code>Assignment</code>), routine names (<code>PollAnythingRequired</code>), menu labels (&ldquo;Batch Process&rdquo;) and a shared host process (&ldquo;GUI&rdquo;) were the commonest false clusters; cross-repo members were the commonest single disqualifier.</p>' +
'<ul class="notes">' +
"<li><strong>" + link(18693) + " &harr; " + link(20009) + "</strong> &mdash; same Supplier Returns settlements surface: a duplicate-row defect and a rebuild of the same view.</li>" +
"<li><strong>" + link(19946) + " &harr; " + link(6610) + ", " + link(11411) + ", " + link(18990) + "</strong> &mdash; the reorder-window cards its author said they could not find. This run extended the cluster to " + link(15144) + " and " + link(15387) + ", taking it past the cap of 6 &mdash; reported, not linked.</li>" +
"<li><strong>" + link(18677) + " &harr; " + link(19970) + "</strong> &mdash; both change the salesperson &amp; engineer admin form.</li>" +
"<li><strong>" + link(19970) + " &rarr; " + link(20062) + "</strong> &mdash; agreed split: desktop half stays on 19970, WAS/NCM app-side moved to 20062.</li>" +
'<li class="muted">' + link(14752) + " / " + link(14753) + " deliberately left unlinked &mdash; the team split them on purpose.</li>" +
"</ul></section>\n" +
"<section><h2>Findings for the lead</h2><ul class=\"notes\">" +
"<li><strong>A branch census was run and its result did not survive verification &mdash; recorded here because the method matters more than the number.</strong> " +
"188 of 943 origin feature branches are in no release branch, and 59 of the cards they name are marked Done or Removed. That looked like a large delivery gap. " +
"All 53 Done cards were then verified by <em>reading the release code</em> rather than checking ancestry: <strong>37 shipped by squash-merge, 15 were superseded, and exactly 1 had genuinely never shipped &mdash; a 98.1% false-positive rate.</strong> " +
"<code>git branch --contains</code> fails here for two independent reasons: branches routinely end with a version-stamp, build-toggle or &ldquo;Misc tidyup&rdquo; commit that never merges while every substantive change did (4273, 8446, 11499, 14939, 16668); and matching branches to cards on digits mispairs them &mdash; <code>feature/1028</code> is the NCompass <strong>10.28 build branch</strong>, not card 1028. " +
"Renames (<code>AddEdit</code>&rarr;<code>CreateEdit</code> on 3208) and replacements (<code>Colour(25)</code>&rarr;<code>ColourExt(100)</code> on 4213) defeat a string search too. <strong>Do not build a reopen-flow on an ancestry check</strong> &mdash; it would have reopened 52 correctly-closed cards.</li>" +
"<li><strong>" + link(19468) + " is the one card that had genuinely never shipped</strong> &mdash; <code>ea211b1ac2</code> is an ancestor of no release, and the crash site at <code>frmInvoice.vb:8764</code> is <strong>still unguarded on 1117, 1118 and 1119 today</strong>. It said Done; customers still have the crash. Reopened to <em>In Progress</em> (it is a Task, not a PBI). The 6 <em>Removed</em> cards in the census were deliberately left untouched &mdash; Removed is a person's decision, and an unmerged branch is not evidence it was wrong.</li>" +
"<li><strong>Two side findings from the same pass.</strong> A stray commit <code>4bce6d5d99</code> on 14421's branch carries work for cards " + link(13347) + " and " + link(14885) +
" (a colour-phrase guard at <code>DigitalPriceTicket.vb:701</code>) and has reached no release &mdash; real undelivered work hiding on an unrelated branch, which no card-to-branch mapping would find. And " + link(11748) +
"'s abandoned WIP branch contains <strong>hardcoded credentials</strong>: the credential sweep covered card <em>text</em>, so branch <em>code</em> is an unexamined surface for the same problem.</li>" +
"<li><strong>Ten cards remain genuinely built-not-merged</strong> &mdash; every one found by reading release code, not by an ancestry check: " +
[14082, 1218, 18943, 18939, 14520, 14060, 15642, 17461, 17544, 18433].map(link).join(", ") +
". <strong>Two are one merge away</strong>: " + link(17544) + " has active PR 3286 and " + link(18433) +
" active PR 3292, both targeting <code>releases/1119</code>. Of eleven cards reconned on 31 August, <strong>five came back built-not-merged</strong> &mdash; a delivery gap, not a backlog gap. " +
"A card's own notes claiming DONE are not evidence: " + link(1185) +
" records &ldquo;REST order download DONE&rdquo; while <code>releases/1119</code> still runs the legacy Trading API, and " + link(1291) +
" carried complete Coding, Draft Release and Testing notes for code that had never left its feature branch. " +
"One earlier claim here was wrong and is corrected: " + link(14082) + " was never &ldquo;merged to release 1116&rdquo; &mdash; the merge commits run the other way (1116 <em>into</em> the feature branch), so it has reached no release at all.</li>" +
"<li><strong>" + link(18433) + " blocks " + link(18829) + ", and only one branch has the code.</strong> <code>PriceService_NCompass_StepEvaluator</code> exists on exactly one ref &mdash; <code>origin/feature/18433-pricing-rule-step-fallback</code>, at <code>Libraries/NCompassLib/PriceService_NCompass.vb:1213</code>. Releases 1117, 1118 and 1119 all still carry the original <code>ncMulti_StopAtFirstMatch</code> block at line 1364. 18829 must wait for PR 3292 or stack on that feature branch; it cannot start independently.</li>" +
"<li><strong>Three reordering cards may already be fixed.</strong> " + link(18602) + " is Done and rewrote <code>ncsp_ReorderingReport2</code>, <code>ncsp_Reordering_PopulateSaleData</code> and added an index &mdash; which may moot " + link(6610) + ", " + link(11411) + " and " + link(18183) + ". Not marked already-fixed: it could not be established whether that fix shipped product-wide or to one customer's database. <strong>Retest before starting.</strong></li>" +
"<li><strong>" + link(20083) + " is a 25-deliverable umbrella</strong> with 16 child cards built, 16 draft PRs open, and schema Cases 6265-6267 that must merge <em>in order</em>. " + link(20122) + " and " + link(20123) + " are parked offshoots of the same split.</li>" +
"<li><strong>The Owner block is cleared &mdash; those cards now carry estimates.</strong> A board rule makes <code>Custom.Owner</code> required on any update, and 22 cards had it empty, so nothing could be written to them: " +
[1062, 1173, 1195, 1261, 1286, 1557, 1558, 1563, 1567, 1568, 1570, 1573, 1575, 1576, 1578, 1584, 14017, 7753, 7527, 1420, 1285].map(link).join(", ") +
". Mostly the 2022-23 service-desk import. An Owner was set on each at the lead's explicit request, as a one-off rather than a standing rule &mdash; this tooling still refuses to write Owner, Area or Billing, because each records a decision a person owns.</li>" +
"<li><strong>Two cards are mis-filed.</strong> " + link(16676) + " (area Sync Tool) and " + link(15578) + " (area WAS) have their code merged in the NCompass repo. The Area is authoritative and never auto-corrected.</li>" +
"<li><strong>" + link(9748) + " is a deployment problem, not a dev task</strong> &mdash; <code>Get_DeliveryTrackerConfig</code> exists on <code>releases/1102-1119</code>, so the fault is at the site.</li>" +
"<li><strong>" + link(16004) + "&rsquo;s &ldquo;may already be fixed&rdquo; note is wrong</strong> &mdash; <code>MoveFieldCall</code> is untouched since the 2022 repo move and still uses naive Priority&plusmn;1 with no cache invalidation.</li>" +
"<li><strong>" + link(7694) + "&rsquo;s Sirius survey ASPX is not in this repo</strong> &mdash; all 33 <code>.aspx</code> files are StockSales. Ask IW where it lives.</li>" +
"<li>" + link(18493) + " carries <strong>DO NOT START</strong> in Coding Version and three open business rules &mdash; surveyed, untouched. " +
link(15123) + "&rsquo;s description (one config flag) contradicts its drafted release notes (three). " + link(18694) + " is an NCM fault, outside both repos.</li>" +
"<li><strong>" + link(1291) + " looks delivered and is not.</strong> It carries complete Coding Notes, Draft Release Notes and Notes for Testing, but <code>c6409a3bb9</code> exists only on a feature branch and the legacy freetexttable join is still live at <code>frmRepairEnquiry.vb:1208</code>. That is the second time in this sweep that a card&rsquo;s own notes claimed work that no release branch carries &mdash; card notes are not evidence of delivery.</li>" +
"<li><strong>Three cards are already shipped and can be closed outright</strong> &mdash; " + link(10406) +
" (fixed under sibling " + link(10377) + ", <code>4052d80409</code>, on releases/1108&ndash;1119), " + link(12885) +
" (under sibling 14352, <code>1e5044dd59</code>) and " + link(12803) + " (<code>b19b03d404</code>). All three were raised again after the fix landed elsewhere.</li>" +
"<li><strong>" + link(3224) + " was sized eight times too small by card text alone</strong> &mdash; 15 review minutes became 120 once recon read the code: the dummy-printer swap is inside <code>#If DEBUG</code> and post-construction, and the real fault is a pole port at <code>NCompassTRX.vb:7872</code>. This is what a low-confidence quick win costs if it reaches a developer unchecked.</li>" +
"<li><strong>" + link(1580) + " and " + link(1582) + " are byte-identical</strong> &mdash; 432 characters, verified rather than assumed. Keep 1580. " +
link(1372) + " is an empty card titled &ldquo;test&rdquo;, and " + link(5606) + ", " + link(5588) + " and " + link(1588) +
" carry a title and nothing else &mdash; four candidates for removal that cost nothing to decide.</li>" +
"<li><strong>" + link(17875) + " says <em>DO NOT START &mdash; THEY AGREED A MORE BASIC VERSION</em> in its own title</strong>, with 8 deliverables at ~450k tokens. It is tagged <code>needs-spec</code> rather than <code>project</code> deliberately: the agreed reduced scope is written down nowhere, so splitting it now would split the wrong thing.</li>" +
"<li>" + STALE_CLAIM + "</li>" +
"</ul></section>\n" +
"<section><h2>Every card</h2>" +
'<div class="legend"><span><span class="chip build">build</span> ready to hand over</span>' +
'<span><span class="chip decide">decide</span> needs your call</span>' +
'<span><span class="chip close">close</span> close or route elsewhere</span>' +
'<span class="muted">&mdash; sort by any currency; the faint column is the running total to that row</span></div>' +
'<div class="scroll"><table id="all"><thead><tr><th>Card</th><th>What it asks for</th><th>Disposition</th>' +
'<th class="n s" data-k="rev" aria-sort="ascending">Rev</th><th class="n">&Sigma;</th>' +
'<th class="n s" data-k="test">Test</th><th class="n">&Sigma;</th>' +
'<th class="n s" data-k="tok">Tok</th><th class="n">&Sigma;</th><th>Conf</th></tr></thead><tbody>' +
tableRows + "</tbody></table></div></section>\n" +
"<footer>Estimates come from the survey rubric's anchor tables, not impression. Review minutes are a sort key, not a promise, until reviewers report actuals. Test minutes dominate: " +
(T.test / 60).toFixed(0) + "h against " + (T.rev / 60).toFixed(0) +
"h of review, on a queue with one named tester per repo. " + STALE_CLAIM.replace(/<\/?strong>/g, "") + "</footer>\n" +
"</div>\n<script>" + JS + "<" + "/script>";

fs.writeFileSync("survey-dashboard.html", html);
console.log("wrote survey-dashboard.html", (html.length / 1024).toFixed(1) + "KB");
console.log("cards", recs.length, "| next30:", (n30[0] / 60).toFixed(1) + "h rev,", (n30[1] / 60).toFixed(1) + "h test,", n30[2] + "k tok");
console.log("recon records:", recon.length, "| clusters shown:", (clusters.related || []).filter((c) => c.ids.length >= 3).length);
