// Assemble the BAW survey run from the workflow journal (full agent return values) into
// survey/baw-run.json, and print a compact per-card table.
const fs = require('fs'), path = require('path');
const J = process.argv[2];
const DIR = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/survey';
const lines = fs.readFileSync(J, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const started = new Map();
for (const l of lines) if (l.type === 'started') started.set(l.agentId, { label: l.label, phase: l.phase });
const results = [];
for (const l of lines) if (l.type === 'result') results.push({ ...started.get(l.agentId), result: l.result });

const extracted = results.filter((r) => r.phase === 'Extract').flatMap((r) => r.result.records);
const cluster = results.find((r) => r.label === 'cluster').result;
const verdicts = results.filter((r) => /^adjudicate:/.test(r.label)).map((r) => r.result);
const recon = results.filter((r) => r.phase === 'Recon').map((r) => ({ area: r.label.replace(/^recon:/, ''), cards: r.result.cards }));
const verify = results.filter((r) => r.phase === 'Verify').map((r) => { const m = /^verify:(\w+):(.*)$/.exec(r.label); return { lens: m[1], area: m[2], cards: r.result.cards }; });

const out = { assembledAt: '2026-10-11', extracted, cluster, verdicts, recon, verify };
fs.writeFileSync(path.join(DIR, 'baw-run.json'), JSON.stringify(out, null, 1));

const reconBy = new Map(); for (const g of recon) for (const c of g.cards) reconBy.set(c.id, { ...c, area: g.area });
const verBy = new Map(); for (const v of verify) for (const c of v.cards) { if (!verBy.has(c.id)) verBy.set(c.id, []); verBy.get(c.id).push({ lens: v.lens, ...c }); }

console.log('extracted', extracted.length, '| clusters', cluster.clusters.length, '| dupPairs', cluster.dupPairs.length, '| recon groups', recon.length, 'cards', reconBy.size, '| verify agents', verify.length);
console.log('\nID | title | P1 disp (rev/test/tok) | RECON area | done | risk | disp (rev/test/tok) conf | schema | repo | VERIFY scope/shipped refuted?');
for (const e of extracted) {
  const r = reconBy.get(e.id); const v = verBy.get(e.id) || [];
  const vs = v.map((x) => x.lens[0] + (x.refuted ? '!' : 'ok') + '(' + x.adjustedRisk + ' ' + x.adjustedReviewMins + '/' + x.adjustedTestMins + ')').join(' ');
  console.log([e.id, e.title.replace(/^BAW[: -]+/, '').slice(0, 48), e.disposition + ' (' + e.reviewMins + '/' + e.testMins + '/' + e.tokenLoad + ')',
    r ? r.area.slice(0, 22) : '-', r ? r.alreadyDone : '-', r ? r.risk : '-', r ? r.disposition + ' (' + r.reviewMins + '/' + r.testMins + '/' + r.tokenLoad + ') ' + r.confidence : '-', r ? r.schemaChange : '-', r ? r.repo.slice(0, 12) : '-', vs].join(' | '));
}
console.log('\nCLUSTERS'); for (const c of cluster.clusters) console.log(c.key, '|', c.area, '|', c.ids.join(','), '| hub', c.hub, '| together', c.deliverTogether, '|', c.note.slice(0, 120));
console.log('\nDUP VERDICTS'); for (const v of verdicts) console.log(JSON.stringify(v).slice(0, 400));
console.log('\nEXCLUDED FROM RECON'); for (const x of cluster.excludedFromRecon) console.log(x.id, x.why.slice(0, 120));
console.log('\nVERIFY REFUTATIONS');
for (const [id, vs] of verBy) for (const x of vs) if (x.refuted) console.log(id, x.lens, '::', x.reason.slice(0, 220));
console.log('\nOPEN QUESTIONS / DONE EVIDENCE');
for (const [id, r] of reconBy) { if (r.openQuestion) console.log(id, 'Q:', r.openQuestion.slice(0, 200)); if (r.alreadyDone !== 'no') console.log(id, 'DONE?', r.alreadyDone, '::', r.alreadyDoneEvidence.slice(0, 220)); }
