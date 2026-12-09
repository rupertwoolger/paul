#!/usr/bin/env node
'use strict';
// Copilot Support watcher: polls, applies the daily cap, launches one headless `claude -p` per job,
// escalates, and posts the reply from the run's final message. See DESIGN.md "How to run".
//   node support-watch.js [--max-jobs <n>] [--once] [--dry-run] [--preflight] [--mock <fixtureDir>] [--config <file>]
//   node support-watch.js --queue-job <jobCode> [--dry-run]   one queue review of one job, even while queue mode is off
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const HERE = __dirname;
const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
if (opt('--mock')) process.env.NCSUPPORT_MOCK = path.resolve(HERE, opt('--mock'));
const ONCE = args.includes('--once');
const DRY = args.includes('--dry-run');
// --max-jobs N overrides dailyMaxJobs in config.json for this run only (Rupert sets it when he asks for Paula to be started).
const MAX_JOBS = opt('--max-jobs') != null ? Number(opt('--max-jobs')) : undefined;
if (MAX_JOBS !== undefined && !(MAX_JOBS >= 0)) { console.error('--max-jobs needs a number (0 = no limit)'); process.exit(2); }
const CONFIG = opt('--config') ? path.resolve(opt('--config')) : path.join(HERE, 'config.json');
process.env.NCSUPPORT_CONFIG = CONFIG; // support-api.js calls made by the run read the same config

const api = require('./support-api');
const core = require('./lib/core');
const STATE = api.STATE;
fs.mkdirSync(STATE, { recursive: true });

function log(msg) {
  const line = `${new Date().toISOString()} ${msg}`;
  if (!DRY) fs.appendFileSync(path.join(STATE, 'watch.log'), line + '\n'); // a dry run writes no state, the log included (7 Dec 2026)
  console.log(line);
}

// ------------------------------------------------------------------ single instance
const PID = path.join(STATE, 'watch.pid');
function alive(pid) { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } }
function takeLock() {
  if (DRY) return true;
  try {
    const old = Number(fs.readFileSync(PID, 'utf8'));
    if (old && old !== process.pid && alive(old)) { console.error(`support-watch already running (pid ${old})`); return false; }
  } catch (e) { /* no pid file */ }
  fs.writeFileSync(PID, String(process.pid));
  const release = () => { try { if (Number(fs.readFileSync(PID, 'utf8')) === process.pid) fs.unlinkSync(PID); } catch (e) { /* gone */ } };
  process.on('exit', release);
  process.on('SIGINT', () => { release(); process.exit(130); });
  process.on('SIGTERM', () => { release(); process.exit(143); });
  return true;
}

// ------------------------------------------------------------------ budget ledger
function ledgerFile(day) { return path.join(STATE, `ledger-${day}.json`); }
function ledger(day) { return { jobs: 0, ...api.readJson(ledgerFile(day), { date: day, tokens: 0, runs: 0 }) }; }
function countJobStarted() {
  const day = core.ukDate();
  const l = ledger(day);
  l.jobs += 1;
  api.writeJson(ledgerFile(day), l);
}
function countSort() {
  const day = core.ukDate();
  const l = ledger(day);
  l.sorts = (l.sorts || 0) + 1;
  api.writeJson(ledgerFile(day), l);
}
function uncount(key) {
  const day = core.ukDate();
  const l = ledger(day);
  l[key] = Math.max(0, (l[key] || 0) - 1);
  api.writeJson(ledgerFile(day), l);
}
// A run that never started (the CLI could not sign in, or did not launch) uses no tokens. It is never an answer, nor
// a failed answer: nothing is posted or recorded, and every run waits a while before trying again (4 Dec 2026 - an
// expired sign-in overnight made two failed runs post a "needs a developer" reply and reassign a job it never read).
let backoffUntil = 0, backoffLogged = 0;
function didNotStart(r, tokens) { return !r || !r.json || Number(tokens) === 0; }
function backOff(r) {
  const mins = 15, why = (((r && r.json && r.json.result) || (r && r.stderr) || 'no output') + '').trim().split('\n').pop().slice(0, 160);
  backoffUntil = Date.now() + mins * 60000;
  log(`RUN DID NOT START (${why}) - nothing posted or recorded; all runs wait ${mins} minutes`);
}
function addToLedger(tokens) {
  const day = core.ukDate();
  const l = ledger(day);
  l.tokens += tokens; l.runs += 1;
  api.writeJson(ledgerFile(day), l);
  return l;
}
function budget(cfg) {
  const weekly = core.weeklyBudget(cfg, api.readJson(cfg.weeklyBudgetSource, null));
  const cap = core.dailyCap(cfg, weekly);
  const l = ledger(core.ukDate());
  return { weekly, cap, used: l.tokens, remaining: cap - l.tokens, jobs: l.jobs, sorts: l.sorts || 0, maxJobs: MAX_JOBS !== undefined ? MAX_JOBS : cfg.dailyMaxJobs };
}

// ------------------------------------------------------------------ claude
function findClaude(cfg) {
  if (cfg.claudePath) return cfg.claudePath;
  const w = spawnSync('where', ['claude'], { encoding: 'utf8', windowsHide: true });
  const onPath = (w.stdout || '').split(/\r?\n/).find(l => /claude(\.exe)?$/i.test(l.trim()));
  if (onPath) return onPath.trim();
  const local = path.join(process.env.USERPROFILE || '', '.local', 'bin', 'claude.exe');
  if (fs.existsSync(local)) return local;
  const ext = path.join(process.env.USERPROFILE || '', '.vscode', 'extensions');
  const dirs = fs.existsSync(ext) ? fs.readdirSync(ext).filter(d => /^anthropic\.claude-code-/.test(d)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })) : [];
  for (const d of dirs.reverse()) {
    const exe = path.join(ext, d, 'resources', 'native-binary', 'claude.exe');
    if (fs.existsSync(exe)) return exe;
  }
  throw new Error('Claude Code CLI not found - set claudePath in config.json');
}
function repoBranch(repo) {
  try {
    let gitPath = path.join(repo, '.git');
    if (fs.statSync(gitPath).isFile()) gitPath = path.resolve(repo, fs.readFileSync(gitPath, 'utf8').replace(/^gitdir:\s*/, '').trim());
    const head = fs.readFileSync(path.join(gitPath, 'HEAD'), 'utf8').trim();
    return head.startsWith('ref:') ? head.replace(/^ref:\s*refs\/heads\//, '') : 'detached at ' + head.slice(0, 10);
  } catch (e) { return 'unknown'; }
}
let promptRepo = null;
// Environment for the run. The MCP server gets only the non-secret NCSUPPORT_* values in its config; credentials
// (NCSUPPORT_API_*, BOOKSTACK_*) reach it by inheritance from this process, never on a command line or in a file.
function runEnv(cfg, round) {
  return { ...process.env, ...mcpEnv(round), CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1', CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1' };
}
function mcpEnv(round) {
  const e = { NCSUPPORT_RUN: '1', NCSUPPORT_ROUND: round || '', NCSUPPORT_CONFIG: CONFIG };
  for (const k of ['NCSUPPORT_MOCK', 'NCSUPPORT_STATE', 'NCSUPPORT_MOCK_WRITES', 'NCSUPPORT_MOCK_CALLS']) if (process.env[k]) e[k] = process.env[k];
  return e;
}
function claudeArgs(cfg, o) {
  return core.buildClaudeArgs({ here: HERE, repoPath: cfg.repoPath, node: process.execPath, mcpEnv: mcpEnv(o.round), brief: o.brief,
    model: o.escalation ? cfg.escalationModel : cfg.model, effort: o.escalation ? cfg.escalationEffort : cfg.effort,
    maxTurns: o.escalation ? cfg.escalationMaxTurns : cfg.perQueryMaxTurns });
}
// Start claude with the real flags in stream-json mode, read the init message's tool list, and kill it before any
// model call (costs no tokens). Refuse to run jobs unless the run gets exactly Read, Grep, Glob and our MCP tools.
function preflight(cfg, exe) {
  const a = claudeArgs(cfg, { round: 'preflight', brief: 'preflight' }).map(x => (x === 'json' ? 'stream-json' : x));
  a.splice(1, 0, '--verbose');
  return new Promise((resolve) => {
    const child = spawn(exe, a, { cwd: HERE, env: runEnv(cfg, 'preflight'), windowsHide: true });
    let buf = '', done = false;
    const finish = (v) => { if (!done) { done = true; try { child.kill(); } catch (e) { /* gone */ } resolve(v); } };
    child.stdout.on('data', d => {
      buf += d;
      const i = buf.indexOf('\n');
      if (i < 0) return;
      try { const m = JSON.parse(buf.slice(0, i)); finish({ tools: (m.tools || []).slice().sort(), mcp: m.mcp_servers || [], permissionMode: m.permissionMode }); } catch (e) { finish({ error: 'unreadable init message' }); }
    });
    child.on('close', () => finish({ error: 'claude exited before its init message' }));
    setTimeout(() => finish({ error: 'no init message within 30 s' }), 30000);
    child.stdin.end('preflight');
  });
}
// ctx: { roundNo, maxRounds, retryNote }
function runPrompt(job, round, mode, escalationNotes, ctx = {}) {
  const n = ctx.roundNo || 1;
  const lines = [`Copilot Support job code ${job.code} (job ${job.number || job.code}). Mode: ${mode}. Round: ${round}.`,
    `This is round ${n} of this job for you${ctx.maxRounds ? ` (at most ${ctx.maxRounds})` : ''}.${n > 1 ? ' Support have already had an answer from you on it: give a verdict (see Rounds in your brief), not a new set of checks.' : ''}`,
    `The NCompass repo (${promptRepo || 'see --add-dir'}) is checked out on branch: ${promptRepo ? repoBranch(promptRepo) : 'unknown'}.`,
    `Start with the get_job tool for job ${job.code}.`];
  if (mode === 'queue' && job.recheck) lines.push('', 'You reviewed this job from the team queue before, and an engineer has sent it back to you to look again (for example after adding the attachments you asked for). Review it from the start, as a queue job. Follow "Queue jobs" in your brief.');
  else if (mode === 'queue') lines.push('', 'Nobody sent you this job: you picked it up from the team queue. Follow "Queue jobs" in your brief.');
  if (mode === 'queue' && job.noDetails) lines.push('', noDetailsNote(job) + ' Do not guess what the customer needs from the title. Your reply says the job has no details yet and what to get from the customer (bucket needs-info), following your brief on calls and draft emails.');
  // A deeper look after a low-confidence or stopped first look (ctx.autoDeep, nothing posted yet), or the by-hand
  // second-look batch (nothing posted unless medium or high).
  if (ctx.secondLook) lines.push('', `This is a deeper look. A quicker first look at this job (below) ended with low confidence or was stopped before it finished, so nothing on the job has been changed. Use it as a starting point: check its claims against the job, the KB and the code rather than trusting them, and go further where it stopped. The aim is to reach ready (an answer) or needs-info (a draft email to the customer) with medium or high confidence, but do not force a bucket: if another bucket fits better, use it. If you still cannot get past low confidence, give CONFIDENCE: low${ctx.autoDeep ? ': your reply is then posted as a note and the job is left where it is' : ' and nothing will be posted'}. Your reply must stand on its own: the engineer will not see the first look.`, '', 'First look:', ctx.secondLook);
  if (ctx.deep) lines.push('', 'Work efficiently: have your final answer written by about turn 10-12. A run that keeps investigating past its allowance is stopped, and nothing it found is posted.');
  if (escalationNotes) lines.push('', 'A first look (Sonnet) escalated this to you. Its notes - check them, do not trust them blindly:', escalationNotes);
  if (ctx.retryFix) lines.push('', ctx.retryFix);
  if (ctx.retryNote) lines.push('', `Your previous attempt at this reply asked Support something ("${ctx.retryNote}"). Write the reply so it asks nothing: cover each possibility as an outcome instead.`);
  return lines.join('\n');
}
// killAtTokens: stop the run once its running token count passes this (what is left of the job's jobMaxTokens).
// Until 4 Dec 2026 tokens were only counted after a run ended, so one first look used 678k against a 400k job cap.
// The output is stream-json so each model call's usage can be tallied as it happens; the last line is still the
// same result object --output-format json gave.
function launch(cfg, exe, job, round, mode, escalation, notes, ctx, killAtTokens) {
  const brief = fs.readFileSync(path.join(HERE, 'brief.md'), 'utf8');
  const a = claudeArgs(cfg, { round, brief, escalation }).map(x => (x === 'json' ? 'stream-json' : x));
  a.splice(1, 0, '--verbose');
  const env = runEnv(cfg, round);
  const prompt = runPrompt(job, round, mode, notes, { ...ctx, deep: !!escalation });
  return new Promise((resolve) => {
    const t0 = Date.now();
    const child = spawn(exe, a, { cwd: HERE, env, windowsHide: true });
    let out = '', err = '', pending = '', killed = null;
    const usageById = new Map();
    const tally = () => [...usageById.values()].reduce((s, u) => s + (u.input_tokens || 0) + (u.output_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0), 0);
    child.on('error', (e) => { err += '\n[could not start: ' + e.message + ']'; }); // 'close' still follows: json stays null, so the run counts as not started
    child.stdout.on('data', d => {
      out += d; pending += d;
      let i;
      while ((i = pending.indexOf('\n')) >= 0) {
        const line = pending.slice(0, i); pending = pending.slice(i + 1);
        let m; try { m = JSON.parse(line); } catch (e) { continue; }
        if (m.type === 'assistant' && m.message && m.message.usage) usageById.set(m.message.id || usageById.size, m.message.usage);
        if (!killed && killAtTokens > 0 && tally() > killAtTokens) {
          killed = tally();
          err += `\n[stopped: ${killed} tokens passed the ${killAtTokens} left for this job]`;
          try { child.kill(); } catch (e) { /* gone */ }
        }
      }
    });
    child.stderr.on('data', d => { err += d; });
    const timer = setTimeout(() => { child.kill(); err += '\n[timed out]'; }, (cfg.runTimeoutMinutes || 20) * 60000);
    child.on('close', (code) => {
      clearTimeout(timer);
      let json = null;
      const lines = out.trim().split(/\r?\n/).filter(Boolean);
      for (let k = lines.length - 1; k >= 0 && !json; k--) { try { const m = JSON.parse(lines[k]); if (m.type === 'result') json = m; } catch (e) { /* not json */ } }
      // A stopped run spent real tokens: give it a failed result carrying the tally, so it is counted and never
      // mistaken for a run that did not start (which would back off and uncount it).
      if (killed && !json) json = { type: 'result', subtype: 'stopped_over_job_cap', is_error: true, result: '', num_turns: usageById.size, usage: { input_tokens: tally() } };
      resolve({ started: t0, exitCode: code, json, stopped: killed, stderr: err.slice(-2000), seconds: Math.round((Date.now() - t0) / 1000), model: escalation ? cfg.escalationModel : cfg.model });
    });
    child.stdin.end(prompt);
  });
}

// ------------------------------------------------------------------ one job
// Rupert, 8 Dec 2026: Paula always tells a person who sent her a job when she cannot answer it.
const CANT_ANSWER_TEXT = "I can't answer this one: it's too involved for me to work out, and another look won't change that, so I'm handing it back to you.\r\nNext step: a person needs to take it from here. If it needs a change to NCompass, ask Paul using a card on DevOps.";
const NOT_TODAY_TEXT = "I've started on this but couldn't finish it today, so I'll look again tomorrow. It stays with me meanwhile - there's nothing you need to do.";
// A 'today' outcome on a job a person sent: note it, keep the job, skip it until tomorrow (state/not-today.json). Returns
// false once it has been put off on notTodayMaxDays days (default 2) - the caller then hands it back.
async function holdForTomorrow(cfg, j, d) {
  const f = path.join(STATE, 'not-today.json');
  const nt = api.readJson(f, {});
  const rec = nt[j.roundKey] || { job: j.code, days: [] };
  if (core.unansweredPlan('today', rec.days.length, cfg.notTodayMaxDays ?? 2) !== 'today') { log(`job ${j.code}: not answered on ${rec.days.length} days (${d.reason}) - handing it back`); return false; }
  let res;
  try { res = await api.postNote(cfg, j.code, NOT_TODAY_TEXT); } catch (e) { res = { ok: false, error: e.message }; }
  rec.days.push({ date: core.ukDate(), at: new Date().toISOString(), reason: d.reason, entry: res.savedRecordCode, error: res.ok ? undefined : res.error });
  nt[j.roundKey] = rec;
  api.writeJson(f, nt);
  log(res.ok ? `job ${j.code}: not answered today (${d.reason}) - note posted (entry ${res.savedRecordCode}), looking again tomorrow` : `job ${j.code}: not answered today (${d.reason}) - NOTE NOT POSTED - ${res.error}; looking again tomorrow`);
  return true;
}
function putOffToday(roundKey) {
  const r = api.readJson(path.join(STATE, 'not-today.json'), {})[roundKey];
  return !!(r && r.days.length && r.days[r.days.length - 1].date === core.ukDate());
}
function gotJob(round, since) {
  const f = path.join(STATE, 'run-gets.jsonl');
  if (!fs.existsSync(f)) return false;
  return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).some(x => x.round === round && Date.parse(x.at) >= since);
}
function sqlWarnings(reply) {
  const ok = fs.existsSync(path.join(STATE, 'sql-ok.jsonl')) ? fs.readFileSync(path.join(STATE, 'sql-ok.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l).sql) : [];
  const norm = s => s.replace(/\s+/g, ' ').trim().replace(/;$/, '').toLowerCase();
  const okSet = new Set(ok.map(norm));
  // Queries are written in fenced ```sql blocks since 27 Nov (Markdown replies); unwrap the fences first, so a
  // block reads as its query. Bare SELECT paragraphs (older replies) are still found.
  const text = String(reply).replace(/\r/g, '').replace(/^\s*(```|~~~)[a-z]*\s*$/gim, '\n');
  const blocks = text.split(/\n\s*\n/).filter(b => /^\s*(SELECT|WITH)\b/i.test(b));
  return blocks.filter(b => !okSet.has(norm(b))).length;
}
// ncSettingID member names from the checked-out repo, for the "settings by on-screen name" check (Rupert, 4 Dec 2026).
// Re-read when the file changes; an unreadable file just means the number/ID patterns are checked without names.
let settingNamesCache = { file: null, mtime: 0, names: new Set() };
function settingNames(cfg) {
  const f = path.join(cfg.repoPath || '', 'Libraries', 'NCompassLib', 'Enums', 'SettingEnums.vb');
  try {
    const mt = fs.statSync(f).mtimeMs;
    if (settingNamesCache.file !== f || settingNamesCache.mtime !== mt) settingNamesCache = { file: f, mtime: mt, names: core.settingEnumNames(fs.readFileSync(f, 'utf8')) };
  } catch (e) { /* keep what we have */ }
  return settingNamesCache.names;
}
async function handleJob(cfg, exe, j) {
  const inflight = api.readJson(path.join(STATE, 'inflight.json'), {});
  inflight[j.roundKey] = { job: j.code, pid: process.pid, started: new Date().toISOString() };
  countJobStarted(); // one review of this job, however many attempts it takes
  api.writeJson(path.join(STATE, 'inflight.json'), inflight);
  try {
    // A second look (j.secondLook = the first look's output) starts on the deeper-look model with the whole job cap.
    let escalation = !!j.secondLook, notes = null, attempt = 1, retryNote = null, retryFix = null, spent = 0;
    // Queue jobs (Rupert, 4 Dec 2026): a first look that ends low or is stopped gets one deeper look before anything is
    // posted. firstLook = its output for the deeper look's prompt; fallback = its own low reply, posted if the deeper
    // look gives nothing usable, so the job still gets exactly one note.
    let firstLook = j.secondLook || null, autoDeep = false, fallback = null;
    const roundNo = core.priorRounds(api.readJson(path.join(STATE, 'replied.json'), {}), j.code) + 1;
    for (;;) {
      const b = budget(cfg);
      const jobCap = cfg.jobMaxTokens || (cfg.perQueryMaxTokens + cfg.escalationMaxTokens);
      const maxTokens = escalation ? Math.max(jobCap - spent, 0) : cfg.perQueryMaxTokens;
      // The first look stops at its own share (firstLookStopTokens) so the deeper look keeps the rest of the job cap.
      const killAt = escalation ? Math.max(jobCap - spent, 1) : Math.max(Math.min(cfg.firstLookStopTokens || jobCap, jobCap - spent), 1);
      const r = await launch(cfg, exe, j, j.roundKey, j.mode, escalation, notes, { roundNo, maxRounds: cfg.maxRoundsPerJob, retryNote, retryFix, secondLook: firstLook, autoDeep }, killAt);
      const tokens = core.runTokens(r.json);
      if (didNotStart(r, tokens)) { uncount('jobs'); backOff(r); return 'abort'; }
      spent += tokens;
      const parsed = core.parseRunResult(r.json && r.json.result);
      const extras = core.parseQueueExtras(parsed.reply);
      if (parsed.reply) parsed.reply = extras.text;
      // A run that never read the job (no `get` for this round since it started) has nothing worth posting.
      const sawJob = gotJob(j.roundKey, r.started);
      const failed = !r.json || r.json.is_error || r.exitCode !== 0 || !sawJob;
      const l = addToLedger(tokens);
      const outDir = path.join(STATE, 'run-output');
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, `${j.code}-${Date.now()}-${escalation ? 'esc' : 'first'}-${attempt}.txt`), (r.json && r.json.result) || ('[no result]\n' + r.stderr));
      const settingRef = core.settingCodeIn([parsed.reply || '', extras.draft || ''].join('\n\n'), settingNames(cfg));
      let d = core.decideAfterRun({ parsed, tokens, maxTokens, isEscalation: escalation, attempt, remainingToday: b.remaining - tokens, escalationMaxTokens: Math.max(jobCap - spent, 0), failed, settingRef,
        queue: j.mode === 'queue' && !j.secondLook, confidence: extras.confidence, stopped: !!r.stopped });
      if (settingRef && d.action !== 'retry' && parsed.reply) log(`job ${j.code}: WARNING reply or draft still names a setting by its code ("${settingRef}") - posted anyway`);
      const denials = r.json && r.json.permission_denials ? r.json.permission_denials.map(x => x.tool_name + (x.tool_input && x.tool_input.command ? ':' + String(x.tool_input.command).slice(0, 80) : '')) : [];
      api.appendLine(path.join(STATE, 'runs.jsonl'), { at: new Date().toISOString(), job: j.code, round: j.roundKey, mode: j.mode, model: r.model, escalation, attempt, tokens, turns: r.json && r.json.num_turns, outcome: parsed.outcome, subtype: r.json && r.json.subtype, action: d.action, seconds: r.seconds, costUsd: r.json && r.json.total_cost_usd, denials });
      log(`job ${j.code} ${r.model} attempt ${attempt}: ${parsed.outcome}${sawJob ? '' : ' (never read the job)'} in ${r.json ? r.json.num_turns : '?'} turns, ${tokens} tokens (today ${l.tokens}) -> ${d.action}: ${d.reason}${denials.length ? ' | denied: ' + denials.join(', ') : ''}${failed && r.stderr ? ' | stderr: ' + r.stderr.trim().split('\n').pop() : ''}`);
      if (d.action === 'retry') { attempt++; retryNote = d.retryNote || null; retryFix = d.retryFix || null; continue; }
      if (d.action === 'escalate' && d.autoDeep) {
        escalation = true; attempt = 1; notes = null; autoDeep = true; retryNote = null; retryFix = null;
        firstLook = (r.json && r.json.result) || '(The first look was stopped at its limit before it wrote anything.)';
        // Its own reply is the fallback only if it would have been postable as it stands.
        if (!failed && parsed.reply && !core.disclosureIn(parsed.reply) && !core.conversationIn(parsed.reply)) fallback = { parsed, extras };
        continue;
      }
      if (d.action === 'escalate') { escalation = true; attempt = 1; notes = parsed.notes || '(no notes)'; continue; }
      if (j.mode === 'queue') {
        const usable = parsed.reply && (d.action === 'post' || (d.action === 'post-needs-developer' && d.useModelText));
        if (autoDeep && !usable && fallback) {
          log(`job ${j.code} (queue): deeper look gave nothing usable (${d.reason}) - posting the first look's note instead`);
          await postQueue(cfg, j, { action: 'post', reason: 'first look, after an unusable deeper look' }, fallback.parsed, fallback.extras, roundNo);
          return;
        }
        if (j.recheck && !usable && d.action === 'today' && await holdForTomorrow(cfg, j, d)) return;
        await postQueue(cfg, j, d, parsed, extras, roundNo);
        return;
      }
      if (d.action === 'today' && await holdForTomorrow(cfg, j, d)) return;
      const text = d.action === 'post' ? parsed.reply : (d.useModelText ? parsed.reply : CANT_ANSWER_TEXT);
      if (d.action === 'post' && sqlWarnings(text)) log(`job ${j.code}: WARNING reply contains a query that did not pass sql-check`);
      const chat = core.conversationIn(text);
      if (chat) log(`job ${j.code}: WARNING reply still asks Support something ("${chat}") - posted anyway`);
      const res = await api.postReply(cfg, j.code, text, { to: d.action === 'post' ? parsed.to : null, needsDeveloper: d.action !== 'post' });
      if (res.ok) {
        // Check the job really moved: a server without the assign-to field ignores it silently (dev site, 26 Nov).
        let moved = '';
        if (res.reassignedTo) {
          try {
            const after = await api.fetchJob(cfg, j.code);
            moved = after.assignedToCode === Number(res.reassignedTo) ? ', reassigned to ' + res.reassignedTo
              : `, NOT reassigned - still assigned to ${after.assignedToName || after.assignedToCode} (the server ignored the assign-to field; it needs the API change)`;
          } catch (e) { moved = ', reassign not checked: ' + e.message; }
        }
        log(`job ${j.code}: reply posted (entry ${res.savedRecordCode}, mode ${res.mode}, round ${roundNo}${moved}${res.statusSetTo != null ? ', status set to ' + res.statusSetTo : ''})`);
      }
      else log(`job ${j.code}: REPLY NOT POSTED - ${res.error}${res.refused ? ' (recorded; this round will not be retried)' : ''}`);
      return;
    }
  } finally {
    const inf = api.readJson(path.join(STATE, 'inflight.json'), {});
    delete inf[j.roundKey];
    api.writeJson(path.join(STATE, 'inflight.json'), inf);
  }
}

// ------------------------------------------------------------------ closing side (closing.js)
const closing = require('./closing.js')({ api, core, HERE, STATE, log: (m) => log(m), addToLedger: (t) => addToLedger(t), runEnv: (c, r) => runEnv(c, r), gotJob: (r, s) => gotJob(r, s), onNotStarted: (r) => backOff(r) });

// ------------------------------------------------------------------ quick sort pass (queue jobs)
// A cheap run (sort-brief.md, cfg.queue.sort.model) decides skip / route / full before any full look (Rupert, 3 Dec 2026).
const ROUTE_NAMES = { 'web-team': 'Web team (website change or website issue)', 'planned-work': 'Planned work', 'report-request': 'Report request', 'feature-request': 'Development request (new feature)',
  'data-fix': 'Back-end data fix', 'later-version': 'Fixed in a later version', 'no-action': 'Not an NCompass question' };
function sortedFile() { return path.join(STATE, 'sorted.json'); }
function launchSort(cfg, exe, j) {
  const sc = cfg.queue.sort;
  const a = core.buildClaudeArgs({ here: HERE, repoPath: cfg.repoPath, node: process.execPath, mcpEnv: mcpEnv(j.roundKey), brief: fs.readFileSync(path.join(HERE, 'sort-brief.md'), 'utf8'),
    model: sc.model, effort: sc.effort || 'low', maxTurns: sc.maxTurns || 5 });
  const prompt = `Sort service job code ${j.code} (job ${j.number || j.code}). Start with the get_job tool for job ${j.code}.`
    + (j.noDetails ? `\n\n${noDetailsNote(j)} Sort it as full (SORT: full), so the full look asks for the details.` : '');
  return new Promise((resolve) => {
    const t0 = Date.now();
    const child = spawn(exe, a, { cwd: HERE, env: runEnv(cfg, j.roundKey), windowsHide: true });
    let out = '', err = '';
    child.on('error', (e) => { err += '\n[could not start: ' + e.message + ']'; });
    child.stdout.on('data', d => { out += d; }); child.stderr.on('data', d => { err += d; });
    const timer = setTimeout(() => { child.kill(); err += '\n[timed out]'; }, 5 * 60000);
    child.on('close', (code) => {
      clearTimeout(timer);
      let json = null; try { json = JSON.parse(out.trim().split(/\r?\n/).filter(Boolean).pop()); } catch (e) { /* not json */ }
      resolve({ started: t0, exitCode: code, json, stderr: err.slice(-2000), seconds: Math.round((Date.now() - t0) / 1000) });
    });
    child.stdin.end(prompt);
  });
}
// -> 'full' when the job should go on to the full look; 'done' when the sort settled it (skipped or routed).
async function sortQueueJob(cfg, exe, j) {
  countSort();
  const r = await launchSort(cfg, exe, j);
  const tokens = core.runTokens(r.json);
  if (didNotStart(r, tokens)) { uncount('sorts'); backOff(r); return 'abort'; }
  const l = addToLedger(tokens);
  const failed = !r.json || r.json.is_error || r.exitCode !== 0 || !gotJob(j.roundKey, r.started);
  const d = failed ? { action: 'full', reason: 'sort run failed' } : core.decideAfterSort(core.parseSortResult(r.json.result), cfg);
  api.appendLine(path.join(STATE, 'runs.jsonl'), { at: new Date().toISOString(), job: j.code, round: j.roundKey, mode: 'queue', stage: 'sort', model: cfg.queue.sort.model, tokens, turns: r.json && r.json.num_turns, action: d.action, bucket: d.bucket || null, confidence: d.confidence || null, seconds: r.seconds });
  const sorted = api.readJson(sortedFile(), {});
  sorted[j.roundKey] = { job: j.code, at: new Date().toISOString(), action: d.action, kind: d.kind || null, duplicateOf: d.duplicateOf || null, bucket: d.bucket || null, confidence: d.confidence || null, why: d.why || '', reason: d.reason, tokens, isNew: !!j.isNew };
  api.writeJson(sortedFile(), sorted);
  log(`job ${j.code} (queue sort): ${d.action}${d.bucket ? ' ' + d.bucket : ''}${d.confidence ? ' ' + d.confidence : ''} - ${d.reason}; ${tokens} tokens (today ${l.tokens})${failed && r.stderr ? ' | stderr: ' + r.stderr.trim().split('\n').pop() : ''}`);
  if (d.action === 'skip') { api.recordQueueSkip(j, d); return 'done'; }
  if (d.action === 'tidy') {
    const t = cfg.queue.tidy || {};
    const text = (d.kind === 'duplicate' ? `Looks like a duplicate: this belongs on SJ ${d.duplicateOf}.` : 'Looks already sorted.') + (d.why ? ' ' + d.why : '')
      + (t.statusCode ? ' Moved on so it stops waiting in New Job - put it back if that is wrong.' : '');
    const res = await api.postQueueReply(cfg, j.code, text, { statusCode: t.statusCode ?? null, assignToCode: t.assignToCode ?? null, bucket: d.kind, confidence: d.confidence });
    log(res.ok ? `job ${j.code} (queue sort): ${d.kind} noted (entry ${res.savedRecordCode}${res.statusSetTo != null ? ', status set to ' + res.statusSetTo : ''})` : `job ${j.code} (queue sort): ${d.kind.toUpperCase()} NOTE NOT POSTED - ${res.error}`);
    return 'done';
  }
  if (d.action === 'route') {
    const upd = core.queueUpdate(cfg, d.bucket, d.confidence);
    const text = `Sorted from the queue: ${ROUTE_NAMES[d.bucket] || d.bucket}.${d.why ? ' ' + d.why : ''}`;
    const res = await api.postQueueReply(cfg, j.code, text, { statusCode: upd.statusCode, assignToCode: upd.assignToCode, ifAssignedTo: upd.ifAssignedTo, categoryCode: upd.categoryCode, priorityCode: upd.priorityCode, tagCodes: upd.tagCodes, bucket: d.bucket, confidence: d.confidence });
    log(res.ok ? `job ${j.code} (queue sort): routed (entry ${res.savedRecordCode}${res.statusSetTo != null ? ', status set to ' + res.statusSetTo : ''}${res.reassignedTo != null ? ', reassigned to ' + res.reassignedTo : ''})` : `job ${j.code} (queue sort): ROUTE NOT POSTED - ${res.error}`);
    return 'done';
  }
  return 'full';
}

// ------------------------------------------------------------------ queue posting
// Nobody asked for a queue review, so a run with no usable answer posts nothing (it is recorded so it is not retried).
async function postQueue(cfg, j, d, parsed, extras) {
  const usable = parsed.reply && (d.action === 'post' || (d.action === 'post-needs-developer' && d.useModelText));
  // Second look (Rupert, 4 Dec 2026): a new entry only at medium or high confidence - never a second "unsure" note.
  if (j.secondLook && (!usable || !extras.bucket || !core.confidenceAtLeast(extras.confidence, 'medium'))) {
    const sl = api.readJson(path.join(STATE, 'second-looks.json'), {});
    sl[j.roundKey] = { job: j.code, at: new Date().toISOString(), posted: false, bucket: extras.bucket || null, confidence: extras.confidence || null, why: usable ? 'still ' + (extras.confidence || 'no confidence') : d.reason };
    api.writeJson(path.join(STATE, 'second-looks.json'), sl);
    log(`job ${j.code} (second look): nothing posted - ${sl[j.roundKey].why}${extras.bucket ? ' (' + extras.bucket + ')' : ''}`);
    return;
  }
  // A recheck was sent by a person, so it is never left silent: say she cannot answer and send it back (Rupert, 8 Dec 2026).
  if (!usable && j.recheck) {
    let res;
    try { res = await api.postQueueReply(cfg, j.code, CANT_ANSWER_TEXT, { recheck: true, roundKey: j.roundKey, sender: j.sender, needsDeveloper: true }); } catch (e) { res = { ok: false, error: e.message }; }
    if (res.ok) { log(`job ${j.code} (recheck): could not answer (${d.reason}) - handed back (entry ${res.savedRecordCode}${res.reassignedTo != null ? ', reassigned to ' + res.reassignedTo : ''})`); return; }
    log(`job ${j.code} (recheck): could not answer (${d.reason}) - HAND-BACK NOT POSTED - ${res.error}`);
  }
  if (!usable) {
    const fr = api.readJson(path.join(STATE, 'failed-rounds.json'), {});
    fr[j.roundKey] = { job: j.code, at: new Date().toISOString(), error: 'no usable answer: ' + d.reason };
    api.writeJson(path.join(STATE, 'failed-rounds.json'), fr);
    log(`job ${j.code} (queue): nothing posted - ${d.reason}`);
    return;
  }
  let draft = extras.draft;
  const leak = draft ? core.disclosureIn(draft) : null;
  if (leak) { log(`job ${j.code} (queue): draft email dropped - it mentioned "${leak}"`); draft = null; }
  if (sqlWarnings(parsed.reply)) log(`job ${j.code}: WARNING reply contains a query that did not pass sql-check`);
  const upd = core.queueUpdate(cfg, extras.bucket, extras.confidence);
  const res = await api.postQueueReply(cfg, j.code, parsed.reply, { statusCode: upd.statusCode, assignToCode: upd.assignToCode, ifAssignedTo: upd.ifAssignedTo, categoryCode: upd.categoryCode, priorityCode: upd.priorityCode, tagCodes: upd.tagCodes, recheck: !!j.recheck, secondLook: !!j.secondLook, roundKey: j.roundKey, sender: j.sender, draft, bucket: extras.bucket, confidence: extras.confidence, needsDeveloper: d.action !== 'post' });
  if (res.ok) log(`job ${j.code} (queue): reply posted (entry ${res.savedRecordCode}; bucket ${extras.bucket || '-'}, confidence ${extras.confidence || '-'}${res.statusSetTo != null ? ', status set to ' + res.statusSetTo : ''}${res.reassignedTo != null ? ', reassigned to ' + res.reassignedTo : ''}${upd.statusCode == null && upd.assignToCode == null ? ', no job update (' + upd.why + ')' : ''}${res.draftEntry ? ', draft email entry ' + res.draftEntry : ''}${res.draftError ? ', DRAFT NOT POSTED: ' + res.draftError : ''}${res.tagged ? ', tagged ' + res.tagged.join(',') : ''}${res.tagError ? ', TAG NOT ADDED: ' + res.tagError : ''})`);
  else log(`job ${j.code} (queue): REPLY NOT POSTED - ${res.error}`);
}

// ------------------------------------------------------------------ round limit
// A job Paula has already answered maxRoundsPerJob times goes straight back with a fixed reply, and no run is started,
// so a job cannot turn into a conversation (Rupert, 27 Nov 2026). The fixed reply is recorded as that round's reply.
function roundLimitText(m) {
  return `I've answered this job ${m === 2 ? 'twice' : m + ' times'} already, so it needs a person to take it from here.\r\nNext step: Ask Paul to do this, using a card on DevOps.`;
}
async function roundLimitHandBacks(cfg, limited) {
  for (const j of limited) {
    const m = Number(cfg.maxRoundsPerJob);
    if (DRY) { console.log(JSON.stringify({ wouldHandBack: { job: j.code, round: j.roundKey, reason: `round limit ${m}` } })); continue; }
    let res;
    try { res = await api.postReply(cfg, j.code, roundLimitText(m), { needsDeveloper: true }); } catch (e) { res = { ok: false, error: e.message }; }
    log(res.ok ? `job ${j.code}: round limit (${m}) reached - handed back without a run (entry ${res.savedRecordCode})`
      : `job ${j.code}: round limit (${m}) reached - hand-back NOT posted - ${res.error}`);
  }
}

// ------------------------------------------------------------------ hold notes
// Once per round, tell the person waiting that Paula will look tomorrow. The job stays with Paula (no reassign, no status
// change), and her own entries never change the round key, so tomorrow she answers it as normal.
const HOLD_TEXT = "I've had a busy day and can't look at this until tomorrow. I'll pick it up first thing - it stays with me meanwhile, so there's nothing you need to do.";
async function holdNotes(cfg, waiting) {
  if (cfg.holdNoteOnWaitingJobs === false) return;
  const f = path.join(STATE, 'held.json');
  const held = api.readJson(f, {});
  for (const j of waiting) {
    if (held[j.roundKey]) continue;
    if (DRY) { console.log(JSON.stringify({ wouldHold: { job: j.code, round: j.roundKey } })); continue; }
    let res;
    try { res = await api.postNote(cfg, j.code, HOLD_TEXT); } catch (e) { res = { ok: false, error: e.message }; }
    held[j.roundKey] = { job: j.code, at: new Date().toISOString(), entry: res.savedRecordCode, error: res.ok ? undefined : res.error };
    api.writeJson(f, held);
    log(res.ok ? `job ${j.code}: hold note posted (entry ${res.savedRecordCode}) - back tomorrow` : `job ${j.code}: hold note NOT posted - ${res.error}`);
  }
}

// ------------------------------------------------------------------ settle check (queue jobs)
// Rupert, 7 Dec 2026: a new queue job is sorted or given a full look only once a person's entry has settled, or after
// the fallback with no details (core.queueSettled; config queue.settle). An unsettled job is left out of this poll and
// recorded nowhere, so a later poll takes it; it never counts towards a daily limit. Entries are read in one batch.
const noDetailsNote = (j) => `This job has no details: nobody has added an entry beyond its title and default description in the ${j.noDetailsMinutes || 'many'} minutes since it was created.`;
const settleLogged = new Map(); // job code (+ kind) -> ms of the last log line, so each job logs at most once an hour
function settleLog(key, msg) {
  const last = settleLogged.get(key) || 0;
  if (Date.now() - last < 3600000) return;
  settleLogged.set(key, Date.now());
  log(msg);
}
async function settleCheck(cfg, todo) {
  const fresh = todo.filter(j => j.mode === 'queue' && !j.recheck && !j.secondLook);
  if (!fresh.length) return todo;
  let full = null;
  try {
    full = new Map();
    const codes = fresh.map(j => j.code);
    for (let i = 0; i < codes.length; i += 25) (await api.getServiceJobs(cfg, { codes: codes.slice(i, i + 25), loadEntries: true })).forEach(x => full.set(x.code, x));
  } catch (e) { full = null; log(`queue settle check failed (${e.message}) - queue jobs wait for the next poll`); }
  const now = new Date(), skip = new Set();
  for (const j of fresh) {
    const fj = full && full.get(j.code);
    const s = !full ? { ok: false, why: 'settle check failed', minutesLeft: null } : !fj ? { ok: false, why: 'not returned with its entries', minutesLeft: null } : core.queueSettled(fj, cfg, now);
    if (DRY) console.log(JSON.stringify({ settle: { job: j.code, number: j.number, isNew: !!j.isNew, ...s } }));
    if (s.ok) {
      if (s.noDetails) { j.noDetails = true; j.noDetailsMinutes = s.jobMinutes; settleLog(j.code + ':nd', `job ${j.code} (queue): taking it with no details - ${s.why}`); }
      continue;
    }
    skip.add(j);
    settleLog(j.code, `job ${j.code} (queue): not settled, skipped this poll - ${s.why}${s.minutesLeft != null ? `; about ${s.minutesLeft} min left` : ''}`);
  }
  return todo.filter(j => !skip.has(j));
}

// ------------------------------------------------------------------ poll
let capLoggedFor = null;
let sortCapLoggedFor = null;
let tagNoteLoggedFor = null;
// Pause switch (paula-ctl.js pause|resume): state/paused.json { scope: 'queue'|'all', by, at, reason }, read every poll.
let pauseLogged = null;
function pauseState() { return api.readJson(path.join(STATE, 'paused.json'), null); }
async function poll() {
  const cfg = api.loadConfig(CONFIG); // re-read every poll
  promptRepo = cfg.repoPath;
  const paused = pauseState();
  if (paused && pauseLogged !== JSON.stringify(paused)) { log(`PAUSED (${paused.scope || 'all'}) by ${paused.by || '?'}${paused.reason ? ': ' + paused.reason : ''}`); pauseLogged = JSON.stringify(paused); }
  else if (!paused && pauseLogged) { log('resumed'); pauseLogged = null; }
  if (paused && paused.scope !== 'queue') return;
  if (paused) cfg.queue = { ...(cfg.queue || {}), statusCodes: [] }; // queue paused: jobs sent to Paula still run
  if (Date.now() < backoffUntil) { if (backoffLogged !== backoffUntil) { log(`waiting until ${new Date(backoffUntil).toISOString()} after a run that did not start`); backoffLogged = backoffUntil; } return; }
  let jobs;
  try { jobs = await api.listJobs(cfg); } catch (e) { log('list failed: ' + e.message); return; }
  if (!DRY) { try { jobs = await closing.takeKbGapAnswers(cfg, jobs); } catch (e) { log('KB gap answers failed: ' + e.message); } }
  const replied = api.readJson(path.join(STATE, 'replied.json'), {});
  const failedRounds = api.readJson(path.join(STATE, 'failed-rounds.json'), {});
  const inflight = api.readJson(path.join(STATE, 'inflight.json'), {});
  let todo = []; const limited = [];
  for (const j of jobs) {
    if (!j.roundKey) {
      try { const full = await api.fetchJob(cfg, j.code); j.roundKey = core.roundKey(full, cfg.api); } catch (e) { log(`job ${j.code}: fetch failed: ${e.message}`); }
      if (!j.roundKey) { log(`job ${j.code}: no round key (no history, no entries) - skipped`); continue; }
    }
    const fl = inflight[j.roundKey];
    if (replied[j.roundKey] || failedRounds[j.roundKey] || putOffToday(j.roundKey) || (fl && alive(fl.pid) && fl.pid !== process.pid)) continue;
    if (core.roundLimitReached(core.priorRounds(replied, j.code), cfg.maxRoundsPerJob)) limited.push(j);
    else todo.push(j);
  }
  await roundLimitHandBacks(cfg, limited);
  if (core.queueOn(cfg)) {
    let qr = { jobs: [], tagsAvailable: null };
    try { qr = await api.listQueueJobs(cfg); } catch (e) { log('queue list failed: ' + e.message); }
    if ((cfg.queue.excludeTagCodes || []).length && qr.tagsAvailable === false && tagNoteLoggedFor !== core.ukDate()) {
      log('queue: the API returns no service job tags yet, so jobs are listed WITHOUT the tag exclusion until it does');
      tagNoteLoggedFor = core.ukDate();
    }
    const direct = new Set(todo.map(t => t.code));
    for (const q of qr.jobs) {
      const fl = inflight[q.roundKey];
      if (direct.has(q.code) || replied[q.roundKey] || failedRounds[q.roundKey] || (fl && alive(fl.pid) && fl.pid !== process.pid)) continue;
      todo.push(q);
    }
  }
  todo = await settleCheck(cfg, todo);
  if (!todo.length) return;
  const exe = DRY ? (() => { try { return findClaude(cfg); } catch (e) { return '<claude not found>'; } })() : findClaude(cfg);
  if (!DRY) {
    const pf = await preflight(cfg, exe);
    const want = core.expectedRunTools();
    const mcpOk = pf.mcp && pf.mcp.length === 1 && pf.mcp[0].name === core.MCP_SERVER && pf.mcp[0].status === 'connected';
    if (pf.error || JSON.stringify(pf.tools) !== JSON.stringify(want) || !mcpOk || pf.permissionMode !== 'dontAsk') {
      log(`PREFLIGHT FAILED - no jobs run: ${pf.error || 'tools ' + JSON.stringify(pf.tools) + ', mcp ' + JSON.stringify(pf.mcp) + ', mode ' + pf.permissionMode} (want ${want.join(',')}, only the support MCP server connected, dontAsk)`);
      return;
    }
  }
  const held = [];
  for (let i = 0; i < todo.length; i++) {
    const j = todo[i];
    let b = budget(cfg);
    // Queue jobs get the quick sort first; only those it sends on reach the full look below.
    if (j.mode === 'queue' && !j.recheck && core.sortOn(cfg) && !api.readJson(sortedFile(), {})[j.roundKey]) {
      const sc = cfg.queue.sort;
      const sw = core.dailyLimitReached({ usedTokens: b.used, capTokens: b.cap, runMaxTokens: sc.maxTokens || 60000, jobsToday: b.sorts, maxJobs: sc.dailyMax });
      if (sw) { if (sortCapLoggedFor !== core.ukDate()) { log(`daily sort limit reached: ${sw}; queue jobs wait until UK midnight`); sortCapLoggedFor = core.ukDate(); } continue; }
      if (DRY) { console.log(JSON.stringify({ wouldSort: { job: j.code, round: j.roundKey, isNew: !!j.isNew, model: sc.model } })); continue; }
      const sr = await sortQueueJob(cfg, exe, j);
      if (sr === 'abort') return;
      if (sr !== 'full') continue;
      b = budget(cfg);
    }
    const why = core.dailyLimitReached({ usedTokens: b.used, capTokens: b.cap, runMaxTokens: cfg.perQueryMaxTokens, jobsToday: b.jobs, maxJobs: b.maxJobs });
    if (why) {
      if (capLoggedFor !== core.ukDate()) { log(`daily limit reached: ${why} (weekly budget ${b.weekly}); jobs needing a full look wait until UK midnight`); capLoggedFor = core.ukDate(); }
      if (j.mode !== 'queue' || j.recheck) held.push(j); // a recheck was sent by a person too
      continue;
    }
    if (DRY) {
      const a = claudeArgs(cfg, { round: j.roundKey, brief: '<brief.md>' });
      const roundNo = core.priorRounds(replied, j.code) + 1;
      console.log(JSON.stringify({ wouldRun: { job: j.code, mode: j.mode, round: j.roundKey, roundNo, budget: b, cwd: HERE, exe, args: a, stdin: runPrompt(j, j.roundKey, j.mode, null, { roundNo, maxRounds: cfg.maxRoundsPerJob }) } }, null, 1));
      continue;
    }
    if (await handleJob(cfg, exe, j) === 'abort') return;
  }
  if (held.length) await holdNotes(cfg, held);
  // The closed-job checks share the daily token cap: they wait, like everything else, once it is reached.
  if (!DRY && !paused && Date.now() >= backoffUntil && closing.due(cfg) && core.canStartRun(budget(cfg).used, budget(cfg).cap, cfg.perQueryMaxTokens)) {
    const exe2 = findClaude(cfg);
    const pf = await preflight(cfg, exe2);
    if (pf.error || JSON.stringify(pf.tools) !== JSON.stringify(core.expectedRunTools()) || pf.permissionMode !== 'dontAsk') log('PREFLIGHT FAILED - closing sweep skipped: ' + (pf.error || JSON.stringify(pf.tools)));
    else await closing.sweep(cfg, exe2);
  }
}

// --queue-job <code>: one queue review (sort, full look, post, job update, tag) of one job, so Rupert can check it in
// NCompass before the batch. Works while queue mode is off: the job's own status stands in for the queue status list,
// in memory only. Every other queue rule still applies (teams, not Paula's, not tagged out, reviewed once).
async function oneQueueJob(code) {
  const cfg = api.loadConfig(CONFIG);
  promptRepo = cfg.repoPath;
  const job = await api.fetchJob(cfg, code);
  cfg.queue = { ...(cfg.queue || {}) };
  if (!core.queueOn(cfg)) cfg.queue.statusCodes = [job.statusCode];
  const el = core.queueEligible(job, cfg);
  const roundKey = core.queueRoundKey(job);
  const done = api.readJson(path.join(STATE, 'replied.json'), {})[roundKey];
  const j = { code: job.code, number: job.number, mode: 'queue', statusCode: job.statusCode, assignedToCode: job.assignedToCode, isNew: false, roundKey };
  console.log(JSON.stringify({ job: job.code, number: job.number, status: job.statusDescription, assignedTo: job.assignedToName, eligible: el, alreadyReviewed: !!done }));
  if (!el.ok || done) { process.exitCode = 3; return; }
  const exe = findClaude(cfg);
  if (DRY) { console.log(JSON.stringify({ wouldSort: core.sortOn(cfg), thenFullLookUnlessSorted: true, buckets: cfg.queue.buckets && Object.keys(cfg.queue.buckets) })); return; }
  const pf = await preflight(cfg, exe);
  if (pf.error || JSON.stringify(pf.tools) !== JSON.stringify(core.expectedRunTools()) || pf.permissionMode !== 'dontAsk') { log('PREFLIGHT FAILED (one job): ' + (pf.error || JSON.stringify(pf.tools))); process.exitCode = 1; return; }
  log(`one queue job ${job.code} (job ${job.number}) - started by hand`);
  if (core.sortOn(cfg) && await sortQueueJob(cfg, exe, j) !== 'full') { log(`one queue job ${job.code}: settled by the sort`); return; }
  await handleJob(cfg, exe, j);
  log(`one queue job ${job.code}: finished`);
}

// --closed-job <code>: one closing-side check of one closed job, ignoring the daily caps (Rupert checks it in NCompass).
async function oneClosedJob(code) {
  const cfg = api.loadConfig(CONFIG);
  const [job] = await api.getServiceJobs(cfg, { codes: [code], loadEntries: false, loadStatusHistory: true, loadTags: true });
  const closed = new Set((cfg.closingLoop.closedStatusCodes || []).map(Number));
  const row = job ? closing.closingRow(job, closed) : null;
  console.log(JSON.stringify({ job: code, number: job && job.number, status: job && job.statusDescription, closedBy: row && row.setByName, closedOn: row && core.dateNumToISO(row.dateNum), tags: job && (job.tags || []).map(t => t.description), already: api.readJson(path.join(STATE, 'closed.json'), {})[code] || null }));
  if (!job || !closed.has(Number(job.statusCode)) || !row || Number(row.setByCode) === Number(cfg.api.copilotSupportSalespersonCode)) { console.log('not a job closed by a person - nothing done'); process.exitCode = 3; return; }
  if (DRY) return;
  const exe = findClaude(cfg);
  const pf = await preflight(cfg, exe);
  if (pf.error || JSON.stringify(pf.tools) !== JSON.stringify(core.expectedRunTools())) { log('PREFLIGHT FAILED (closed job): ' + (pf.error || JSON.stringify(pf.tools))); process.exitCode = 1; return; }
  log(`one closed job ${code} (job ${job.number}) - started by hand`);
  const outcome = await closing.checkClosed(cfg, exe, job, row, { force: true });
  console.log('outcome: ' + outcome);
}

// --second-look [--date YYYY-MM-DD] [--max n] [--dry-run]: a deeper (escalation-model) second look at that day's queue
// replies that ended LOW confidence and changed nothing (Rupert, 4 Dec 2026). Skips any job a person has touched since
// the reply (an entry, a status or assignee change, closed), and add-attachments ones that still have no attachments.
// Posts (as <code>:Q2) only at medium or high confidence; otherwise records it in second-looks.json and posts nothing.
function ukMoment(iso) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso)).map(x => [x.type, x.value]));
  return { dateNum: core.isoToDateNum(`${p.year}-${p.month}-${p.day}`), timeNum: Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second) };
}
function after(row, m) {
  const d = Number(row.dateNum), t = Number(row.timeNum);
  if (!(d > 0)) return false;
  return d > m.dateNum || (d === m.dateNum && (!(t >= 0) || t > m.timeNum)); // same day, time unknown: count it as after
}
function firstLookText(code, iso) {
  const dir = path.join(STATE, 'run-output'), limit = Date.parse(iso) + 5000;
  const files = fs.readdirSync(dir).filter(f => f.startsWith(code + '-')).map(f => ({ f, ms: Number(f.split('-')[1]) })).filter(x => x.ms <= limit).sort((a, b) => b.ms - a.ms);
  return files.length ? fs.readFileSync(path.join(dir, files[0].f), 'utf8') : null;
}
async function secondLookCandidates(cfg, day, retryStopped) {
  const replied = api.readJson(path.join(STATE, 'replied.json'), {}), done = api.readJson(path.join(STATE, 'second-looks.json'), {});
  // --retry-stopped (Rupert, 4 Dec 2026): only the second looks that were stopped at the job cap get another go.
  const stopped = new Set(Object.keys(done).filter(k => /over its cap/.test(done[k].why || '')));
  if (retryStopped) for (const k of stopped) delete done[k];
  const paula = Number(cfg.api.copilotSupportSalespersonCode), out = [], skipped = [];
  for (const [k, v] of Object.entries(replied)) {
    if (!k.endsWith(':Q') || v.mode !== 'queue' || v.confidence !== 'low' || v.statusSetTo != null || v.reassignedTo != null || !v.savedRecordCode) continue;
    if (core.ukDate(new Date(v.at)) !== day) continue;
    const key2 = `${v.job}:Q2`;
    if (retryStopped && !stopped.has(key2)) continue;
    if (replied[key2] || done[key2]) { skipped.push({ job: v.job, why: 'second look already done' }); continue; }
    const job = await api.fetchJob(cfg, v.job), m = ukMoment(v.at);
    const touchedBy = [...(job.entries || []).filter(e => Number(e.authorCode) !== paula && after(e, m)).map(e => 'entry by ' + e.authorName),
      ...(job.history || []).filter(h => Number(h.setByCode) !== paula && after(h, m)).map(h => 'status/assignee change by ' + h.setByName)];
    const el = core.queueEligible(job, cfg);
    let why = null;
    if (!el.ok) why = 'left the queue (' + el.why + ')';
    else if (touchedBy.length) why = 'a person acted: ' + touchedBy[0];
    else if (v.bucket === 'add-attachments') { const names = await api.listAttachmentNames(cfg, job.code).catch(() => []); if (!names.length) why = 'add-attachments: still no attachments'; }
    const text = why ? null : firstLookText(job.code, v.at);
    if (!why && !text) why = 'first look output not found';
    if (why) skipped.push({ job: job.code, number: job.number, bucket: v.bucket, why });
    else out.push({ code: job.code, number: job.number, mode: 'queue', statusCode: job.statusCode, assignedToCode: job.assignedToCode, roundKey: key2, firstBucket: v.bucket, secondLook: text, at: v.at });
  }
  const team1 = new Set(((cfg.queue || {}).preferAssignedTo || {}).codes || [100000582]);
  out.sort((a, b) => (team1.has(Number(b.assignedToCode)) - team1.has(Number(a.assignedToCode))) || a.at.localeCompare(b.at));
  return { out, skipped };
}
async function secondLookBatch() {
  const cfg = api.loadConfig(CONFIG);
  promptRepo = cfg.repoPath;
  const day = opt('--date') || core.ukDate(), max = Number(opt('--max')) || Infinity;
  const retryStopped = args.includes('--retry-stopped');
  // --job-cap n: this process only (overrides config.json jobMaxTokens for a by-hand batch).
  if (Number(opt('--job-cap')) > 0) cfg.jobMaxTokens = Number(opt('--job-cap'));
  const { out, skipped } = await secondLookCandidates(cfg, day, retryStopped);
  console.log(JSON.stringify({ day, toLook: out.map(j => `${j.number} (${j.firstBucket}${Number(j.assignedToCode) === 100000582 ? ', Team 1' : ''})`), skipped }, null, 1));
  if (DRY || !out.length) return;
  const exe = findClaude(cfg);
  const pf = await preflight(cfg, exe);
  if (pf.error || JSON.stringify(pf.tools) !== JSON.stringify(core.expectedRunTools()) || pf.permissionMode !== 'dontAsk') { log('PREFLIGHT FAILED (second look): ' + (pf.error || JSON.stringify(pf.tools))); process.exitCode = 1; return; }
  log(`second look: ${out.length} low-confidence queue replies from ${day} (${skipped.length} skipped) - started by hand`);
  let n = 0;
  for (const j of out) {
    if (n++ >= max) break;
    const b = budget(cfg);
    const why = core.dailyLimitReached({ usedTokens: b.used, capTokens: b.cap, runMaxTokens: cfg.jobMaxTokens || 800000, jobsToday: b.jobs, maxJobs: b.maxJobs });
    if (why) { log(`second look: stopped - daily limit reached: ${why}`); break; }
    const fresh = await api.fetchJob(cfg, j.code); // a person may have acted while earlier jobs ran
    if (!core.queueEligible(fresh, cfg).ok || (fresh.entries || []).some(e => Number(e.authorCode) !== Number(cfg.api.copilotSupportSalespersonCode) && after(e, ukMoment(j.at)))) { log(`job ${j.code} (second look): skipped - a person acted on it meanwhile`); continue; }
    log(`job ${j.code} (second look): job ${j.number}, first look ${j.firstBucket} low`);
    if (await handleJob(cfg, exe, j) === 'abort') { log('second look: stopped - a run did not start'); break; }
  }
  log('second look: finished');
}

// --writeup-rechecks [--dry-run]: run the write-up re-checks now, outside the 15-minute closing sweep.
async function writeUpRechecksNow() {
  const cfg = api.loadConfig(CONFIG);
  const list = await closing.writeUpsToRecheck(cfg);
  console.log(JSON.stringify(list.map(({ job, row }) => ({ job: job.code, number: job.number, status: job.statusDescription, writeUpAddedBy: (row.setByName || '').trim(), on: core.dateNumToISO(row.dateNum), timeNum: row.timeNum })), null, 1));
  if (DRY || !list.length) return;
  const exe = findClaude(cfg);
  const pf = await preflight(cfg, exe);
  if (pf.error || JSON.stringify(pf.tools) !== JSON.stringify(core.expectedRunTools()) || pf.permissionMode !== 'dontAsk') { log('PREFLIGHT FAILED (write-up re-checks): ' + (pf.error || JSON.stringify(pf.tools))); process.exitCode = 1; return; }
  log(`write-up re-checks: ${list.length} - started by hand`);
  await closing.writeUpSweep(cfg, exe);
  log('write-up re-checks: finished');
}

async function main() {
  if (args.includes('--writeup-rechecks')) { await writeUpRechecksNow(); return; }
  if (args.includes('--second-look')) { await secondLookBatch(); return; }
  if (opt('--closed-job')) { await oneClosedJob(Number(opt('--closed-job'))); return; }
  if (opt('--queue-job')) { await oneQueueJob(Number(opt('--queue-job'))); return; }
  if (args.includes('--preflight')) {
    const cfg = api.loadConfig(CONFIG);
    const pf = await preflight(cfg, findClaude(cfg));
    console.log(JSON.stringify({ ...pf, want: core.expectedRunTools() }));
    return;
  }
  if (!takeLock()) { process.exitCode = 1; return; }
  log(`watcher start${ONCE ? ' (once)' : ''}${DRY ? ' (dry run)' : ''}${process.env.NCSUPPORT_MOCK ? ' (MOCK ' + process.env.NCSUPPORT_MOCK + ')' : ''}`);
  for (;;) {
    try { await poll(); } catch (e) { log('poll error: ' + e.message); }
    if (ONCE || DRY) break;
    let secs = 60;
    try { secs = Math.max(10, Number(api.loadConfig(CONFIG).pollSeconds) || 60); } catch (e) { /* keep default */ }
    await new Promise(r => setTimeout(r, secs * 1000));
  }
}
main();
