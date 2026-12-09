// Backlog tidy-up, step 3: apply the actions people confirmed on the review page. Dry run unless --apply.
//   node tidy/tidy-apply.js <decisions.json> [--apply]
// decisions.json: [{ code, action: 'pending-auto-close'|'close'|'chase'|'leave', note, byName }] exported from the page's
// "tidydecisions" collection. A job is skipped if its status or last entry changed since Paula checked it, so a
// decision made on stale information is never applied. Every entry is hidden on the job (makeEntry).
const fs = require('fs'), path = require('path');
process.env.NCSUPPORT_STATE = process.env.NCSUPPORT_STATE || path.join(__dirname, 'state');
const api = require('../support-api.js');
const core = require('../lib/core.js');

const ACTIONS = {
  'pending-auto-close': { statusCode: 100000075, label: 'moved to Pending Auto Close' },
  'close': { statusCode: 67, label: 'closed as Completed - Other' },
  'chase': { statusCode: 43, label: 'moved to Calculus To Follow Up With Customer (Call Required) for one more chase' },
  // The API cannot email an entry: the chase email goes on as its own entry and an engineer sends it with Email Entry.
  'chase-email': { statusCode: 100000107, label: 'chase email added as the previous entry - check it, select it and press Email Entry, then set the status to Customer Action Required' },
};
const args = process.argv.slice(2), APPLY = args.includes('--apply');
const decisions = JSON.parse(fs.readFileSync(args.find(a => !a.startsWith('--')), 'utf8'));
const checked = JSON.parse(fs.readFileSync(path.join(__dirname, 'state', 'checked.json'), 'utf8'));
const doneFile = path.join(__dirname, 'state', 'applied.json');
const done = fs.existsSync(doneFile) ? JSON.parse(fs.readFileSync(doneFile, 'utf8')) : {};

(async () => {
  const cfg = api.loadConfig();
  const copilot = Number(cfg.api.copilotSupportSalespersonCode);
  for (const d of decisions) {
    const p = checked[d.code], act = ACTIONS[d.action];
    const tag = `SJ ${p ? p.number : d.code}`;
    if (!p) { console.log(`${tag}: no proposal - skipped`); continue; }
    if (done[d.code]) { console.log(`${tag}: already applied (${done[d.code].action}) - skipped`); continue; }
    if (d.action === 'leave') { console.log(`${tag}: leave open - nothing to do`); continue; }
    if (!act) { console.log(`${tag}: unknown action ${d.action} - skipped`); continue; }
    const [j] = await api.getServiceJobs(cfg, { codes: [Number(d.code)], loadEntries: true });
    const people = j.entries.filter(e => e.authorCode !== copilot && e.text).sort((a, b) => a.dateNum - b.dateNum || a.timeNum - b.timeNum || a.code - b.code);
    const last = people[people.length - 1];
    const changed = j.statusCode !== p.statusCode ? `status is now ${j.statusDescription}` : (last && p.lastEntry && last.code !== p.lastEntry.code ? `a new entry was added on ${core.dateNumToISO(last.dateNum)} by ${(last.authorName || '').trim()}` : null);
    if (changed) { console.log(`${tag}: CHANGED since Paula checked it (${changed}) - skipped`); continue; }
    const text = `Backlog tidy-up, confirmed by ${d.byName || 'Support'}: ${act.label}. ${p.check.why || ''}${d.note ? '\n\nNote: ' + d.note : ''}`.trim();
    if (d.action === 'chase-email' && !(p.check && p.check.draft)) { console.log(`${tag}: no chase email drafted - skipped`); continue; }
    if (!APPLY) { console.log(`${tag}: WOULD ${d.action === 'chase-email' ? 'add the chase email entry, then ' : ''}post hidden entry and set status ${act.statusCode} | ${text.replace(/\s+/g, ' ').slice(0, 140)}`); continue; }
    if (d.action === 'chase-email') {
      const em = await api.postEntryRaw(cfg, api.makeEntry(cfg.api, d.code, p.check.draft));
      if (!em.ok) { console.log(`${tag}: chase email NOT added - ${em.error}`); continue; }
      console.log(`${tag}: chase email added (entry ${em.savedRecordCode})`);
    }
    const res = await api.postEntryRaw(cfg, api.makeEntry(cfg.api, d.code, text, { statusCode: act.statusCode }));
    console.log(`${tag}: ${res.ok ? 'applied (entry ' + res.savedRecordCode + ')' : 'FAILED - ' + res.error}`);
    if (res.ok) { done[d.code] = { action: d.action, at: new Date().toISOString(), entry: res.savedRecordCode, by: d.byName || null }; fs.writeFileSync(doneFile, JSON.stringify(done, null, 1)); }
  }
  if (!APPLY) console.log('\nDry run - nothing posted. Add --apply to post.');
})().catch(e => { console.error(e.message); process.exit(1); });
