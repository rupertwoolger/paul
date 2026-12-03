#!/usr/bin/env node
// release-runbook.js - everything the loop does when a release is made (Rupert approved 1 Dec 2026).
//
// The watcher (release-watch.js, inside backlog-watch.js) wakes the session with
//   {"reason":"release","repo":"NC","branch":"releases/1121","version":"11.21","commit":"<sha>"}
// and the session runs:
//   node release-runbook.js --wake '<that JSON line>'        (or --repo NC --branch releases/1121 [--commit <sha>])
// Six steps, in order. Every step is idempotent and its result is written to the state file, so a re-run resumes:
// a step already "done" is not run again; a step that stopped is run again from the top.
//   1 rollover      release-rollover.ps1 (cuts releases/<N+1> if missing, retargets PRs, fixes PR branches at "R"),
//                   then checks releases/<N+1> exists at PR-stage values (ReleaseStage "PR", NCompass BuildNumber Nothing).
//   2 forwardMerge  merges releases/<N> into releases/<N+1> with the version lines put back to <N+1>'s PR-stage values
//                   (a release commit merges SILENTLY - the lines are apart - so they are always forced, not just on a
//                   conflict). Built at object level: no worktree, no checkout (C: is ~90% full). A real conflict stops
//                   with the files listed. config.json releaseRunbook.forwardMerge: "ask" (default) prepares the merge
//                   commit and stops for Rupert's or Joe's OK - re-run with --approve-forward-merge to push it;
//                   "auto" pushes at once. Pushed as the bot (Cocoder), fast-forward only, never forced.
//   3 schemaBranch  NCompass only: backlog.json runSchemaBranch (+ runReleaseBranches, which also moves the Release Runway
//                   config RR.schemaBranch/schemaDigits), ~/.devops-link/config.json baseBranch, and C:\Work\nc-schema
//                   detached at origin/releases/<N+1> under C:\Temp\nc-schema.lock. Lists, never edits: skill/brief lines
//                   that still name the old schema branch, memory notes that do, and the runway's timelineRelease.
//   4 prs           every PR still into releases/<N> (bar the release's own housekeeping branches) is retargeted by
//                   rollover; then every active PR into <N+1> is test-merged. Cocoder's own PRs whose only conflict is
//                   the version lines get the target merged in (and pushed); a real conflict is listed for a conflict
//                   agent (proactive-pr-conflict-merges). Other people's PRs: listed only. A merge that would carry
//                   ReleaseStage "R" into <N+1> is flagged (rollover's stage fix handles the branch).
//   5 cards         devops-link pending-version sweep; then lists open cards on Coding Version <N> whose code is not in
//                   releases/<N>, for Rupert to move to <N+1> or hotfix. Writes nothing to them.
//   6 refresh       baw-refresh.ps1, a Release Runway refresh request, a Run Log entry (kind note) and a short summary
//                   for Rupert and Joe - files the session sends/writes (the script has no Artifact tools).
// Second signal (the watcher's {"reason":"release-published",...}):
//   node release-runbook.js --published --label 11.21.00 --build-id 6701
//   records "published" against the release and runs the after-release steps that need no one's decision.
//
// --dry-run [--simulate]  print what every step would do; writes NOTHING to git or Azure DevOps (fetches only; merge
//                         objects go to a scratch object store) and nothing to the live state, backlog.json or configs.
//                         --simulate treats releases/<N> as released although origin still says "PR".
// Output: one JSON line per step, then one summary line. Exit 0 all done; 2 stopped (approval, conflict, lock);
// 1 an error. Files: <state>\release-runbook\<repo>-<N>\ (dry runs: triage-tmp\runbook\dry-<repo>-<N>\):
// state.json, steps.jsonl, runlog-entry.json, summary.md.
const fs = require('fs'), path = require('path'), cp = require('child_process'), https = require('https'), os = require('os');
const H = __dirname;
const HOME = os.homedir();
const ORG = 'findesolutions.visualstudio.com';
const BOT = { name: 'Cocoder', email: 'cocoding@findesolutions.com' };
const SCHEMA_WT = 'C:\\Work\\nc-schema', SCHEMA_LOCK = 'C:\\Temp\\nc-schema.lock';
const MEMORY = path.join(HOME, '.claude', 'projects', 'c--Users-RupertWoolger-source-repos-NCompass-Advanced-Retail', 'memory');
const PATHPREFIX = ['C:\\Program Files\\nodejs', path.join(process.env.APPDATA || '', 'npm'), path.join(process.env.LOCALAPPDATA || '', 'Programs\\Git\\cmd')].join(';');
process.env.Path = PATHPREFIX + ';' + (process.env.Path || process.env.PATH || '');

const STAGE_RE = /(Public Const ReleaseStage As String = )"([^"]*)"/;
const REPOS = {
  NC: { key: 'NC', name: 'NCompass', worktree: 'C:\\Work\\nc-agent', project: 'NCompass Advanced Retail', repo: 'NCompass Advanced Retail',
        file: 'Libraries/NCompassLib/modGlobal.vb', prefix: 'releases/', schema: true,
        majorRe: /(Public Const MajorVersion As Integer = )(\d+)/, buildRe: /(Public ReadOnly BuildNumber As Integer\? = )(\w+)/, prBuild: 'Nothing' },
  ST: { key: 'ST', name: 'Sync Tool', worktree: 'C:\\Work\\st-agent', project: 'Magento Sync Tool', repo: 'Magento Sync Tool',
        file: 'MagentoAPILink.Common/ModGlobal.vb', prefix: 'releases/51.', schema: false,
        majorRe: /(Public Const NCompassMajorVersion As Integer = )(\d+)/, buildRe: /(Public Const BuildNumber As Integer = )(\d+)/, prBuild: null },
};
// Local clones for ancestry checks on cards' PRs (by Azure DevOps repository name).
const CLONES = { 'NCompass Advanced Retail': 'C:\\Work\\nc-agent', 'Magento Sync Tool': 'C:\\Work\\st-agent', 'ncompass.mobile11': 'C:\\Work\\nc-agent-ncm', 'ncompass.was2': 'C:\\Work\\nc-agent-was' };

// ---------- pure helpers (tested) ----------
function releaseNumber(name, prefix) {          // releases/1121 -> 1121 ; releases/51.11.21 -> 1121
  if (!name || !name.startsWith(prefix)) return null;
  const v = name.slice(prefix.length).replace(/\./g, '');
  return /^\d{4}$/.test(v) ? Number(v) : null;
}
function anyReleaseNumber(branch) {              // any repo's release branch -> number (releases/51.11.21 -> 1121)
  const m = /^releases\/(?:51\.)?(\d\d)\.?(\d\d)$/.exec(branch || '');
  return m ? Number(m[1] + m[2]) : null;
}
function nextNumber(n) { const maj = Math.floor(n / 100); let min = n % 100 + 1; return min > 99 ? (maj + 1) * 100 : maj * 100 + min; }
function branchName(n, R) { return R.key === 'ST' ? `releases/51.${Math.floor(n / 100)}.${String(n % 100).padStart(2, '0')}` : `releases/${n}`; }
const versionOf = n => `${Math.floor(n / 100)}.${String(n % 100).padStart(2, '0')}`;
function versionValues(text, R) {
  const s = STAGE_RE.exec(text), b = R.buildRe.exec(text), m = R.majorRe.exec(text);
  return { stage: s ? s[2] : null, build: b ? b[2] : null, major: m ? m[2] : null };
}
function setVersionValues(text, R, v) {
  let t = text;
  if (v.stage != null) t = t.replace(STAGE_RE, (_, p) => `${p}"${v.stage}"`);
  if (v.build != null) t = t.replace(R.buildRe, (_, p) => `${p}${v.build}`);
  if (v.major != null) t = t.replace(R.majorRe, (_, p) => `${p}${v.major}`);
  return t;
}
// The values releases/<N+1> must carry after any merge into it: PR stage, NCompass BuildNumber Nothing, its own major.
function prStageValues(oursText, R) { const o = versionValues(oursText, R); return { stage: 'PR', build: R.prBuild != null ? R.prBuild : o.build, major: o.major }; }
function parseMergeTree(stdout) {
  const lines = String(stdout || '').split(/\r?\n/);
  const tree = (lines[0] || '').trim(), files = [];
  for (let i = 1; i < lines.length && lines[i] !== ''; i++) files.push(lines[i].trim());
  return { tree, files };
}
function parseRollover(text) {
  const line = String(text || '').trim().split(/\r?\n/).filter(l => l.trim().startsWith('{')).pop();
  try { return JSON.parse(line); } catch { return null; }
}
function retargetsFrom(rollover, repoKey) {     // "NC PR 4101 would go releases/1121 -> releases/1122" / "NC PR 4101 releases/1121 -> releases/1122"
  return ((rollover && rollover.retargeted) || []).map(s => /^(\w+) PR (\d+) (?:would go )?(\S+) -> (\S+)/.exec(s)).filter(m => m && m[1] === repoKey)
    .map(m => ({ prId: Number(m[2]), from: m[3], to: m[4] }));
}
function classifyCard(card, version, n, isAncestor) {
  // card: {prs:[{id,status,target,repo,mergeCommit}]}; returns {merged:boolean, reason}
  const rel = card.prs.filter(p => anyReleaseNumber(p.target) !== null);
  const done = rel.filter(p => p.status === 'completed' && anyReleaseNumber(p.target) <= n);
  const active = card.prs.filter(p => p.status === 'active');
  // merged straight into <N> counts as in it; one merged into an older release must have been forward-merged
  const notForward = done.filter(p => anyReleaseNumber(p.target) < n && isAncestor && isAncestor(p) === false);
  if (done.length && !active.length && notForward.length < done.length) return { merged: true };
  if (done.length && !active.length) return { merged: false, reason: `merged into ${[...new Set(notForward.map(p => p.target))].join(', ')} but not yet forward-merged into the ${version} branch` };
  if (active.length) return { merged: false, reason: (done.length ? 'partly merged; ' : '') + 'PR still open: ' + active.map(p => `${p.id} -> ${p.target}`).join(', ') };
  const later = rel.filter(p => p.status === 'completed');
  if (later.length) return { merged: false, reason: 'merged only into a later release: ' + later.map(p => `${p.id} -> ${p.target}`).join(', ') };
  if (card.prs.some(p => p.status === 'abandoned')) return { merged: false, reason: 'only abandoned PRs' };
  return { merged: false, reason: card.prs.length ? 'no PR into a release branch' : 'no PR linked' };
}
function stamp(d = new Date()) { const p = x => String(x).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`; }
function isoLocal(d = new Date()) { const off = -d.getTimezoneOffset(), s = off >= 0 ? '+' : '-', p = x => String(Math.floor(Math.abs(x))).padStart(2, '0'); return new Date(d.getTime() + off * 60e3).toISOString().slice(0, 19) + s + p(off / 60) + ':' + p(off % 60); }

// ---------- process helpers ----------
function run(cmd, args, o = {}) {
  const r = cp.spawnSync(cmd, args, { cwd: o.cwd, env: { ...process.env, ...(o.env || {}) }, encoding: o.buffer ? 'buffer' : 'utf8', input: o.input, maxBuffer: 512 * 1024 * 1024, windowsHide: true, timeout: o.timeout || 15 * 60e3, shell: !!o.shell });
  if (r.error) return { status: -1, out: o.buffer ? Buffer.alloc(0) : '', err: String(r.error.message || r.error) };
  return { status: r.status, out: r.stdout, err: o.buffer ? String(r.stderr || '') : r.stderr };
}
function git(ctx, args, o = {}) { return run('git', ['-C', o.cwd || ctx.R.worktree, ...args], { ...o, env: { ...(o.objects ? ctx.objEnv : {}), ...(o.env || {}) } }); }
function gitOk(ctx, args, o) { const r = git(ctx, args, o); if (r.status !== 0) throw new Error(`git ${args.slice(0, 3).join(' ')} failed: ${String(r.err || '').trim().slice(0, 300)}`); return o && o.buffer ? r.out : String(r.out).trim(); }
function showFile(ctx, rev, file) { const r = git(ctx, ['show', `${rev}:${file}`], { buffer: true, objects: true }); return r.status === 0 ? r.out.toString('latin1') : null; }
function revParse(ctx, ref) { const r = git(ctx, ['rev-parse', '--verify', '--quiet', ref + '^{commit}'], { objects: true }); return r.status === 0 ? String(r.out).trim() : null; }
function pat() {
  if (!process.env.DEVOPS_LINK_PAT) { try { process.env.DEVOPS_LINK_PAT = cp.execSync('powershell -NoProfile -Command "[Environment]::GetEnvironmentVariable(\'DEVOPS_LINK_PAT\',\'User\')"', { encoding: 'utf8', windowsHide: true }).trim(); } catch { } }
  return process.env.DEVOPS_LINK_PAT || '';
}
async function rest(method, p, body) {   // retries a dropped connection, a throttle or a server error
  for (let i = 1; ; i++) {
    try { return await rest1(method, p, body); }
    catch (e) { if (i >= 4 || (e.status && e.status !== 429 && e.status < 500)) throw e; await new Promise(r => setTimeout(r, 2000 * i)); }
  }
}
function rest1(method, p, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = https.request({ host: ORG, path: p, method, headers: { Authorization: 'Basic ' + Buffer.from(':' + pat()).toString('base64'), Accept: 'application/json', ...(data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {}) }, timeout: 120000 }, res => {
      let d = ''; res.setEncoding('utf8'); res.on('data', c => d += c);
      res.on('end', () => { if (res.statusCode >= 300) return reject(Object.assign(new Error(`HTTP ${res.statusCode} ${method} ${p.slice(0, 140)}`), { status: res.statusCode })); try { resolve(d ? JSON.parse(d) : {}); } catch { reject(new Error('bad JSON ' + p.slice(0, 100))); } });
    });
    req.on('timeout', () => req.destroy(new Error('timeout'))); req.on('error', reject);
    if (data) req.write(data); req.end();
  });
}
const enc = encodeURIComponent;
async function pool(items, size, fn) { const out = new Array(items.length); let i = 0; await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } })); return out; }
function backup(file) {   // once a day per file, before the first write
  const b = `${file}.bak-${stamp().slice(0, 8)}runbook`;
  if (fs.existsSync(file) && !fs.existsSync(b)) fs.copyFileSync(file, b);
  return b;
}
function readJson(f, d) { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); } catch { return d; } }

// ---------- merge machinery (object level; tested against a real git repo) ----------
// Three-way merge of the version file with all three sides' version lines set to `want` first, so the lines can never
// conflict or be carried over; whatever else in the file conflicts is a real conflict.
function resolveVersionFile(ctx, { base, ours, theirs, want }) {
  const tmp = fs.mkdtempSync(path.join(ctx.tmpDir, 'vf-'));
  try {
    const w = (n, t) => { const f = path.join(tmp, n); fs.writeFileSync(f, Buffer.from(setVersionValues(t == null ? '' : t, ctx.R, want), 'latin1')); return f; };
    const fo = w('ours', ours), fb = w('base', base == null ? ours : base), ft = w('theirs', theirs);
    const r = run('git', ['merge-file', '-p', '-q', fo, fb, ft], { buffer: true });
    if (r.status < 0) throw new Error('git merge-file failed: ' + r.err);
    return { text: setVersionValues(r.out.toString('latin1'), ctx.R, want), conflict: r.status !== 0 };
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
// Prepares (never pushes) the merge of `theirsRef` into `oursRef`; the version file ends with `want` (or, when want is
// a function, want(oursText)). Returns {status: 'up-to-date'|'prepared'|'conflict', ...}.
function prepareMerge(ctx, { oursRef, theirsRef, want, message }) {
  const ours = revParse(ctx, oursRef), theirs = revParse(ctx, theirsRef);
  if (!ours || !theirs) return { status: 'error', error: `cannot resolve ${!ours ? oursRef : theirsRef}` };
  const ahead = Number(gitOk(ctx, ['rev-list', '--count', `${ours}..${theirs}`], { objects: true }));
  if (ahead === 0) return { status: 'up-to-date', ours, theirs, ahead };
  const mt = git(ctx, ['merge-tree', '--write-tree', '--name-only', ours, theirs], { objects: true });
  if (mt.status !== 0 && mt.status !== 1) return { status: 'error', error: 'merge-tree: ' + String(mt.err).trim().slice(0, 300) };
  const { tree, files } = parseMergeTree(mt.out);
  const real = files.filter(f => f !== ctx.R.file);
  if (real.length) return { status: 'conflict', ours, theirs, ahead, files, real };
  const oursText = showFile(ctx, ours, ctx.R.file);
  const wantV = typeof want === 'function' ? want(oursText) : want;
  const mb = gitOk(ctx, ['merge-base', ours, theirs], { objects: true });
  const res = resolveVersionFile(ctx, { base: showFile(ctx, mb, ctx.R.file), ours: oursText, theirs: showFile(ctx, theirs, ctx.R.file), want: wantV });
  if (res.conflict) return { status: 'conflict', ours, theirs, ahead, files: [ctx.R.file], real: [ctx.R.file] };
  const inTree = showFile(ctx, tree, ctx.R.file);
  let finalTree = tree;
  const versionFix = inTree !== res.text;
  if (versionFix) finalTree = replaceFile(ctx, tree, ours, res.text);
  const commit = commitTree(ctx, finalTree, [ours, theirs], message);
  const stat = gitOk(ctx, ['diff', '--shortstat', ours, commit], { objects: true });
  return { status: 'prepared', commit, tree: finalTree, ours, theirs, ahead, versionFix, conflictsResolved: files, stat, want: wantV };
}
function replaceFile(ctx, tree, modeFrom, text) {
  const ls = gitOk(ctx, ['ls-tree', modeFrom, '--', ctx.R.file], { objects: true });
  const mode = (ls.split(/\s+/)[0]) || '100644';
  const blob = String(git(ctx, ['hash-object', '-w', '--stdin'], { objects: true, input: Buffer.from(text, 'latin1') }).out).trim();
  const idx = path.join(ctx.tmpDir, `index-${process.pid}-${Date.now()}`);
  try {
    const env = { GIT_INDEX_FILE: idx };
    gitOk(ctx, ['read-tree', tree], { objects: true, env });
    gitOk(ctx, ['update-index', '--cacheinfo', `${mode},${blob},${ctx.R.file}`], { objects: true, env });
    return gitOk(ctx, ['write-tree'], { objects: true, env });
  } finally { fs.rmSync(idx, { force: true }); }
}
function commitTree(ctx, tree, parents, message) {
  const env = { GIT_AUTHOR_NAME: BOT.name, GIT_AUTHOR_EMAIL: BOT.email, GIT_COMMITTER_NAME: BOT.name, GIT_COMMITTER_EMAIL: BOT.email };
  return gitOk(ctx, ['commit-tree', tree, ...parents.flatMap(p => ['-p', p]), '-m', message], { objects: true, env });
}
// A single-parent commit putting the version lines right (a forward merge someone already pushed carried "R").
function prepareStageFix(ctx, ref, want, message) {
  const tip = revParse(ctx, ref), text = showFile(ctx, tip, ctx.R.file), fixed = setVersionValues(text, ctx.R, want);
  if (fixed === text) return { status: 'up-to-date', ours: tip };
  const tree = replaceFile(ctx, gitOk(ctx, ['rev-parse', `${tip}^{tree}`], { objects: true }), tip, fixed);
  return { status: 'prepared', commit: commitTree(ctx, tree, [tip], message), ours: tip, stageFix: true, want };
}
function push(ctx, sha, branch, expectOld) {
  if (ctx.dry) throw new Error('push refused in a dry run');
  const helper = '!f() { test "$1" = get && echo username=cocoding && echo "password=$DEVOPS_LINK_PAT"; }; f';
  pat();
  // A plain push of a commit whose parent is the tip we read: if the branch moved since, it is not a fast-forward and
  // the server refuses it. Never forced.
  if (revParse(ctx, `${sha}^1`) !== expectOld) throw new Error(`${sha.slice(0, 10)} is not a fast-forward of ${branch}`);
  const r = git(ctx, ['-c', 'credential.helper=', '-c', `credential.helper=${helper}`, 'push', '--porcelain', 'origin', `${sha}:refs/heads/${branch}`]);
  if (r.status !== 0) throw new Error(`push to ${branch} refused: ${String(r.err || r.out).trim().slice(0, 300)}`);
  git(ctx, ['fetch', 'origin', branch, '--quiet']);
  return revParse(ctx, `origin/${branch}`) === sha;
}

// ---------- the steps ----------
async function stepRollover(ctx) {
  const args = ['-NoProfile', '-File', path.join(H, 'release-rollover.ps1')];
  if (ctx.dry) args.push('-WhatIf');
  if (ctx.simulate) args.push('-Simulate', `${ctx.R.key}:${ctx.branch}`);
  const r = run('pwsh', args, { timeout: 20 * 60e3 });
  const out = parseRollover(r.out);
  if (!out) return { status: 'error', error: `release-rollover.ps1 exit ${r.status}: ${String(r.err || r.out).trim().slice(0, 300)}` };
  git(ctx, ['fetch', 'origin', '--quiet']);
  const nextSha = revParse(ctx, `origin/${ctx.next}`);
  const v = nextSha ? versionValues(showFile(ctx, nextSha, ctx.R.file) || '', ctx.R) : null;
  const ok = !!v && v.stage === 'PR' && (ctx.R.prBuild == null || v.build === ctx.R.prBuild) && Number(v.major) === ctx.nextN;
  const retargets = retargetsFrom(out, ctx.R.key);
  const base = { rollover: out, next: ctx.next, nextExists: !!nextSha, nextValues: v, retargets: retargets.map(x => x.prId) };
  if (out.errors && out.errors.length) return { status: ctx.dry ? 'would-stop' : 'stopped', ...base, error: out.errors.join('; ') };
  if (!nextSha) return ctx.dry ? { status: 'would', ...base, note: `would cut ${ctx.next} from ${ctx.branch}` } : { status: 'stopped', ...base, error: `${ctx.next} is still not on origin` };
  if (!ok) return { status: ctx.dry ? 'would-stop' : 'stopped', ...base, error: `${ctx.next} is not at PR-stage values (${JSON.stringify(v)})` };
  return { status: ctx.dry ? 'would' : 'done', ...base, note: `${ctx.next} exists at ReleaseStage PR${ctx.R.prBuild ? ', BuildNumber ' + ctx.R.prBuild : ''}, ${ctx.R.key === 'NC' ? 'MajorVersion' : 'NCompassMajorVersion'} ${v.major}` };
}

async function stepForwardMerge(ctx) {
  git(ctx, ['fetch', 'origin', ctx.branch, ctx.next, '--quiet']);
  const mode = (ctx.cfg.forwardMerge || 'ask') === 'auto' ? 'auto' : 'ask';
  const prev = ctx.state.steps.forwardMerge || {};
  const msg = `Merge branch '${ctx.branch}' into ${ctx.next}\n\nRelease roll-forward after ${ctx.R.name} ${ctx.version}: ReleaseStage "PR"${ctx.R.prBuild ? ` and BuildNumber ${ctx.R.prBuild}` : ''} kept on ${ctx.next}.`;
  let p = prepareMerge(ctx, { oursRef: `origin/${ctx.next}`, theirsRef: `origin/${ctx.branch}`, want: t => prStageValues(t, ctx.R), message: msg });
  if (p.status === 'up-to-date') {   // someone merged it already: check the merge did not carry the release's values
    const want = prStageValues(showFile(ctx, p.ours, ctx.R.file), ctx.R);
    const fix = prepareStageFix(ctx, `origin/${ctx.next}`, want, `Release stage back to PR on ${ctx.next} - a forward merge from the released ${ctx.branch} carried its values`);
    if (fix.status === 'up-to-date') { ctx.effectiveTarget = p.ours; return { status: 'done', mode, note: `${ctx.branch} is already merged into ${ctx.next}; version lines are PR-stage` }; }
    p = fix;
  }
  if (p.status === 'error') return { status: 'error', mode, error: p.error };
  if (p.status === 'conflict') { ctx.effectiveTarget = p.ours; return { status: ctx.dry ? 'would-stop' : 'stopped', mode, conflict: true, files: p.files, note: `merging ${ctx.branch} into ${ctx.next} conflicts in ${p.real.length} file(s); aborted, nothing pushed - a person merges it` }; }
  ctx.effectiveTarget = p.commit;
  const what = p.stageFix ? `stage fix ${p.commit.slice(0, 10)} on ${ctx.next}` : `merge ${p.commit.slice(0, 10)} (${p.ahead} commit(s) from ${ctx.branch}; ${p.stat || 'no file changes'}${p.versionFix ? '; version lines forced to PR-stage' : ''}${p.conflictsResolved.length ? '; resolved ' + p.conflictsResolved.join(', ') : ''})`;
  const base = { mode, commit: p.commit, target: p.ours, source: p.theirs, ahead: p.ahead, stat: p.stat, versionFix: !!p.versionFix, stageFix: !!p.stageFix, inspect: `git -C ${ctx.R.worktree} show --stat ${p.commit}` };
  if (ctx.dry) return { status: 'would', ...base, note: mode === 'ask' ? `would prepare ${what} and stop for Rupert's or Joe's OK` : `would push ${what}` };
  if (mode === 'ask' && !ctx.approve) return { status: 'awaiting-approval', ...base, note: `prepared ${what}; nothing pushed. To push: node release-runbook.js --repo ${ctx.R.key} --branch ${ctx.branch} --approve-forward-merge` };
  if (prev.commit && prev.commit !== p.commit && ctx.approve) base.note2 = `re-prepared: ${ctx.next} or ${ctx.branch} moved since the OK was asked for (was ${prev.commit.slice(0, 10)})`;
  const landed = push(ctx, p.commit, ctx.next, p.ours);
  if (!landed) return { status: 'error', ...base, error: `pushed, but origin/${ctx.next} is not ${p.commit.slice(0, 10)}` };
  ctx.effectiveTarget = p.commit;
  return { status: 'done', ...base, pushed: true, note: `pushed ${what}` };
}

function grepFiles(files, re) {
  const hits = [];
  for (const f of files) { let t; try { t = fs.readFileSync(f, 'utf8'); } catch { continue; } t.split(/\r?\n/).forEach((l, i) => { if (re.test(l)) hits.push(`${f}:${i + 1}: ${l.trim().slice(0, 160)}`); }); }
  return hits;
}
function listMd(dir, pred = () => true) { try { return fs.readdirSync(dir).filter(f => f.endsWith('.md') && !/\.bak/.test(f) && pred(f)).map(f => path.join(dir, f)); } catch { return []; } }
async function stepSchemaBranch(ctx) {
  if (!ctx.R.schema) return { status: 'skipped', note: `${ctx.R.name} has no schema branch` };
  const oldB = ctx.branch, newB = ctx.next, newVer = ctx.nextVersion;
  const changes = [], lists = {};
  // a) backlog.json (also the Release Runway config's source)
  const P = ctx.paths, SCHEMA_WT = P.schemaWt;
  const bj = P.backlog;
  const b = readJson(bj, null);
  if (!b) return { status: 'error', error: 'backlog.json unreadable' };
  const bWant = b.runSchemaBranch !== newB || (b.runReleaseBranches || {})[newVer] !== newB;
  if (bWant) {
    if (b.runSchemaBranch !== oldB && b.runSchemaBranch !== newB) lists.unexpected = `backlog.json runSchemaBranch was ${b.runSchemaBranch}, not ${oldB}`;
    changes.push(`backlog.json runSchemaBranch ${b.runSchemaBranch} -> ${newB}; runReleaseBranches["${newVer}"] = ${newB}`);
  }
  // b) devops-link's last-resort base branch
  const dl = P.devopsLink, d = readJson(dl, null);
  const dWant = d && d.baseBranch === oldB;
  if (dWant) changes.push(`~/.devops-link/config.json baseBranch ${oldB} -> ${newB}`);
  else if (d && d.baseBranch !== newB) lists.devopsLinkBase = `~/.devops-link/config.json baseBranch is ${d.baseBranch} (left alone)`;
  // c) the runway config reads backlog.json: check what it will say
  const rrDir = path.join(ctx.tmpDir, 'rrcheck'); fs.mkdirSync(rrDir, { recursive: true });
  const patched = { ...b, runSchemaBranch: newB, runReleaseBranches: { ...(b.runReleaseBranches || {}), [newVer]: newB } };
  fs.writeFileSync(path.join(rrDir, 'backlog.json'), JSON.stringify(patched, null, 2));
  fs.copyFileSync(path.join(H, 'release-runway-config.js'), path.join(rrDir, 'release-runway-config.js'));
  const rr = run('node', ['-e', `const c=require(${JSON.stringify(path.join(rrDir, 'release-runway-config.js'))});console.log(JSON.stringify({schemaBranch:c.schemaBranch,schemaDigits:c.schemaDigits,versions:c.versions}))`]);
  let rrv = null; try { rrv = JSON.parse(rr.out); } catch { }
  if (!rrv || rrv.schemaBranch !== newB) return { status: 'error', error: 'release-runway-config.js would not read the new schema branch: ' + String(rr.err || rr.out).slice(0, 200) };
  // d) the shared schema worktree
  const wt = { path: SCHEMA_WT };
  const sctx = { ...ctx, R: { ...ctx.R, worktree: SCHEMA_WT } };
  wt.head = String(git(sctx, ['rev-parse', 'HEAD']).out || '').trim();
  wt.dirty = String(git(sctx, ['status', '--short']).out || '').trim();
  git(sctx, ['fetch', 'origin', newB, '--quiet']);
  wt.want = revParse(sctx, `origin/${newB}`);
  wt.lock = fs.existsSync(P.schemaLock) ? fs.readFileSync(P.schemaLock, 'utf8').trim() : null;
  const wtWant = wt.head !== wt.want;
  // e) lines in skills/briefs that still name the old schema branch, f) memory notes, g) the runway timeline
  const sk = P.skills;
  const briefs = [path.join(sk, 'backlog-run', 'SKILL.md'), ...listMd(path.join(sk, 'backlog-run', 'references')), path.join(sk, 'release-runway', 'SKILL.md'), ...listMd(path.join(sk, 'release-runway', 'references')),
    ...listMd(path.join(P.state, 'autotest-nightly')), ...(fs.existsSync(path.join(P.state, 'triage-tmp')) ? fs.readdirSync(path.join(P.state, 'triage-tmp')) : []).filter(x => /^autotest/.test(x)).map(x => path.join(P.state, 'triage-tmp', x, 'brief.md')).filter(f => fs.existsSync(f))];
  const oldRe = new RegExp(`${oldB.replace(/[/.]/g, '\\$&')}\\b`);
  lists.hardCoded = grepFiles(briefs, new RegExp(`(?=.*schema)(?=.*${oldB.replace(/[/.]/g, '\\$&')}\\b)`, 'i'));
  // notes say "runSchemaBranch -> releases/1121" or "(1121 from 19 Nov)": any line naming schema and the old number
  lists.memoryNotes = [...new Set(grepFiles(listMd(P.memory), new RegExp(`(?=.*schema)(?=.*\\b${ctx.n}\\b)`, 'i')).map(h => path.basename(h.split(':').slice(0, 2).join(':'))))];
  const steer = readJson(P.steering, {});
  if (steer.timelineRelease === ctx.version) lists.timelineRelease = `Release Runway timelineRelease is still ${ctx.version}: Rupert says when it moves to ${newVer} (steering decision)`;
  void oldRe;
  const summary = { changes, worktree: { head: wt.head && wt.head.slice(0, 10), want: wt.want && wt.want.slice(0, 10), dirty: !!wt.dirty, lock: wt.lock }, runway: rrv, lists };
  if (ctx.dry) return { status: 'would', ...summary, note: (changes.length ? 'would: ' + changes.join('; ') : 'config already on ' + newB) + (wtWant ? `; would detach ${SCHEMA_WT} at origin/${newB}${wt.dirty ? ' - BUT it has uncommitted changes now, so it would stop' : ''}${wt.lock ? ' (lock held now: ' + wt.lock + ')' : ''}` : '') };
  // live writes, each only when needed
  if (bWant) { const cur = readJson(bj, null); backup(bj); cur.runSchemaBranch = newB; cur.runReleaseBranches = { ...(cur.runReleaseBranches || {}), [newVer]: newB }; cur.runSchemaBranchSetAt = new Date().toISOString(); fs.writeFileSync(bj, JSON.stringify(cur, null, 2)); }
  if (dWant) { const cur = readJson(dl, null); backup(dl); cur.baseBranch = newB; fs.writeFileSync(dl, JSON.stringify(cur, null, 2)); }
  if (wtWant) {
    const got = await takeLock(ctx);
    if (!got.ok) return { status: 'stopped', ...summary, error: got.error };
    try {
      const dirty = String(git(sctx, ['status', '--short']).out || '').trim();
      if (dirty) return { status: 'stopped', ...summary, error: `${SCHEMA_WT} has uncommitted changes (another session mid-reservation?): ${dirty.split(/\r?\n/).slice(0, 5).join(' | ')}` };
      gitOk(sctx, ['checkout', '--quiet', '--detach', `origin/${newB}`]);
      if (String(git(sctx, ['rev-parse', 'HEAD']).out).trim() !== wt.want) return { status: 'error', ...summary, error: `${SCHEMA_WT} did not land on origin/${newB}` };
    } finally { releaseLock(ctx); }
  }
  return { status: 'done', ...summary, note: (changes.length || wtWant) ? `schema branch is now ${newB}` : `already on ${newB}` };
}
async function takeLock(ctx) {
  const SCHEMA_LOCK = ctx.paths.schemaLock;
  const deadline = Date.now() + (ctx.lockWaitMs != null ? ctx.lockWaitMs : 10 * 60e3);
  for (;;) {
    try { const fd = fs.openSync(SCHEMA_LOCK, 'wx'); fs.writeSync(fd, `release-runbook ${process.pid} ${new Date().toISOString()}`); fs.closeSync(fd); return { ok: true }; }
    catch (e) {
      if (e.code !== 'EEXIST') return { ok: false, error: `cannot create ${SCHEMA_LOCK}: ${e.message}` };
      const age = (Date.now() - fs.statSync(SCHEMA_LOCK).mtimeMs) / 60e3;
      if (age > 60) return { ok: false, error: `${SCHEMA_LOCK} is ${Math.round(age)} min old (stale?): ${fs.readFileSync(SCHEMA_LOCK, 'utf8').trim()} - a person checks and deletes it` };
      if (Date.now() > deadline) return { ok: false, error: `${SCHEMA_LOCK} held by ${fs.readFileSync(SCHEMA_LOCK, 'utf8').trim()} for 10 minutes` };
      await new Promise(r => setTimeout(r, 30e3));
    }
  }
}
function releaseLock(ctx) { const SCHEMA_LOCK = ctx.paths.schemaLock; try { if (fs.readFileSync(SCHEMA_LOCK, 'utf8').startsWith(`release-runbook ${process.pid} `)) fs.unlinkSync(SCHEMA_LOCK); } catch { } }

async function activePrs(R, target) {
  const j = await rest('GET', `/${enc(R.project)}/_apis/git/repositories/${enc(R.repo)}/pullrequests?searchCriteria.status=active&searchCriteria.targetRefName=${enc('refs/heads/' + target)}&$top=1000&api-version=7.0`);
  return (j.value || []).map(p => ({ id: p.pullRequestId, src: p.sourceRefName.replace(/^refs\/heads\//, ''), target, title: p.title, draft: !!p.isDraft, by: (p.createdBy || {}).uniqueName || '', byName: (p.createdBy || {}).displayName || '', srcCommit: (p.lastMergeSourceCommit || {}).commitId }));
}
async function stepPrs(ctx) {
  git(ctx, ['fetch', 'origin', '--prune', '--quiet']);
  const roll = (ctx.state.steps.rollover || {}).rollover;
  const retargeted = retargetsFrom(roll, ctx.R.key).filter(x => x.from === ctx.branch);
  const intoN = await activePrs(ctx.R, ctx.branch), intoNext = await activePrs(ctx.R, ctx.next);
  const housekeeping = intoN.filter(p => !p.src.startsWith('feature/') && (p.src.includes(String(ctx.n)) || p.src.includes(ctx.branch.slice(ctx.R.prefix.length))));
  const stillIntoN = intoN.filter(p => !housekeeping.includes(p) && !(ctx.dry && retargeted.some(x => x.prId === p.id)));
  // the PRs that are (or, in a dry run, would be) into <N+1>
  const prs = [...intoNext, ...(ctx.dry ? intoN.filter(p => retargeted.some(x => x.prId === p.id)).map(p => ({ ...p, wouldRetarget: true })) : [])];
  const target = ctx.effectiveTarget || revParse(ctx, `origin/${ctx.next}`);
  const targetText = showFile(ctx, target, ctx.R.file), targetWant = versionValues(targetText, ctx.R);
  const rows = [];
  for (const p of prs) {
    const src = revParse(ctx, `origin/${p.src}`) || (p.srcCommit && revParse(ctx, p.srcCommit));
    const row = { id: p.id, src: p.src, own: p.by.toLowerCase() === BOT.email, by: p.byName, draft: p.draft, wouldRetarget: !!p.wouldRetarget };
    if (!src) { row.state = 'unknown'; row.note = 'source branch not on origin'; rows.push(row); continue; }
    const mt = git(ctx, ['merge-tree', '--write-tree', '--name-only', target, src], { objects: true });
    const { tree, files } = parseMergeTree(mt.out);
    if (mt.status === 0) {
      row.state = 'clean';
      const v = versionValues(showFile(ctx, tree, ctx.R.file) || '', ctx.R);
      if (v.stage === 'R') { row.carriesR = true; row.note = 'merging it would carry ReleaseStage "R" into ' + ctx.next + ' (rollover fixes the branch)'; }
    } else if (mt.status === 1) {
      const real = files.filter(f => f !== ctx.R.file);
      row.state = real.length ? 'conflict' : 'version-only';
      row.files = files;
      if (real.length) {   // did it conflict before the roll-forward? (against releases/<N> if it came from there, else <N+1> as it was)
        const was = p.wouldRetarget || retargeted.some(x => x.prId === p.id) ? `origin/${ctx.branch}` : `origin/${ctx.next}`;
        row.preExisting = git(ctx, ['merge-tree', '--write-tree', '--name-only', was, src], { objects: true }).status === 1;
      }
    } else { row.state = 'unknown'; row.note = String(mt.err).trim().slice(0, 160); }
    rows.push(row);
  }
  // Cocoder's own PRs whose only conflict is the version lines: merge the target into the branch.
  for (const row of rows.filter(r => r.own && r.state === 'version-only')) {
    const p = prepareMerge(ctx, { oursRef: `origin/${row.src}`, theirsRef: target, want: targetWant, message: `Merge branch '${ctx.next}' into ${row.src}\n\nRelease roll-forward after ${ctx.R.name} ${ctx.version}: only the version lines conflicted; they take ${ctx.next}'s values.` });
    if (p.status !== 'prepared') { row.action = `could not prepare (${p.status}${p.real ? ': ' + p.real.join(', ') : ''})`; continue; }
    if (ctx.dry) { row.action = `would merge ${ctx.next} in (${p.commit.slice(0, 10)}) and push`; continue; }
    try { row.action = push(ctx, p.commit, row.src, p.ours) ? `merged ${ctx.next} in and pushed ${p.commit.slice(0, 10)}` : 'pushed but not visible on origin'; }
    catch (e) { row.action = 'push failed: ' + e.message; }
  }
  const stageFixed = ((roll || {}).stageFixed || []).filter(s => s.startsWith(ctx.R.key + ' '));
  const conflicts = rows.filter(r => r.state === 'conflict');
  const ownConflicts = conflicts.filter(r => r.own), otherConflicts = conflicts.filter(r => !r.own);
  const newConflicts = conflicts.filter(r => !r.preExisting);
  const out = {
    retargeted: retargeted.map(x => x.prId), // stillIntoN: PRs left on the released branch (a hotfix raised on purpose, or a retarget that failed)
    housekeeping: housekeeping.map(p => `${p.id} ${p.src}`), stillIntoN: stillIntoN.map(p => `${p.id} ${p.src}`),
    checked: rows.length, clean: rows.filter(r => r.state === 'clean').length, versionOnly: rows.filter(r => r.state === 'version-only').map(r => `${r.id}${r.own ? '' : ' (' + r.by + ')'}${r.action ? ': ' + r.action : ''}`),
    newConflicts: newConflicts.map(r => `${r.id}${r.own ? '' : ' (' + r.by + ')'} ${r.src}: ${r.files.filter(f => f !== ctx.R.file).slice(0, 6).join(', ')}`),
    ownConflicts: ownConflicts.map(r => `${r.id} ${r.src}${r.preExisting ? ' [already conflicting before the release]' : ''}: ${r.files.filter(f => f !== ctx.R.file).slice(0, 6).join(', ')}`),
    otherConflicts: otherConflicts.map(r => `${r.id} (${r.by}) ${r.src}${r.preExisting ? ' [already conflicting before the release]' : ''}: ${r.files.filter(f => f !== ctx.R.file).slice(0, 6).join(', ')}`),
    carriesR: rows.filter(r => r.carriesR).map(r => `${r.id} ${r.src}`), unknown: rows.filter(r => r.state === 'unknown').map(r => `${r.id} ${r.src}: ${r.note}`), stageFixed,
    target: target && target.slice(0, 10), targetIsPrepared: !!ctx.effectiveTarget && ctx.effectiveTarget !== revParse(ctx, `origin/${ctx.next}`),
  };
  fs.writeFileSync(path.join(ctx.dir, 'prs.json'), JSON.stringify(rows, null, 2));
  const note = `${ctx.dry ? 'would retarget' : 'retargeted'} ${out.retargeted.length}; ${rows.length} PR(s) into ${ctx.next} checked: ${out.clean} clean, ${out.versionOnly.length} version lines only, ${ownConflicts.length} own conflict(s) for a conflict agent, ${otherConflicts.length} other people's conflict(s) listed; ${newConflicts.length} of the ${conflicts.length} conflicts are new with the roll-forward (the rest conflicted already)`;
  return { status: ctx.dry ? 'would' : 'done', ...out, note };
}

async function workItems(ids) {
  const out = [];
  for (let i = 0; i < ids.length; i += 200) out.push(...((await rest('POST', `/${enc('NCompass Advanced Retail')}/_apis/wit/workitemsbatch?api-version=7.0`, { ids: ids.slice(i, i + 200), $expand: 'relations' })).value || []));
  return out;
}
function prIdsOf(w) { return (w.relations || []).filter(r => r.rel === 'ArtifactLink' && /PullRequestId\//.test(r.url)).map(r => Number(decodeURIComponent(r.url).split('/').pop())).filter(Boolean); }
async function stepCards(ctx) {
  // a) the pending-version sweep (placeholder cards whose PR completed into <N> get Coding Version <N>)
  const sw = run(`devops-link pending-version sweep --brief${ctx.dry ? ' --dry-run' : ''}`, [], { cwd: 'C:\\Work\\nc-agent', shell: true, timeout: 20 * 60e3 });
  let sweep = null; try { sweep = JSON.parse(sw.out); } catch { }
  // b) open cards on <N> whose code is not in releases/<N>
  const wiql = `SELECT [System.Id] FROM WorkItems WHERE [System.TeamProject] = 'NCompass Advanced Retail' AND [Custom.CodingVersion] = '${ctx.version}' AND [System.WorkItemType] <> 'Task' AND [System.State] NOT IN ('Done','Removed')`;
  const ids = ((await rest('POST', `/${enc('NCompass Advanced Retail')}/_apis/wit/wiql?api-version=7.0`, { query: wiql })).workItems || []).map(w => w.id);
  const cards = await workItems(ids);
  const kidIds = [...new Set(cards.flatMap(w => (w.relations || []).filter(r => r.rel === 'System.LinkTypes.Hierarchy-Forward').map(r => Number(r.url.split('/').pop()))))];
  const kids = new Map((await workItems(kidIds)).map(w => [w.id, w]));
  const prCache = new Map();
  const allPr = [...new Set(cards.flatMap(w => [...prIdsOf(w), ...(w.relations || []).filter(r => r.rel === 'System.LinkTypes.Hierarchy-Forward').flatMap(r => prIdsOf(kids.get(Number(r.url.split('/').pop())) || {}))]))];
  await pool(allPr, 8, async id => {
    try { const p = await rest('GET', `/_apis/git/pullrequests/${id}?api-version=7.0`); prCache.set(id, { id, status: p.status, target: p.targetRefName.replace(/^refs\/heads\//, ''), repo: p.repository.name, mergeCommit: (p.lastMergeCommit || {}).commitId }); }
    catch { prCache.set(id, { id, status: 'unreadable', target: '', repo: '' }); }
  });
  const relBranch = p => { const n = anyReleaseNumber(p.target); return n === null ? null : (p.repo === 'Magento Sync Tool' ? branchName(ctx.n, REPOS.ST) : `releases/${ctx.n}`); };
  const ancestry = new Map();
  const isAncestor = p => {
    const clone = CLONES[p.repo]; if (!clone || !p.mergeCommit || !fs.existsSync(clone)) return null;
    const k = `${p.repo} ${p.mergeCommit}`; if (ancestry.has(k)) return ancestry.get(k);
    const r = run('git', ['-C', clone, 'merge-base', '--is-ancestor', p.mergeCommit, `origin/${relBranch(p)}`]);
    const v = r.status === 0 ? true : r.status === 1 ? false : null; ancestry.set(k, v); return v;
  };
  const listed = [], noCode = [];
  for (const w of cards) {
    const f = w.fields, tags = String(f['System.Tags'] || '');
    const kidPrs = (w.relations || []).filter(r => r.rel === 'System.LinkTypes.Hierarchy-Forward').flatMap(r => prIdsOf(kids.get(Number(r.url.split('/').pop())) || {}));
    const prs = [...new Set([...prIdsOf(w), ...kidPrs])].map(id => prCache.get(id)).filter(Boolean);
    const c = classifyCard({ prs }, ctx.version, ctx.n, isAncestor);
    if (c.merged) continue;
    const row = { id: w.id, title: f['System.Title'], type: f['System.WorkItemType'], state: f['System.State'], assignedTo: (f['System.AssignedTo'] || {}).displayName || '', reason: c.reason };
    if (/kb-documentation/i.test(tags) && !prs.length) noCode.push(row); else listed.push(row);
  }
  listed.sort((a, b) => a.id - b.id);
  fs.writeFileSync(path.join(ctx.dir, 'cards.json'), JSON.stringify({ version: ctx.version, open: ids.length, listed, noCodeExpected: noCode, sweep }, null, 2));
  const sweepNote = sweep ? `sweep ${ctx.dry ? '(dry run) ' : ''}${JSON.stringify(sweep).slice(0, 300)}` : `sweep exit ${sw.status}: ${String(sw.err || '').trim().slice(0, 200)}`;
  return { status: ctx.dry ? 'would' : 'done', sweep: sweep || { exit: sw.status }, open: ids.length, notMerged: listed.map(r => `${r.id} ${r.type} (${r.assignedTo || 'unassigned'}): ${r.reason}`), noCodeExpected: noCode.map(r => r.id),
    note: `${sweepNote}; ${ids.length} open card(s) on ${ctx.version}, ${listed.length} not merged into ${ctx.branch} (listed for Rupert, nothing written), ${noCode.length} documentation card(s) with no code` };
}

async function stepRefresh(ctx) {
  let baw;
  if (ctx.dry) baw = { would: 'pwsh -NoProfile -File baw-refresh.ps1' };
  else {
    const r = run('pwsh', ['-NoProfile', '-File', path.join(H, 'baw-refresh.ps1')], { timeout: 20 * 60e3 });
    const line = String(r.out || '').trim().split(/\r?\n/).pop();
    baw = { exit: r.status, line, todo: { 0: null, 1: 'publish baw-status.html to the BAW url, then baw-refresh.ps1 -MarkPublished', 2: 'run /release-runway baw (customer summaries needed)', 3: 'report the line; publish nothing' }[r.status] };
  }
  const runway = { requestedAt: new Date().toISOString(), how: `Start the Release Runway full run (one subagent, per the release-runway skill) with: "same-day refresh -Now ${new Date().toTimeString().slice(0, 5)}; ${ctx.R.name} ${ctx.version} released, roll-forward to ${ctx.next} done"` };
  return { status: ctx.dry ? 'would' : 'done', baw, runway, note: `${ctx.dry ? 'would run' : 'ran'} the BAW refresh${baw.exit != null ? ' (exit ' + baw.exit + ')' : ''}; Release Runway refresh requested from the session` };
}

// ---------- the second signal: published ----------
async function runPublished(ctx) {
  const lines = [];
  const rec = { label: ctx.label, buildId: ctx.buildId, at: new Date().toISOString() };
  ctx.state.published = ctx.state.published || [];
  if (!ctx.state.published.some(p => p.buildId === ctx.buildId)) ctx.state.published.push(rec);
  lines.push({ step: 'published', status: ctx.dry ? 'would' : 'done', note: `recorded ${ctx.R.name} ${ctx.label} published (build ${ctx.buildId})` });
  // after-release steps that need no one's decision
  const after = await stepRefresh(ctx);
  lines.push({ step: 'afterRelease', ...after });
  // read-only: cards of this version whose "Update release notes" task is still open (their notes went out without it)
  let rn = [];
  try {
    const tids = ((await rest('POST', `/${enc('NCompass Advanced Retail')}/_apis/wit/wiql?api-version=7.0`, { query: "SELECT [System.Id] FROM WorkItems WHERE [System.TeamProject] = 'NCompass Advanced Retail' AND [System.WorkItemType] = 'Task' AND [System.Title] CONTAINS 'Update release notes' AND [System.State] NOT IN ('Done','Removed')" })).workItems || []).map(w => w.id);
    const tasks = await workItems(tids);
    const parents = [...new Set(tasks.map(t => (t.relations || []).find(r => r.rel === 'System.LinkTypes.Hierarchy-Reverse')).filter(Boolean).map(r => Number(r.url.split('/').pop())))];
    const ps = await workItems(parents);
    rn = ps.filter(p => p.fields['Custom.CodingVersion'] === ctx.version).map(p => p.id);
  } catch (e) { rn = ['error: ' + e.message]; }
  const steer = readJson(path.join(H, 'release-runway-steering.json'), {});
  const forPeople = [
    rn.length ? `${rn.length} card(s) on ${ctx.version} still have an open "Update release notes" task (Rupert): ${rn.slice(0, 20).join(', ')}` : null,
    steer.timelineRelease === ctx.version ? `Release Runway timeline still shows ${ctx.version} - Rupert says when it moves on` : null,
    `The next ${ctx.version} hotfix build needs BuildNumber raised on ${ctx.branch} by whoever releases it (Joe)`,
  ].filter(Boolean);
  lines.push({ step: 'listForPeople', status: 'done', items: forPeople });
  return { lines, forPeople, rn };
}

// ---------- runner ----------
const STEPS = [['rollover', stepRollover], ['forwardMerge', stepForwardMerge], ['schemaBranch', stepSchemaBranch], ['prs', stepPrs], ['cards', stepCards], ['refresh', stepRefresh]];
function emit(ctx, obj) { const line = JSON.stringify({ ...obj, dryRun: ctx.dry || undefined }); console.log(line); fs.appendFileSync(path.join(ctx.dir, 'steps.jsonl'), line + '\n'); }
function saveState(ctx) { fs.writeFileSync(ctx.statePath, JSON.stringify(ctx.state, null, 2)); }
function brief(step, r) {   // the one JSON line per step: the essentials, the rest is in state.json
  const keep = { rollover: ['next', 'nextExists', 'retargets'], forwardMerge: ['mode', 'commit', 'ahead', 'stat', 'versionFix', 'files'], schemaBranch: ['changes', 'worktree', 'lists'], prs: ['retargeted', 'checked', 'clean', 'versionOnly', 'newConflicts', 'ownConflicts', 'otherConflicts', 'carriesR', 'stillIntoN', 'housekeeping'], cards: ['open', 'notMerged', 'noCodeExpected'], refresh: ['baw', 'runway'] }[step] || [];
  const o = { step, status: r.status, note: r.note, error: r.error };
  for (const k of keep) if (r[k] !== undefined) o[k] = r[k];
  return o;
}
function summaryText(ctx, results, published) {
  const t = ctx.dry ? ' (DRY RUN - nothing was changed)' : '';
  const L = [published ? `# ${ctx.R.name} ${ctx.label || ctx.version} published to WebUpdate${t}` : `# ${ctx.R.name} ${ctx.version} released - roll-forward${t}`, ''];
  if (published) { L.push(`Published: ${ctx.label} (build ${ctx.buildId}).`, '', ...published.forPeople.map(x => `- ${x}`)); return L.join('\n'); }
  const r = results;
  const line = (k, s) => r[k] && L.push(`- **${s}**: ${r[k].status}${r[k].note ? ' - ' + r[k].note : ''}${r[k].error ? ' - ' + r[k].error : ''}`);
  line('rollover', '1 Next release branch'); line('forwardMerge', `2 Forward merge ${ctx.branch} -> ${ctx.next}`); line('schemaBranch', '3 Schema branch'); line('prs', '4 Open PRs'); line('cards', '5 Cards'); line('refresh', '6 Refresh');
  const need = [];
  if (r.forwardMerge && /awaiting|would/.test(r.forwardMerge.status) && r.forwardMerge.mode === 'ask' && r.forwardMerge.commit) need.push(`Rupert or Joe: OK the forward merge ${r.forwardMerge.commit.slice(0, 10)} into ${ctx.next} (${r.forwardMerge.inspect}); the session then runs --approve-forward-merge.`);
  if (r.forwardMerge && r.forwardMerge.conflict) need.push(`Joe: merge ${ctx.branch} into ${ctx.next} by hand - conflicts in ${r.forwardMerge.files.join(', ')}; then re-run the runbook.`);
  if (r.prs && r.prs.otherConflicts && r.prs.otherConflicts.length) need.push(`PR owners: ${r.prs.otherConflicts.length} PR(s) into ${ctx.next} conflict: ${r.prs.otherConflicts.slice(0, 8).join('; ')}`);
  if (r.prs && r.prs.newConflicts && r.prs.newConflicts.length) need.push(`Joe: ${r.prs.newConflicts.length} PR conflict(s) are NEW with the roll-forward: ${r.prs.newConflicts.slice(0, 8).join('; ')}`);
  if (r.prs && r.prs.ownConflicts && r.prs.ownConflicts.length) need.push(`Cocoder: ${r.prs.ownConflicts.length} own PR(s) need a conflict agent (${r.prs.ownConflicts.filter(s => /already conflicting/.test(s)).length} were already conflicting before the release): ${r.prs.ownConflicts.map(s => s.split(' ')[0]).join(', ')}`);
  if (r.cards && r.cards.notMerged && r.cards.notMerged.length) need.push(`Rupert: ${r.cards.notMerged.length} open ${ctx.version} card(s) are not in ${ctx.branch} - move to ${ctx.nextVersion} or hotfix: ${r.cards.notMerged.map(s => s.split(' ')[0]).join(', ')}`);
  if (r.schemaBranch && r.schemaBranch.lists) { const l = r.schemaBranch.lists; if (l.timelineRelease) need.push('Rupert: ' + l.timelineRelease); if (l.memoryNotes && l.memoryNotes.length) need.push(`Session: memory notes naming ${ctx.branch} as the schema branch: ${l.memoryNotes.join(', ')}`); if (l.hardCoded && l.hardCoded.length) need.push(`Session: ${l.hardCoded.length} skill/brief line(s) still name ${ctx.branch} with "schema"`); }
  if (need.length) L.push('', '## Needs a person', ...need.map(x => `- ${x}`));
  return L.join('\n');
}
function runLogEntry(ctx, results, summary, published) {
  const steps = published ? published.lines.map(l => `${l.step}: ${l.status}${l.note ? ' - ' + l.note : ''}`) : Object.entries(results).map(([k, v]) => `${k}: ${v.status}${v.note ? ' - ' + v.note : ''}${v.error ? ' - ' + v.error : ''}`);
  const kind = published ? 'published' : 'release';
  return { collection: 'entries', doc_id: `${stamp()}-${kind}-${ctx.R.key.toLowerCase()}${ctx.n}${ctx.dry ? '-dryrun' : ''}`, data: {
    at: isoLocal(), kind: 'note',
    outcome: published ? `${ctx.R.name} ${ctx.label} published to WebUpdate (build ${ctx.buildId}); after-release steps run.` : `${ctx.R.name} ${ctx.version} released: roll-forward to ${ctx.next} - ${Object.values(results).map(v => v.status).join(', ')}.${ctx.dry ? ' (dry run)' : ''}`,
    summary: summary.slice(0, 3000), flags: ['Release roll-forward'].concat(ctx.dry ? ['Dry run'] : []), steps } };
}

function releasedCheck(ctx) { git(ctx, ['fetch', 'origin', ctx.branch, '--quiet']); return versionValues(showFile(ctx, `origin/${ctx.branch}`, ctx.R.file) || '', ctx.R); }
function parseArgs(argv) {
  const a = { flags: new Set() }; for (let i = 0; i < argv.length; i++) { const k = argv[i]; if (/^--(repo|branch|commit|wake|label|build-id|state-dir|config)$/.test(k)) a[k.slice(2)] = argv[++i]; else a.flags.add(k.slice(2)); }
  return a;
}
function defaultPaths() {
  return { state: H, backlog: path.join(H, 'backlog.json'), devopsLink: path.join(HOME, '.devops-link', 'config.json'), schemaWt: SCHEMA_WT, schemaLock: SCHEMA_LOCK,
    skills: path.join(HOME, '.claude', 'skills'), memory: MEMORY, steering: path.join(H, 'release-runway-steering.json') };
}
function makeCtx(a) {
  let repo = a.repo, branch = a.branch, commit = a.commit;
  if (a.wake) { const w = JSON.parse(a.wake); repo = repo || w.repo; branch = branch || w.branch; commit = commit || w.commit; if (w.label) a.label = a.label || w.label; if (w.buildId) a['build-id'] = a['build-id'] || String(w.buildId); if (w.reason === 'release-published') a.flags.add('published'); }
  if (a.flags.has('published') && !branch && a.label) { const m = /^(\d+)\.(\d\d)/.exec(a.label); if (m) branch = `releases/${m[1]}${m[2]}`; repo = repo || 'NC'; }
  const R = REPOS[(repo || 'NC').toUpperCase()]; if (!R) throw new Error('unknown --repo ' + repo);
  const n = releaseNumber(branch || '', R.prefix); if (!n) throw new Error(`--branch must be a ${R.name} release branch (${R.prefix}...), got ${branch}`);
  const dry = a.flags.has('dry-run') || a.flags.has('simulate');
  const nextN = nextNumber(n), next = branchName(nextN, R);
  const dir = a['state-dir'] || (dry ? path.join(H, 'triage-tmp', 'runbook', `dry-${R.key}-${n}`) : path.join(H, 'release-runbook', `${R.key}-${n}`));
  if (dry && fs.existsSync(dir) && !a['state-dir']) fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const tmpDir = path.join(dir, 'tmp'); fs.mkdirSync(tmpDir, { recursive: true });
  const ctx = { R, n, branch, next, nextN, version: versionOf(n), nextVersion: versionOf(nextN), commit, dry, simulate: a.flags.has('simulate'), approve: a.flags.has('approve-forward-merge'),
    dir, tmpDir, statePath: path.join(dir, 'state.json'), cfg: a.config ? JSON.parse(a.config) : (readJson(path.join(H, 'config.json'), {}).releaseRunbook || {}), objEnv: {}, label: a.label, paths: defaultPaths(), buildId: a['build-id'] ? Number(a['build-id']) : null };
  if (dry) {   // merge objects go to a scratch store, so a dry run writes nothing to the repository
    const common = path.resolve(R.worktree, String(run('git', ['-C', R.worktree, 'rev-parse', '--git-common-dir']).out).trim());
    const objs = path.join(dir, 'objects'); fs.mkdirSync(path.join(objs, 'info'), { recursive: true }); fs.mkdirSync(path.join(objs, 'pack'), { recursive: true });
    ctx.objEnv = { GIT_OBJECT_DIRECTORY: objs, GIT_ALTERNATE_OBJECT_DIRECTORIES: path.join(common, 'objects') };
  }
  ctx.state = readJson(ctx.statePath, null) || { repo: R.key, branch, next, version: ctx.version, commit, startedAt: new Date().toISOString(), steps: {} };
  ctx.state.steps = ctx.state.steps || {};
  return ctx;
}
async function main(argv, deps = {}) {
  const a = parseArgs(argv);
  const ctx = makeCtx(a);
  if (deps.ctx) Object.assign(ctx, deps.ctx(ctx));
  const steps = deps.steps || STEPS;
  if (a.flags.has('published')) {
    const p = await runPublished(ctx);
    p.lines.forEach(l => emit(ctx, l));
    const s = summaryText(ctx, null, p); fs.writeFileSync(path.join(ctx.dir, 'summary.md'), s);
    fs.writeFileSync(path.join(ctx.dir, 'runlog-entry.json'), JSON.stringify(runLogEntry(ctx, null, s, p), null, 2));
    if (!ctx.dry) saveState(ctx);
    emit(ctx, { summary: true, status: 'done', files: { summary: path.join(ctx.dir, 'summary.md'), runlog: path.join(ctx.dir, 'runlog-entry.json') } });
    return 0;
  }
  // a live run starts only on a branch that really is released
  if (!ctx.dry) { const v = (deps.releasedCheck || releasedCheck)(ctx); if (v.stage !== 'R') { emit(ctx, { summary: true, status: 'error', error: `${ctx.branch} is at ReleaseStage "${v.stage}", not "R"` }); return 1; } }
  const results = {}; let overall = 'done';
  for (const [name, fn] of steps) {
    const prev = ctx.state.steps[name];
    if (!ctx.dry && prev && (prev.status === 'done' || prev.status === 'skipped')) {
      results[name] = prev; emit(ctx, { step: name, status: prev.status, resumed: true, note: prev.note });
      if (name === 'forwardMerge') ctx.effectiveTarget = prev.commit || null;
      continue;
    }
    let r; try { r = await fn(ctx); } catch (e) { r = { status: 'error', error: String(e.message || e).slice(0, 500) }; }
    r.at = new Date().toISOString(); results[name] = r; ctx.state.steps[name] = r;
    if (!ctx.dry) saveState(ctx);
    emit(ctx, brief(name, r));
    if (!ctx.dry && ['awaiting-approval', 'stopped', 'error'].includes(r.status)) { overall = r.status; break; }
  }
  if (ctx.dry) fs.writeFileSync(path.join(ctx.dir, 'state.json'), JSON.stringify(ctx.state, null, 2));   // the dry run's own copy, never the live one
  else { ctx.state.status = overall; ctx.state.updatedAt = new Date().toISOString(); saveState(ctx); }
  const s = summaryText(ctx, results); fs.writeFileSync(path.join(ctx.dir, 'summary.md'), s);
  fs.writeFileSync(path.join(ctx.dir, 'runlog-entry.json'), JSON.stringify(runLogEntry(ctx, results, s), null, 2));
  emit(ctx, { summary: true, status: ctx.dry ? 'dry-run' : overall, release: `${ctx.R.key} ${ctx.branch}`, next: ctx.next, files: { state: ctx.statePath, summary: path.join(ctx.dir, 'summary.md'), runlog: path.join(ctx.dir, 'runlog-entry.json') } });
  return overall === 'done' ? 0 : overall === 'error' ? 1 : 2;
}

module.exports = { releaseNumber, anyReleaseNumber, nextNumber, branchName, versionOf, versionValues, setVersionValues, prStageValues, parseMergeTree, parseRollover, retargetsFrom, classifyCard,
  resolveVersionFile, prepareMerge, prepareStageFix, stepSchemaBranch, defaultPaths, makeCtx, parseArgs, main, STEPS, REPOS, summaryText };

if (require.main === module) main(process.argv.slice(2)).then(code => process.exit(code), e => { console.log(JSON.stringify({ summary: true, status: 'error', error: String(e.message || e) })); process.exit(1); });
