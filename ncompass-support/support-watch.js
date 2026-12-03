#!/usr/bin/env node
'use strict';
// Copilot Support watcher: polls, applies the daily cap, launches one headless `claude -p` per job,
// escalates, and posts the reply from the run's final message. See DESIGN.md "How to run".
//   node support-watch.js [--max-jobs <n>] [--once] [--dry-run] [--preflight] [--mock <fixtureDir>] [--config <file>]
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
  fs.appendFileSync(path.join(STATE, 'watch.log'), line + '\n');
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
  if (mode === 'queue') lines.push('', 'Nobody sent you this job: you picked it up from the team queue. Follow "Queue jobs" in your brief.');
  if (escalationNotes) lines.push('', 'A first look (Sonnet) escalated this to you. Its notes - check them, do not trust them blindly:', escalationNotes);
  if (ctx.retryNote) lines.push('', `Your previous attempt at this reply asked Support something ("${ctx.retryNote}"). Write the reply so it asks nothing: cover each possibility as an outcome instead.`);
  return lines.join('\n');
}
function launch(cfg, exe, job, round, mode, escalation, notes, ctx) {
  const brief = fs.readFileSync(path.join(HERE, 'brief.md'), 'utf8');
  const a = claudeArgs(cfg, { round, brief, escalation });
  const env = runEnv(cfg, round);
  const prompt = runPrompt(job, round, mode, notes, ctx);
  return new Promise((resolve) => {
    const t0 = Date.now();
    const child = spawn(exe, a, { cwd: HERE, env, windowsHide: true });
    let out = '', err = '';
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { err += d; });
    const timer = setTimeout(() => { child.kill(); err += '\n[timed out]'; }, (cfg.runTimeoutMinutes || 20) * 60000);
    child.on('close', (code) => {
      clearTimeout(timer);
      let json = null;
      try { json = JSON.parse(out.trim().split(/\r?\n/).filter(Boolean).pop()); } catch (e) { /* not json */ }
      resolve({ started: t0, exitCode: code, json, stderr: err.slice(-2000), seconds: Math.round((Date.now() - t0) / 1000), model: escalation ? cfg.escalationModel : cfg.model });
    });
    child.stdin.end(prompt);
  });
}

// ------------------------------------------------------------------ one job
const NEEDS_DEV_TEXT = "I couldn't answer this within my limits, so it needs a developer to look at it.\r\nNext step: Ask Paul to do this, using a card on DevOps.";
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
async function handleJob(cfg, exe, j) {
  const inflight = api.readJson(path.join(STATE, 'inflight.json'), {});
  inflight[j.roundKey] = { job: j.code, pid: process.pid, started: new Date().toISOString() };
  countJobStarted(); // one review of this job, however many attempts it takes
  api.writeJson(path.join(STATE, 'inflight.json'), inflight);
  try {
    let escalation = false, notes = null, attempt = 1, retryNote = null, spent = 0;
    const roundNo = core.priorRounds(api.readJson(path.join(STATE, 'replied.json'), {}), j.code) + 1;
    for (;;) {
      const b = budget(cfg);
      const jobCap = cfg.jobMaxTokens || (cfg.perQueryMaxTokens + cfg.escalationMaxTokens);
      const maxTokens = escalation ? Math.max(jobCap - spent, 0) : cfg.perQueryMaxTokens;
      const r = await launch(cfg, exe, j, j.roundKey, j.mode, escalation, notes, { roundNo, maxRounds: cfg.maxRoundsPerJob, retryNote });
      const tokens = core.runTokens(r.json);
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
      const d = core.decideAfterRun({ parsed, tokens, maxTokens, isEscalation: escalation, attempt, remainingToday: b.remaining - tokens, escalationMaxTokens: Math.max(jobCap - spent, 0), failed });
      const denials = r.json && r.json.permission_denials ? r.json.permission_denials.map(x => x.tool_name + (x.tool_input && x.tool_input.command ? ':' + String(x.tool_input.command).slice(0, 80) : '')) : [];
      api.appendLine(path.join(STATE, 'runs.jsonl'), { at: new Date().toISOString(), job: j.code, round: j.roundKey, mode: j.mode, model: r.model, escalation, attempt, tokens, turns: r.json && r.json.num_turns, outcome: parsed.outcome, subtype: r.json && r.json.subtype, action: d.action, seconds: r.seconds, costUsd: r.json && r.json.total_cost_usd, denials });
      log(`job ${j.code} ${r.model} attempt ${attempt}: ${parsed.outcome}${sawJob ? '' : ' (never read the job)'} in ${r.json ? r.json.num_turns : '?'} turns, ${tokens} tokens (today ${l.tokens}) -> ${d.action}: ${d.reason}${denials.length ? ' | denied: ' + denials.join(', ') : ''}${failed && r.stderr ? ' | stderr: ' + r.stderr.trim().split('\n').pop() : ''}`);
      if (d.action === 'retry') { attempt++; retryNote = d.retryNote || null; continue; }
      if (d.action === 'escalate') { escalation = true; attempt = 1; notes = parsed.notes || '(no notes)'; continue; }
      if (j.mode === 'queue') { await postQueue(cfg, j, d, parsed, extras, roundNo); return; }
      const text = d.action === 'post' ? parsed.reply : (d.useModelText ? parsed.reply : NEEDS_DEV_TEXT);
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

// ------------------------------------------------------------------ quick sort pass (queue jobs)
// A cheap run (sort-brief.md, cfg.queue.sort.model) decides skip / route / full before any full look (Rupert, 3 Dec 2026).
const ROUTE_NAMES = { 'web-team': 'Web team (website change or website issue)', 'planned-work': 'Planned work', 'report-request': 'Development or report request',
  'data-fix': 'Back-end data fix', 'later-version': 'Fixed in a later version', 'no-action': 'Not an NCompass question' };
function sortedFile() { return path.join(STATE, 'sorted.json'); }
function launchSort(cfg, exe, j) {
  const sc = cfg.queue.sort;
  const a = core.buildClaudeArgs({ here: HERE, repoPath: cfg.repoPath, node: process.execPath, mcpEnv: mcpEnv(j.roundKey), brief: fs.readFileSync(path.join(HERE, 'sort-brief.md'), 'utf8'),
    model: sc.model, effort: sc.effort || 'low', maxTurns: sc.maxTurns || 5 });
  const prompt = `Sort service job code ${j.code} (job ${j.number || j.code}). Start with the get_job tool for job ${j.code}.`;
  return new Promise((resolve) => {
    const t0 = Date.now();
    const child = spawn(exe, a, { cwd: HERE, env: runEnv(cfg, j.roundKey), windowsHide: true });
    let out = '', err = '';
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
  const l = addToLedger(tokens);
  const failed = !r.json || r.json.is_error || r.exitCode !== 0 || !gotJob(j.roundKey, r.started);
  const d = failed ? { action: 'full', reason: 'sort run failed' } : core.decideAfterSort(core.parseSortResult(r.json.result), cfg);
  api.appendLine(path.join(STATE, 'runs.jsonl'), { at: new Date().toISOString(), job: j.code, round: j.roundKey, mode: 'queue', stage: 'sort', model: cfg.queue.sort.model, tokens, turns: r.json && r.json.num_turns, action: d.action, bucket: d.bucket || null, confidence: d.confidence || null, seconds: r.seconds });
  const sorted = api.readJson(sortedFile(), {});
  sorted[j.roundKey] = { job: j.code, at: new Date().toISOString(), action: d.action, bucket: d.bucket || null, confidence: d.confidence || null, why: d.why || '', reason: d.reason, tokens, isNew: !!j.isNew };
  api.writeJson(sortedFile(), sorted);
  log(`job ${j.code} (queue sort): ${d.action}${d.bucket ? ' ' + d.bucket : ''}${d.confidence ? ' ' + d.confidence : ''} - ${d.reason}; ${tokens} tokens (today ${l.tokens})${failed && r.stderr ? ' | stderr: ' + r.stderr.trim().split('\n').pop() : ''}`);
  if (d.action === 'skip') { api.recordQueueSkip(j, d); return 'done'; }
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
  const res = await api.postQueueReply(cfg, j.code, parsed.reply, { statusCode: upd.statusCode, assignToCode: upd.assignToCode, ifAssignedTo: upd.ifAssignedTo, categoryCode: upd.categoryCode, priorityCode: upd.priorityCode, tagCodes: upd.tagCodes, draft, bucket: extras.bucket, confidence: extras.confidence, needsDeveloper: d.action !== 'post' });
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

// ------------------------------------------------------------------ poll
let capLoggedFor = null;
let sortCapLoggedFor = null;
let tagNoteLoggedFor = null;
async function poll() {
  const cfg = api.loadConfig(CONFIG); // re-read every poll
  promptRepo = cfg.repoPath;
  let jobs;
  try { jobs = await api.listJobs(cfg); } catch (e) { log('list failed: ' + e.message); return; }
  const replied = api.readJson(path.join(STATE, 'replied.json'), {});
  const failedRounds = api.readJson(path.join(STATE, 'failed-rounds.json'), {});
  const inflight = api.readJson(path.join(STATE, 'inflight.json'), {});
  const todo = [], limited = [];
  for (const j of jobs) {
    if (!j.roundKey) {
      try { const full = await api.fetchJob(cfg, j.code); j.roundKey = core.roundKey(full, cfg.api); } catch (e) { log(`job ${j.code}: fetch failed: ${e.message}`); }
      if (!j.roundKey) { log(`job ${j.code}: no round key (no history, no entries) - skipped`); continue; }
    }
    const fl = inflight[j.roundKey];
    if (replied[j.roundKey] || failedRounds[j.roundKey] || (fl && alive(fl.pid) && fl.pid !== process.pid)) continue;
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
    if (j.mode === 'queue' && core.sortOn(cfg) && !api.readJson(sortedFile(), {})[j.roundKey]) {
      const sc = cfg.queue.sort;
      const sw = core.dailyLimitReached({ usedTokens: b.used, capTokens: b.cap, runMaxTokens: sc.maxTokens || 60000, jobsToday: b.sorts, maxJobs: sc.dailyMax });
      if (sw) { if (sortCapLoggedFor !== core.ukDate()) { log(`daily sort limit reached: ${sw}; queue jobs wait until UK midnight`); sortCapLoggedFor = core.ukDate(); } continue; }
      if (DRY) { console.log(JSON.stringify({ wouldSort: { job: j.code, round: j.roundKey, isNew: !!j.isNew, model: sc.model } })); continue; }
      if (await sortQueueJob(cfg, exe, j) !== 'full') continue;
      b = budget(cfg);
    }
    const why = core.dailyLimitReached({ usedTokens: b.used, capTokens: b.cap, runMaxTokens: cfg.perQueryMaxTokens, jobsToday: b.jobs, maxJobs: b.maxJobs });
    if (why) {
      if (capLoggedFor !== core.ukDate()) { log(`daily limit reached: ${why} (weekly budget ${b.weekly}); jobs needing a full look wait until UK midnight`); capLoggedFor = core.ukDate(); }
      if (j.mode !== 'queue') held.push(j);
      continue;
    }
    if (DRY) {
      const a = claudeArgs(cfg, { round: j.roundKey, brief: '<brief.md>' });
      const roundNo = core.priorRounds(replied, j.code) + 1;
      console.log(JSON.stringify({ wouldRun: { job: j.code, mode: j.mode, round: j.roundKey, roundNo, budget: b, cwd: HERE, exe, args: a, stdin: runPrompt(j, j.roundKey, j.mode, null, { roundNo, maxRounds: cfg.maxRoundsPerJob }) } }, null, 1));
      continue;
    }
    await handleJob(cfg, exe, j);
  }
  if (held.length) await holdNotes(cfg, held);
}

async function main() {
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
