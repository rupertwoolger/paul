#!/usr/bin/env node
// backlog-watch.js - waits for backlog-loop work without spending any tokens (Rupert, 10 Nov 2026).
//
// Replaces the 5-minute /loop /backlog-run cron. The main session starts this with the Bash tool's
// run_in_background and ends its turn; the harness wakes the session when this script exits.
//
// Every poll (2 min in working hours, 10 min otherwise) it reads the three cheap signals:
//   - the bot's inbox (devops-link inbox): task ids
//   - (no longer) the PR comment inbox: since 9 Dec 2026 review comments wait for the reviewer's
//     "Coding - Review Comments" task, which arrives through the inbox above. Instead, once a night
//     after 01:00, pr-nudge.js replies to unanswered threads asking whether that task was forgotten.
//   - the saved query: untagged cards (no cocoder-* tag) and ready cards
// and compares them with the ACKNOWLEDGED snapshot in backlog-watch-ack.json. Anything new
// (an id not in the snapshot) -> prints one JSON line and exits 0. Removals never wake it.
//
// Exit codes:
//   0  something new (JSON line on stdout: {reason:"new", new:{inbox:[...], prinbox:[...], untagged:[...], ready:[...]}})
//   3  heartbeat: no change for 60 min (working hours) / 6 h (otherwise) - run a full tick, then re-arm
//   4  another watcher already running (started without --takeover): do not re-arm
//   1  the script itself failed
//
// Flags:
//   --ack-from-tick  before polling, set the acknowledged snapshot from the last tick's own files
//                    (tick/inbox.json, tick/prinbox.json, query-latest.json) - i.e. exactly what the
//                    session has just seen. Use on every re-arm after a tick.
//   --takeover       stop any other running watcher first (session start only).
//   --once           poll once, print the comparison, exit 0/3 (testing).
//   --build-route-only [--dry-run] [--exe=<path>]
//                    run the activated-Test-task build route once (below) and exit with its exit code;
//                    touches no PID or ack file, so it is safe beside a running watcher (testing).
//
// Activated-Test-task build route (card 25134, Rupert 1 Dec 2026) - OFF unless config.json has
//   "buildRoute": { "enabled": true, "exe": "<path to NCompassTestQueue.exe>", "intervalMinutes": 5, "dryRun": false }
// Every intervalMinutes (checked after each poll) it runs `<exe> --request-builds-for-activated
// --state-folder build-route\` with the Copilot Coding bot's token (DEVOPS_LINK_PAT, passed as
// NCTQ_ROUTE_PAT to that process only). Test Tools then asks for the build of every card whose Test
// task is Ready to Start or In Progress and has no build of its branch's current commit, within its
// own caps (3 queued, 6 an hour). Its log is build-route\build-route.log. When Azure DevOps refuses
// the bot permission to queue the pipeline, the route stops asking and this watcher wakes the session
// once with {reason:"build-route-refused", ...} so it can be reported to Rupert; after fixing the
// permission run the exe with --clear-refusal (same --state-folder and token).
const fs = require('fs'), path = require('path'), cp = require('child_process');
const H = __dirname;
const ACK = path.join(H, 'backlog-watch-ack.json'), PID = path.join(H, 'backlog-watch.pid'), LOG = path.join(H, 'backlog-watch.log');
const args = new Set(process.argv.slice(2));
const R = f => JSON.parse(fs.readFileSync(path.join(H, f), 'utf8'));
const log = m => { try { fs.appendFileSync(LOG, `${new Date().toISOString()} ${m}\n`); } catch {} };
const PATHPREFIX = ['C:\\Program Files\\nodejs', path.join(process.env.APPDATA || '', 'npm'), path.join(process.env.LOCALAPPDATA || '', 'Programs\\Git\\cmd')].join(';');

function alive(pid) { try { process.kill(pid, 0); return true; } catch { return false; } }
let botPatCache = null;
function botPat() {
  if (process.env.DEVOPS_LINK_PAT) return process.env.DEVOPS_LINK_PAT;
  // An empty or failed read is not cached: the next call reads again.
  if (!botPatCache) {
    try { botPatCache = cp.execSync('powershell -NoProfile -Command "[Environment]::GetEnvironmentVariable(\'DEVOPS_LINK_PAT\',\'User\')"', { encoding: 'utf8' }).trim() || null; } catch { botPatCache = null; }
  }
  return botPatCache || '';
}
function devops(argsStr) {
  const env = { ...process.env, Path: PATHPREFIX + ';' + (process.env.Path || process.env.PATH || '') };
  if (!env.DEVOPS_LINK_PAT) env.DEVOPS_LINK_PAT = botPat();
  const out = cp.execSync(`devops-link ${argsStr}`, { cwd: 'C:\\Work\\nc-agent', env, encoding: 'utf8', timeout: 120000, maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
  return JSON.parse(out);
}

// ---- Activated-Test-task build route (card 25134) - see the header. ----
const ROUTE_DIR = path.join(H, 'build-route'), ROUTE_REPORTED = path.join(ROUTE_DIR, 'reported-refusal.txt');
const ROUTE_LAST = path.join(ROUTE_DIR, 'watcher-last-run.txt'), ROUTE_TIMEOUT = 10 * 60e3;
let routeRunning = false;
// When the route last started, kept in its folder so intervalMinutes holds across watcher re-arms.
function routeLastRun() { try { return Date.parse(fs.readFileSync(ROUTE_LAST, 'utf8').trim()) || 0; } catch { return 0; } }
// Runs the route once, without blocking the poll loop: resolves to null, or to
// {reason:'build-route-refused', ...} the first time a refusal is seen. Never two at once.
function buildRoute(forceDry, exeOverride) {
  return new Promise(resolve => {
    const br = (R('config.json').buildRoute) || {};
    if (routeRunning || (!forceDry && !br.enabled)) return resolve(null);
    const dry = forceDry || !!br.dryRun;
    fs.mkdirSync(ROUTE_DIR, { recursive: true });
    // Only a real run counts towards intervalMinutes.
    if (!dry) fs.writeFileSync(ROUTE_LAST, new Date().toISOString());
    const exe = exeOverride || br.exe;
    if (!exe || !fs.existsSync(exe)) { log(`build-route: exe not found (${exe || 'buildRoute.exe not set'}) - skipped`); return resolve(null); }
    const pat = botPat();
    if (!pat) { log('build-route: no DEVOPS_LINK_PAT - skipped'); return resolve(null); }
    const argv = ['--request-builds-for-activated', '--state-folder', ROUTE_DIR].concat(dry ? ['--dry-run'] : []);
    // Output goes to files, not pipes, so a watcher that exits mid-run (a wake, a heartbeat) leaves
    // the route to finish on its own rather than die writing to a closed pipe. A dry run has its own.
    const stem = dry ? 'watcher-dry-run' : 'watcher-run';
    const outFile = path.join(ROUTE_DIR, `${stem}.out`), errFile = path.join(ROUTE_DIR, `${stem}.err`);
    const outFd = fs.openSync(outFile, 'w');
    let errFd;
    try { errFd = fs.openSync(errFile, 'w'); }
    catch (e) { try { fs.closeSync(outFd); } catch {} log(`build-route: could not open ${errFile} (${String(e.message || e).slice(0, 200)})`); return resolve(null); }
    let settled = false, child;
    routeRunning = true;
    const read = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
    const finish = (status, error) => {
      if (settled) return; settled = true; routeRunning = false; clearTimeout(timer);
      try { fs.closeSync(outFd); fs.closeSync(errFd); } catch {}
      try { resolve(afterRoute(dry, status, error, read(outFile), read(errFile))); } catch (e) { log(`build-route failed: ${String(e.message || e).slice(0, 200)}`); resolve(null); }
    };
    const timer = setTimeout(() => { log('build-route: still running after 10 minutes - stopped'); try { child.kill(); } catch {} finish(null, 'timed out'); }, ROUTE_TIMEOUT);
    try { child = cp.spawn(exe, argv, { env: { ...process.env, NCTQ_ROUTE_PAT: pat }, windowsHide: true, stdio: ['ignore', outFd, errFd] }); }
    catch (e) { return finish(null, e.message || String(e)); }
    child.on('error', e => finish(null, e.message || String(e)));
    child.on('close', code => finish(code, null));
  });
}
function afterRoute(dry, status, error, stdout, stderr) {
  if (error) { log(`build-route: could not run (${String(error).slice(0, 200)})`); return null; }
  // A real run writes last-run.json; a dry run only prints, its summary the last JSON line.
  let summary = null;
  try { summary = dry ? JSON.parse(stdout.trim().split(/\r?\n/).filter(l => l.startsWith('{')).pop()) : (status === 0 || status === 2) ? JSON.parse(fs.readFileSync(path.join(ROUTE_DIR, 'last-run.json'), 'utf8')) : null; } catch {}
  const names = list => (list || []).map(e => e.Card).join(',') || '-';
  log(`build-route${dry ? ' (dry run)' : ''}: exit ${status}` + (summary ? `; ${summary.ActivatedTestTasks} Test task(s) looked at, requested ${names(summary.Requested)}, would request ${names(summary.WouldRequest)}, held ${names(summary.Held)}, problems ${names(summary.Problems)}, watching ${summary.Watched}` : `; ${String(stderr || '').trim().slice(0, 200)}`));
  if (status !== 2 || !summary || !summary.Refusal) return null;
  const refusal = summary.Refusal, key = String(refusal.AtUtc);
  let reported = '';
  try { reported = fs.readFileSync(ROUTE_REPORTED, 'utf8').trim(); } catch {}
  if (reported === key) return null;
  fs.writeFileSync(ROUTE_REPORTED, key);
  log(`build-route: refusal at ${key} reported`);
  return { reason: 'build-route-refused', at: new Date().toISOString(), refusal,
    message: `Azure DevOps refused the Copilot Coding bot permission to queue the NCompass build for card ${refusal.Card} (Test task ${refusal.TestTask}, ${refusal.Branch} @ ${String(refusal.Commit).slice(0, 8)}): ${refusal.Message}. The route asks for nothing more until the permission is fixed and it is run once with --clear-refusal. Tell Rupert.` };
}
function buildRouteDue() {
  const br = (R('config.json').buildRoute) || {};
  return !!br.enabled && !routeRunning && Date.now() - routeLastRun() >= Math.max(1, Number(br.intervalMinutes) || 5) * 60e3;
}
function prefixes() { return Object.values(R('config.json').tags); }
function readyTags() { const T = R('config.json').tags; return [T.readyOpus, T.readyFable, T.priority]; }
function fromQuery(q) {
  const pre = prefixes(), rdy = readyTags();
  const items = (q.items || []).filter(r => !(r.tags || []).includes('paul-questions'));
  return {
    untagged: items.filter(r => !(r.tags || []).some(t => pre.includes(t))).map(r => r.id),
    ready: items.filter(r => (r.tags || []).some(t => rdy.includes(t))).map(r => r.id),
  };
}
function snapshot(inbox, prinbox, query) {
  const q = fromQuery(query);
  return {
    // Keyed on the change, not the task (9 Dec 2026): a task handed back to the bot a second time - a reopened
    // send-back, a Queries task answered again - must wake the session, not wait for the heartbeat.
    // handedOverDate (9 Dec 2026): the hand-over, not the last change - the status script's 10-minute queue note must not re-wake.
    inbox: (inbox.items || []).map(x => `${x.taskId}@${x.handedOverDate || x.changedDate}`),
    prinbox: (prinbox.items || []).map(x => `${x.pullRequestId}#${x.threadId}`),
    untagged: q.untagged, ready: q.ready,
  };
}
function poll() {
  const b = R('backlog.json');
  const inbox = devops('inbox');
  // PR comments no longer wake the session (team process, 9 Dec 2026) - see the header.
  const prinbox = { items: [] };
  const cfg = R('config.json');
  const query = devops(`query --id ${cfg.savedQueryId} --fields "Custom.CodingVersion"`);
  return snapshot(inbox, prinbox, query);
}
function diff(cur, ack) {
  const n = {}; let any = false;
  for (const k of Object.keys(cur)) { const known = new Set((ack[k] || []).map(String)); const add = cur[k].filter(x => !known.has(String(x))); if (add.length) { n[k] = add; any = true; } }
  return any ? n : null;
}
// Once a night between 01:00 and 06:00: pr-nudge.js, synchronously, never waking the session.
const NUDGE_STATE = path.join(H, 'pr-nudge-state.json');
function nudgeDue(d = new Date()) {
  if (d.getHours() < 1 || d.getHours() >= 6) return false;
  const today = d.toISOString().slice(0, 10);
  try { return JSON.parse(fs.readFileSync(NUDGE_STATE, 'utf8')).lastRunDate !== today; } catch { return true; }
}
function runNudge() {
  fs.writeFileSync(NUDGE_STATE, JSON.stringify({ lastRunDate: new Date().toISOString().slice(0, 10), at: new Date().toISOString() }));
  try {
    const out = cp.execFileSync(process.execPath, [path.join(H, 'pr-nudge.js')], { encoding: 'utf8', timeout: 15 * 60e3, stdio: ['ignore', 'pipe', 'ignore'] });
    log(`pr-nudge: ${out.trim()}`);
  } catch (e) { log(`pr-nudge failed: ${String(e.message || e).slice(0, 200)}`); }
}
function working(d = new Date()) { const day = d.getDay(), h = d.getHours(); return day >= 1 && day <= 5 && h >= 7 && h < 18; }

(async () => {
  if (args.has('--build-route-only')) {
    try {
      const exeArg = [...args].find(a => a.startsWith('--exe='));
      const woke = await buildRoute(args.has('--dry-run'), exeArg ? exeArg.slice(6) : null);
      if (woke) console.log(JSON.stringify(woke));
      let last = null; try { last = fs.readFileSync(path.join(H, 'backlog-watch.log'), 'utf8').trim().split(/\r?\n/).pop(); } catch {}
      console.log(JSON.stringify({ reason: 'build-route-only', log: last }));
      process.exit(0);
    } catch (e) { console.log(JSON.stringify({ reason: 'error', error: String(e.message || e) })); process.exit(1); }
  }
  try {
    if (fs.existsSync(PID)) {
      const other = parseInt(fs.readFileSync(PID, 'utf8'), 10);
      if (other && other !== process.pid && alive(other)) {
        if (args.has('--takeover')) { try { process.kill(other); } catch {} log(`takeover: stopped ${other}`); }
        else { console.log(JSON.stringify({ reason: 'another-watcher', pid: other })); process.exit(4); }
      }
    }
    fs.writeFileSync(PID, String(process.pid));
    if (args.has('--ack-from-tick')) {
      const ack = snapshot(R('tick/inbox.json'), R('tick/prinbox.json'), R('query-latest.json'));
      ack.at = new Date().toISOString();
      fs.writeFileSync(ACK, JSON.stringify(ack, null, 2));
      log(`ack from tick: inbox ${ack.inbox.join(',') || '-'} prinbox ${ack.prinbox.length} untagged ${ack.untagged.join(',') || '-'} ready ${ack.ready.join(',') || '-'}`);
    }
    const ack = fs.existsSync(ACK) ? JSON.parse(fs.readFileSync(ACK, 'utf8')) : { inbox: [], prinbox: [], untagged: [], ready: [] };
    const started = Date.now();
    let fails = 0;
    // Release runbook (1 Dec 2026): release-watch.js checks the release branch heads and the WebUpdate publish pipeline on
    // its own async timer (config releaseRunbook.watchMinutes) and wakes {reason:"release"|"release-published"}. Never blocks.
    try { require('./release-watch.js').start(woke => { console.log(JSON.stringify(woke)); cleanup(); process.exit(0); }, log); } catch (e) { log(`release-watch failed to start: ${String(e.message || e).slice(0, 200)}`); }
    for (;;) {
      const w = working();
      try {
        const cur = poll(); fails = 0;
        const n = diff(cur, ack);
        if (n) { log(`wake: ${JSON.stringify(n)}`); console.log(JSON.stringify({ reason: 'new', new: n, at: new Date().toISOString() })); cleanup(); process.exit(0); }
        if (args.has('--once')) { console.log(JSON.stringify({ reason: 'no-change', cur })); cleanup(); process.exit(3); }
      } catch (e) { fails++; log(`poll failed (${fails}): ${String(e.message || e).slice(0, 200)}`); if (fails >= 10) { console.log(JSON.stringify({ reason: 'poll-failing', error: String(e.message || e).slice(0, 300) })); cleanup(); process.exit(1); } }
      try { if (nudgeDue()) runNudge(); } catch (e) { log(`pr-nudge failed: ${String(e.message || e).slice(0, 200)}`); }
      // Card 25134: the activated-Test-task build route, when switched on (off by default). It never stops the watcher.
      try {
        // Not awaited: the route runs beside the poll loop, and wakes the session from its callback.
        if (buildRouteDue()) buildRoute(false).then(woke => { if (woke) { console.log(JSON.stringify(woke)); cleanup(); process.exit(0); } }).catch(e => log(`build-route failed: ${String(e.message || e).slice(0, 200)}`));
      } catch (e) { log(`build-route failed: ${String(e.message || e).slice(0, 200)}`); }
      const beat = (w ? 50 : 360) * 60e3; // 50 min keeps the 1-hour prompt cache warm in working hours (10 Nov)
      if (Date.now() - started >= beat) { log('heartbeat'); console.log(JSON.stringify({ reason: 'heartbeat', at: new Date().toISOString() })); cleanup(); process.exit(3); }
      await new Promise(r => setTimeout(r, (w ? 120 : 600) * 1e3));
    }
  } catch (e) { console.log(JSON.stringify({ reason: 'error', error: String(e.message || e) })); cleanup(); process.exit(1); }
})();
function cleanup() { try { if (fs.existsSync(PID) && fs.readFileSync(PID, 'utf8').trim() === String(process.pid)) fs.unlinkSync(PID); } catch {} }
