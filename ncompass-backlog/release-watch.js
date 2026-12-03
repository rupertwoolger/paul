#!/usr/bin/env node
// release-watch.js - notices a release the moment it is made, for backlog-watch.js (release runbook, Rupert 1 Dec 2026).
//
// Two signals, both cheap and both non-blocking (async HTTPS only, never execSync):
//   1. A release: someone pushes a commit to releases/<N> (NCompass) or releases/51.11.NN (Sync Tool) that sets
//      ReleaseStage = "R". Every check reads the release branch heads with ONE refs call per repo; only a head that
//      moved has its modGlobal.vb read (one items call at the new commit). A branch whose stage goes from anything
//      else to "R" - or a new branch first seen at "R" after the seed - wakes the session ONCE:
//        {"reason":"release","repo":"NC","branch":"releases/1121","version":"11.21","commit":"<sha>","at":"..."}
//      A hotfix (BuildNumber bumped on a branch already at "R") never wakes it again. Who pushed is not checked.
//   2. Published: a new succeeded run of "Publish NCompass release to WebUpdate" (config releaseRunbook.publishPipelineId,
//      49) with action "publish" wakes it once per run:
//        {"reason":"release-published","repo":"NC","label":"11.21.00","version":"11.21","buildId":6701,"branch":"releases/1121",...}
//   More than one at once: the first is the wake, the rest ride along in "more".
// The wake is recorded in release-watch-state.json BEFORE it is printed, so a re-armed watcher never wakes twice;
// the runbook's own state file is what a crashed session resumes from.
//
// Used by backlog-watch.js:  require('./release-watch').start(onWake, log)  - one timer, every
// config.releaseRunbook.watchMinutes (default 2), in and out of working hours.
//
// CLI (testing):
//   node release-watch.js --once [--dry-run] [--simulate NC:releases/1121] [--state <file>]
//        one check; prints the wake (or {"reason":"no-change"}); --dry-run writes no state; --simulate treats that
//        branch as having just gone to "R" (implies --dry-run).
//   node release-watch.js --seed [--state <file>]
//        record every head, stage and publish run as already seen (first install). A first check with no state file
//        seeds itself the same way, so installing never wakes the session for an old release.
const fs = require('fs'), path = require('path'), https = require('https'), cp = require('child_process');
const H = __dirname;
const DEFAULT_STATE = path.join(H, 'release-watch-state.json');
const ORG = 'findesolutions.visualstudio.com';
const REPOS = [
  { key: 'NC', project: 'NCompass Advanced Retail', repo: 'NCompass Advanced Retail', file: 'Libraries/NCompassLib/modGlobal.vb', prefix: 'releases/' },
  { key: 'ST', project: 'Magento Sync Tool', repo: 'Magento Sync Tool', file: 'MagentoAPILink.Common/ModGlobal.vb', prefix: 'releases/51.' },
];

// releases/1121 -> 1121 ; releases/51.11.21 -> 1121 ; anything else (releases/17138-x) -> null
function releaseNumber(name, prefix) {
  if (!name.startsWith(prefix)) return null;
  const v = name.slice(prefix.length).replace(/\./g, '');
  return /^\d{4}$/.test(v) ? Number(v) : null;
}
const versionOf = n => `${Math.floor(n / 100)}.${String(n % 100).padStart(2, '0')}`;
function stageOf(text) { const m = /Const ReleaseStage As String = "([^"]*)"/.exec(text || ''); return m ? m[1] : null; }

let patCache = null;
function botPat() {
  if (process.env.DEVOPS_LINK_PAT) return process.env.DEVOPS_LINK_PAT;
  if (patCache === null) {
    try { patCache = cp.execSync('powershell -NoProfile -Command "[Environment]::GetEnvironmentVariable(\'DEVOPS_LINK_PAT\',\'User\')"', { encoding: 'utf8', windowsHide: true }).trim(); } catch { patCache = ''; }
  }
  return patCache;
}
function get(p) {
  return new Promise((resolve, reject) => {
    const req = https.request({ host: ORG, path: p, method: 'GET', headers: { Authorization: 'Basic ' + Buffer.from(':' + botPat()).toString('base64'), Accept: 'application/json' }, timeout: 60000 }, res => {
      let d = ''; res.setEncoding('utf8'); res.on('data', c => d += c);
      res.on('end', () => { if (res.statusCode >= 300) return reject(Object.assign(new Error(`HTTP ${res.statusCode} ${p.slice(0, 120)}`), { status: res.statusCode })); try { resolve(JSON.parse(d)); } catch (e) { reject(new Error(`bad JSON from ${p.slice(0, 120)}`)); } });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject); req.end();
  });
}
const enc = encodeURIComponent;
// The real Azure DevOps calls; tests pass their own object with the same three functions.
const liveApi = {
  async heads(r) {
    const j = await get(`/${enc(r.project)}/_apis/git/repositories/${enc(r.repo)}/refs?filter=${enc('heads/' + r.prefix)}&api-version=7.0`);
    return (j.value || []).map(x => ({ name: x.name.replace(/^refs\/heads\//, ''), sha: x.objectId }));
  },
  async fileAt(r, sha) {   // an old branch without the file (404) has no stage
    let j; try { j = await get(`/${enc(r.project)}/_apis/git/repositories/${enc(r.repo)}/items?path=${enc(r.file)}&versionDescriptor.version=${sha}&versionDescriptor.versionType=commit&includeContent=true&api-version=7.0`); } catch (e) { if (e.status === 404) return ''; throw e; }
    return j.content || '';
  },
  async publishRuns(defId) {
    const j = await get(`/${enc('NCompass Advanced Retail')}/_apis/build/builds?definitions=${defId}&resultFilter=succeeded&$top=10&api-version=7.0`);
    return (j.value || []).map(b => ({ id: b.id, branch: String(b.sourceBranch || '').replace(/^refs\/heads\//, ''), finishTime: b.finishTime, params: b.templateParameters || {} }));
  },
};

function readJson(f, dflt) { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, '')); } catch { return dflt; } }
function config() { return readJson(path.join(H, 'config.json'), {}).releaseRunbook || {}; }

// One check. Returns {wakes: [...], state, seeded}. Writes the state file unless dryRun.
async function check(opts = {}) {
  const api = opts.api || liveApi, statePath = opts.statePath || DEFAULT_STATE, now = opts.now || new Date().toISOString();
  const cfg = opts.config || config();
  let state = readJson(statePath, null);
  const seeding = !!opts.seed || !state;
  if (!state || opts.seed) state = { heads: {}, woken: {}, publishSeen: [], seededAt: now };
  state.heads = state.heads || {}; state.woken = state.woken || {}; state.publishSeen = state.publishSeen || [];
  const sim = opts.simulate ? String(opts.simulate) : null;   // "NC:releases/1121"
  const wakes = [];
  for (const r of REPOS) {
    const known = state.heads[r.key] = state.heads[r.key] || {};
    const heads = (await api.heads(r)).filter(h => releaseNumber(h.name, r.prefix) !== null);
    for (const h of heads) {
      const prev = known[h.name];
      let stage = prev ? prev.stage : null;
      if (!prev || prev.sha !== h.sha) stage = stageOf(await api.fileAt(r, h.sha));
      let prevStage = prev ? prev.stage : null;
      const id = `${r.key} ${h.name}`;
      if (sim === `${r.key}:${h.name}`) { stage = 'R'; prevStage = 'PR'; delete state.woken[id]; }
      known[h.name] = { sha: h.sha, stage, seenAt: prev && prev.sha === h.sha ? prev.seenAt : now };
      if (stage !== 'R' || state.woken[id]) continue;
      if (seeding) { state.woken[id] = { commit: h.sha, at: now, seeded: true }; continue; }
      // A branch already at R when last seen (and not woken) was R before this watcher knew it: no wake.
      if (prev && prevStage === 'R') { state.woken[id] = { commit: h.sha, at: now, alreadyR: true }; continue; }
      const n = releaseNumber(h.name, r.prefix);
      state.woken[id] = { commit: h.sha, at: now };
      wakes.push({ reason: 'release', repo: r.key, branch: h.name, version: versionOf(n), commit: h.sha, at: now, simulated: sim ? true : undefined });
    }
  }
  const defId = Number(cfg.publishPipelineId || 49);
  if (defId) {
    const runs = (await api.publishRuns(defId)).filter(b => String(b.params.action || '').trim() === 'publish');
    for (const b of runs.sort((x, y) => x.id - y.id)) {
      if (state.publishSeen.includes(b.id)) continue;
      state.publishSeen.push(b.id);
      if (seeding) continue;
      const label = String(b.params.buildLabel || '').trim();
      const m = /^(\d+)\.(\d\d)/.exec(label);
      wakes.push({ reason: 'release-published', repo: 'NC', label, version: m ? `${m[1]}.${m[2]}` : null, buildId: b.id, branch: b.branch, finishTime: b.finishTime, at: now });
    }
    state.publishSeen = state.publishSeen.slice(-200);
  }
  state.lastCheckAt = now;
  if (!opts.dryRun && !sim) fs.writeFileSync(statePath, JSON.stringify(state, null, 2));
  return { wakes, state, seeded: seeding };
}
function wakeLine(wakes) { if (!wakes.length) return null; const [first, ...more] = wakes; return more.length ? { ...first, more } : first; }

// For backlog-watch.js: check now and every watchMinutes; call onWake(line) once with the first wake. Never throws,
// never blocks the caller's loop; one check at a time.
function start(onWake, log = () => {}, opts = {}) {
  let running = false, done = false;
  const tick = () => {
    if (running || done) return;
    running = true;
    check(opts).then(({ wakes, seeded }) => {
      running = false;
      if (seeded) log('release-watch: seeded (no wake for releases made before now)');
      const line = wakeLine(wakes);
      if (line && !done) { done = true; log(`release-watch: wake ${JSON.stringify(line).slice(0, 300)}`); onWake(line); }
    }).catch(e => { running = false; log(`release-watch: check failed: ${String(e.message || e).slice(0, 200)}`); });
  };
  const minutes = Math.max(1, Number((opts.config || config()).watchMinutes) || 2);
  const timer = setInterval(tick, minutes * 60e3); if (timer.unref) timer.unref();
  tick();
  return { stop() { done = true; clearInterval(timer); } };
}

module.exports = { check, start, wakeLine, releaseNumber, versionOf, stageOf, REPOS, DEFAULT_STATE };

if (require.main === module) {
  const a = process.argv.slice(2), val = f => { const i = a.indexOf(f); return i >= 0 ? a[i + 1] : null; };
  const statePath = val('--state') || DEFAULT_STATE;
  (async () => {
    try {
      if (a.includes('--seed')) { const r = await check({ seed: true, statePath }); console.log(JSON.stringify({ reason: 'seeded', state: statePath, woken: Object.keys(r.state.woken), publishSeen: r.state.publishSeen.length })); return; }
      const r = await check({ statePath, dryRun: a.includes('--dry-run'), simulate: val('--simulate') });
      console.log(JSON.stringify(wakeLine(r.wakes) || { reason: 'no-change', seeded: r.seeded, at: r.state.lastCheckAt }));
    } catch (e) { console.log(JSON.stringify({ reason: 'error', error: String(e.message || e) })); process.exit(1); }
  })();
}
