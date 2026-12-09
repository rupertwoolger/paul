// After card 25335 is deployed: check the live API does what Paula relies on. Changes nothing on any job -
// the only write call is Post_RecordTags with a record type that does not exist, which the API must refuse.
//   node api-check.js
const path = require('path');
const api = require('./support-api.js');
const core = require('./lib/core.js');

const NEW_JOB = -1;
const results = [];
const check = (name, ok, detail) => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' - ' + detail : ''}`); };

(async () => {
  const cfg = api.loadConfig();
  const t = cfg.tags || {};

  // 1. Tags come back on jobs when asked, and not when not asked.
  const withTags = await api.getServiceJobs(cfg, { statusCode: NEW_JOB, includeCompleted: false, loadEntries: false, loadTags: true });
  check('LoadTags returns a Tags list on every job', withTags.length && withTags.every(j => Array.isArray(j.tags)), `${withTags.length} New Job jobs, ${withTags.filter(j => j.tags && j.tags.length).length} with tags`);
  const noTags = await api.getServiceJobs(cfg, { statusCode: NEW_JOB, includeCompleted: false, loadEntries: false });
  check('No LoadTags: same jobs as with it', noTags.length === withTags.length, `${noTags.length} vs ${withTags.length}`);

  // 2. Several statuses in one call.
  const pair = await api.getServiceJobs(cfg, { statusCodes: [NEW_JOB, 47], includeCompleted: false, loadEntries: false });
  const statuses = new Set(pair.map(j => j.statusCode));
  check('StatusCodes returns only jobs at the listed statuses', pair.length && [...statuses].every(s => s === NEW_JOB || s === 47), `${pair.length} jobs at ${[...statuses].join(', ')}`);

  // 3. Tag filter "contains none" with the AutoAnswered tag leaves out jobs carrying it (none yet is fine).
  if (t.autoAnswered) {
    const none = await api.getServiceJobs(cfg, { statusCode: NEW_JOB, includeCompleted: false, loadEntries: false, loadTags: true, tagCodes: [t.autoAnswered], tagFilterMode: 3 });
    const leaked = none.filter(j => (j.tags || []).some(x => x.code === Number(t.autoAnswered)));
    check('TagFilterMode 3 leaves out tagged jobs', leaked.length === 0, `${none.length} returned, ${leaked.length} carrying AutoAnswered`);
    const any = await api.getServiceJobs(cfg, { statusCode: NEW_JOB, includeCompleted: true, dateFrom: core.dateNumToISO(core.isoToDateNum(core.ukDate()) - 30), loadEntries: false, loadTags: true, tagCodes: [t.autoAnswered], tagFilterMode: 1 });
    check('TagFilterMode 1 returns only tagged jobs', any.every(j => (j.tags || []).some(x => x.code === Number(t.autoAnswered))), `${any.length} returned`);
  }

  // 4. Post_RecordTags exists and refuses a record type it does not know, writing nothing.
  const bad = await api.postRecordTags(cfg, 'NotARecordType', 1, [], []);
  check('Post_RecordTags refuses an unknown record type', !bad.ok && !/fixture|no method|not found|404|500/i.test(bad.error || ''), bad.error);

  // 5. The queue list Paula uses, at New Job, for the Support teams.
  const qcfg = { ...cfg, queue: { ...cfg.queue, statusCodes: [NEW_JOB] } };
  const q = await api.listQueueJobs(qcfg);
  check('Queue list reads tags (tag exclusion active)', q.tagsAvailable === true, `${q.jobs.length} jobs Paula would review, oldest first: ${q.jobs.slice(0, 5).map(j => j.number).join(', ')}`);

  const failed = results.filter(r => !r.ok).length;
  console.log(failed ? `\n${failed} check(s) FAILED` : '\nAll checks passed');
  process.exitCode = failed ? 1 : 0;
})().catch(e => { console.error('api-check error: ' + e.message); process.exit(2); });
