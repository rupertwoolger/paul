// Backlog tidy-up, step 1 (read-only, no model): find open Support-team jobs that look like duplicates or already
// sorted, for the cheap model to confirm (tidy-check.js). New Job is left to the queue sweep; jobs already at
// Pending Auto Close are left alone.
//   node tidy/tidy-find.js            -> tidy/state/candidates.json
const fs = require('fs'), path = require('path');
process.env.NCSUPPORT_STATE = process.env.NCSUPPORT_STATE || path.join(__dirname, 'state');
const api = require('../support-api.js');
const core = require('../lib/core.js');

const TEAMS = [100000582, 100000581, 100000020, 121];
const LEAVE_STATUS = new Set([-1, 100000075]);                       // New Job (sweep), Pending Auto Close
const WAITING = new Set([100000081, 31, 51, 135, 147]);              // waiting on the customer or a third party
const STALE_DAYS = 21;
const SORTED_WORDS = /\b(all (working|sorted|fine|good)( now)?|(that'?s|it'?s|is) (now )?(sorted|working|fixed|resolved)|working (fine )?now|(issue|problem) (is )?(now )?resolved|no longer (needed|required|an issue)|(can|please) close (this|the job)|you can close|happy for (you|this) to (be )?close)/i;
const REF = /\b(?:service job|sj|job)\s*(?:no\.?|number|#)?\s*:?\s*(2\d{5})\b/gi;

const words = (s) => new Set(String(s || '').toLowerCase().replace(/\[email\]|\b(re|fw|fwd)\b:?/g, ' ').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 2));
const similar = (a, b) => { const A = words(a), B = words(b); if (!A.size || !B.size) return 0; let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.min(A.size, B.size); };

(async () => {
  const cfg = api.loadConfig();
  const today = core.isoToDateNum(core.ukDate());
  const byCode = new Map();
  for (const t of TEAMS) {
    const js = await api.getServiceJobs(cfg, { assignedTo: t, includeCompleted: false, loadEntries: true, loadStatusHistory: false });
    js.forEach(j => byCode.set(j.code, j));
  }
  const open = [...byCode.values()].filter(j => !LEAVE_STATUS.has(j.statusCode));
  const byNumber = new Map(open.map(j => [String(j.number), j]));
  const copilot = Number(cfg.api.copilotSupportSalespersonCode);
  const cands = new Map();
  const add = (j, kind, why, other) => {
    const c = cands.get(j.code) || { code: j.code, number: j.number, title: core.cleanEntryText(j.fault, 160), customer: j.customerName, status: j.statusDescription, statusCode: j.statusCode, assignedTo: (j.assignedToName || '').trim(), reasons: [], others: [] };
    c.reasons.push({ kind, why }); if (other && !c.others.includes(other)) c.others.push(other);
    const people = j.entries.filter(e => e.authorCode !== copilot && e.text);
    const last = people.sort((a, b) => a.dateNum - b.dateNum || a.timeNum - b.timeNum || a.code - b.code).pop();
    c.lastEntry = last ? { code: last.code, date: core.dateNumToISO(last.dateNum), by: (last.authorName || '').trim() } : null;
    cands.set(j.code, c);
  };
  for (const j of open) {
    const text = [j.fault, ...j.entries.map(e => e.text)].join('\n');
    // 1. It names another OPEN job (a reply or chase logged as its own job).
    for (const m of text.matchAll(REF)) { const o = byNumber.get(m[1]); if (o && o.code !== j.code) add(j, 'duplicate', `mentions open job ${m[1]}`, m[1]); }
    // 2. Same customer, very similar title, both open.
    for (const o of open) if (o.code < j.code && j.customerName && o.customerName === j.customerName && similar(j.fault, o.fault) >= 0.7) add(j, 'duplicate', `same customer, similar title to ${o.number}`, String(o.number));
    // 3. The last person's entry reads as "it's sorted".
    const people = j.entries.filter(e => e.authorCode !== copilot && e.text).sort((a, b) => a.dateNum - b.dateNum || a.timeNum - b.timeNum || a.code - b.code);
    const last = people[people.length - 1];
    if (last && SORTED_WORDS.test(core.cleanEntryText(last.text, 2000))) add(j, 'sorted', 'last entry reads as sorted');
    // 4. Waiting on the customer or a third party with nothing new for weeks.
    if (WAITING.has(j.statusCode) && last && today - last.dateNum >= STALE_DAYS) add(j, 'sorted', `${j.statusDescription}, nothing new for ${today - last.dateNum} days`);
  }
  const out = [...cands.values()].sort((a, b) => a.code - b.code);
  fs.mkdirSync(path.join(__dirname, 'state'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, 'state', 'candidates.json'), JSON.stringify({ at: new Date().toISOString(), openJobs: open.length, candidates: out }, null, 1));
  const k = (x) => out.filter(c => c.reasons.some(r => r.kind === x)).length;
  console.log(`open Support-team jobs (not New Job / Pending Auto Close): ${open.length}; candidates: ${out.length} (duplicate ${k('duplicate')}, sorted ${k('sorted')})`);
})().catch(e => { console.error(e.message); process.exit(1); });
