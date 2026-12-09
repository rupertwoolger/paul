// Paula control, for any session (the Backlog run session uses it on its ticks):
//   node paula-ctl.js status                 watcher, pause state, today's counts, queue left, last log lines
//   node paula-ctl.js pause [queue|all] [reason...]   queue = stop picking up queue jobs (jobs sent to Paula still run)
//   node paula-ctl.js resume
//   node paula-ctl.js caps [full=<n>] [sorts=<n>]     full answers per day (dailyMaxJobs) / quick sorts per day
//   node paula-ctl.js export-live <outDir>   one JSON per queue outcome since go-live, for the review page's "live"
//                                            collection (ArtifactData batch with file_path); prints the doc ids
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const HERE = __dirname, STATE = process.env.NCSUPPORT_STATE || path.join(HERE, 'state');
const api = require('./support-api.js');
const core = require('./lib/core.js');
const [cmd, ...rest] = process.argv.slice(2);
const read = (f, d) => api.readJson(path.join(STATE, f), d);
const cfgFile = path.join(HERE, 'config.json');

function alive(pid) { try { process.kill(Number(pid), 0); return true; } catch (e) { return e.code === 'EPERM'; } }
function todayRuns() {
  const f = path.join(STATE, 'runs.jsonl'); if (!fs.existsSync(f)) return [];
  const day = core.ukDate();
  return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch (e) { return null; } })
    .filter(r => r && r.at && new Date(r.at).toLocaleDateString('en-CA', { timeZone: 'Europe/London' }) === day);
}

(async () => {
  const cfg = api.loadConfig(cfgFile);
  if (cmd === 'status') {
    const pid = fs.existsSync(path.join(STATE, 'watch.pid')) ? fs.readFileSync(path.join(STATE, 'watch.pid'), 'utf8').trim() : null;
    const l = read(`ledger-${core.ukDate()}.json`, { tokens: 0, runs: 0, jobs: 0 });
    const paused = read('paused.json', null);
    const replied = read('replied.json', {}), sorted = read('sorted.json', {});
    const since = cfg.queue && cfg.queue.newSince ? new Date(cfg.queue.newSince + 'T00:00:00Z') : null;
    const q = Object.entries(replied).filter(([k, v]) => k.endsWith(':Q') && (!since || new Date(v.at) >= since));
    const s = Object.values(sorted).filter(v => !since || new Date(v.at) >= since);
    const runs = todayRuns();
    let left = null;
    try { const qc = { ...cfg, queue: { ...cfg.queue } }; if (core.queueOn(qc)) { const r = await api.listQueueJobs(qc); const todo = r.jobs.filter(j => !replied[j.roundKey]); left = { total: todo.length, new: todo.filter(j => j.isNew).length, sweep: todo.filter(j => !j.isNew).length }; } } catch (e) { left = { error: e.message }; }
    const logTail = fs.existsSync(path.join(STATE, 'watch.log')) ? fs.readFileSync(path.join(STATE, 'watch.log'), 'utf8').trim().split('\n').slice(-8) : [];
    console.log(JSON.stringify({
      watcher: pid ? { pid: Number(pid), running: alive(pid) } : { running: false },
      paused: paused || false,
      queue: { on: core.queueOn(cfg), statuses: cfg.queue.statusCodes, newSince: cfg.queue.newSince || null, fullAnswersPerDay: cfg.dailyMaxJobs, sortsPerDay: cfg.queue.sort && cfg.queue.sort.dailyMax },
      today: { tokens: l.tokens, fullAnswers: l.jobs, sorts: l.sorts || 0, runs: l.runs },
      sinceGoLive: { reviewed: q.length, sortedSkip: s.filter(x => x.action === 'skip').length, routed: s.filter(x => x.action === 'route').length, tidy: s.filter(x => x.action === 'tidy').length,
        fullLooks: q.filter(([, v]) => !v.sorted && !['web-team', 'planned-work', 'report-request', 'feature-request', 'data-fix', 'later-version', 'no-action', 'duplicate', 'sorted'].includes(v.bucket) || false).length,
        tagged: q.filter(([, v]) => v.tagged && v.tagged.length).length },
      queueLeft: left, runsToday: runs.length, logTail }, null, 1));
  } else if (cmd === 'pause') {
    const scope = rest[0] === 'all' ? 'all' : 'queue';
    const reason = rest.slice(rest[0] === 'all' || rest[0] === 'queue' ? 1 : 0).join(' ');
    api.writeJson(path.join(STATE, 'paused.json'), { scope, by: process.env.PAULA_CTL_BY || 'paula-ctl', at: new Date().toISOString(), reason });
    console.log(`paused (${scope}); takes effect at the next poll (within a minute; a job already running finishes first)`);
  } else if (cmd === 'resume') {
    const f = path.join(STATE, 'paused.json'); if (fs.existsSync(f)) fs.unlinkSync(f);
    console.log('resumed; takes effect at the next poll');
  } else if (cmd === 'caps') {
    const c = JSON.parse(fs.readFileSync(cfgFile, 'utf8'));
    for (const a of rest) { const [k, v] = a.split('='); if (k === 'full') c.dailyMaxJobs = Number(v); else if (k === 'sorts') c.queue.sort.dailyMax = Number(v); }
    fs.writeFileSync(cfgFile, JSON.stringify(c, null, 2) + '\n');
    console.log(JSON.stringify({ fullAnswersPerDay: c.dailyMaxJobs, sortsPerDay: c.queue.sort.dailyMax }));
  } else if (cmd === 'export-live') {
    const out = rest[0]; if (!out) throw new Error('export-live needs an output folder');
    fs.mkdirSync(out, { recursive: true });
    const replied = read('replied.json', {}), sorted = read('sorted.json', {});
    const since = cfg.queue.newSince ? new Date(cfg.queue.newSince + 'T00:00:00Z') : new Date(0);
    const keys = new Set([...Object.keys(replied).filter(k => k.endsWith(':Q') || /:A:/.test(k) && replied[k].mode === 'queue'), ...Object.keys(sorted)]);
    const rows = [];
    for (const k of keys) {
      const r = replied[k] || {}, s = sorted[k] || {}, at = r.at || s.at;
      if (!at || new Date(at) < since) continue;
      rows.push({ key: k, code: Number(k.split(':')[0]), at, isNew: !!s.isNew, path: s.action || (r.mode === 'queue' ? 'full' : null), kind: s.kind || null, duplicateOf: s.duplicateOf || null,
        bucket: r.bucket || s.bucket || null, confidence: r.confidence || s.confidence || null, why: s.why || '', posted: r.savedRecordCode ? true : false, entry: r.savedRecordCode || null, draftEntry: r.draftEntry || null,
        statusSetTo: r.statusSetTo ?? null, reassignedTo: r.reassignedTo ?? null, tagged: r.tagged || null, recheck: /:A:/.test(k) });
    }
    const codes = [...new Set(rows.map(r => r.code))];
    const jobs = codes.length ? await api.getServiceJobs(cfg, { codes, loadEntries: false }) : [];
    const by = new Map(jobs.map(j => [j.code, j]));
    for (const r of rows) {
      const j = by.get(r.code); r.number = j ? String(j.number) : ''; r.title = j ? core.cleanEntryText(j.fault, 160) : ''; r.statusNow = j ? j.statusDescription : ''; r.assignedNow = j ? (j.assignedToName || '').trim() : '';
      const id = r.key.replace(/[^A-Za-z0-9_\-.~@+]/g, '_'); // no ':' - it is not allowed in Windows file names
      fs.writeFileSync(path.join(out, id + '.json'), JSON.stringify(r));
    }
    console.log(JSON.stringify({ docs: rows.length, ids: rows.map(r => r.key.replace(/[^A-Za-z0-9_\-.~@+]/g, '_')) }));
  } else {
    console.log('usage: node paula-ctl.js status | pause [queue|all] [reason] | resume | caps [full=<n>] [sorts=<n>] | export-live <outDir>');
  }
})().catch(e => { console.error('paula-ctl: ' + e.message); process.exit(1); });
