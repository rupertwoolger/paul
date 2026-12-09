#!/usr/bin/env node
// Paul status (9 Dec 2026, Rupert/Joe): what Paul is doing and what he will do next, written to the
// Markdown block on the DEV Status dashboard by a Windows scheduled task every 3 minutes - never by
// Paul, so it cannot be forgotten and costs no tokens. Replaces the Cocoder Now page.
//
// Sources, none of them written by the model:
//   - paul-status/events-*.jsonl  from the Claude Code hook (~/.claude/hooks/paul-status-hook.js):
//     turn start/end of Paul's session (busy/idle) and the agents it has running.
//   - backlog-watch.pid           is the DevOps watcher alive?
//   - devops-link inbox / query    the queue (tasks handed to Paul, in pick order), the tasks he has
//     In Progress, and the ready cards after them.
//   - typical-waits.json           median pickup time per kind of task over the last 14 days
//     (recomputed here once a day from the work item histories).
// It also posts ONE comment on a task handed to Paul that is still waiting after noteAfterMinutes,
// @-mentioning whoever handed it over, with its place in the queue (noted.json keeps it to one).
//
// Usage: node paul-status.js [--dry-run] [--force]   (--force: write even out of hours' 10-minute gap)
// Config: config.json "paulStatus" { enabled, widgetUrl, dashboardLink, noteAfterMinutes, agentCap }.
const fs = require('fs'), path = require('path'), cp = require('child_process'), https = require('https');
const H = __dirname, DIR = path.join(H, 'paul-status');
const args = new Set(process.argv.slice(2)), DRY = args.has('--dry-run');
const LOG = path.join(DIR, 'paul-status.log'), LOCK = path.join(DIR, 'paul-status.lock');
const NOTED = path.join(DIR, 'noted.json'), WAITS = path.join(DIR, 'typical-waits.json'), LAST = path.join(DIR, 'last-write.json');
const ORG = 'findesolutions.visualstudio.com', PROJECT = 'NCompass Advanced Retail', BOT = 'cocoding@findesolutions.com';
fs.mkdirSync(DIR, { recursive: true });
const log = m => { try { if (fs.existsSync(LOG) && fs.statSync(LOG).size > 1e6) fs.renameSync(LOG, LOG + '.old'); fs.appendFileSync(LOG, `${new Date().toISOString()} ${m}\n`); } catch {} };
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const alive = pid => { try { process.kill(pid, 0); return true; } catch { return false; } };

const cfg = (readJson(path.join(H, 'config.json'), {}).paulStatus) || {};
const NOTE_AFTER = (Number(cfg.noteAfterMinutes) || 10) * 60e3, CAP = Number(cfg.agentCap) || 6;

// --- DevOps access -------------------------------------------------------------------------------
function pat() {
  if (process.env.DEVOPS_LINK_PAT) return process.env.DEVOPS_LINK_PAT;
  try { return cp.execSync('powershell -NoProfile -Command "[Environment]::GetEnvironmentVariable(\'DEVOPS_LINK_PAT\',\'User\')"', { encoding: 'utf8', windowsHide: true }).trim(); } catch { return ''; }
}
const PAT = pat();
const AUTH = 'Basic ' + Buffer.from(':' + PAT).toString('base64');
function devops(argsStr) {
  const PATHPREFIX = ['C:\\Program Files\\nodejs', path.join(process.env.APPDATA || '', 'npm')].join(';');
  const env = { ...process.env, Path: PATHPREFIX + ';' + (process.env.Path || process.env.PATH || ''), DEVOPS_LINK_PAT: PAT };
  const j = JSON.parse(cp.execSync(`devops-link ${argsStr}`, { cwd: 'C:\\Work\\nc-agent', env, encoding: 'utf8', timeout: 120000, maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true }));
  if (j && j.ok === false) throw new Error(`devops-link ${argsStr.split(' ')[0]}: ${JSON.stringify(j.error || j).slice(0, 200)}`);
  return j;
}
function req(method, url, body) {
  return new Promise((res, rej) => {
    const u = new URL(url), data = body === undefined ? null : Buffer.from(JSON.stringify(body));
    const headers = { Authorization: AUTH, Accept: 'application/json' };
    if (data) { headers['Content-Type'] = 'application/json'; headers['Content-Length'] = data.length; }
    const r = https.request({ host: u.host, path: u.pathname + u.search, method, headers }, rs => {
      let s = ''; rs.setEncoding('utf8'); rs.on('data', d => s += d);
      rs.on('end', () => { if (rs.statusCode >= 400) return rej(new Error(`HTTP ${rs.statusCode} ${s.slice(0, 300)}`)); try { res(s ? JSON.parse(s) : {}); } catch { rej(new Error('bad JSON')); } });
    });
    r.on('error', rej); r.setTimeout(60000, () => r.destroy(new Error('timeout'))); if (data) r.write(data); r.end();
  });
}
const wiLink = id => `https://${ORG}/${encodeURIComponent(PROJECT)}/_workitems/edit/${id}`;

// --- Time helpers --------------------------------------------------------------------------------
const pad = n => String(n).padStart(2, '0');
const hhmm = t => { const d = new Date(t), now = new Date(); const s = `${pad(d.getHours())}:${pad(d.getMinutes())}`; return d.toDateString() === now.toDateString() ? s : `${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })} ${s}`; };
const dur = ms => { const m = Math.max(0, Math.round(ms / 6e4)); return m < 60 ? `${m} min` : m < 48 * 60 ? `${Math.floor(m / 60)}h ${pad(m % 60)}m` : `${Math.round(m / 1440)} days`; };
const working = (d = new Date()) => d.getDay() >= 1 && d.getDay() <= 5 && d.getHours() >= 7 && d.getHours() < 18;
const ordinal = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 >> 3 ^ 1) && n % 10] || 'th');

// --- Kinds of task, for "usually picked up within" ------------------------------------------------
function kindOf(title) {
  const t = String(title || '');
  if (/^\s*(\d+\s*[:-]\s*)?(question|queries|query)\b/i.test(t)) return 'question';
  if (/review comments?|review changes/i.test(t)) return 'review';
  if (/failed testing/i.test(t)) return 'failed';
  if (/spec review/i.test(t)) return 'spec';
  if (/code review/i.test(t)) return 'codereview';
  return 'other';
}

// --- Paul's session, from the hook's events -------------------------------------------------------
function sessionState() {
  const files = fs.readdirSync(DIR).filter(f => /^events-\d{8}\.jsonl$/.test(f)).sort().slice(-3);
  const ev = [];
  for (const f of files) for (const line of fs.readFileSync(path.join(DIR, f), 'utf8').split('\n')) { if (line.trim()) { try { ev.push(JSON.parse(line)); } catch {} } }
  ev.sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
  // Paul is the session that runs the backlog watcher; before that is seen, the latest active session.
  const marks = ev.filter(e => e.e === 'paul');
  const sid = marks.length ? marks[marks.length - 1].s : (ev.filter(e => e.e === 'busy' || e.e === 'idle').pop() || {}).s;
  if (!sid) return null;
  const mine = ev.filter(e => e.s === sid);
  let busySince = null, idleSince = null, wokeBy = null;
  for (const e of mine) {
    if (e.e === 'busy') { if (!busySince) { busySince = e.at; wokeBy = e.src; } idleSince = null; }
    else if (e.e === 'idle') { busySince = null; idleSince = e.at; }
  }
  const agents = new Map();
  for (const e of mine) {
    if (e.e === 'astart') { const a = agents.get(e.a) || {}; agents.set(e.a, { ...a, id: e.a, type: e.t, startedAt: a.running ? a.startedAt : e.at, running: true }); }
    else if (e.e === 'astop') { const a = agents.get(e.a); if (a) a.running = false; }
    else if (e.e === 'agent' && e.a) { const a = agents.get(e.a) || { id: e.a, startedAt: e.at, running: !e.bg ? false : true }; a.d = e.d; a.m = e.m; agents.set(e.a, a); }
  }
  const dayAgo = Date.now() - 24 * 3600e3;
  const running = [...agents.values()].filter(a => a.running && Date.parse(a.startedAt) > dayAgo).sort((a, b) => a.startedAt < b.startedAt ? -1 : 1);
  return { sid, busySince, idleSince, wokeBy, running, lastEventAt: mine.length ? mine[mine.length - 1].at : null };
}

function watcherState() {
  const pidFile = path.join(H, 'backlog-watch.pid');
  let pid = null; try { pid = parseInt(fs.readFileSync(pidFile, 'utf8'), 10); } catch {}
  if (pid && alive(pid)) return { on: true };
  let since = null; try { const lines = fs.readFileSync(path.join(H, 'backlog-watch.log'), 'utf8').trim().split(/\r?\n/); since = (lines[lines.length - 1] || '').slice(0, 24); } catch {}
  return { on: false, since: Date.parse(since) ? since : null };
}

// --- Typical waits (once a day) -------------------------------------------------------------------
async function typicalWaits() {
  const cur = readJson(WAITS, null);
  if (cur && Date.now() - Date.parse(cur.computedAt) < 20 * 3600e3) return cur;
  const ids = devops(`query --wiql "select [System.Id] from WorkItems where [System.TeamProject] = '${PROJECT}' and [System.WorkItemType] = 'Task' and [System.AssignedTo] ever @Me and [System.ChangedDate] >= @Today - 14"`).items.map(x => x.id);
  const since = Date.now() - 14 * 864e5, samples = {};
  let i = 0;
  async function worker() {
    while (i < ids.length) {
      const id = ids[i++];
      let ups; try { ups = (await req('GET', `https://${ORG}/_apis/wit/workItems/${id}/updates?api-version=7.1`)).value || []; } catch { continue; }
      let state = null, assigned = null, title = ''; const hist = [];
      for (const u of ups) {
        const f = u.fields || {};
        if (f['System.Title']) title = f['System.Title'].newValue || title;
        if (f['System.State']) state = f['System.State'].newValue;
        if (f['System.AssignedTo']) { const v = f['System.AssignedTo'].newValue; assigned = String((v && (v.uniqueName || v)) || '').toLowerCase(); }
        hist.push({ state, assigned, by: String((u.revisedBy || {}).uniqueName || '').toLowerCase(), at: Date.parse((f['System.ChangedDate'] || {}).newValue || u.revisedDate) });
      }
      for (let k = 0; k < hist.length; k++) {
        const h = hist[k], p = hist[k - 1];
        if (!(h.assigned === BOT && h.state === 'Ready to Start' && h.by !== BOT && !(p && p.assigned === BOT && p.state === 'Ready to Start')) || h.at < since) continue;
        const d = new Date(h.at); if (!working(d)) continue;
        const pick = hist.slice(k + 1).find(x => x.state !== 'Ready to Start' || x.assigned !== BOT);
        if (!pick || pick.by !== BOT || pick.state !== 'In Progress') continue;
        (samples[kindOf(title)] = samples[kindOf(title)] || []).push(Math.round((pick.at - h.at) / 6e4));
      }
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker));
  const med = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const all = Object.values(samples).flat();
  const out = { computedAt: new Date().toISOString(), all: { n: all.length, p50: med(all) }, kinds: {} };
  for (const [k, a] of Object.entries(samples)) out.kinds[k] = { n: a.length, p50: med(a) };
  if (!DRY) fs.writeFileSync(WAITS, JSON.stringify(out, null, 2));
  log(`typical waits recomputed: ${JSON.stringify(out.kinds)}`);
  return out;
}
const usual = (waits, title) => { const k = waits && (waits.kinds[kindOf(title)] || {}); const p = k && k.n >= 5 ? k.p50 : waits && waits.all.p50; return p == null ? null : p; };

// --- Main -------------------------------------------------------------------------------------------
(async () => {
  if (!cfg.enabled && !DRY) return;
  if (fs.existsSync(LOCK)) { const other = parseInt(fs.readFileSync(LOCK, 'utf8'), 10); if (other && alive(other)) return; }
  fs.writeFileSync(LOCK, String(process.pid));
  try {
    const now = Date.now();
    const last = readJson(LAST, {});
    if (!working() && !args.has('--force') && !DRY && last.at && now - Date.parse(last.at) < 9.5 * 60e3) return;

    const sess = sessionState(), watch = watcherState();
    const inbox = devops('inbox').items || [];
    const prog = (devops(`query --wiql "select [System.Id] from WorkItems where [System.WorkItemType] = 'Task' and [System.AssignedTo] = @Me and [System.State] = 'In Progress' and [System.Tags] not contains 'paul-questions' and [System.Tags] not contains 'merge-hold'" --fields "System.Parent"`).items || []);
    const T = (readJson(path.join(H, 'config.json'), {}).tags) || {};
    const ready = [T.readyOpus, T.readyFable, T.priority].filter(Boolean);
    const holds = new Set(readJson(path.join(H, 'holds.json'), []).map(h => Number(h.card)));
    let cards = [];
    try { cards = (devops(`query --id ${readJson(path.join(H, 'config.json'), {}).savedQueryId}`).items || []).filter(r => (r.tags || []).some(t => ready.includes(t)) && !(r.tags || []).includes('paul-questions') && true); } catch (e) { log(`ready cards: ${e.message}`); }
    const heldCards = cards.filter(r => holds.has(r.id)).length; cards = cards.filter(r => !holds.has(r.id));
    let waits = readJson(WAITS, null);

    // ----- the block
    const L = [];
    L.push('##### Paul - what he is doing');
    L.push(`Updated **${hhmm(now)}**, every 3 min in working hours (10 min otherwise). Older than that: the status job has stopped.`);
    L.push('');
    if (!watch.on) L.push(`**Paul's queue watcher is OFF${watch.since ? ` (since ${hhmm(watch.since)})` : ''} - new tasks are not being picked up. Tell Rupert.**`, '');
    if (sess) {
      if (sess.busySince) L.push(`**Busy** since ${hhmm(sess.busySince)} (${dur(now - Date.parse(sess.busySince))}) - ${sess.wokeBy === 'wake' ? 'handling new work or an agent\'s report' : 'in a conversation with Rupert'}. New tasks are taken when this finishes.`);
      else if (sess.idleSince) L.push(`**Free** since ${hhmm(sess.idleSince)} - a task handed over now is taken at the next check (within ${working() ? '2' : '10'} min).`);
    }
    L.push('');
    L.push(`**Agents working: ${sess ? sess.running.length : '?'} of ${CAP}**`);
    for (const a of (sess ? sess.running : [])) {
      const card = (String(a.d || '').match(/\b(\d{4,6})\b/) || [])[1];
      const label = String(a.d || a.type || 'agent').replace(/\b(\d{4,6})\b/, m => `[${m}](${wiLink(m)})`);
      L.push(`- ${label} - ${dur(now - Date.parse(a.startedAt))}`);
    }
    if (prog.length) {
      L.push('', '**Tasks Paul has In Progress**');
      for (const t of prog.slice(0, 8)) L.push(`- [${t.id}](${wiLink(t.id)}) ${t.title.slice(0, 70)}`);
      if (prog.length > 8) L.push(`- and ${prog.length - 8} more`);
    }
    L.push('', '**Up next, in this order**');
    if (!inbox.length) L.push('- Nothing handed over is waiting.');
    inbox.forEach((x, i) => {
      const u = usual(waits, x.title);
      L.push(`${i + 1}. [${x.taskId}](${wiLink(x.taskId)}) ${x.title.slice(0, 60)} - from ${x.handedOverBy || x.changedBy}, waiting ${dur(now - Date.parse(x.handedOverDate || x.changedDate))}${u != null ? `; usually picked up within ${dur(u * 6e4)}` : ''}`);
    });
    if (!cards.length) L.push(`${inbox.length + 1}. Then new cards: none ready${heldCards ? ` (${heldCards} on hold, waiting for other work)` : ""}`);
    if (cards.length) L.push(`${inbox.length + 1}. Then new cards: ${cards.slice(0, 5).map(c => `[${c.id}](${wiLink(c.id)})`).join(', ')}${cards.length > 5 ? ` and ${cards.length - 5} more` : ''}`);
    const md = L.join('\n');

    // ----- write the block
    if (DRY) console.log(md + '\n');
    else if (cfg.widgetUrl) {
      const w = await req('GET', `${cfg.widgetUrl}?api-version=7.1-preview.2`);
      if (w.settings !== md) { w.settings = md; await req('PUT', `${cfg.widgetUrl}?api-version=7.1-preview.2`, w); }
      fs.writeFileSync(LAST, JSON.stringify({ at: new Date(now).toISOString() }));
    }

    // ----- the queue note, once per hand-over, after NOTE_AFTER
    const noted = readJson(NOTED, {});
    for (const [k, at] of Object.entries(noted)) if (now - Date.parse(at) > 30 * 864e5) delete noted[k];
    for (let i = 0; i < inbox.length; i++) {
      const x = inbox[i], handed = x.handedOverDate || x.changedDate, key = `${x.taskId}@${handed}`;
      if (noted[key] || now - Date.parse(handed) < NOTE_AFTER) continue;
      if (x.parent && holds.has(Number(x.parent.id))) continue;
      const u = usual(waits, x.title);
      const busy = sess && sess.running.length ? sess.running.map(a => String(a.d || a.type)).slice(0, 3).join('; ') : null;
      const who = x.handedOverById ? `<a href="#" data-vss-mention="version:2.0,${x.handedOverById}">@${x.handedOverBy}</a> ` : '';
      const parts = [
        `${who}Paul has not picked this up yet. It is <b>${ordinal(i + 1)}</b> in his queue.`,
        !watch.on ? 'His queue watcher is not running at the moment, so it will wait until Rupert restarts it.' :
          sess && sess.busySince ? `He has been busy since ${hhmm(sess.busySince)} and takes new tasks when that finishes.` : '',
        busy ? `Agents working now: ${busy}.` : '',
        u != null ? `Tasks like this are usually picked up within ${dur(u * 6e4)}.` : '',
        cfg.dashboardLink ? `Live status: <a href="${cfg.dashboardLink}">DEV Status dashboard</a>.` : ''
      ].filter(Boolean);
      const html = `<div>${parts.join(' ')}</div><div><i>Automatic note - posted once per hand-over.</i></div>`;
      if (DRY) console.log(`NOTE ${x.taskId}: ${html}`);
      else {
        try { await req('POST', `https://${ORG}/${encodeURIComponent(PROJECT)}/_apis/wit/workItems/${x.taskId}/comments?api-version=7.1-preview.4`, { text: html }); noted[key] = new Date(now).toISOString(); log(`noted ${x.taskId} (${ordinal(i + 1)} in queue)`); }
        catch (e) { log(`note ${x.taskId} failed: ${e.message}`); }
      }
    }
    if (!DRY) fs.writeFileSync(NOTED, JSON.stringify(noted, null, 2));

    // ----- typical waits, after the write so a slow recompute never delays the block
    try { waits = await typicalWaits(); } catch (e) { log(`typical waits: ${e.message}`); }
  } catch (e) { log(`error: ${String(e.message || e).slice(0, 400)}`); if (DRY) console.error(e); }
  finally { try { if (fs.readFileSync(LOCK, 'utf8').trim() === String(process.pid)) fs.unlinkSync(LOCK); } catch {} }
})();
