// Prints one short line per thing Paula has done since the last call, for the backlog tick to show.
// Reads state/watch.log from a saved byte offset (state/digest-offset.json); the first call starts at the end.
// Every line starts QUERY-PAULA so the standing tick grep shows it. Silent when there is nothing new.
//   node paula-digest.js            report and advance
//   node paula-digest.js --peek     report without advancing
const fs = require('fs');
const path = require('path');
const STATE = path.join(__dirname, 'state');
const LOG = path.join(STATE, 'watch.log');
const OFF = path.join(STATE, 'digest-offset.json');
const PID = path.join(STATE, 'watch.pid');
const PEEK = process.argv.includes('--peek');
const MAX = 10;

const say = (s) => console.log('QUERY-PAULA ' + s);
const uk = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toISOString().slice(11, 16); };

// --week: the one-shot rate - of the jobs Paula first answered in the last 7 days, how many never came back.
if (process.argv.includes('--week')) {
  let replied = {};
  try { replied = JSON.parse(fs.readFileSync(path.join(STATE, 'replied.json'), 'utf8')); } catch (e) { /* none yet */ }
  const byJob = {};
  for (const [k, v] of Object.entries(replied)) { const job = k.split(':')[0]; (byJob[job] = byJob[job] || []).push(Date.parse(v.at)); }
  const since = Date.now() - 7 * 864e5;
  const jobs = Object.entries(byJob).filter(([, ats]) => Math.min(...ats) >= since);
  const oneShot = jobs.filter(([, ats]) => ats.length === 1).length;
  say(jobs.length ? `one-shot rate, last 7 days: ${oneShot} of ${jobs.length} job(s) answered in one round (${Math.round(100 * oneShot / jobs.length)}%); came back: ${jobs.filter(([, a]) => a.length > 1).map(([j, a]) => j + ' x' + a.length).join(', ') || 'none'}`
    : 'one-shot rate, last 7 days: no jobs answered');
  process.exit(0);
}

let state = {};
try { state = JSON.parse(fs.readFileSync(OFF, 'utf8')); } catch (e) { /* first run */ }

let size = 0;
try { size = fs.statSync(LOG).size; } catch (e) { /* no log yet */ }

const out = [];
if (state.offset == null || state.offset > size) {
  // First run, or the log was replaced: start from here rather than replaying history.
  state.offset = size;
} else if (size > state.offset) {
  const fd = fs.openSync(LOG, 'r');
  const buf = Buffer.alloc(size - state.offset);
  fs.readSync(fd, buf, 0, buf.length, state.offset);
  fs.closeSync(fd);
  const text = buf.toString('utf8');
  const lastNl = text.lastIndexOf('\n');
  const whole = lastNl < 0 ? '' : text.slice(0, lastNl);   // leave a half-written line for next time
  state.offset += Buffer.byteLength(whole, 'utf8') + (lastNl < 0 ? 0 : 1);

  let test = state.test || false;   // mock and dry runs are tests, not Support's jobs
  const lastAttempt = {};
  for (const line of whole.split('\n')) {
    const m = line.match(/^(\S+) (.*)$/);
    if (!m) continue;
    const [, at, msg] = m;
    const t = uk(at);
    if (/^watcher start/.test(msg)) { test = /\((MOCK|dry run)/.test(msg); continue; }
    if (test) continue;
    let j;
    if ((j = msg.match(/^job (\S+) \S+ attempt \d+: (\S+) .*?, (\d+) tokens/))) { lastAttempt[j[1]] = { outcome: j[2], tokens: Number(j[3]) }; if (/denied:/.test(msg)) out.push(`${t} job ${j[1]}: a tool call was refused during the run (see watch.log)`); continue; }
    if ((j = msg.match(/^job (\S+): reply posted \(entry (\d+), mode (\w+)(.*)\)$/))) {
      const a = lastAttempt[j[1]] || {};
      const what = a.outcome === 'REPLIED' ? 'answered' : a.outcome === 'NEEDS-DEVELOPER' ? 'replied "needs a developer" on' : 'replied on';
      const k = a.tokens ? `, ${Math.round(a.tokens / 1000)}k tokens` : '';
      out.push(`${t} Paula ${what} job ${j[1]} (entry ${j[2]}${j[4].replace(/^, /, ', ')}${k})`);
      continue;
    }
    if (/^job \S+: REPLY NOT POSTED/.test(msg) || /NOT reassigned/.test(msg) || /WARNING/.test(msg) ||
        /^PREFLIGHT FAILED/.test(msg) || /^poll error/.test(msg) || /^list failed/.test(msg) ||
        /fetch failed/.test(msg) || /^daily (cap|limit)/.test(msg) || /hold note/.test(msg) || /round limit/.test(msg) || /no round key/.test(msg)) {
      out.push(`${t} ${msg.length > 200 ? msg.slice(0, 200) + '...' : msg}`);
    }
  }
  state.test = test;
}

// A pid file whose process is gone means the watcher died without cleaning up (crash, reboot, killed).
try {
  const pid = Number(fs.readFileSync(PID, 'utf8'));
  let alive = false;
  try { process.kill(pid, 0); alive = true; } catch (e) { alive = e.code === 'EPERM'; }
  if (pid && !alive) { if (state.deadPid !== pid) out.push(`watcher (pid ${pid}) has stopped without shutting down - restart it`); state.deadPid = pid; }
  else state.deadPid = null;
} catch (e) { state.deadPid = null; }

out.slice(0, MAX).forEach(say);
if (out.length > MAX) say(`...and ${out.length - MAX} more - see ${LOG}`);
if (!PEEK) fs.writeFileSync(OFF, JSON.stringify(state));
