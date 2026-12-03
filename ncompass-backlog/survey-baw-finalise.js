// Finalise the BAW survey run: merge phase-1, recon and verify into batch-300-records.json,
// generate coding-notes HTML, the link plan and the two comments, and print the recon detail.
const fs = require('fs'), path = require('path');
const DIR = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/survey';
const run = JSON.parse(fs.readFileSync(path.join(DIR, 'baw-run.json'), 'utf8'));
const RISK = { low: 1, medium: 2, high: 3 };
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const reconBy = new Map(); for (const g of run.recon) for (const c of g.cards) reconBy.set(c.id, { ...c, area: g.area });
const verBy = new Map(); for (const v of run.verify) for (const c of v.cards) { if (!verBy.has(c.id)) verBy.set(c.id, []); verBy.get(c.id).push({ lens: v.lens, ...c }); }
const dup = run.verdicts.find((v) => v.verdict === 'duplicate');

const records = [], notes = [], detail = [];
for (const e of run.extracted) {
  const r = reconBy.get(e.id), vs = verBy.get(e.id) || [];
  let rec = { id: e.id, title: e.title, summary: e.summary, surfaceTokens: e.surfaceTokens, symptomPhrase: e.symptomPhrase, module: e.module,
    testability: e.testability, deliverableCount: e.deliverableCount, disposition: e.disposition, confidence: e.confidence,
    reviewMins: e.reviewMins, testMins: e.testMins, tokenLoad: e.tokenLoad, hasImages: e.hasImages, flags: e.flags, source: 'phase1', risk: null, area: null };
  if (r) {
    let risk = r.risk, review = r.reviewMins, test = r.testMins; const caveats = [];
    for (const v of vs) if (v.refuted) { caveats.push(v.lens + ': ' + v.reason); if (RISK[v.adjustedRisk] > RISK[risk]) risk = v.adjustedRisk; review = Math.max(review, v.adjustedReviewMins); test = Math.max(test, v.adjustedTestMins); }
    let disp = r.disposition;
    if (disp === 'quick-win' && risk !== 'low') disp = 'standard';
    if (disp === 'project' || disp === 'possibly-done' || disp === 'needs-spec') { /* keep */ }
    rec = { ...rec, disposition: disp, confidence: r.confidence, reviewMins: review, testMins: test, tokenLoad: r.tokenLoad, risk, area: r.area, source: 'recon',
      reconDisposition: r.disposition, reconRisk: r.risk, alreadyDone: r.alreadyDone, schemaChange: r.schemaChange, repo: r.repo, openQuestion: r.openQuestion, caveats,
      testScreen: r.testScreen, testSetup: r.testSetup, dependsOn: r.dependsOn, sharesCodeWith: r.sharesCodeWith, files: r.files, phase1: { disposition: e.disposition, reviewMins: e.reviewMins, testMins: e.testMins, tokenLoad: e.tokenLoad } };
    // coding notes html
    let h = '';
    h += '<p><b>Area:</b> ' + esc(r.area) + (r.repo && !/NCompass Adv/i.test(r.repo) ? ' (repo: ' + esc(r.repo) + ')' : '') + '</p>';
    if (r.files.length) h += '<p><b>Where the code is:</b></p><ul>' + r.files.map((f) => '<li>' + esc(f) + '</li>').join('') + '</ul>';
    h += '<p><b>Approach:</b> ' + esc(r.codingNotes) + '</p>';
    h += '<p><b>Risk:</b> ' + esc(risk) + '. ' + esc(r.riskWhy) + '</p>';
    if (r.schemaChange) h += '<p><b>Schema / shared ID:</b> needs a schema step, setting id or enum value - reserve it on the schema branch first (schema next / schema commit) before any feature-branch work.</p>';
    if (r.alreadyDone !== 'no') h += '<p><b>Already done?</b> ' + esc(r.alreadyDone) + '. ' + esc(r.alreadyDoneEvidence) + '</p>';
    h += '<p><b>Testing:</b> ' + esc(r.testScreen) + ' Setup: ' + esc(r.testSetup) + '</p>';
    if (r.dependsOn.length) h += '<p><b>Depends on:</b> ' + r.dependsOn.map((d) => '#' + d).join(', ') + '</p>';
    if (r.sharesCodeWith.length) h += '<p><b>Shares code with:</b> ' + r.sharesCodeWith.map((d) => '#' + d).join(', ') + ' - build or review together.</p>';
    if (r.openQuestion) h += '<p><b>Open question before coding:</b> ' + esc(r.openQuestion) + '</p>';
    if (caveats.length) h += '<p><b>Reviewer caveats (independent adversarial check):</b></p><ul>' + caveats.map((c) => '<li>' + esc(c) + '</li>').join('') + '</ul>';
    h += '<p><b>Estimate after code read:</b> review ' + review + ' min, test ' + test + ' min, token load ' + r.tokenLoad + 'k.</p>';
    notes.push({ id: e.id, html: h });
    detail.push({ id: e.id, title: e.title, area: r.area, final: { disposition: disp, risk, review, test, tokens: r.tokenLoad }, recon: { disposition: r.disposition, risk: r.risk, review: r.reviewMins, test: r.testMins, done: r.alreadyDone, schema: r.schemaChange, repo: r.repo }, files: r.files, codingNotes: r.codingNotes, riskWhy: r.riskWhy, testScreen: r.testScreen, testSetup: r.testSetup, openQuestion: r.openQuestion, doneEvidence: r.alreadyDoneEvidence, caveats, dependsOn: r.dependsOn, sharesCodeWith: r.sharesCodeWith, verify: vs.map((v) => ({ lens: v.lens, refuted: v.refuted, risk: v.adjustedRisk, review: v.adjustedReviewMins, test: v.adjustedTestMins, reason: v.reason })) });
  }
  if (dup && e.id === dup.b) { rec.disposition = 'duplicate-suspect'; rec.dupOf = dup.a; }
  if (dup && e.id === dup.a && rec.disposition === 'duplicate-suspect') rec.disposition = 'needs-spec';
  records.push(rec);
}
fs.writeFileSync(path.join(DIR, 'batch-300-records.json'), JSON.stringify(records, null, 1));
fs.writeFileSync(path.join(DIR, 'baw-coding-notes.json'), JSON.stringify(notes, null, 1));
fs.writeFileSync(path.join(DIR, 'baw-detail.json'), JSON.stringify(detail, null, 1));

// Link plan: hub-and-spoke per cluster (cap 6, two signals), mesh for the adjudicated duplicate pair.
const links = [];
for (const c of run.cluster.clusters) {
  const spokes = c.ids.filter((i) => i !== c.hub);
  if (dup && c.ids.length === 2 && c.ids.includes(dup.a) && c.ids.includes(dup.b)) { links.push({ hub: dup.a, spokes: [dup.b], mesh: true, why: 'adjudicated duplicate: ' + c.key }); continue; }
  if (c.ids.length > 6) { console.log('REFUSE cluster over cap', c.key); continue; }
  if ((c.signals || []).length < 2) { console.log('REFUSE cluster with <2 signals', c.key); continue; }
  links.push({ hub: c.hub, spokes, mesh: false, why: c.key + ': ' + c.signals.slice(0, 2).join(' | ') });
}
fs.writeFileSync(path.join(DIR, 'baw-links.json'), JSON.stringify(links, null, 1));

const comments = [];
if (dup) comments.push({ id: dup.b, text: 'Automated survey suggestion (Cocoder, 2026-10-11) for a person to confirm: this card appears to be a duplicate of #' + dup.a + ' - same symptom (slow Email PDF from the Sale window) and the same code path. Suggest closing this one in favour of #' + dup.a + ', keeping the Support log attached here as evidence on that card. Evidence: ' + dup.evidence.slice(0, 500) });
const done = records.find((r) => r.alreadyDone === 'yes');
if (done) comments.push({ id: done.id, text: 'Automated survey finding (Cocoder, 2026-10-11) for a person to confirm: the code read suggests this is already delivered. ' + reconBy.get(done.id).alreadyDoneEvidence.slice(0, 700) + ' Open question: ' + (reconBy.get(done.id).openQuestion || '') });
fs.writeFileSync(path.join(DIR, 'baw-comments.json'), JSON.stringify(comments, null, 1));

const tally = {}; for (const r of records) tally[r.disposition] = (tally[r.disposition] || 0) + 1;
console.log('records', records.length, JSON.stringify(tally)); console.log('notes', notes.length, 'links', links.length, 'comments', comments.length);
console.log(JSON.stringify(links, null, 1));
console.log('\nFINAL TABLE (id | title | disp | risk | rev/test/tok | area)');
for (const r of records.sort((a, b) => (a.reviewMins + a.testMins) - (b.reviewMins + b.testMins))) console.log([r.id, r.title.replace(/^BAW[: -]+/, '').slice(0, 46), r.disposition, r.risk || '-', r.reviewMins + '/' + r.testMins + '/' + r.tokenLoad, r.area || '-'].join(' | '));
