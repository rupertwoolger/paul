'use strict';
// Pure rules for Copilot Support: no I/O here, so test/ can exercise every rule directly.
// Jobs reach this module in the INTERNAL shape built by support-api.js normaliseJob():
//   { code, number, customerName, fault, description, statusCode, statusDescription,
//     assignedToCode, assignedToName, entries:[{code, authorCode, authorName, text, dateNum, timeNum}],
//     history:[{code, statusCode, statusDescription, setByCode, setByName, assignedToCode, assignedToName, dateNum, timeNum}] | null }

// ---------------------------------------------------------------- dates
// NCompass date number = whole days since 1900-01-01 (modGlobal BaseDate, DateDiff(Day)); 1900-01-01 = 0.
// Time number = seconds since midnight (TimeToNumber). -999 / 0 = unset.
const DAY_MS = 86400000;
const BASE_UTC = Date.UTC(1900, 0, 1);

function dateNumToISO(dn) {
  const n = Number(dn);
  if (!Number.isFinite(n) || n <= 0) return null;
  return new Date(BASE_UTC + n * DAY_MS).toISOString().slice(0, 10);
}
function isoToDateNum(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - BASE_UTC) / DAY_MS);
}
function timeNumToHHMM(tn) {
  const n = Number(tn);
  if (!Number.isFinite(n) || n < 0) return null;
  const h = Math.floor(n / 3600), m = Math.floor((n % 3600) / 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}
function sortKey(r) {
  const d = Number(r.dateNum) > 0 ? Number(r.dateNum) : 0;
  const t = Number(r.timeNum) > 0 ? Number(r.timeNum) : 0;
  return d * 86400 + t;
}
function oldestFirst(rows) {
  return (rows || []).map((r, i) => ({ r, i })).sort((a, b) =>
    (sortKey(a.r) - sortKey(b.r)) || (Number(a.r.code) - Number(b.r.code)) || (a.i - b.i)).map(x => x.r);
}

// ---------------------------------------------------------------- text cleaning
const ENTITIES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'", ndash: '-', mdash: '-', hellip: '...', rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', pound: '£' };
function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e) => {
    if (e[0] === '#') {
      const cp = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : m;
    }
    const v = ENTITIES[e.toLowerCase()];
    return v === undefined ? m : v;
  });
}
function rtfToText(s) {
  return s.replace(/\\par[d]?/g, '\n').replace(/\{\\\*[^{}]*\}/g, '').replace(/\\'[0-9a-f]{2}/gi, '')
    .replace(/\\[a-z]+-?\d* ?/gi, '').replace(/[{}]/g, '');
}
function normaliseWhitespace(s) {
  return s.replace(/\r\n?/g, '\n').replace(/[ \t ]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
function htmlToText(input) {
  if (input == null) return '';
  let t = String(input);
  if (/^\s*\{\\rtf/.test(t)) return normaliseWhitespace(rtfToText(t));
  if (/<[a-z!\/][^>]*>/i.test(t)) {
    t = t.replace(/<(script|style|head)[\s\S]*?<\/\1>/gi, '').replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|tr|h[1-6]|blockquote|table)>/gi, '\n')
      .replace(/<li[^>]*>/gi, '- ').replace(/<[^>]+>/g, '');
  }
  return normaliseWhitespace(decodeEntities(t));
}

// Cut quoted reply trails, signatures and disclaimers from an email pasted into an entry.
const TRAIL_MARKERS = [
  /^-{2,}\s*original message\s*-{2,}/i,
  /^on .{4,200}wrote:\s*$/i,
  /^_{8,}\s*$/,
  /^-{2}\s*$/, // "-- " signature delimiter
  /^(this (e-?mail|message)|disclaimer|confidentiality notice|the information (in|contained in) this)\b.{0,80}(confidential|intended|privileged)/i,
  /^sent from my (iphone|ipad|android|mobile|samsung)/i,
];
const SIGN_OFF = /^(kind(est)? |best |warm(est)? |many )?(regards|thanks|thank you|cheers|ta)[,!.]*$/i;
// An entry that IS a forwarded email or voicemail starts with its own From:/Sent:/To:/Subject: header block. Cutting at
// that header left nothing, so Paula saw such entries as empty (SJ 267537, 3 Dec 2026): drop the leading header block
// instead, and trim quoted history only below the real text.
const HEADER_LINE = /^\s*(from|sent|date|to|cc|subject):/i;
function trimEmailNoise(text, maxChars = 2000) {
  let lines = String(text || '').split('\n');
  let first = 0;
  while (first < lines.length && !lines[first].trim()) first++;
  if (first < lines.length && /^\s*from:\s*\S/i.test(lines[first])) {
    let end = first;
    while (end < lines.length && HEADER_LINE.test(lines[end])) end++;
    if (end - first >= 2) lines = lines.slice(end);
  }
  let cut = lines.length;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim();
    if (TRAIL_MARKERS.some(re => re.test(l))) { cut = i; break; }
    if (/^from:\s*\S/i.test(l) && lines.slice(i + 1, i + 5).some(x => /^\s*(sent|date):/i.test(x))) { cut = i; break; }
  }
  lines = lines.slice(0, cut).filter(l => !/^\s*>/.test(l));
  // Sign-off near the end: drop it and the short signature block under it.
  for (let i = lines.length - 1; i >= Math.max(0, lines.length - 12); i--) {
    if (SIGN_OFF.test(lines[i].trim()) && i > 0) { lines = lines.slice(0, i); break; }
  }
  let out = normaliseWhitespace(lines.join('\n'));
  if (out.length > maxChars) out = out.slice(0, maxChars).replace(/\s+\S*$/, '') + ' [...trimmed]';
  return out;
}
function cleanEntryText(raw, maxChars) { return trimEmailNoise(htmlToText(raw), maxChars); }

// ---------------------------------------------------------------- digest
function buildDigestEntries(job, opts) {
  const copilot = Number(opts.copilotCode);
  const before = Math.max(0, Number(opts.entriesBeforeLastReply) || 0);
  const maxEntries = opts.maxEntries || 40;
  const all = oldestFirst(job.entries);
  let lastReply = -1;
  all.forEach((e, i) => { if (Number(e.authorCode) === copilot) lastReply = i; });
  let start = lastReply < 0 ? 0 : Math.max(0, lastReply - before);
  if (all.length - start > maxEntries) start = all.length - maxEntries;
  const entries = all.slice(start).map(e => ({
    code: e.code,
    author: e.authorName || ('salesperson ' + e.authorCode),
    authorCode: e.authorCode,
    byCopilot: Number(e.authorCode) === copilot,
    date: dateNumToISO(e.dateNum),
    time: timeNumToHHMM(e.timeNum),
    text: cleanEntryText(e.text, opts.maxEntryChars || 2000),
  }));
  return { entries, omittedOlder: start, sinceLastReply: lastReply < 0 ? all.length : all.length - lastReply - 1 };
}

// ---------------------------------------------------------------- modes and rounds
function reviewModeOn(api) {
  return api && api.reviewStatusCode != null && api.returnStatusCode != null;
}
// mode: 'assigned' (reassign), 'review' (no reassign, set return status), 'both' (reassign AND set return status), or null.
function selectMode(job, api) {
  const copilot = api.copilotSupportSalespersonCode;
  const assigned = copilot != null && Number(job.assignedToCode) === Number(copilot);
  const atReview = reviewModeOn(api) && Number(job.statusCode) === Number(api.reviewStatusCode);
  if (assigned && atReview) return { mode: 'both', reassign: true, setStatusCode: Number(api.returnStatusCode) };
  else if (assigned) return { mode: 'assigned', reassign: true, setStatusCode: null };
  else if (atReview) return { mode: 'review', reassign: false, setStatusCode: Number(api.returnStatusCode) };
  else return null;
}

// The latest history row at which `pick(row)` became true (previous row false or none).
function rowThatStarted(history, pick) {
  const rows = oldestFirst(history);
  let found = null;
  for (let i = 0; i < rows.length; i++) {
    if (pick(rows[i]) && (i === 0 || !pick(rows[i - 1]))) found = rows[i];
  }
  return found;
}
function assignmentRow(job, copilot) {
  return job.history && job.history.length ? rowThatStarted(job.history, r => Number(r.assignedToCode) === Number(copilot)) : null;
}
function reviewRow(job, reviewStatusCode) {
  return job.history && job.history.length ? rowThatStarted(job.history, r => Number(r.statusCode) === Number(reviewStatusCode)) : null;
}
function latestNonCopilotEntry(job, copilot) {
  const all = oldestFirst(job.entries);
  for (let i = all.length - 1; i >= 0; i--) if (Number(all[i].authorCode) !== Number(copilot)) return all[i];
  return null;
}
// One reply per round. Key on the history row that started the round; fall back to the latest
// non-Copilot entry (our own reply never changes that, so a second reply is still refused).
function roundKey(job, api, modeInfo) {
  const m = modeInfo || selectMode(job, api);
  if (!m) return null;
  const copilot = api.copilotSupportSalespersonCode;
  const fallback = () => { const e = latestNonCopilotEntry(job, copilot); return e ? 'E' + e.code : null; };
  const a = () => { const r = assignmentRow(job, copilot); return r ? 'H' + r.code : fallback(); };
  const rv = () => { const r = reviewRow(job, api.reviewStatusCode); return r ? 'H' + r.code : fallback(); };
  let part;
  if (m.mode === 'assigned') part = 'A:' + a();
  else if (m.mode === 'review') part = 'R:' + rv();
  else part = 'A:' + a() + '|R:' + rv();
  if (/null/.test(part)) return null;
  return job.code + ':' + part;
}

// ---------------------------------------------------------------- recipients
const NAME_REQUEST = /\b(?:reply|respond|answer|send(?:\s+(?:it|this|that|the\s+(?:reply|answer|job)|your\s+(?:reply|answer)))?\s+back|pass(?:\s+(?:it|this))?\s+(?:back|on)|return(?:\s+(?:it|this))?|assign(?:\s+(?:it|this))?(?:\s+back)?|give(?:\s+(?:it|this))?\s+back)\s+to\s+([A-Za-z][A-Za-z'\-]*)(?:\s+([A-Za-z][A-Za-z'\-]*))?/i;
const NOT_A_NAME = new Set(['the', 'a', 'an', 'him', 'her', 'them', 'us', 'whoever', 'support', 'copilot', 'customer', 'it', 'this', 'that', 'please', 'asap', 'when', 'once', 'after', 'and']);
function parseNamedRecipient(text) {
  const m = NAME_REQUEST.exec(String(text || ''));
  if (!m) return null;
  const first = m[1].replace(/['\-]+$/, '');
  if (first.toLowerCase() === 'me') return { self: true };
  if (NOT_A_NAME.has(first.toLowerCase())) return null;
  const second = m[2] && /^[A-Z]/.test(m[2]) && !NOT_A_NAME.has(m[2].toLowerCase()) && !/^(Please|Thanks|Thank|Cheers|Asap|ASAP)$/.test(m[2]) ? m[2] : null;
  return { name: second ? first + ' ' + second : first };
}
function personNames(p) { return [p.name, p.fullName].filter(Boolean).map(s => s.trim().toLowerCase()); }
function matchPeople(name, people) {
  const n = name.trim().toLowerCase();
  const toks = n.split(/\s+/);
  const hit = people.filter(p => personNames(p).some(full => {
    if (full === n) return true;
    const ft = full.split(/\s+/);
    if (toks.length === 1) return ft[0] === toks[0];
    return ft[0] === toks[0] && ft[ft.length - 1] === toks[toks.length - 1];
  }));
  const byCode = new Map(hit.map(p => [Number(p.code), p]));
  return [...byCode.values()];
}
function peopleOnJob(job, copilot) {
  const map = new Map();
  const add = (code, name, why) => {
    if (code == null || Number(code) <= 0 || Number(code) === Number(copilot)) return;
    const k = Number(code);
    if (!map.has(k)) map.set(k, { code: k, name: name || null, why: [] });
    const p = map.get(k);
    if (!p.name && name) p.name = name;
    if (!p.why.includes(why)) p.why.push(why);
  };
  (job.entries || []).forEach(e => add(e.authorCode, e.authorName, 'wrote an entry'));
  (job.history || []).forEach(h => { add(h.setByCode, h.setByName, 'in status history'); add(h.assignedToCode, h.assignedToName, 'in status history'); });
  add(job.assignedToCode, job.assignedToName, 'assigned to the job');
  return [...map.values()];
}

// ctx: { api, activePeople: [{code,name,fullName}] | null }
function resolveRecipient(job, ctx) {
  const api = ctx.api;
  const copilot = Number(api.copilotSupportSalespersonCode);
  const m = selectMode(job, api);
  if (!m) return { mode: null, toCode: null, reason: 'job is neither assigned to Copilot Support nor at the review status' };
  const onJob = peopleOnJob(job, copilot);
  const name = (code) => { const p = onJob.find(x => x.code === Number(code)) || (ctx.activePeople || []).find(x => Number(x.code) === Number(code)); return p ? (p.name || p.fullName) : null; };
  const last = latestNonCopilotEntry(job, copilot);
  const request = last ? parseNamedRecipient(last.text) : null;
  const res = { mode: m.mode, reassign: m.reassign, setStatusCode: m.setStatusCode, toCode: null, toName: null, rule: null, reason: '', namedRequest: null, candidates: [] };

  const aRow = assignmentRow(job, copilot);
  const assigner = aRow && Number(aRow.setByCode) > 0 && Number(aRow.setByCode) !== copilot ? Number(aRow.setByCode) : null;
  const lastAuthor = last && Number(last.authorCode) > 0 ? Number(last.authorCode) : null;
  let def = null, defRule = null;
  if (assigner) { def = assigner; defRule = 'assigner'; }
  else if (lastAuthor) { def = lastAuthor; defRule = 'last-author'; }

  let namedMatches = [];
  if (!m.reassign) {
    // Review mode: never reassign; the reply is addressed to the engineer the job is assigned to.
    res.toCode = Number(job.assignedToCode) > 0 ? Number(job.assignedToCode) : null;
    res.rule = 'assigned-engineer';
    res.reason = 'review status: the job stays with ' + (job.assignedToName || 'its assigned engineer') + ' and moves to the return status';
    if (request) res.namedRequest = { name: request.self ? 'me' : request.name, result: 'ignored-review-mode' };
  } else {
    let chosen = def, rule = defRule, why = '';
    if (request && request.self && lastAuthor) {
      chosen = lastAuthor; rule = 'named'; res.namedRequest = { name: 'me', result: 'unique' };
    } else if (request && request.name) {
      let pool = onJob.map(p => ({ code: p.code, name: p.name }));
      if (ctx.activePeople) {
        const active = new Set(ctx.activePeople.map(p => Number(p.code)));
        pool = pool.filter(p => active.has(p.code));
        ctx.activePeople.forEach(p => { if (Number(p.code) !== copilot && !pool.some(x => x.code === Number(p.code))) pool.push({ code: Number(p.code), name: p.name, fullName: p.fullName }); });
      }
      namedMatches = matchPeople(request.name, pool);
      if (namedMatches.length === 1) { chosen = namedMatches[0].code; rule = 'named'; res.namedRequest = { name: request.name, result: 'unique' }; }
      else if (namedMatches.length > 1) { res.namedRequest = { name: request.name, result: 'ambiguous', matches: namedMatches.map(p => ({ code: p.code, name: p.name || p.fullName })) }; why = `"${request.name}" matches ${namedMatches.length} people, so it goes to the default instead`; }
      else { res.namedRequest = { name: request.name, result: 'unknown' }; why = `no active salesperson called "${request.name}"${ctx.activePeople ? '' : ' on this job (no people list available)'}, so it goes to the default instead`; }
    }
    res.toCode = chosen; res.rule = rule;
    const ruleText = { assigner: 'they assigned the job to Copilot Support', 'last-author': 'no status history row, so the author of the latest entry', named: 'the latest entry asked for them' }[rule] || 'nobody to send it to';
    res.reason = why ? why + ' (' + ruleText + ')' : ruleText;
  }
  res.toName = res.toCode ? name(res.toCode) : null;

  const cand = new Map();
  const addC = (code, why) => { if (code && code !== copilot) { if (!cand.has(code)) cand.set(code, { code, name: name(code), why: [] }); cand.get(code).why.push(why); } };
  addC(res.toCode, 'resolved recipient');
  addC(assigner, 'assigned it to Copilot Support');
  addC(lastAuthor, 'latest entry author');
  namedMatches.forEach(p => addC(p.code, 'matches the name asked for'));
  onJob.forEach(p => addC(p.code, p.why.join(', ')));
  res.candidates = [...cand.values()];
  return res;
}

// ---------------------------------------------------------------- budget
function weeklyBudget(cfg, sourceJson) {
  if (cfg.weeklyTokenBudgetOverride != null) return Number(cfg.weeklyTokenBudgetOverride);
  const v = sourceJson && sourceJson.budgets && sourceJson.budgets.weeklyTokenBudget;
  return v == null ? null : Number(v);
}
function dailyCap(cfg, weekly) {
  if (!weekly || !(weekly > 0)) return 0; // no budget figure = no runs
  return Math.floor(weekly * Number(cfg.dailyCapPercentOfWeeklyBudget) / 100);
}
function ukDate(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
// A run may start only when what is left today covers that run's own token cap, so a run never takes the day over.
function canStartRun(usedToday, cap, runMaxTokens) { return cap - usedToday >= runMaxTokens; }
// The day's two limits: tokens (above) and the number of job reviews started. Returns null, or why no more today.
// maxJobs null/0/blank = no job limit.
function dailyLimitReached({ usedTokens, capTokens, runMaxTokens, jobsToday, maxJobs }) {
  const m = Number(maxJobs);
  if (m > 0 && jobsToday >= m) return `${jobsToday}/${m} jobs reviewed today`;
  if (!canStartRun(usedTokens, capTokens, runMaxTokens)) return `${usedTokens}/${capTokens} tokens used today`;
  return null;
}
function runTokens(result) {
  if (!result) return 0;
  const mu = result.modelUsage;
  if (mu && typeof mu === 'object' && Object.keys(mu).length) {
    return Object.values(mu).reduce((s, u) => s + (u.inputTokens || 0) + (u.outputTokens || 0) + (u.cacheReadInputTokens || 0) + (u.cacheCreationInputTokens || 0), 0);
  }
  const u = result.usage || {};
  return (u.input_tokens || 0) + (u.output_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0);
}

// ---------------------------------------------------------------- run outcome
// Final message protocol: optional "REPLY-TO: <code>", "REPLY:" then the reply text, last line "RESULT: ...".
function parseRunResult(text) {
  const t = String(text || '').replace(/\r/g, '').trim();
  const lines = t.split('\n');
  let idx = -1;
  for (let i = lines.length - 1; i >= 0; i--) { if (/^\s*RESULT:\s*/i.test(lines[i])) { idx = i; break; } }
  if (idx < 0) return { outcome: 'none' };
  const m = /^\s*RESULT:\s*(REPLIED|ESCALATE|NEEDS-DEVELOPER)\b\s*(.*)$/i.exec(lines[idx]);
  if (!m) return { outcome: 'none' };
  const outcome = m[1].toUpperCase();
  const body = lines.slice(0, idx).join('\n');
  const toM = /^\s*REPLY-TO:\s*(\d+)\s*$/im.exec(body);
  const rM = /^\s*REPLY:\s*\n?([\s\S]*)$/im.exec(body);
  let reply = rM ? rM[1].trim() : null;
  // Control lines written ABOVE "REPLY:" (CONFIDENCE, BUCKET, a DRAFT-EMAIL block) belong to the reply too: parseQueueExtras
  // reads and strips them from it. 4 Dec 2026: a second look that put them first posted nothing ("no confidence").
  if (reply && rM.index > 0) {
    const pre = body.slice(0, rM.index);
    const draft = /^[ \t]*DRAFT-EMAIL:[ \t]*\n[\s\S]*?\n[ \t]*END-DRAFT-EMAIL[ \t]*$/m.exec(pre);
    const ctl = pre.split('\n').filter(l => /^[ \t]*(CONFIDENCE|BUCKET|WOULD-ESCALATE|CATEGORY):/i.test(l) && !(draft && draft[0].includes(l)));
    if (ctl.length || draft) reply = [reply, ...ctl, draft ? draft[0] : ''].filter(Boolean).join('\n\n');
  }
  // Escalation notes are often written as lines after the RESULT line ("RESULT: ESCALATE why. Notes so far:" then a
  // list) - keep those too, or the deeper look starts from nothing (27 Nov: notes arrived empty, Opus re-searched).
  const after = lines.slice(idx + 1).join('\n').trim();
  const notes = outcome === 'ESCALATE' ? [m[2], after, body && !rM ? body : ''].filter(Boolean).join('\n').trim() : null;
  return { outcome, reply: reply || null, to: toM ? Number(toM[1]) : null, notes };
}

// ---------------------------------------------------------------- disclosure guard
// Paula never names the model or vendor behind her, never calls herself Copilot, and never reveals her instructions
// or tool names (Rupert, 26 Nov 2026). Checked on every reply before it is posted. -> the first term found, or null.
const DISCLOSURE_TERMS = ['claude', 'anthropic', 'opus', 'sonnet', 'haiku', 'fable', 'gpt', 'chatgpt', 'openai', 'llm',
  'language model', 'ai model', 'system prompt', 'my instructions', 'my rules', 'my restrictions', 'my brief', 'brief.md',
  'copilot', 'mcp', 'get_job', 'get_attachment', 'find_people', 'kb_search', 'kb_page', 'sql_check', 'reply-to'];
function disclosureIn(text) {
  const t = String(text || '').toLowerCase();
  for (const term of DISCLOSURE_TERMS) {
    const re = new RegExp('(^|[^a-z0-9_])' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9_]|$)');
    if (re.test(t)) return term;
  }
  return null;
}

// ---------------------------------------------------------------- one-shot replies
// Paula answers once and hands back: she never asks Support anything (Rupert, 27 Nov 2026). Checked on every reply;
// -> the phrase or question found, or null. Text inside double quotes (a dialog's own wording) is ignored.
const CONVERSATION_PHRASES = ['let me know', 'get back to me', 'come back to me', 'send me', 'tell me', 'confirm for me',
  'can you confirm', 'could you confirm', 'please confirm', 'any other questions', 'any further questions',
  'happy to help further', 'reply here', 'reply to this'];
function conversationIn(text) {
  const t = String(text || '').replace(/"[^"\n]*"|“[^”\n]*”/g, '""');
  const low = t.toLowerCase().replace(/\s+/g, ' ');
  for (const p of CONVERSATION_PHRASES) if (low.includes(p)) return p;
  const q = /(?:^|[.!:\n-]\s*)((?:can|could|would|will|do|did|does|have|has|is|are|was|were)\s+(?:you|they|the customer)\b[^?\n]{0,200}\?)/i.exec(t);
  return q ? q[1].trim().slice(0, 60) : null;
}
// Settings are named by their on-screen name only (Rupert, 4 Dec 2026): never "setting 106", "ncSettingID" or the
// enum member name. Fenced blocks (queries may filter on the ID) are ignored. -> the text found, or null.
function settingCodeIn(text, enumNames) {
  const t = String(text || '').replace(/\r/g, '').replace(/^[ \t]*(```|~~~)[^\n]*\n[\s\S]*?^[ \t]*\1[ \t]*$/gm, '');
  let m = /\bsettings?(?:\s+(?:id|code|no\.?|number))?\s*[#:]?\s*\d+\b/i.exec(t);
  if (m) return m[0];
  m = /\b(?:nc)?SettingID\b/i.exec(t);
  if (m) return m[0];
  if (enumNames && enumNames.size) for (const w of t.match(/[A-Za-z_][A-Za-z0-9_]*/g) || []) if (enumNames.has(w)) return w;
  return null;
}
// Member names of Public Enum ncSettingID in SettingEnums.vb -> Set.
function settingEnumNames(vbText) {
  const out = new Set(), lines = String(vbText || '').split(/\r?\n/);
  let inEnum = false;
  for (const l of lines) {
    if (/^\s*Public\s+Enum\s+ncSettingID\b/i.test(l)) { inEnum = true; continue; }
    if (inEnum && /^\s*End\s+Enum\b/i.test(l)) break;
    const m = inEnum && /^\s*(?:<[^>]*>\s*)*([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(l);
    if (m && m[1].length >= 6) out.add(m[1]);
  }
  return out;
}
// Rounds of this job Paula has already answered: replied.json keys are "<jobCode>:<round>". A queue review
// ("<jobCode>:Q") is not a round Support asked for, so it never counts towards the round limit.
function priorRounds(replied, jobCode) { const p = String(jobCode) + ':'; return Object.keys(replied || {}).filter(k => k.startsWith(p) && k !== p + 'Q').length; }

// ---------------------------------------------------------------- queue mode
// Rupert, 2 Dec 2026: Paula also picks up open jobs at a configured list of statuses (cfg.queue.statusCodes; empty =
// off), leaving out jobs that carry any of cfg.queue.excludeTagCodes. She reviews each such job once, posts her reply
// hidden on the job, applies the job update mapped to her bucket (cfg.queue.buckets) when her confidence is at least
// cfg.queue.minConfidenceForUpdate, and adds any draft customer email as a second hidden entry.
const BUCKETS = ['ready', 'needs-info', 'add-attachments', 'deeper-code', 'experienced', 'bug-card', 'later-version', 'report-request', 'feature-request', 'data-fix', 'no-action', 'web-team', 'planned-work'];
const CONFIDENCE = ['low', 'medium', 'high'];
function queueOn(cfg) { const q = cfg && cfg.queue; return !!(q && Array.isArray(q.statusCodes) && q.statusCodes.length); }
// Tags are only known when the API returned them (job.tags is an array); null means the API sent none at all.
// opts.recheck: a job Paula reviewed from the queue, then an engineer assigned to her to look again (Rupert, 3 Dec
// 2026 - e.g. after adding an email's attachments). It is at no queue status and is assigned to Paula by design.
function queueEligible(job, cfg, opts = {}) {
  const q = cfg.queue || {}, api = cfg.api || {};
  if (opts.recheck) return api.copilotSupportSalespersonCode != null && Number(job.assignedToCode) === Number(api.copilotSupportSalespersonCode) ? { ok: true } : { ok: false, why: 'no longer assigned to Paula' };
  const statuses = (q.statusCodes || []).map(Number);
  const excluded = new Set((q.excludeTagCodes || []).map(Number));
  const tagHit = Array.isArray(job.tags) ? job.tags.find(t => excluded.has(Number(t.code))) : null;
  if (!statuses.includes(Number(job.statusCode))) return { ok: false, why: 'not at a queue status' };
  else if (api.copilotSupportSalespersonCode != null && Number(job.assignedToCode) === Number(api.copilotSupportSalespersonCode)) return { ok: false, why: 'assigned to Paula - answered as an assigned job' };
  else if (reviewModeOn(api) && Number(job.statusCode) === Number(api.reviewStatusCode)) return { ok: false, why: 'at the review status - answered in review mode' };
  else if (tagHit) return { ok: false, why: 'tagged ' + (tagHit.description || tagHit.code) };
  else if (Array.isArray(q.assignedToCodes) && q.assignedToCodes.length && !q.assignedToCodes.map(Number).includes(Number(job.assignedToCode))) return { ok: false, why: 'assigned to someone outside the queue teams' };
  else return { ok: true };
}
function queueRoundKey(job) { return job.code + ':Q'; }
// The extra lines a queue reply carries before RESULT: CONFIDENCE, BUCKET, WOULD-ESCALATE and a DRAFT-EMAIL block.
// -> { text (the reply without them), confidence, bucket, bucketWhy, draft }
function parseQueueExtras(reply) {
  let t = String(reply || '').replace(/\r/g, '');
  const dm = /^[ \t]*DRAFT-EMAIL:[ \t]*\n([\s\S]*?)\n[ \t]*END-DRAFT-EMAIL[ \t]*$/m.exec(t);
  const draft = dm ? dm[1].trim() || null : null;
  if (dm) t = t.replace(dm[0], '');
  const grab = (k) => { const m = new RegExp('^[ \\t]*' + k + ':[ \\t]*(.*)$', 'im').exec(t); return m ? m[1].trim() : null; };
  const conf = grab('CONFIDENCE'), bucketLine = grab('BUCKET');
  const cm = /^(high|medium|low)\b/i.exec(conf || '');
  const bm = /^([a-z-]+)\s*[-–:]?\s*(.*)$/i.exec(bucketLine || '');
  const bucket = bm && BUCKETS.includes(bm[1].toLowerCase()) ? bm[1].toLowerCase() : null;
  t = t.replace(/^[ \t]*(CONFIDENCE|BUCKET|WOULD-ESCALATE|CATEGORY):.*$/gim, '').replace(/\n{3,}/g, '\n\n').trim();
  return { text: t, confidence: cm ? cm[1].toLowerCase() : null, bucket, bucketWhy: bucket ? bm[2] || '' : null, draft };
}
function confidenceAtLeast(c, min) { return CONFIDENCE.indexOf(c) >= 0 && CONFIDENCE.indexOf(c) >= CONFIDENCE.indexOf(min || 'medium'); }
// The job update for a queue reply: the bucket's mapped status and/or assignee, only at or above the minimum confidence.
function queueUpdate(cfg, bucket, confidence) {
  const q = cfg.queue || {}, m = (q.buckets || {})[bucket] || {};
  const n = (v) => (v == null || v === '' || Number(v) === -999 || Number(v) === 0 ? null : Number(v));
  if (!bucket || !confidenceAtLeast(confidence, q.minConfidenceForUpdate || 'medium')) return { statusCode: null, assignToCode: null, ifAssignedTo: null, categoryCode: null, priorityCode: null, tagCodes: [], why: bucket ? `confidence ${confidence || 'not given'} is below ${q.minConfidenceForUpdate || 'medium'}` : 'no bucket' };
  const tagCodes = (q.answeredTagCode != null && (q.answeredTagBuckets || []).includes(bucket)) ? [Number(q.answeredTagCode)] : [];
  return { statusCode: n(m.statusCode), assignToCode: n(m.assignToCode), ifAssignedTo: m.ifAssignedTo || null, categoryCode: n(m.categoryCode), priorityCode: n(m.priorityCode), tagCodes, why: `bucket ${bucket}, confidence ${confidence}` };
}
// ---- quick sort pass for queue jobs (Rupert, 3 Dec 2026): a cheap run decides skip / route / full before any full look.
const ROUTE_BUCKETS = ['web-team', 'planned-work', 'report-request', 'feature-request', 'data-fix', 'later-version', 'no-action'];
function sortOn(cfg) { const s = cfg && cfg.queue && cfg.queue.sort; return !!(s && s.enabled !== false && s.model); }
function parseSortResult(text) {
  const t = String(text || '');
  const grab = (k) => { const m = new RegExp('^[ \\t*]*' + k + ':[ \\t*]*(.*)$', 'im').exec(t); return m ? m[1].trim() : null; };
  const first = (v) => (v || '').toLowerCase().split(/[\s|]/)[0] || null;
  const sort = first(grab('SORT')), bucket = first(grab('BUCKET')), confidence = first(grab('CONFIDENCE'));
  const dup = /(\d{5,})/.exec(grab('DUPLICATE-OF') || '');
  return { sort: ['duplicate', 'sorted', 'skip', 'route', 'full'].includes(sort) ? sort : null, bucket: bucket && bucket !== '-' ? bucket : null,
    confidence: CONFIDENCE.includes(confidence) ? confidence : null, duplicateOf: dup ? dup[1] : null, why: grab('WHY') || '' };
}
// -> { action: 'skip'|'route'|'full', bucket, confidence, why, reason }. Anything unclear gets the full look.
function decideAfterSort(s, cfg) {
  const q = (cfg && cfg.queue) || {}, min = q.minConfidenceForUpdate || 'medium';
  const base = { bucket: s ? s.bucket : null, confidence: s ? s.confidence : null, duplicateOf: s ? s.duplicateOf : null, why: (s && s.why) || '' };
  if (!s || !s.sort) return { ...base, action: 'full', reason: 'sort gave no verdict' };
  else if (s.sort === 'duplicate' && s.duplicateOf && confidenceAtLeast(s.confidence, min)) return { ...base, action: 'tidy', kind: 'duplicate', reason: 'duplicate of ' + s.duplicateOf };
  else if (s.sort === 'sorted' && confidenceAtLeast(s.confidence, min)) return { ...base, action: 'tidy', kind: 'sorted', reason: 'looks already sorted' };
  else if (s.sort === 'skip' && confidenceAtLeast(s.confidence, min)) return { ...base, action: 'skip', reason: 'nothing to answer' };
  else if (s.sort === 'route' && ROUTE_BUCKETS.includes(s.bucket) && confidenceAtLeast(s.confidence, min)) return { ...base, action: 'route', reason: 'routed to ' + s.bucket };
  else if (s.sort === 'full') return { ...base, action: 'full', reason: 'needs a full look' };
  else return { ...base, action: 'full', reason: 'sort said ' + s.sort + (s.bucket ? ' ' + s.bucket : '') + ' at ' + (s.confidence || 'no') + ' confidence - not sure enough' };
}
// An answer tag typed in an entry ("AnswerRight", "Answer right", "answer partly right", "AnswerWrong") -> 'right' |
// 'partial' | 'wrong' | null. Wrong and partial are checked first so "not right"-style text never reads as right.
function answerTagInText(text) {
  const t = String(text || '');
  if (/\banswer\s*-?\s*(wrong|incorrect)\b/i.test(t)) return 'wrong';
  if (/\banswer\s*-?\s*(partial|partly|part)\b/i.test(t)) return 'partial';
  if (/\banswer\s*-?\s*(right|correct)\b/i.test(t)) return 'right';
  return null;
}
// New jobs (started on or after newSince) first, oldest first; then the backlog (the one-time sweep), oldest first.
// New jobs first, then the sweep, each oldest first. preferAssignedTo (optional codes): within each group, jobs
// assigned to one of them come first - new-job triage still goes before the sweep (Rupert, 4 Dec 2026: Team 1 first).
function queueOrder(jobs, newSinceDateNum, preferAssignedTo) {
  const n = Number(newSinceDateNum), isNew = (j) => n > 0 && Number(j.startDateNum) >= n;
  const pref = new Set((preferAssignedTo || []).map(Number)), rank = (j) => (pref.has(Number(j.assignedToCode)) ? 0 : 1);
  const age = (a, b) => rank(a) - rank(b) || (Number(a.startDateNum) || 0) - (Number(b.startDateNum) || 0) || (Number(a.startTimeNum) || 0) - (Number(b.startTimeNum) || 0) || a.code - b.code;
  return [...jobs.filter(isNew).sort(age), ...jobs.filter(j => !isNew(j)).sort(age)];
}
// cfg.queue.preferAssignedTo = { codes: [...], until: 'YYYY-MM-DD' } - applies up to and including that UK date.
function preferredAssignees(cfg, today) {
  const p = cfg && cfg.queue && cfg.queue.preferAssignedTo;
  if (!p || !Array.isArray(p.codes) || !p.codes.length) return [];
  return !p.until || String(today) <= String(p.until) ? p.codes.map(Number) : [];
}
// ---- settle check for new queue jobs (Rupert, 7 Dec 2026). A job listed seconds after it was created has only its
// default description ("Service Work"): job 267538 was sorted at 14:10 off an entry saved at 14:04 and got a "no
// details" note. A queue job is taken once it has a real entry - not Paula's, not blank, not just the job's default
// description or title, not the bare "created automatically from email integration" line (the NCompass AI / email
// entry after it counts) - whose newest is quietMinutes old; or, with still no real entry, once the job is
// fallbackMinutes old (taken with noDetails, so the prompt says so). All times are UK local, as the API gives them.
// cfg.queue.settle = { enabled, quietMinutes, fallbackMinutes } -> { ok, why, minutesLeft, noDetails }
function ukDateTimeNums(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value]));
  return { dateNum: isoToDateNum(`${p.year}-${p.month}-${p.day}`), timeNum: Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second) };
}
// Minutes since day 0 for a dateNum/timeNum pair; null when the date is unset. An unset time counts as midnight.
function momentMinutes(dateNum, timeNum) {
  const d = Number(dateNum), t = Number(timeNum);
  if (!Number.isFinite(d) || d <= 0) return null;
  return d * 1440 + (Number.isFinite(t) && t >= 0 ? t / 60 : 0);
}
const EMAIL_INTEGRATION_LINE = /^new job created automatically from email integration[.!]?$/i;
function isRealEntry(e, job, cfg) {
  const paula = cfg && cfg.api ? cfg.api.copilotSupportSalespersonCode : null;
  if (paula != null && Number(e.authorCode) === Number(paula)) return false;
  if (/^paula$/i.test(String(e.authorName || '').trim())) return false;
  const norm = (s) => htmlToText(s).replace(/\s+/g, ' ').trim().toLowerCase();
  const t = norm(e.text);
  if (!t) return false;
  if (EMAIL_INTEGRATION_LINE.test(t)) return false;
  if ([job.description, job.fault].some(x => x && norm(x) === t)) return false;
  return true;
}
function queueSettled(job, cfg, now = new Date()) {
  const s = (cfg && cfg.queue && cfg.queue.settle) || {};
  if (s.enabled === false) return { ok: true, why: 'settle check off', minutesLeft: 0, noDetails: false };
  const quiet = Number(s.quietMinutes ?? 10), fallback = Number(s.fallbackMinutes ?? 60);
  const n = ukDateTimeNums(now), nowMin = momentMinutes(n.dateNum, n.timeNum);
  const entries = (job.entries || []).filter(Boolean);
  const real = entries.filter(e => isRealEntry(e, job, cfg)).map(e => momentMinutes(e.dateNum, e.timeNum)).filter(m => m != null);
  const up = (m) => Math.max(0, Math.ceil(m));
  if (real.length) {
    const age = nowMin - Math.max(...real);
    return age >= quiet ? { ok: true, why: `newest real entry ${Math.floor(age)} min old`, minutesLeft: 0, noDetails: false }
      : { ok: false, why: `newest real entry only ${Math.max(0, Math.floor(age))} min old (quiet period ${quiet} min)`, minutesLeft: up(quiet - age), noDetails: false };
  }
  // Job age: its start, else (email jobs start at -999) its earliest entry; with neither it is brand new.
  let start = Number(job.startTimeNum) >= 0 ? momentMinutes(job.startDateNum, job.startTimeNum) : null;
  if (start == null) { const ms = entries.map(e => momentMinutes(e.dateNum, e.timeNum)).filter(m => m != null); start = ms.length ? Math.min(...ms) : null; }
  if (start == null) start = momentMinutes(job.startDateNum, job.startTimeNum);
  const jobAge = start == null ? 0 : nowMin - start;
  return jobAge >= fallback ? { ok: true, why: `no real entry after ${Math.floor(jobAge)} min - taken with no details`, minutesLeft: 0, noDetails: true, jobMinutes: Math.floor(jobAge) }
    : { ok: false, why: `no real entry yet (job ${Math.max(0, Math.floor(jobAge))} min old, fallback ${fallback} min)`, minutesLeft: up(fallback - jobAge), noDetails: false };
}
// maxRounds null/0 = no limit.
function roundLimitReached(prior, maxRounds) { const m = Number(maxRounds); return m > 0 && prior >= m; }

// What the watcher does after a run.  -> { action: 'post'|'post-needs-developer'|'escalate'|'retry'|'today', reason }
// 'today' (Rupert, 8 Dec 2026): no answer because of something that may clear by tomorrow - today's budget, or a run
// that failed twice. Every other no-answer outcome means another look will not do better (see unansweredPlan).
function decideAfterRun(o) {
  const { parsed, tokens, maxTokens, isEscalation, attempt, remainingToday, escalationMaxTokens, failed } = o;
  const outcome = failed ? 'none' : parsed.outcome;
  // A first look that asks for a deeper look is escalated even if it ran over its own small cap (Rupert, 27 Nov:
  // a code search beyond a very simple one goes to the escalation model), as long as today's budget covers it.
  if (!failed && outcome === 'ESCALATE' && !isEscalation) {
    if (remainingToday >= escalationMaxTokens) return { action: 'escalate', reason: 'model asked for a deeper look' };
    else return { action: 'today', reason: `escalation needs ${escalationMaxTokens} tokens, only ${remainingToday} left today` };
  }
  // Queue jobs (Rupert, 4 Dec 2026): a first look that ends below medium confidence (or gives none), or is stopped at its
  // share of the job cap, gets ONE deeper look before anything is posted - when today's budget covers it. Otherwise
  // the usual rules below apply (a low reply is posted as a note; a stopped run posts nothing).
  if (o.queue && !isEscalation && remainingToday >= escalationMaxTokens && escalationMaxTokens > 0) {
    if (o.stopped) return { action: 'escalate', autoDeep: true, reason: 'first look stopped at its limit - deeper look' };
    const answered = !failed && (outcome === 'REPLIED' || outcome === 'NEEDS-DEVELOPER') && parsed.reply;
    if (answered && !confidenceAtLeast(o.confidence, 'medium')) return { action: 'escalate', autoDeep: true, reason: `first look confidence ${o.confidence || 'not given'} - deeper look` };
  }
  // Over the cap: the tokens are already spent, so a finished, clean answer is still posted (26 Nov: a good DPD answer
  // was thrown away for the stock text). Only a run with no usable answer gets the needs-a-developer text.
  if (tokens > maxTokens) {
    const usable = (outcome === 'REPLIED' || outcome === 'NEEDS-DEVELOPER') && parsed.reply && !disclosureIn(parsed.reply);
    if (usable && outcome === 'REPLIED') return { action: 'post', reason: `answered, but used ${tokens} tokens, over its cap of ${maxTokens}` };
    else if (usable) return { action: 'post-needs-developer', reason: `model says it needs a developer; used ${tokens} tokens, over its cap of ${maxTokens}`, useModelText: true };
    else return { action: 'post-needs-developer', reason: `run used ${tokens} tokens, over its cap of ${maxTokens}` };
  }
  const leak = (outcome === 'REPLIED' || outcome === 'NEEDS-DEVELOPER') ? disclosureIn(parsed.reply) : null;
  if (leak && attempt < 2) return { action: 'retry', reason: 'reply disclosed "' + leak + '"' };
  else if (leak) return { action: 'post-needs-developer', reason: 'reply disclosed "' + leak + '" twice', useModelText: false };
  const chat = (outcome === 'REPLIED' || outcome === 'NEEDS-DEVELOPER') && parsed.reply ? conversationIn(parsed.reply) : null;
  if (chat && attempt < 2) return { action: 'retry', reason: 'reply asked Support something ("' + chat + '")', retryNote: chat };
  // o.settingRef: what settingCodeIn found in the reply or draft. One retry; a second miss is posted with a warning.
  if (o.settingRef && (outcome === 'REPLIED' || outcome === 'NEEDS-DEVELOPER') && attempt < 2) return { action: 'retry', reason: 'reply named a setting by its code ("' + o.settingRef + '")', retryFix: `Your previous attempt referred to a setting by its code ("${o.settingRef}"). Name every setting only by its on-screen name in Tools > Configuration - never its number, ID or enum name, outside a query block.` };
  if (outcome === 'REPLIED' && parsed.reply) return { action: 'post', reason: 'answered' };
  else if (outcome === 'NEEDS-DEVELOPER') return { action: 'post-needs-developer', reason: 'model says it needs a developer', useModelText: !!parsed.reply };
  else if (outcome === 'ESCALATE' && !isEscalation && remainingToday >= escalationMaxTokens) return { action: 'escalate', reason: 'model asked for a deeper look' };
  else if (outcome === 'ESCALATE' && !isEscalation) return { action: 'today', reason: `escalation needs ${escalationMaxTokens} tokens, only ${remainingToday} left today` };
  else if (outcome === 'ESCALATE') return { action: 'post-needs-developer', reason: 'escalation run asked to escalate again' };
  else if (attempt < 2) return { action: 'retry', reason: 'run failed or gave no RESULT line' };
  else return { action: 'today', reason: 'run failed twice' };
}

// The answer to Paula's KB-gap question (Rupert, 8 Dec 2026): the person's entries after it -> 'update' | 'leave' |
// 'other' (anything else they wrote) | 'none' (nothing written). Read from the start of the text: "1", "Option 2", "yes"...
function kbGapChoice(text) {
  const t = String(text || '').replace(/^[\s"'*_>-]+/, '');
  if (!t.trim()) return 'none';
  else if (/^(1\b|option\s*1\b|update\b|yes\b|y\b)/i.test(t)) return 'update';
  else if (/^(2\b|option\s*2\b|leave\b|no\b|n\b)/i.test(t)) return 'leave';
  else return 'other';
}

// A job a PERSON sent Paula (assigned, review status, or a queue recheck) that she could not answer (Rupert, 8 Dec 2026):
// 'today' = post a "could not finish today" note, keep the job and look again tomorrow - on at most maxDays days, then
// 'handback'; 'handback' = say she cannot answer it and send the job back. Never silent.
function unansweredPlan(action, priorTodayDays, maxDays = 2) {
  if (action === 'today' && Number(priorTodayDays || 0) < Number(maxDays)) return 'today';
  else return 'handback';
}

// ---------------------------------------------------------------- claude -p command line
// No Bash at all: Claude Code auto-approves read-only shell commands (cat, ls, echo after &&) whatever the
// allowlist says, so a "Bash(node support-api.js *)" rule cannot confine a shell. The job/KB/SQL calls are
// MCP tools from support-mcp.js instead, and the only MCP server loaded is that one (--strict-mcp-config).
// --restricted ignores user/project/local settings (their allow rules and hooks); --safe-mode is NOT used
// because it also drops --mcp-config servers.
const MCP_SERVER = 'support';
const RUN_TOOLS = ['get_job', 'get_attachment', 'find_people', 'kb_search', 'kb_page', 'sql_check'];
const BUILTIN_TOOLS = ['Read', 'Grep', 'Glob'];
const DENIED_TOOLS = ['Bash', 'PowerShell', 'Edit', 'Write', 'MultiEdit', 'NotebookEdit', 'WebFetch', 'WebSearch', 'Task', 'Agent', 'Skill'];
function expectedRunTools() { return [...BUILTIN_TOOLS, ...RUN_TOOLS.map(t => `mcp__${MCP_SERVER}__${t}`)].sort(); }
function mcpConfig({ here, node, env }) {
  return { mcpServers: { [MCP_SERVER]: { type: 'stdio', command: node, args: [here.replace(/\\/g, '/') + '/support-mcp.js'], env: env || {} } } };
}
function buildClaudeArgs({ here, repoPath, model, effort, maxTurns, brief, node, mcpEnv }) {
  const allowed = [...BUILTIN_TOOLS, ...RUN_TOOLS.map(t => `mcp__${MCP_SERVER}__${t}`)];
  const args = ['-p', '--output-format', 'json', '--model', model];
  if (effort) args.push('--effort', effort);
  args.push('--max-turns', String(maxTurns),
    '--restricted', '--strict-mcp-config', '--mcp-config', JSON.stringify(mcpConfig({ here, node: node || 'node', env: mcpEnv })),
    '--disable-slash-commands', '--no-session-persistence',
    '--permission-mode', 'dontAsk', '--permission-prompts', 'none',
    '--tools', BUILTIN_TOOLS.join(','),
    '--add-dir', repoPath,
    '--append-system-prompt', brief,
    '--allowedTools', ...allowed,
    '--disallowedTools', ...DENIED_TOOLS);
  return args;
}

module.exports = {
  dateNumToISO, isoToDateNum, timeNumToHHMM, oldestFirst, htmlToText, trimEmailNoise, cleanEntryText, decodeEntities,
  buildDigestEntries, reviewModeOn, selectMode, roundKey, assignmentRow, reviewRow, latestNonCopilotEntry,
  parseNamedRecipient, matchPeople, peopleOnJob, resolveRecipient,
  weeklyBudget, dailyCap, ukDate, canStartRun, dailyLimitReached, runTokens, parseRunResult, decideAfterRun, unansweredPlan, kbGapChoice, disclosureIn, DISCLOSURE_TERMS,
  conversationIn, CONVERSATION_PHRASES, priorRounds, roundLimitReached,
  BUCKETS, queueOn, queueEligible, queueRoundKey, parseQueueExtras, confidenceAtLeast, queueUpdate,
  ROUTE_BUCKETS, sortOn, parseSortResult, decideAfterSort, queueOrder, preferredAssignees, queueSettled, isRealEntry, ukDateTimeNums, settingCodeIn, settingEnumNames, answerTagInText,
  buildClaudeArgs, mcpConfig, expectedRunTools, RUN_TOOLS, DENIED_TOOLS, MCP_SERVER,
};
