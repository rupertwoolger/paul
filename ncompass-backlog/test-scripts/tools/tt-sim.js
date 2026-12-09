// tt-sim.js - read a card's Test Script the way NCompass Test Tools does, and say what
// its Start page and Test page will show: to test / carried / checked automatically, the estimate, the
// set-up items still needed, and the test data that will prompt "has not been set up".
// Read-only: it never writes to DevOps.
//
// Usage: node tt-sim.js <cardId> [--script <file.md>] [--rules old|25548] [--json]
//   --script reads the Test Script from a local file instead of the card (to check an edit before writing it).
//   --rules picks the Test Tools build to model (or set TT_SIM_RULES):
//     old    master 441b7f4..b046db0 (1.26.x up to 4 Dec 2026) - the default until testers have installed 25548.
//     25548  PBI 25548 (PR into master, 4 Dec 2026): with nothing left to test but a test the computer passed on
//            this build, earlier passes carry ("Start round 9 (1 checked automatically, 19 carried forward)");
//            the estimate shown = Build line About N min + set-up still needed (1 min per Before you start item
//            but "Only if" ones, 2 per test data item made on screens, 1 per item with "Find one instead:"),
//            unless the Build line says "set-up included"; the card estimate (no Build minutes) is shown as it is.
//
// Rules mirrored (NCompassTestQueue origin/master):
//   RoundPlan.Make                RoundHistory.vb:722-756   (carry / auto / must-run per test)
//   RoundPlan.IsThisRoundsPass    RoundHistory.vb:766-775   (Automated: fully ... (passed <date>[, round N]))
//   PreparedRun.CarriesForward    GuidedTestSession.vb:222-225 (old: nothing left to do => NO carry: start all;
//                                 25548: carries when nothing is left, a test is the computer's on this build and an earlier pass carries)
//   PreparedRun.StartCounts       GuidedTestSession.vb:228-239
//   NotStartedRunOf estimate      RunnerState.vb:1107 / RoundFigures.vb:139 (Build "About N min" wins over the card estimate;
//                                 25548: SetupNeeds.EstimateMinutes adds the set-up still needed)
//   SetupNeeds.TestsLeft/IsNeeded SetupNeeds.vb:22-47
//   ValueResolver.Missing         RunEnvironment.vb:292-294 (only THIS round's values count)
'use strict';
const { execFileSync } = require('child_process');
const fs = require('fs');

const ORG = 'https://findesolutions.visualstudio.com';
const PROJECT = 'NCompass Advanced Retail';
const PAT = process.env.DEVOPS_LINK_PAT || '';
const auth = 'Basic ' + Buffer.from(':' + PAT).toString('base64');

async function wi(id, expand) {
  const url = `${ORG}/${encodeURIComponent(PROJECT)}/_apis/wit/workitems/${id}?${expand ? '$expand=relations&' : ''}api-version=7.0`;
  const r = await fetch(url, { headers: { Authorization: auth } });
  if (!r.ok) throw new Error(`GET ${id}: ${r.status}`);
  return r.json();
}

function decode(s) {
  return String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
}

// ---------- script parser (the parts that decide the plan) ----------
function parseScript(md) {
  const lines = decode(md).replace(/\r/g, '').split('\n');
  const s = { round: null, about: null, aboutIncludesSetup: false, buildLine: '', reRunIds: [], reRunAll: false, before: [], data: [], tests: [], whatLeft: [] };
  let section = '', test = null, dataItem = null;
  const PART = ' · ';
  const ids = (txt) => {
    const out = [];
    txt.replace(/\bT(\d+)\s*(?:[-–—]|to)\s*T?(\d+)\b/gi, (m, a, b) => { for (let i = +a; i <= +b; i++) out.push('T' + i); return ''; })
      .replace(/\bT(\d+)\b/gi, (m, a) => { out.push('T' + a); return ''; });
    return [...new Set(out.map((x) => x.toUpperCase()))];
  };
  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '');
    let m;
    if ((m = /^Build:\s*(.*)$/i.exec(line))) {
      s.buildLine = m[1];
      s.aboutIncludesSetup = /set-?up\s+included|incl(?:\.|uding|udes)?\s+(?:the\s+)?set-?up/i.test(m[1]);
      for (const p of m[1].split(/\s*·\s*/)) {
        const r = /^Round\s+(\d+)/i.exec(p); if (r) s.round = +r[1];
        const a = /^About\s+(\d+)\s*min/i.exec(p); if (a) s.about = +a[1];
      }
      continue;
    }
    if ((m = /^##\s+(.+?)\s*$/.exec(line)) && !line.startsWith('###')) {
      const h = m[1];
      section = /^Changed since/i.test(h) ? 'changed' : /^Before you start/i.test(h) ? 'before' : /^Test data/i.test(h) ? 'data'
        : /^Procedures?/i.test(h) ? 'proc' : /^Notes for the tester/i.test(h) ? 'notes' : /^Group\b/i.test(h) ? 'group'
        : /^What is left for a person/i.test(h) ? 'left' : 'other';
      test = null; dataItem = null; continue;
    }
    if (section === 'changed' && (m = /^Re-?run:\s*(.*)$/i.exec(line))) {
      const upto = m[1].split('.')[0];
      if (/\ball\b/i.test(upto)) s.reRunAll = true; else s.reRunIds = ids(upto);
      continue;
    }
    if (section === 'left') { if (line.trim()) s.whatLeft.push(line.trim()); continue; }
    if (section === 'before' && (m = /^\s*[-*]\s+\[[ xX]?\]\s*(.*)$/.exec(line))) {
      const nf = /Needed for\s*:[*_]*\s*(T\d+(?:\s*(?:,|and|&|to|[-–—])\s*T?\d+)*)\s*\)?\s*\.?\s*$/i.exec(m[1]);
      s.before.push({ text: m[1], neededFor: nf ? ids(nf[1]) : [], conditional: /^[*_]*Only if/i.test(m[1]) });
      continue;
    }
    if (section === 'before' && s.before.length && /^\s+\S/.test(line)) {
      const last = s.before[s.before.length - 1];
      const nf = /Needed for\s*:[*_]*\s*(.+?)\s*\.?\s*$/i.exec(line);
      if (nf && !last.neededFor.length) last.neededFor = ids(nf[1]);
      last.text += ' ' + line.trim();
      continue;
    }
    if (section === 'data') {
      if ((m = /^###\s+([A-Z]\d+)\b\s*[-–—:.]?\s*(.*)$/.exec(line))) { dataItem = { id: m[1], desc: m[2], neededFor: [], records: [m[1]], text: '' }; s.data.push(dataItem); continue; }
      if (dataItem) {
        if (/^Find one instead\s*:/i.test(line.trim())) dataItem.find = true;
        const nf = /Needed for\s*:[*_]*\s*(T\d+.*?)\s*\.?\s*$/i.exec(line); if (nf) dataItem.neededFor = ids(nf[1]);
        const rec = /^\s*Record\s+([A-Za-z]\d+)\s*:/i.exec(line); if (rec) dataItem.records.push(rec[1].toUpperCase());
        dataItem.text += line + '\n';
      }
      continue;
    }
    if (section === 'group') {
      if ((m = /^###\s+(T\d+)\b\s*[-–—:.]?\s*(.*)$/i.exec(line))) {
        test = { id: m[1].toUpperCase(), title: m[2], about: null, changedIn: null, newIn: null, retired: false, auto: null, passedOn: null, passedRound: null, personSteps: [], assumption: false, text: '', evidence: '' };
        s.tests.push(test); continue;
      }
      if (!test) continue;
      if ((m = /^Evidence:\s*(.*)$/i.exec(line))) {
        const parts = m[1].split(/\s*·\s*/);
        test.evidence = parts[0];
        for (const p of parts) {
          let x;
          if ((x = /^About\s+(\d+)\s*min/i.exec(p))) test.about = +x[1];
          if ((x = /^Changed in round\s+(\d+)/i.exec(p))) test.changedIn = +x[1];
          if ((x = /^New in round\s+(\d+)/i.exec(p))) test.newIn = +x[1];
          if (/^Retired in round/i.test(p)) test.retired = true;
        }
        continue;
      }
      if ((m = /^[*_]*Automated\s*:[*_]*\s*(fully|full|yes|partly|partially|partial|no|none|manual|not)?\b\s*(.*)$/i.exec(line))) {
        const lv = (m[1] || '').toLowerCase();
        test.auto = /^(fully|full|yes)$/.test(lv) ? 'fully' : /^part/.test(lv) ? 'partly' : lv ? 'no' : '?';
        const p = /\(\s*passed\s+(\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})([^)]*)\)/i.exec(m[2]);
        if (p) { test.passedOn = p[1]; const r = /round\s+(\d+)/i.exec(p[2]); if (r) test.passedRound = +r[1]; }
        const ps = /\bSteps?\s+(\d+(?:\s*(?:,|and|to|-|–|&)\s*\d+)*)\s+(?:is|are)\s+(?:still\s+)?(?:(?:left\s+)?for\s+(?:a\s+)?(?:person|people|the tester|you)|yours)\b/i.exec(m[2]);
        if (ps) ps[1].replace(/(\d+)\s*(?:to|-|–)\s*(\d+)/g, (q, a, b) => { for (let i = +a; i <= +b; i++) test.personSteps.push(i); return ''; }).replace(/\d+/g, (d) => { test.personSteps.push(+d); return ''; });
        continue;
      }
      if (/^\s*(?:[-*]\s+)?[*_]*Assumption\s*:/i.test(line)) { test.assumption = true; continue; }
      test.text += line + '\n';
    }
  }
  for (const t of s.tests) t.placeholders = [...new Set((t.text.match(/\{([A-Z]\d+)\}/g) || []).map((x) => x.slice(1, -1)))];
  return s;
}

// ---------- history parser (Test Results field) ----------
function parseHistory(md) {
  const rounds = [];
  let r = null;
  for (const raw of decode(md).replace(/\r/g, '').split('\n')) {
    let m;
    if ((m = /^##\s+Round\s+(\d+)\s*(.*)$/i.exec(raw))) {
      const parts = raw.split(/\s*·\s*/);
      r = { round: +m[1], tests: {}, date: null, result: parts.slice(5).join(' · '), values: {} };
      if (parts[3]) { const d = new Date(parts[3] + ' UTC'); if (!isNaN(d)) r.date = d; }
      rounds.push(r); continue;
    }
    if (!r) continue;
    if ((m = /^-\s+\*\*Values:\*\*\s*(.*)$/.exec(raw))) {
      for (const p of m[1].split(/\s*·\s*/)) { const v = /^([A-Z]\d+)\s*=\s*(\S+)/.exec(p); if (v) r.values[v[1]] = v[2]; }
      continue;
    }
    if (!raw.startsWith('|')) continue;
    const cells = raw.split('|').slice(1, -1).map((c) => c.trim());
    const tm = /^(T\d+)\b/i.exec(cells[0] || '');
    if (!tm || cells.length < 2) continue;
    const res = (cells[1] || '').replace(/\*/g, '').trim().toLowerCase();
    const stepCell = cells[2] || '';
    const outcome = res.startsWith('pass') ? 'Pass' : res.startsWith('fail') ? 'Fail' : res.startsWith('blocked') ? 'Blocked'
      : res.startsWith('not reached') ? 'NotReached' : /^(not tested|not retested|skip)/.test(res) ? 'NotTested' : res.startsWith('n/a') ? 'NA' : 'NotRun';
    const t = { outcome, carried: /carried/i.test(stepCell), auto: /checked automatically/i.test(stepCell), notRetested: res.startsWith('not retested') };
    t.own = !t.carried && !t.auto && !t.notRetested && outcome !== 'NotRun' && outcome !== 'NotReached';
    r.tests[tm[1].toUpperCase()] = t;
  }
  return rounds;
}

function plan(script, rounds, round) {
  const before = rounds.filter((x) => x.round < round).sort((a, b) => b.round - a.round);
  const prev = before[0];
  return script.tests.filter((t) => !t.retired).map((t) => {
    const inReRun = t.changedIn === round || t.newIn === round || script.reRunAll || script.reRunIds.includes(t.id);
    let passed = null, mustRun = false, notReached = null, decisiveDone = false, autoBefore = null;
    for (const r of before) {
      const h = r.tests[t.id]; if (!h) continue;
      if (h.own && passed === null && !decisiveDone) { if (h.outcome === 'Pass') passed = r.round; if (h.outcome === 'Fail' || h.outcome === 'Blocked') decisiveDone = true; }
      if (h.own && h.outcome !== 'NotTested' && !mustRun && !h._seen) { mustRun = h.outcome === 'Fail' || h.outcome === 'Blocked'; h._seen = true; }
    }
    // decisive result: newest own, not NotTested
    const dec = before.map((r) => r.tests[t.id]).find((h) => h && h.own && h.outcome !== 'NotTested');
    mustRun = !!dec && (dec.outcome === 'Fail' || dec.outcome === 'Blocked');
    for (const r of before) { const h = r.tests[t.id]; if (!h) continue; if (h.outcome === 'NotReached') { notReached = r.round; break; } if (h.own && ['Pass', 'Fail', 'Blocked'].includes(h.outcome)) break; }
    for (const r of before) { const h = r.tests[t.id]; if (!h) continue; if (h.auto && !h.carried && h.outcome === 'Pass') { autoBefore = r.round; break; } if (h.own && ['Pass', 'Fail', 'Blocked'].includes(h.outcome)) break; }
    const free = !inReRun && !mustRun && !t.assumption && notReached === null;
    const fully = t.auto === 'fully' && !!t.passedOn;
    let thisRound = false;
    if (fully) {
      if (t.passedRound) thisRound = t.passedRound === round;
      else { const d = new Date(t.passedOn + ' UTC'); thisRound = !isNaN(d) && (!prev || !prev.date || d >= prev.date); }
    }
    const autoCarry = !t.assumption && fully && thisRound;
    const autoChecked = free && fully && !autoCarry ? autoBefore : null;
    const canCarry = free && passed !== null;
    return { id: t.id, inReRun, passed, mustRun, notReached, assumption: t.assumption, auto: t.auto, autoCarry, autoChecked, canCarry, carries: canCarry || autoCarry || autoChecked !== null, about: t.about, placeholders: t.placeholders, personSteps: t.personSteps };
  });
}

async function main() {
  const args = process.argv.slice(2);
  const card = +args[0];
  const json = args.includes('--json');
  const ri = args.indexOf('--rules');
  const rules = String(ri >= 0 ? args[ri + 1] : (process.env.TT_SIM_RULES || 'old')).toLowerCase();
  if (!['old', '25548'].includes(rules)) throw new Error(`--rules must be old or 25548, not ${rules}`);
  const r25548 = rules === '25548';
  const si = args.indexOf('--script');
  const out = { card, rules };
  const c = await wi(card, true);
  const f = c.fields;
  out.title = f['System.Title'];
  let scriptMd = si >= 0 ? fs.readFileSync(args[si + 1], 'utf8') : (f['Custom.TestScript'] || '');
  // the card's test estimate (Test Tools: Card.EstimatedTestMins)
  try {
    const g = JSON.parse(execFileSync(process.platform === 'win32' ? 'devops-link.cmd' : 'devops-link', ['get', String(card)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], shell: process.platform === 'win32' }));
    out.cardTestMins = g.estimates ? g.estimates.testMins : null;
  } catch { out.cardTestMins = null; }
  // the card's Test tasks (title starts with "Test"), newest first
  const kids = (c.relations || []).filter((r) => r.rel === 'System.LinkTypes.Hierarchy-Forward').map((r) => +r.url.split('/').pop());
  const tasks = [];
  for (const k of kids) {
    const t = await wi(k, false);
    if (/^Test\b/i.test(t.fields['System.Title']) && t.fields['System.State'] !== 'Removed') tasks.push({ id: k, state: t.fields['System.State'], results: t.fields['Custom.TestResults'] || '', assigned: (t.fields['System.AssignedTo'] || {}).displayName });
  }
  tasks.sort((a, b) => b.id - a.id);
  out.testTasks = tasks.map((t) => `${t.id} ${t.state} ${t.assigned || ''}`);
  if (!scriptMd.trim()) { out.verdict = 'NO SCRIPT'; print(out, json); return; }
  const script = parseScript(scriptMd);
  // history: newest task's rounds, then earlier tasks add rounds it lacks (24909)
  let rounds = [];
  for (const t of tasks) for (const r of parseHistory(t.results)) if (!rounds.some((x) => x.round === r.round)) rounds.push(r);
  // a round in progress on the task for the script round is the run itself
  const latest = rounds.slice().sort((a, b) => b.round - a.round)[0];
  const round = script.round || (latest ? (/^PASSED|^FAILED|^NOT PASSED|^BLOCKED/.test(latest.result) ? latest.round + 1 : latest.round) : 1);
  const inProgress = rounds.find((r) => r.round === round);
  const p = plan(script, rounds, round);
  const subset = p.filter((x) => !x.carries);
  const carriesForward = subset.length > 0 ? subset.length < p.length
    : r25548 && p.some((x) => x.autoCarry) && p.some((x) => x.carries && !x.autoCarry);
  const doneAuto = p.filter((x) => x.autoCarry).length;
  let toTest, carried, automated;
  if (carriesForward) { toTest = subset.length; carried = p.length - toTest; automated = p.filter((x) => x.carries && (x.autoCarry || x.autoChecked !== null)).length; }
  else { carried = doneAuto; toTest = p.length - carried; automated = carried ? doneAuto : 0; }
  const left = new Set(carriesForward ? subset.map((x) => x.id) : p.map((x) => x.id));
  const runnable = new Set(p.map((x) => x.id));
  const isNeeded = (nf) => { if (!nf || !nf.length) return true; const k = nf.filter((i) => runnable.has(i)); return !k.length || k.some((i) => left.has(i)); };
  const testsUsing = (vals) => p.filter((x) => x.placeholders.some((ph) => vals.includes(ph))).map((x) => x.id);
  out.round = round;
  out.roundState = inProgress ? `round ${round} section on task: ${inProgress.result}` : 'not started';
  out.start = (carried <= 0 && automated <= 0) ? `Start all (${p.length})`
    : r25548 && toTest <= 0 ? `Start round ${round} (${[automated > 0 ? `${automated} checked automatically` : null, carried - automated > 0 ? `${carried - automated} carried forward` : null].filter(Boolean).join(', ')})`
    : `Start round ${round} (${toTest} to test${carried - automated > 0 ? `, ${carried - automated} carried forward` : ''}${automated > 0 ? `, ${automated} checked automatically` : ''})`;
  out.carriesForward = carriesForward;
  out.toTest = toTest; out.carriedEarlier = carried - automated; out.automated = automated;
  out.toTestIds = [...left].filter((id) => !p.find((x) => x.id === id).autoCarry);
  out.sumMinsToTest = p.filter((x) => out.toTestIds.includes(x.id)).reduce((a, x) => a + (x.about || 0), 0);
  const beforeItems = script.before.filter((b) => {
    let nf = b.neededFor;
    if (!nf.length) { const vals = script.data.filter((d) => new RegExp(`(?<![A-Za-z0-9])${d.id}(?![A-Za-z0-9])`).test(b.text)).flatMap((d) => d.records); nf = vals.length ? testsUsing(vals) : []; }
    return isNeeded(nf);
  });
  out.beforeNeeded = beforeItems.map((b) => b.text.slice(0, 110));
  out.beforeNoNeededFor = script.before.filter((b) => !b.neededFor.length).length;
  const dataItems = script.data.filter((d) => isNeeded(d.neededFor.length ? d.neededFor : testsUsing(d.records)));
  out.dataNeeded = dataItems.map((d) => d.id + ' ' + d.desc.slice(0, 60));
  // 25548: SetupNeeds.SetupMinutes / EstimateMinutes - set-up still needed, done or not.
  out.setupMins = beforeItems.filter((b) => !b.conditional).length + dataItems.reduce((a, d) => a + (d.find ? 1 : 2), 0);
  if (r25548 && script.about != null) {
    out.estimateShown = script.aboutIncludesSetup ? script.about : script.about + out.setupMins;
    out.estimateSource = script.aboutIncludesSetup ? 'Build line About N min (says set-up included)' : `Build line About ${script.about} min + set-up ${out.setupMins} min`;
  } else {
    out.estimateShown = script.about != null ? script.about : out.cardTestMins;
    out.estimateSource = script.about != null ? 'Build line About N min' : 'card test estimate';
  }
  const earlierVals = {};
  for (const r of rounds.filter((x) => x.round < round).sort((a, b) => a.round - b.round)) Object.assign(earlierVals, r.values);
  out.earlierValues = earlierVals;
  out.valuePrompts = out.toTestIds.map((id) => { const x = p.find((q) => q.id === id); return x.placeholders.length ? `${id}: ${x.placeholders.join(',')}` : null; }).filter(Boolean);
  out.fileAsks = script.before.map((b) => b.text).filter((t) => /\b(png|jpe?g|logo|image|spreadsheet|xlsx?|csv|file|pdf|txt)\b/i.test(t) && !/attached to (this|the) (card|Test task|task)/i.test(t)).map((t) => t.slice(0, 140));
  out.tests = p.map((x) => `${x.id}:${x.autoCarry ? 'AUTO' : x.autoChecked ? 'AUTO-r' + x.autoChecked : x.canCarry ? 'carry-r' + x.passed : 'DO'}${x.inReRun ? '(rerun)' : ''}${x.mustRun ? '(mustrun)' : ''}${x.notReached ? '(notreached)' : ''}${x.assumption ? '(assumption)' : ''}${x.auto === 'partly' ? '(partly ' + x.personSteps.join(',') + ')' : ''}`).join(' ');
  const flags = [];
  if (!carriesForward && p.some((x) => x.canCarry || x.autoChecked)) flags.push('START-ALL TRAP: every test would carry, so Test Tools starts every test (earlier passes not carried)');
  if (out.estimateShown != null && out.cardTestMins != null && out.estimateShown !== out.cardTestMins) flags.push(`ESTIMATE MISMATCH: Test Tools shows ${out.estimateShown} min, card says ${out.cardTestMins}`);
  if (r25548 && script.about != null && !script.aboutIncludesSetup && out.setupMins > 0) flags.push(`SET-UP ADDED: Test Tools adds ${out.setupMins} min of set-up to the Build line's ${script.about} - if those minutes already count set-up, end the minutes part "(set-up included)"`);
  if (p.some((x) => x.auto === 'partly' && !x.personSteps.length)) flags.push('PARTLY WITHOUT PERSON STEPS: ' + p.filter((x) => x.auto === 'partly' && !x.personSteps.length).map((x) => x.id).join(','));
  if (p.some((x) => x.auto === 'fully' && !x.autoCarry && !x.autoChecked)) flags.push('FULLY NOT COUNTED (no/old passed date): ' + p.filter((x) => x.auto === 'fully' && !x.autoCarry && !x.autoChecked).map((x) => x.id).join(','));
  if (out.fileAsks.length) flags.push('FILES ASKED OF TESTER: ' + out.fileAsks.length);
  if (out.dataNeeded.length) flags.push('TEST DATA NEEDED: ' + out.dataNeeded.map((d) => d.split(' ')[0]).join(','));
  out.flags = flags;
  print(out, json);
}
function print(out, json) {
  if (json) { console.log(JSON.stringify(out, null, 1)); return; }
  for (const [k, v] of Object.entries(out)) console.log(`${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`);
}
main().catch((e) => { console.error(e.message); process.exit(1); });
