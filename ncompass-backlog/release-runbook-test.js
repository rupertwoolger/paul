#!/usr/bin/env node
// Tests for release-watch.js (detection) and release-runbook.js (the idempotent steps), 1 Dec 2026.
//   node release-runbook-test.js
// Detection runs against a mock Azure DevOps; the merge, stage-fix, schema-branch and resume tests run against a real
// throwaway git repository (a bare "origin" and a clone) under triage-tmp\runbook\test-<pid>\, deleted afterwards.
// Nothing here touches the real repositories, Azure DevOps, backlog.json or any config.
const assert = require('assert'), fs = require('fs'), path = require('path'), cp = require('child_process');
const W = require('./release-watch.js'), RB = require('./release-runbook.js');
const ROOT = path.join(__dirname, 'triage-tmp', 'runbook', `test-${process.pid}`);
let pass = 0, fail = 0;
async function t(name, fn) { try { await fn(); pass++; console.log('ok   ' + name); } catch (e) { fail++; console.log('FAIL ' + name + '\n     ' + String(e.stack || e).split('\n').slice(0, 4).join('\n     ')); } }

// ---------- detection (mock DevOps) ----------
const ncFile = (stage, build, major) => `Module modGlobal\r\n    Public Const MajorVersion As Integer = ${major}\r\n    ' a\r\n    ' b\r\n    Public Const ReleaseStage As String = "${stage}"\r\n    ' c\r\n    Public ReadOnly BuildNumber As Integer? = ${build}\r\nEnd Module\r\n`;
function mockApi(world) {   // world: {NC: {branch: {sha, text}}, ST: {...}, runs: [...]}
  const calls = { heads: 0, fileAt: 0, publishRuns: 0 };
  return { calls, api: {
    async heads(r) { calls.heads++; return Object.entries(world[r.key] || {}).map(([name, v]) => ({ name, sha: v.sha })); },
    async fileAt(r, sha) { calls.fileAt++; const v = Object.values(world[r.key] || {}).find(x => x.sha === sha); return v ? v.text : ''; },
    async publishRuns() { calls.publishRuns++; return world.runs || []; },
  } };
}
const tmpState = n => { fs.mkdirSync(ROOT, { recursive: true }); return path.join(ROOT, `watch-${n}.json`); };

async function detection() {
  await t('watch: first check seeds silently, old releases and old publish runs never wake', async () => {
    const world = { NC: { 'releases/1120': { sha: 'a1', text: ncFile('R', 2, 1120) }, 'releases/1121': { sha: 'b1', text: ncFile('PR', 'Nothing', 1121) }, 'releases/17138-x': { sha: 'z', text: '' } }, ST: {}, runs: [{ id: 10, params: { action: 'publish', buildLabel: '11.20.02' } }] };
    const m = mockApi(world), sp = tmpState('seed');
    const r = await W.check({ api: m.api, statePath: sp, config: { publishPipelineId: 49 } });
    assert.strictEqual(r.wakes.length, 0); assert.ok(r.seeded);
    const s = JSON.parse(fs.readFileSync(sp, 'utf8'));
    assert.ok(s.woken['NC releases/1120'].seeded); assert.ok(!s.heads.NC['releases/17138-x'], 'non-numeric release branch ignored');
    assert.deepStrictEqual(s.publishSeen, [10]);
  });
  await t('watch: PR -> R wakes once with branch, version, commit; a re-armed check does not wake again', async () => {
    const world = { NC: { 'releases/1121': { sha: 'b1', text: ncFile('PR', 'Nothing', 1121) } }, ST: {}, runs: [] };
    const m = mockApi(world), sp = tmpState('rel');
    await W.check({ api: m.api, statePath: sp, config: {} });
    const before = m.calls.fileAt;
    let r = await W.check({ api: m.api, statePath: sp, config: {} });
    assert.strictEqual(r.wakes.length, 0); assert.strictEqual(m.calls.fileAt, before, 'unmoved head: no file read');
    world.NC['releases/1121'] = { sha: 'b2', text: ncFile('R', 0, 1121) };
    r = await W.check({ api: m.api, statePath: sp, config: {} });
    assert.deepStrictEqual(r.wakes.map(w => [w.reason, w.repo, w.branch, w.version, w.commit]), [['release', 'NC', 'releases/1121', '11.21', 'b2']]);
    r = await W.check({ api: m.api, statePath: sp, config: {} });
    assert.strictEqual(r.wakes.length, 0, 'persisted: no second wake');
    world.NC['releases/1121'] = { sha: 'b3', text: ncFile('R', 1, 1121) };   // hotfix build on the released branch
    r = await W.check({ api: m.api, statePath: sp, config: {} });
    assert.strictEqual(r.wakes.length, 0, 'a hotfix BuildNumber bump does not wake');
  });
  await t('watch: a Sync Tool release and a new branch first seen at R both wake; a branch already R before the watcher knew it does not', async () => {
    const st = (stage, b) => `    Public Const NCompassMajorVersion As Integer = 1121\r\n    Public Const ReleaseStage As String = "${stage}"\r\n    Public Const BuildNumber As Integer = ${b}\r\n`;
    const world = { NC: {}, ST: { 'releases/51.11.21': { sha: 's1', text: st('PR', 0) } }, runs: [] };
    const m = mockApi(world), sp = tmpState('st');
    await W.check({ api: m.api, statePath: sp, config: {} });
    world.ST['releases/51.11.21'] = { sha: 's2', text: st('R', 0) };
    world.NC['releases/1123'] = { sha: 'n1', text: ncFile('R', 0, 1123) };
    const r = await W.check({ api: m.api, statePath: sp, config: {} });
    assert.deepStrictEqual(r.wakes.map(w => `${w.repo} ${w.branch} ${w.version}`).sort(), ['NC releases/1123 11.23', 'ST releases/51.11.21 11.21']);
    const line = W.wakeLine(r.wakes); assert.strictEqual(line.more.length, 1, 'second wake rides along in "more"');
    // state written before an old-format R branch (prev R, not woken) is seen: no wake
    const s = JSON.parse(fs.readFileSync(sp, 'utf8')); s.heads.NC['releases/1124'] = { sha: 'q1', stage: 'R' }; fs.writeFileSync(sp, JSON.stringify(s));
    world.NC['releases/1124'] = { sha: 'q2', text: ncFile('R', 1, 1124) };
    assert.strictEqual((await W.check({ api: m.api, statePath: sp, config: {} })).wakes.length, 0);
  });
  await t('watch: a new successful publish run wakes once; notes-only runs do not; --simulate wakes but writes nothing', async () => {
    const world = { NC: { 'releases/1121': { sha: 'b1', text: ncFile('PR', 'Nothing', 1121) } }, ST: {}, runs: [{ id: 1, params: { action: 'publish', buildLabel: '11.20' } }] };
    const m = mockApi(world), sp = tmpState('pub');
    await W.check({ api: m.api, statePath: sp, config: { publishPipelineId: 49 } });
    world.runs.push({ id: 2, branch: 'releases/1121', params: { action: 'notesOnly', buildLabel: '11.21' } }, { id: 3, branch: 'releases/1121', params: { action: 'publish', buildLabel: '11.21.00' } });
    let r = await W.check({ api: m.api, statePath: sp, config: { publishPipelineId: 49 } });
    assert.deepStrictEqual(r.wakes.map(w => [w.reason, w.label, w.version, w.buildId]), [['release-published', '11.21.00', '11.21', 3]]);
    assert.strictEqual((await W.check({ api: m.api, statePath: sp, config: { publishPipelineId: 49 } })).wakes.length, 0);
    const before = fs.readFileSync(sp, 'utf8');
    r = await W.check({ api: m.api, statePath: sp, config: { publishPipelineId: 49 }, simulate: 'NC:releases/1121' });
    assert.deepStrictEqual(r.wakes.map(w => [w.branch, w.simulated]), [['releases/1121', true]]);
    assert.strictEqual(fs.readFileSync(sp, 'utf8'), before, 'simulate writes no state');
  });
  await t('watch: start() never throws and wakes once', async () => {
    const world = { NC: { 'releases/1121': { sha: 'b2', text: ncFile('R', 0, 1121) } }, ST: {}, runs: [] };
    const sp = tmpState('start'); fs.writeFileSync(sp, JSON.stringify({ heads: { NC: { 'releases/1121': { sha: 'b1', stage: 'PR' } } }, woken: {}, publishSeen: [] }));
    const m = mockApi(world); let wakes = 0; const logs = [];
    const h = W.start(() => wakes++, l => logs.push(l), { api: m.api, statePath: sp, config: { watchMinutes: 1 } });
    await new Promise(r => setTimeout(r, 300)); h.stop();
    assert.strictEqual(wakes, 1);
    const bad = W.start(() => { throw new Error('x'); }, l => logs.push(l), { api: { heads: async () => { throw new Error('net down'); } }, statePath: tmpState('bad'), config: {} });
    await new Promise(r => setTimeout(r, 100)); bad.stop();
    assert.ok(logs.some(l => /check failed: net down/.test(l)));
  });
}

// ---------- pure helpers ----------
async function helpers() {
  await t('helpers: numbers, names, versions, rollover parsing, merge-tree parsing', async () => {
    assert.strictEqual(RB.releaseNumber('releases/1121', 'releases/'), 1121);
    assert.strictEqual(RB.releaseNumber('releases/51.11.21', 'releases/51.'), 1121);
    assert.strictEqual(RB.releaseNumber('releases/17138-x', 'releases/'), null);
    assert.strictEqual(RB.anyReleaseNumber('releases/51.11.21'), 1121);
    assert.strictEqual(RB.nextNumber(1121), 1122); assert.strictEqual(RB.nextNumber(1199), 1200);
    assert.strictEqual(RB.branchName(1122, RB.REPOS.ST), 'releases/51.11.22'); assert.strictEqual(RB.branchName(1122, RB.REPOS.NC), 'releases/1122');
    assert.strictEqual(RB.versionOf(1121), '11.21');
    const ro = RB.parseRollover('noise\n{"released":["NC releases/1121"],"retargeted":["NC PR 4101 would go releases/1121 -> releases/1122","ST PR 9 releases/51.11.21 -> releases/51.11.22"]}\n');
    assert.deepStrictEqual(RB.retargetsFrom(ro, 'NC'), [{ prId: 4101, from: 'releases/1121', to: 'releases/1122' }]);
    assert.deepStrictEqual(RB.parseMergeTree('abc\nx.vb\ny.vb\n\nCONFLICT ...\n'), { tree: 'abc', files: ['x.vb', 'y.vb'] });
    assert.deepStrictEqual(RB.parseMergeTree('abc\n'), { tree: 'abc', files: [] });
  });
  await t('helpers: version lines read and set for NCompass and the Sync Tool', async () => {
    const t1 = ncFile('R', 0, 1121);
    assert.deepStrictEqual(RB.versionValues(t1, RB.REPOS.NC), { stage: 'R', build: '0', major: '1121' });
    assert.deepStrictEqual(RB.prStageValues(ncFile('PR', 'Nothing', 1122), RB.REPOS.NC), { stage: 'PR', build: 'Nothing', major: '1122' });
    const t2 = RB.setVersionValues(t1, RB.REPOS.NC, { stage: 'PR', build: 'Nothing', major: '1122' });
    assert.strictEqual(t2, ncFile('PR', 'Nothing', 1122), 'only the three values change, CRLF kept');
    const st = '    Public Const NCompassMajorVersion As Integer = 1122\r\n    Public Const ReleaseStage As String = "R"\r\n    Public Const BuildNumber As Integer = 3\r\n';
    assert.deepStrictEqual(RB.prStageValues(st, RB.REPOS.ST), { stage: 'PR', build: '3', major: '1122' }, 'Sync Tool keeps its BuildNumber');
  });
  await t('cards: merged / not merged classification', async () => {
    const c = prs => RB.classifyCard({ prs }, '11.21', 1121, p => p.anc);
    assert.ok(c([{ id: 1, status: 'completed', target: 'releases/1121' }]).merged);
    assert.ok(c([{ id: 1, status: 'completed', target: 'releases/1120', anc: true }]).merged);
    assert.match(c([{ id: 1, status: 'completed', target: 'releases/1120', anc: false }]).reason, /not yet forward-merged/);
    assert.ok(c([{ id: 1, status: 'completed', target: 'releases/1121', anc: false }]).merged, 'merged straight into N needs no ancestry');
    assert.match(c([{ id: 1, status: 'completed', target: 'releases/1121' }, { id: 2, status: 'active', target: 'releases/51.11.21' }]).reason, /partly merged; PR still open: 2/);
    assert.match(c([{ id: 1, status: 'active', target: 'releases/1121' }]).reason, /PR still open: 1 -> releases\/1121/);
    assert.match(c([{ id: 1, status: 'completed', target: 'releases/1122' }]).reason, /later release/);
    assert.match(c([{ id: 1, status: 'abandoned', target: 'releases/1121' }]).reason, /abandoned/);
    assert.strictEqual(c([]).reason, 'no PR linked');
    assert.ok(c([{ id: 1, status: 'completed', target: 'releases/51.11.21' }]).merged, 'a Sync Tool PR into 51.11.21 counts');
  });
}

// ---------- a real git repository ----------
function sh(cwd, ...args) { const r = cp.spawnSync('git', args, { cwd, encoding: 'utf8' }); if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`); return r.stdout.trim(); }
function commitFile(wt, file, text, msg) { const f = path.join(wt, file); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(text, 'latin1')); sh(wt, 'add', '-A'); sh(wt, '-c', 'user.name=T', '-c', 'user.email=t@t', 'commit', '-q', '-m', msg); }
const MG = 'Libraries/NCompassLib/modGlobal.vb';
function makeRepo(name) {
  const dir = path.join(ROOT, name), origin = path.join(dir, 'origin.git'), wt = path.join(dir, 'wt');
  fs.mkdirSync(dir, { recursive: true });
  sh(dir, 'init', '-q', '--bare', origin); sh(dir, 'clone', '-q', '-c', 'core.autocrlf=false', origin, wt);   // blobs keep CRLF, as the runbook reads blobs, never a working tree
  sh(wt, 'checkout', '-q', '-b', 'releases/1121');
  // the real file keeps the three lines apart, so a release commit merges silently
  commitFile(wt, MG, ncFile('PR', 'Nothing', 1121) + "' caf\xe9 (latin1 byte)\r\n", 'base'); commitFile(wt, 'a.txt', 'one\n', 'a');
  sh(wt, 'checkout', '-q', '-b', 'releases/1122');
  commitFile(wt, MG, ncFile('PR', 'Nothing', 1122) + "' caf\xe9 (latin1 byte)\r\n", 'cut 11.22');
  commitFile(wt, 'n.txt', 'only on 1122\n', 'work on 1122');
  sh(wt, 'checkout', '-q', 'releases/1121');
  commitFile(wt, 'a.txt', 'one\nfix on 1121\n', 'fix on 1121');
  commitFile(wt, MG, ncFile('R', 0, 1121) + "' caf\xe9 (latin1 byte)\r\n", 'modglobal 11.21.00 release');
  sh(wt, 'push', '-q', 'origin', 'releases/1121', 'releases/1122'); sh(wt, 'fetch', '-q', 'origin');
  return { dir, origin, wt };
}
function ctxFor(repo, extra = {}) {
  const tmpDir = path.join(repo.dir, 'tmp'); fs.mkdirSync(tmpDir, { recursive: true });
  return { R: { ...RB.REPOS.NC, worktree: repo.wt }, tmpDir, objEnv: {}, ...extra };
}
const show = (wt, rev, f) => sh(wt, 'show', `${rev}:${f}`);

async function gitTests() {
  await t('forward merge: the release commit merges silently, the prepared commit still lands PR / Nothing / 1122 with 1121\'s fix', async () => {
    const repo = makeRepo('fm'), ctx = ctxFor(repo);
    // plain git would carry the release values: prove the trap is real
    const plain = sh(repo.wt, 'merge-tree', '--write-tree', 'origin/releases/1122', 'origin/releases/1121');
    assert.match(show(repo.wt, plain, MG), /ReleaseStage As String = "R"/, 'a plain merge carries "R" (the trap)');
    const p = RB.prepareMerge(ctx, { oursRef: 'origin/releases/1122', theirsRef: 'origin/releases/1121', want: x => RB.prStageValues(x, ctx.R), message: 'Merge' });
    assert.strictEqual(p.status, 'prepared'); assert.strictEqual(p.ahead, 2); assert.ok(p.versionFix);
    const merged = show(repo.wt, p.commit, MG);
    assert.deepStrictEqual(RB.versionValues(merged, ctx.R), { stage: 'PR', build: 'Nothing', major: '1122' });
    assert.ok(Buffer.from(sh(repo.wt, 'cat-file', 'blob', `${p.commit}:${MG}`), 'latin1').length > 0);
    assert.match(show(repo.wt, p.commit, 'a.txt'), /fix on 1121/); assert.match(show(repo.wt, p.commit, 'n.txt'), /only on 1122/);
    assert.strictEqual(sh(repo.wt, 'log', '-1', '--format=%an <%ae> %p', p.commit), `Cocoder <cocoding@findesolutions.com> ${p.ours.slice(0, 7)} ${p.theirs.slice(0, 7)}`.replace(/ (\w{7})\w* (\w{7})\w*$/, ' $1 $2'));
    // the CRLF and latin1 byte survive
    const raw = cp.spawnSync('git', ['show', `${p.commit}:${MG}`], { cwd: repo.wt }).stdout;
    assert.ok(raw.includes(Buffer.from('\r\n')) && raw.includes(Buffer.from([0xe9])), 'bytes preserved');
    // idempotent: once "pushed", a second run finds nothing to merge and nothing to fix
    sh(repo.wt, 'push', '-q', 'origin', `${p.commit}:refs/heads/releases/1122`); sh(repo.wt, 'fetch', '-q', 'origin');
    const again = RB.prepareMerge(ctx, { oursRef: 'origin/releases/1122', theirsRef: 'origin/releases/1121', want: x => RB.prStageValues(x, ctx.R), message: 'Merge' });
    assert.strictEqual(again.status, 'up-to-date');
    assert.strictEqual(RB.prepareStageFix(ctx, 'origin/releases/1122', RB.prStageValues(show(repo.wt, 'origin/releases/1122', MG), ctx.R), 'fix').status, 'up-to-date');
  });
  await t('forward merge already done by hand and it carried "R": a stage-fix commit is prepared', async () => {
    const repo = makeRepo('carried'), ctx = ctxFor(repo);
    sh(repo.wt, 'checkout', '-q', 'releases/1122'); sh(repo.wt, 'reset', '-q', '--hard', 'origin/releases/1122');
    sh(repo.wt, '-c', 'user.name=Joe', '-c', 'user.email=j@j', 'merge', '-q', '--no-edit', 'origin/releases/1121'); sh(repo.wt, 'push', '-q', 'origin', 'releases/1122'); sh(repo.wt, 'fetch', '-q', 'origin');
    assert.match(show(repo.wt, 'origin/releases/1122', MG), /"R"/);
    assert.strictEqual(RB.prepareMerge(ctx, { oursRef: 'origin/releases/1122', theirsRef: 'origin/releases/1121', want: x => RB.prStageValues(x, ctx.R), message: 'm' }).status, 'up-to-date');
    const fx = RB.prepareStageFix(ctx, 'origin/releases/1122', { stage: 'PR', build: 'Nothing', major: '1122' }, 'stage fix');
    assert.strictEqual(fx.status, 'prepared');
    assert.deepStrictEqual(RB.versionValues(show(repo.wt, fx.commit, MG), ctx.R), { stage: 'PR', build: 'Nothing', major: '1122' });
    assert.strictEqual(sh(repo.wt, 'rev-parse', `${fx.commit}^1`), sh(repo.wt, 'rev-parse', 'origin/releases/1122'), 'single parent = the tip: a fast-forward');
  });
  await t('forward merge with a real conflict stops and lists the file; nothing is prepared', async () => {
    const repo = makeRepo('conflict'), ctx = ctxFor(repo);
    sh(repo.wt, 'checkout', '-q', 'releases/1122'); sh(repo.wt, 'reset', '-q', '--hard', 'origin/releases/1122');
    commitFile(repo.wt, 'a.txt', 'one\n1122 changed this line\n', '1122 edit'); sh(repo.wt, 'push', '-q', 'origin', 'releases/1122'); sh(repo.wt, 'fetch', '-q', 'origin');
    const p = RB.prepareMerge(ctx, { oursRef: 'origin/releases/1122', theirsRef: 'origin/releases/1121', want: x => RB.prStageValues(x, ctx.R), message: 'm' });
    assert.strictEqual(p.status, 'conflict'); assert.deepStrictEqual(p.real, ['a.txt']); assert.ok(!p.commit);
  });
  await t('a conflict elsewhere in modGlobal.vb is a real conflict; one only on the version lines is not', async () => {
    const repo = makeRepo('vconf'), ctx = ctxFor(repo);
    // both sides change the BuildNumber line differently: version lines only -> resolved
    sh(repo.wt, 'checkout', '-q', 'releases/1122'); sh(repo.wt, 'reset', '-q', '--hard', 'origin/releases/1122');
    commitFile(repo.wt, MG, ncFile('PR', '5', 1122) + "' caf\xe9 (latin1 byte)\r\n", 'odd build on 1122'); sh(repo.wt, 'push', '-q', 'origin', 'releases/1122'); sh(repo.wt, 'fetch', '-q', 'origin');
    const ok = RB.prepareMerge(ctx, { oursRef: 'origin/releases/1122', theirsRef: 'origin/releases/1121', want: x => RB.prStageValues(x, ctx.R), message: 'm' });
    assert.strictEqual(ok.status, 'prepared'); assert.deepStrictEqual(ok.conflictsResolved, [MG]);
    assert.strictEqual(RB.versionValues(show(repo.wt, ok.commit, MG), ctx.R).build, 'Nothing');
    // and a clash on the comment line too -> stop
    commitFile(repo.wt, MG, ncFile('PR', '5', 1122) + "' 1122 comment\r\n", '1122 comment'); sh(repo.wt, 'push', '-q', 'origin', 'releases/1122');
    sh(repo.wt, 'checkout', '-q', 'releases/1121'); sh(repo.wt, 'reset', '-q', '--hard', 'origin/releases/1121');
    commitFile(repo.wt, MG, ncFile('R', 0, 1121) + "' 1121 comment\r\n", '1121 comment'); sh(repo.wt, 'push', '-q', 'origin', 'releases/1121'); sh(repo.wt, 'fetch', '-q', 'origin');
    const bad = RB.prepareMerge(ctx, { oursRef: 'origin/releases/1122', theirsRef: 'origin/releases/1121', want: x => RB.prStageValues(x, ctx.R), message: 'm' });
    assert.strictEqual(bad.status, 'conflict'); assert.deepStrictEqual(bad.real, [MG]);
  });
  await t('dry run: merge objects go to the scratch store, never into the repository', async () => {
    const repo = makeRepo('dry'), objs = path.join(repo.dir, 'scratch-objects');
    fs.mkdirSync(path.join(objs, 'info'), { recursive: true }); fs.mkdirSync(path.join(objs, 'pack'), { recursive: true });
    const ctx = ctxFor(repo, { objEnv: { GIT_OBJECT_DIRECTORY: objs, GIT_ALTERNATE_OBJECT_DIRECTORIES: path.join(repo.wt, '.git', 'objects') } });
    const p = RB.prepareMerge(ctx, { oursRef: 'origin/releases/1122', theirsRef: 'origin/releases/1121', want: x => RB.prStageValues(x, ctx.R), message: 'm' });
    assert.strictEqual(p.status, 'prepared');
    assert.notStrictEqual(cp.spawnSync('git', ['cat-file', '-e', p.commit], { cwd: repo.wt }).status, 0, 'commit is not in the repository');
    assert.strictEqual(cp.spawnSync('git', ['cat-file', '-e', p.commit], { cwd: repo.wt, env: { ...process.env, ...ctx.objEnv } }).status, 0, 'but is in the scratch store');
  });
  await t('schema branch: moves backlog.json, devops-link config and the schema worktree once; a second run changes nothing', async () => {
    const repo = makeRepo('schema');
    const swt = path.join(repo.dir, 'nc-schema'); sh(repo.dir, 'clone', '-q', repo.origin, swt); sh(swt, 'checkout', '-q', '--detach', 'origin/releases/1121');
    const P = { state: repo.dir, backlog: path.join(repo.dir, 'backlog.json'), devopsLink: path.join(repo.dir, 'dl.json'), schemaWt: swt, schemaLock: path.join(repo.dir, 'nc-schema.lock'),
      skills: path.join(repo.dir, 'skills'), memory: path.join(repo.dir, 'memory'), steering: path.join(repo.dir, 'steer.json') };
    fs.writeFileSync(P.backlog, JSON.stringify({ runSchemaBranch: 'releases/1121', runReleaseBranches: { '11.20': 'releases/1120', '11.21': 'releases/1121' }, other: 1 }, null, 2));
    fs.writeFileSync(P.devopsLink, JSON.stringify({ baseBranch: 'releases/1121', x: 2 }, null, 2));
    fs.writeFileSync(P.steering, JSON.stringify({ timelineRelease: '11.21' }));
    fs.mkdirSync(path.join(P.skills, 'backlog-run', 'references'), { recursive: true }); fs.mkdirSync(P.memory, { recursive: true });
    fs.writeFileSync(path.join(P.skills, 'backlog-run', 'references', 'x.md'), 'read from the schema branch releases/1121 always\nunrelated releases/1121 history\n');
    fs.writeFileSync(path.join(P.memory, 'note.md'), 'the schema branch is releases/1121\n');
    const ctx = { R: { ...RB.REPOS.NC, worktree: repo.wt }, branch: 'releases/1121', next: 'releases/1122', n: 1121, nextN: 1122, version: '11.21', nextVersion: '11.22', dry: false, paths: P, objEnv: {}, tmpDir: path.join(repo.dir, 'tmp'), lockWaitMs: 0 };
    fs.mkdirSync(ctx.tmpDir, { recursive: true });
    // dry first: nothing written
    const d = await RB.stepSchemaBranch({ ...ctx, dry: true });
    assert.strictEqual(d.status, 'would'); assert.strictEqual(JSON.parse(fs.readFileSync(P.backlog, 'utf8')).runSchemaBranch, 'releases/1121');
    assert.deepStrictEqual(d.lists.hardCoded.length, 1, 'only the line that names it as the schema branch'); assert.deepStrictEqual(d.lists.memoryNotes, ['note.md']); assert.ok(d.lists.timelineRelease);
    // a held lock stops it, leaving the worktree alone
    fs.writeFileSync(P.schemaLock, 'card 999');
    const held = await RB.stepSchemaBranch(ctx);
    assert.strictEqual(held.status, 'stopped'); assert.match(held.error, /held by card 999/); fs.unlinkSync(P.schemaLock);
    const r1 = await RB.stepSchemaBranch(ctx);
    assert.strictEqual(r1.status, 'done', JSON.stringify(r1));
    const b = JSON.parse(fs.readFileSync(P.backlog, 'utf8'));
    assert.strictEqual(b.runSchemaBranch, 'releases/1122'); assert.strictEqual(b.runReleaseBranches['11.22'], 'releases/1122'); assert.strictEqual(b.other, 1);
    assert.strictEqual(JSON.parse(fs.readFileSync(P.devopsLink, 'utf8')).baseBranch, 'releases/1122');
    assert.strictEqual(sh(swt, 'rev-parse', 'HEAD'), sh(swt, 'rev-parse', 'origin/releases/1122'));
    assert.ok(!fs.existsSync(P.schemaLock), 'lock released');
    assert.ok(fs.readdirSync(repo.dir).some(f => /^backlog\.json\.bak-\d{8}runbook$/.test(f)), 'backed up before writing');
    const mtime = fs.statSync(P.backlog).mtimeMs;
    const r2 = await RB.stepSchemaBranch(ctx);
    assert.strictEqual(r2.status, 'done'); assert.deepStrictEqual(r2.changes, []); assert.strictEqual(fs.statSync(P.backlog).mtimeMs, mtime, 'second run writes nothing');
    // uncommitted work in the schema worktree stops it
    sh(swt, 'checkout', '-q', '--detach', 'origin/releases/1121'); fs.writeFileSync(path.join(swt, 'a.txt'), 'someone else mid-reservation\n');
    const dirty = await RB.stepSchemaBranch(ctx);
    assert.strictEqual(dirty.status, 'stopped'); assert.match(dirty.error, /uncommitted/);
  });
  await t('runner: a stopped step resumes, done steps are not re-run, a third run does nothing', async () => {
    const repo = makeRepo('resume'), dir = path.join(repo.dir, 'state');
    const calls = {}; let approve = false;
    const stub = (name, f) => [name, async ctx => { calls[name] = (calls[name] || 0) + 1; return f(ctx); }];
    const steps = [stub('rollover', () => ({ status: 'done' })), stub('forwardMerge', ctx => ctx.approve || approve ? { status: 'done', commit: 'c1' } : { status: 'awaiting-approval', commit: 'c1', mode: 'ask' }),
      stub('schemaBranch', () => ({ status: 'done' })), stub('prs', () => ({ status: 'done' })), stub('cards', () => ({ status: 'done' })), stub('refresh', () => ({ status: 'done' }))];
    const deps = { steps, releasedCheck: () => ({ stage: 'R' }), ctx: () => ({ R: { ...RB.REPOS.NC, worktree: repo.wt } }) };
    const quiet = async argv => { const log = console.log; console.log = () => {}; try { return await RB.main(argv, deps); } finally { console.log = log; } };
    const argv = ['--repo', 'NC', '--branch', 'releases/1121', '--state-dir', dir];
    assert.strictEqual(await quiet(argv), 2, 'stops for approval');
    assert.deepStrictEqual(calls, { rollover: 1, forwardMerge: 1 });
    assert.strictEqual(JSON.parse(fs.readFileSync(path.join(dir, 'state.json'), 'utf8')).status, 'awaiting-approval');
    assert.strictEqual(await quiet(argv), 2, 'still waiting without the OK');
    assert.deepStrictEqual(calls, { rollover: 1, forwardMerge: 2 }, 'rollover not re-run');
    assert.strictEqual(await quiet([...argv, '--approve-forward-merge']), 0);
    assert.deepStrictEqual(calls, { rollover: 1, forwardMerge: 3, schemaBranch: 1, prs: 1, cards: 1, refresh: 1 });
    assert.strictEqual(await quiet(argv), 0);
    assert.deepStrictEqual(calls, { rollover: 1, forwardMerge: 3, schemaBranch: 1, prs: 1, cards: 1, refresh: 1 }, 'third run re-runs nothing');
    const entry = JSON.parse(fs.readFileSync(path.join(dir, 'runlog-entry.json'), 'utf8'));
    assert.strictEqual(entry.data.kind, 'note'); assert.match(entry.doc_id, /-release-nc1121$/);
    assert.strictEqual(fs.readFileSync(path.join(dir, 'steps.jsonl'), 'utf8').trim().split('\n').length >= 10, true, 'one JSON line per step per run');
    // a branch not at R is refused before any step
    const n0 = Object.values(calls).reduce((a, b) => a + b, 0);
    const log = console.log; console.log = () => {};
    const code = await RB.main(['--repo', 'NC', '--branch', 'releases/1121', '--state-dir', path.join(repo.dir, 'state2')], { ...deps, releasedCheck: () => ({ stage: 'PR' }) });
    console.log = log;
    assert.strictEqual(code, 1); assert.strictEqual(Object.values(calls).reduce((a, b) => a + b, 0), n0);
  });
}

(async () => {
  fs.mkdirSync(ROOT, { recursive: true });
  try { await detection(); await helpers(); await gitTests(); }
  finally { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } }
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
