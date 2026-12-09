// Closing side (Rupert, 3 Dec 2026). Jobs closed by a person from closingLoop.since onwards, that were with a Support
// team: AutoAnswered + AnswerRight -> nothing; AutoAnswered with no answer tag -> reopen to the closer at Answer Tag
// Needed; otherwise a write-up check (cheap "could a KB page have solved it?" first, then the full check) that may
// reopen to the closer at KB: Write-up Needed. Jobs the engineer sets to KB: Write-up Added are re-checked: enough ->
// a KB request for Paul (state/kb-requests) and the job is closed again; not enough -> one more ask, then closed with
// a note. Everything Paula posts is hidden (makeEntry). One check per closure; Paula's own closures are ignored.
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');

module.exports = function makeClosing({ api, core, HERE, STATE, log, addToLedger, runEnv, gotJob, onNotStarted = () => {} }) {
  const FILE = path.join(STATE, 'closed.json');
  const KBDIR = path.join(STATE, 'kb-requests');
  const read = () => api.readJson(FILE, {});
  const write = (d) => api.writeJson(FILE, d);
  let lastSweep = 0;

  const L = (cfg) => cfg.closingLoop || {};
  const closedSet = (cfg) => new Set((L(cfg).closedStatusCodes || []).map(Number));
  const teams = (cfg) => new Set((L(cfg).teamCodes || (cfg.queue && cfg.queue.assignedToCodes) || []).map(Number));
  const paula = (cfg) => Number(cfg.api.copilotSupportSalespersonCode);

  // The row at which the job last became closed (previous row not closed).
  function closingRow(job, closed) {
    const rows = core.oldestFirst(job.history || []);
    let found = null;
    for (let i = 0; i < rows.length; i++) if (closed.has(Number(rows[i].statusCode)) && (i === 0 || !closed.has(Number(rows[i - 1].statusCode)))) found = rows[i];
    return found;
  }
  function wasWithTeam(job, cfg) { const t = teams(cfg); return t.has(Number(job.assignedToCode)) || (job.history || []).some(h => t.has(Number(h.assignedToCode))); }
  function tagSet(job) { return new Set((job.tags || []).map(t => Number(t.code))); }
  function counts(cfg) {
    const d = read(), day = core.ukDate();
    const c = (d._days && d._days[day]) || { sorts: 0, checks: 0, rechecks: 0 };
    return { c, save: () => { d._days = { ...(d._days || {}), [day]: c }; write(d); } };
  }

  function run(cfg, exe, { round, brief, model, effort, maxTurns, prompt }) {
    const a = core.buildClaudeArgs({ here: HERE, repoPath: cfg.repoPath, node: process.execPath, mcpEnv: { NCSUPPORT_RUN: '1', NCSUPPORT_ROUND: round, NCSUPPORT_CONFIG: process.env.NCSUPPORT_CONFIG }, brief, model, effort, maxTurns });
    return new Promise((resolve) => {
      const t0 = Date.now();
      const child = spawn(exe, a, { cwd: HERE, env: runEnv(cfg, round), windowsHide: true });
      let out = '', err = '';
      child.on('error', (e) => { err += '\n[could not start: ' + e.message + ']'; });
      child.stdout.on('data', d => { out += d; }); child.stderr.on('data', d => { err += d; });
      const timer = setTimeout(() => { child.kill(); err += '\n[timed out]'; }, 10 * 60000);
      child.on('close', (code) => {
        clearTimeout(timer);
        let json = null; try { json = JSON.parse(out.trim().split(/\r?\n/).filter(Boolean).pop()); } catch (e) { /* none */ }
        const tokens = core.runTokens(json); addToLedger(tokens);
        const ok = json && !json.is_error && code === 0 && gotJob(round, t0);
        // A run that used no tokens never started (sign-in or launch failure): not a verdict, never recorded.
        resolve({ ok, notStarted: !json || tokens === 0, json, text: (json && json.result) || '', tokens, stderr: err.slice(-500) });
      });
      child.stdin.end(prompt);
    });
  }
  const grab = (t, k) => { const m = new RegExp('^[ \\t*]*' + k + ':[ \\t*]*(.*)$', 'im').exec(t || ''); return m ? m[1].trim() : null; };
  const block = (t, start, end) => { const m = new RegExp('^[ \\t]*' + start + ':[ \\t]*\\r?\\n([\\s\\S]*?)\\r?\\n[ \\t]*' + end, 'm').exec(t || ''); return m ? m[1].trim() : null; };

  async function post(cfg, code, text, o) {
    const res = await api.postEntryRaw(cfg, api.makeEntry(cfg.api, code, text, o));
    return res;
  }

  // 'right' | 'partial' | 'wrong' | null from the job's latest entries by people ("AnswerRight", "Answer right", ...).
  async function answerTagFromEntries(cfg, code) {
    try {
      const [j] = await api.getServiceJobs(cfg, { codes: [code], loadEntries: true });
      const people = (j && j.entries || []).filter(e => Number(e.authorCode) !== paula(cfg) && e.text)
        .sort((a, b) => a.dateNum - b.dateNum || a.timeNum - b.timeNum || a.code - b.code).slice(-3);
      return core.answerTagInText(people.map(e => e.text).join('\n'));
    } catch (e) { return null; }
  }

  // One closed job. -> outcome string. opts.force: ignore the daily caps (hand test).
  async function checkClosed(cfg, exe, job, row, opts = {}) {
    const d = read(), lp = L(cfg), t = cfg.tags || {}, tags = tagSet(job);
    const closer = Number(row.setByCode), closedStatus = Number(row.statusCode);
    const rec = { number: job.number, closedAt: core.dateNumToISO(row.dateNum), closer, closerName: (row.setByName || '').trim(), closedStatus, rowCode: row.code, prior: d[job.code] || null };
    const auto = tags.has(Number(t.autoAnswered));
    let answerTag = tags.has(Number(t.answerRight)) ? 'right' : tags.has(Number(t.answerPartial)) ? 'partial' : tags.has(Number(t.answerWrong)) ? 'wrong' : null;
    const save = (outcome, extra = {}) => { const x = read(); x[job.code] = { ...rec, ...extra, outcome, at: new Date().toISOString(), prior: undefined }; write(x); log(`job ${job.code} (closed check, SJ ${job.number}): ${outcome}${extra.note ? ' - ' + extra.note : ''}`); return outcome; };
    // Engineers sometimes type the answer tag in an entry instead of adding it (4 Dec, SJ 267480 - reopened three
    // times). An entry saying it counts: Paula adds the real tag herself.
    if (auto && !answerTag) {
      const fromText = await answerTagFromEntries(cfg, job.code);
      if (fromText) {
        answerTag = fromText;
        const code = { right: t.answerRight, partial: t.answerPartial, wrong: t.answerWrong }[fromText];
        const tr = await api.postRecordTags(cfg, 'ServiceJob', job.code, [code], []);
        log(`job ${job.code} (closed check, SJ ${job.number}): answer ${fromText} taken from an entry${tr.ok ? ', tag added' : ', TAG NOT ADDED: ' + tr.error}`);
      }
    }
    if (auto && answerTag) api.appendLine(path.join(STATE, 'learning.jsonl'), { at: new Date().toISOString(), job: job.code, number: job.number, answer: answerTag, closer: rec.closerName });
    if (auto && answerTag === 'right') return save('answer-right');
    if (auto && !answerTag && rec.prior && /answer-tag/.test(rec.prior.outcome || '')) return save('no-answer-tag-after-reopen', { note: 'already reopened once for the tag - not again' });
    if (auto && !answerTag) {
      const text = `This job was answered by Paula when it came in, so it needs an answer tag before it is closed. Add one of the tags AnswerRight, AnswerPartial or AnswerWrong to the job (use Tags on the job - typing it in an entry also works), then close it again.`;
      const r = await post(cfg, job.code, text, { statusCode: lp.answerTagNeededStatus, assignTo: closer, priorityCode: lp.priorityCode });
      return save(r.ok ? 'reopened-answer-tag-needed' : 'answer-tag-reopen-FAILED', { entry: r.savedRecordCode, note: r.ok ? '' : r.error });
    }
    const { c, save: saveCounts } = counts(cfg);
    if (!opts.force && c.sorts >= (lp.sortsPerDay || 120)) return null;          // try again tomorrow
    c.sorts++; saveCounts();
    const why = auto ? `You answered this job when it came in, and the engineer marked your answer ${answerTag === 'wrong' ? 'wrong' : 'partly right'}.` : 'You did not answer this job when it came in.';
    const s = await run(cfg, exe, { round: `${job.code}:C`, brief: fs.readFileSync(path.join(HERE, 'closed-sort-brief.md'), 'utf8'), model: cfg.queue.sort.model, effort: 'low', maxTurns: 3,
      prompt: `Closed service job code ${job.code} (job ${job.number}). Start with the get_job tool for job ${job.code}.` });
    if (s.notStarted) { c.sorts = Math.max(0, c.sorts - 1); saveCounts(); onNotStarted(s); return 'abort'; }
    const solvable = ((grab(s.text, 'KB-SOLVABLE') || '').toLowerCase().split(/[\s|-]/)[0]) || null;
    if (!s.ok) return save('quick-check-FAILED', { note: s.stderr.split('\n').pop() });
    if (solvable === 'no') return save('not-kb-solvable', { note: grab(s.text, 'WHY') || '', tokens: s.tokens });
    const { c: c2, save: save2 } = counts(cfg);
    if (!opts.force && c2.checks >= (lp.fullChecksPerDay || 15)) { const x = read(); x[job.code] = { ...rec, outcome: 'waiting-full-check', at: new Date().toISOString(), prior: undefined }; write(x); return 'waiting-full-check'; }
    c2.checks++; save2();
    const brief = fs.readFileSync(path.join(HERE, 'brief.md'), 'utf8') + '\n' + fs.readFileSync(path.join(HERE, 'closed-check-note.md'), 'utf8');
    const f = await run(cfg, exe, { round: `${job.code}:C`, brief, model: cfg.model, effort: cfg.effort, maxTurns: 10,
      prompt: `Closed service job code ${job.code} (job ${job.number}), closed by ${rec.closerName || 'an engineer'}. Write-up check on a closed job. ${why} Start with the get_job tool for job ${job.code}.` });
    if (f.notStarted) { c2.checks = Math.max(0, c2.checks - 1); save2(); onNotStarted(f); return 'abort'; }
    if (!f.ok) return save('write-up-check-FAILED', { note: f.stderr.split('\n').pop() });
    const out = { verdict: grab(f.text, 'VERDICT'), kb: grab(f.text, 'KB'), worthy: grab(f.text, 'KB-WORTHY'), title: grab(f.text, 'TITLE'), couldAnswer: grab(f.text, 'PAULA-COULD-ANSWER'), reopen: grab(f.text, 'REOPEN'), kbGap: grab(f.text, 'KB-GAP'), tokens: s.tokens + f.tokens };
    const entry = block(f.text, 'REOPEN-ENTRY', 'END-REOPEN-ENTRY');
    // A page that partly covers it, with a gap worth closing: ask Support Inbox what to do (Rupert, 8 Dec 2026).
    if (/^\s*partly/i.test(out.kb || '') && out.kbGap && !/^\s*none\b/i.test(out.kbGap) && lp.kbGapAskTo) {
      const r = await post(cfg, job.code, kbGapQuestion(rec, out), { statusCode: lp.kbGapQuestionStatus ?? null, assignTo: Number(lp.kbGapAskTo), priorityCode: lp.priorityCode });
      return save(r.ok ? 'kb-gap-asked' : 'kb-gap-ask-FAILED', { ...out, entry: r.savedRecordCode, note: r.ok ? out.kbGap : r.error });
    }
    // A page that exists, even partly, is updated by its owner - never a reason to reopen (Sam, 8 Dec 2026: SJ 265972, 267580).
    if (/^yes/i.test(out.reopen || '') && /^\s*(covered|partly)/i.test(out.kb || '')) return save('write-up-ok-or-not-needed', { ...out, note: 'not reopened: the KB already ' + (/^\s*covered/i.test(out.kb) ? 'covers it' : 'partly covers it') });
    if (/^yes/i.test(out.reopen || '') && entry) {
      const r = await post(cfg, job.code, entry, { statusCode: lp.writeUpNeededStatus, assignTo: closer, priorityCode: lp.priorityCode });
      return save(r.ok ? 'reopened-write-up-needed' : 'write-up-reopen-FAILED', { ...out, entry: r.savedRecordCode, note: r.ok ? (out.title || '') : r.error });
    }
    return save('write-up-ok-or-not-needed', { ...out, note: out.reopen || '' });
  }

  // ------------------------------------------------------------ KB gaps (Rupert, 8 Dec 2026)
  // A closed job whose KB page only partly covers it, where the page could be improved: the job goes to Support Inbox
  // with a question; they reassign it to Paula with 1, 2 or a note. Her answer handling closes it again.
  function pageOf(kb) { return String(kb || '').replace(/^\s*partly\s*/i, '').replace(/\s*\([^()]*\)\s*$/, '').trim(); }
  function kbGapQuestion(rec, out) {
    return `${(rec.closerName || 'This job').split(' ')[0]} closed this job, and I've checked whether the knowledge base would have let someone handle it without the extra steps written in the job.\r\n\r\n`
      + `The page ${pageOf(out.kb)} covers most of it, but not this: ${out.kbGap}\r\n\r\n`
      + `What should I do?\r\n`
      + `1. Update the page - Paul adds what is missing, using the steps in this job, and it is reviewed before it is published.\r\n`
      + `2. Leave the page as it is - for example it is being rewritten, or this was a one-off.\r\n`
      + `3. Something else - say what.\r\n\r\n`
      + `Add an entry starting 1, 2 or 3 (with a note if you like), then assign the job back to Paula. I'll close it again once I've done what you choose.`;
  }
  // Called each poll with the jobs assigned to Paula. Answers to her KB-gap questions are handled here (no model run)
  // and removed from the list, so they never get a normal answering run. -> the jobs left over.
  async function takeKbGapAnswers(cfg, jobs) {
    const d = read(), mine = jobs.filter(j => d[j.code] && d[j.code].outcome === 'kb-gap-asked');
    if (!mine.length) return jobs;
    const lp = L(cfg), done = new Set();
    for (const { code } of mine) {
      try {
        const [job] = await api.getServiceJobs(cfg, { codes: [code], loadEntries: true, loadStatusHistory: true, includeCompleted: true });
        if (!job) continue;
        const rec = read()[code];
        const order = (e) => [e.dateNum, e.timeNum];
        const q = (job.entries || []).find(e => Number(e.code) === Number(rec.entry));
        const after = (e) => !q || e.dateNum > q.dateNum || (e.dateNum === q.dateNum && e.timeNum >= q.timeNum);
        const people = (job.entries || []).filter(e => Number(e.authorCode) !== paula(cfg) && e.text && after(e))
          .sort((a, b) => a.dateNum - b.dateNum || a.timeNum - b.timeNum || a.code - b.code);
        const answer = people.map(e => e.text.trim()).join('\n\n');
        const by = people.length ? people[people.length - 1].authorName.trim() : '';
        const choice = core.kbGapChoice(answer);
        const closeAgain = { statusCode: Number(rec.closedStatus) || 59, assignTo: Number(rec.closer) || null };
        let text, outcome, request = null;
        if (choice === 'update' || choice === 'other') {
          request = { code, number: job.number, title: rec.title || null, kind: choice === 'update' ? 'update-page' : 'support-note',
            page: pageOf(rec.kb), kbGap: rec.kbGap, summary: `Update ${pageOf(rec.kb)}: ${rec.kbGap} The steps that filled the gap are in the job's entries.`,
            supportAnswer: answer, answeredBy: by, engineerCode: Number(rec.closer) || null, engineerName: rec.closerName || '', requestedAt: new Date().toISOString(), status: 'new' };
          text = choice === 'update' ? `Thanks${by ? ' ' + by.split(' ')[0] : ''} - I've asked Paul to add this to ${pageOf(rec.kb)}, using the steps in this job. It is reviewed before it is published. Closing the job again.`
            : `Thanks${by ? ' ' + by.split(' ')[0] : ''} - I've passed your note to Paul to act on. Closing the job again.`;
          outcome = choice === 'update' ? 'kb-gap-update-requested' : 'kb-gap-note-passed-on';
        } else if (choice === 'leave') {
          text = `Thanks${by ? ' ' + by.split(' ')[0] : ''} - I'll leave the page as it is. Closing the job again.`;
          outcome = 'kb-gap-left';
        } else {
          const r = await post(cfg, code, "I couldn't see an answer on the job. Please add an entry starting 1, 2 or 3 (see my question above), then assign the job back to Paula.", { statusCode: lp.kbGapQuestionStatus ?? null, assignTo: Number(lp.kbGapAskTo), priorityCode: lp.priorityCode });
          log(`job ${code} (KB gap): sent back without an answer - asked again${r.ok ? '' : ' FAILED: ' + r.error}`);
          done.add(code); continue;
        }
        if (request) {
          fs.mkdirSync(KBDIR, { recursive: true });
          const f = fs.existsSync(path.join(KBDIR, `${code}.json`)) ? `${code}-kbgap.json` : `${code}.json`;
          api.writeJson(path.join(KBDIR, f), request);
        }
        const r = await post(cfg, code, text, closeAgain);
        const x = read(); x[code] = { ...x[code], outcome: r.ok ? outcome : outcome + '-CLOSE-FAILED', kbGapAnswer: answer.slice(0, 500), kbGapAnsweredBy: by, answeredAt: new Date().toISOString() }; write(x);
        log(`job ${code} (KB gap): ${choice} from ${by || 'someone'}${request ? ' - KB request filed' : ''}${r.ok ? ', closed again' : ', CLOSE FAILED: ' + r.error}`);
        done.add(code);
      } catch (e) { log(`job ${code} (KB gap): answer not handled - ${e.message}`); done.add(code); }
    }
    return jobs.filter(j => !done.has(j.code));
  }

  // The person's KB: Write-up Added row that answers Paula's latest KB: Write-up Needed, or null. Read from the status
  // history, not the current status: engineers often set Write-up Added and re-close the job in the same minute
  // (4 Dec 2026 - 9 of 13 write-ups were never re-checked because the job had already left Write-up Added).
  function writeUpAddedRow(job, cfg) {
    const lp = L(cfg), rows = core.oldestFirst(job.history || []);
    let ask = -1;
    rows.forEach((h, i) => { if (Number(h.statusCode) === Number(lp.writeUpNeededStatus) && Number(h.setByCode) === paula(cfg)) ask = i; });
    const added = rows.filter((h, i) => i > ask && Number(h.statusCode) === Number(lp.writeUpAddedStatus) && Number(h.setByCode) !== paula(cfg));
    return added.length ? added[added.length - 1] : null;
  }
  // Jobs whose write-up is waiting for its re-check: those Paula asked (closed.json) plus any job sitting at Write-up Added.
  async function writeUpsToRecheck(cfg) {
    const lp = L(cfg), d = read();
    const asked = Object.keys(d).filter(k => /^\d+$/.test(k) && /^(reopened-write-up-needed|asked-again|recheck-FAILED)$/.test(d[k].outcome || '')).map(Number);
    const byCode = new Map();
    if (asked.length) for (const j of await api.getServiceJobs(cfg, { codes: asked, includeCompleted: true, loadEntries: false, loadStatusHistory: true })) byCode.set(j.code, j);
    for (const j of await api.getServiceJobs(cfg, { statusCode: lp.writeUpAddedStatus, includeCompleted: false, loadEntries: false, loadStatusHistory: true })) if (Number(j.statusCode) === Number(lp.writeUpAddedStatus)) byCode.set(j.code, j);
    const out = [];
    for (const j of byCode.values()) {
      const row = writeUpAddedRow(j, cfg);
      if (row && !(d[j.code] && d[j.code].lastRecheckRow === row.code)) out.push({ job: j, row });
    }
    return out;
  }
  async function writeUpSweep(cfg, exe) {
    for (const { job, row } of await writeUpsToRecheck(cfg)) if (await recheckWriteUp(cfg, exe, job, row) === 'abort') return 'abort';
  }

  // A job the engineer set to KB: Write-up Added (it may since have been closed again).
  async function recheckWriteUp(cfg, exe, job, row) {
    const lp = L(cfg), d = read(), prev = d[job.code] || {};
    const brief = fs.readFileSync(path.join(HERE, 'brief.md'), 'utf8') + '\n' + fs.readFileSync(path.join(HERE, 'writeup-recheck-note.md'), 'utf8');
    const reclosed = closedSet(cfg).has(Number(job.statusCode));
    const f = await run(cfg, exe, { round: `${job.code}:W${row.code}`, brief, model: cfg.model, effort: cfg.effort, maxTurns: 6,
      prompt: `Service job code ${job.code} (job ${job.number}) had KB: Write-up Added set by ${(row.setByName || 'the engineer').trim()}${reclosed ? ' and has since been closed again' : ''}. Write-up re-check. Start with the get_job tool for job ${job.code}.` });
    if (f.notStarted) { onNotStarted(f); return 'abort'; }
    const x = read(); const r0 = x[job.code] || { number: job.number };
    r0.rechecks = (r0.rechecks || 0) + 1; r0.lastRecheckRow = row.code;
    // Already closed again by the engineer: leave the status as they left it (closeTo null = no status change).
    const closeTo = reclosed ? null : (Number(prev.closedStatus) || 59), engineer = Number(row.setByCode) || null;
    if (!f.ok) { r0.outcome = 'recheck-FAILED'; x[job.code] = r0; write(x); log(`job ${job.code} (write-up re-check): FAILED`); return; }
    const enough = /^yes/i.test(grab(f.text, 'ENOUGH') || '');
    if (enough) {
      fs.mkdirSync(KBDIR, { recursive: true });
      api.writeJson(path.join(KBDIR, `${job.code}.json`), { code: job.code, number: job.number, title: grab(f.text, 'TITLE'), summary: grab(f.text, 'SUMMARY'), engineerCode: engineer, engineerName: (row.setByName || '').trim(), requestedAt: new Date().toISOString(), status: 'new' });
      const r = await post(cfg, job.code, "Thanks - that's enough for a knowledge base page. It is being drafted now, and the job will come back to you at KB: Page To Check so you can review the page before it is published.", { statusCode: closeTo });
      r0.outcome = r.ok ? 'kb-requested' : 'kb-request-close-FAILED'; x[job.code] = r0; write(x);
      log(`job ${job.code} (write-up re-check): enough - KB request filed${r.ok ? (closeTo == null ? ', job left closed as the engineer left it' : ', closed again') : ', NOTE FAILED: ' + r.error}`);
    } else if ((r0.rechecks || 0) < 2) {
      const ask = block(f.text, 'ASK-ENTRY', 'END-ASK-ENTRY') || `Thanks for adding this. A little more is needed for a KB page: ${grab(f.text, 'STILL-MISSING') || ''}. When you've added it, set the status to KB: Write-up Added again.`;
      const r = await post(cfg, job.code, ask, { statusCode: lp.writeUpNeededStatus, priorityCode: lp.priorityCode });
      r0.outcome = r.ok ? 'asked-again' : 'ask-again-FAILED'; x[job.code] = r0; write(x);
      log(`job ${job.code} (write-up re-check): not enough - asked once more${r.ok ? '' : ' FAILED: ' + r.error}`);
    } else {
      const r = await post(cfg, job.code, "Thanks for adding this. There still isn't quite enough to write a knowledge base page from, so I'm closing the job again as it is.", { statusCode: closeTo });
      r0.outcome = r.ok ? 'closed-still-thin' : 'close-thin-FAILED'; x[job.code] = r0; write(x);
      log(`job ${job.code} (write-up re-check): still thin after two asks - closed with a note`);
    }
  }

  // Closed jobs to check now, oldest closure first.
  async function candidates(cfg) {
    const lp = L(cfg), closed = closedSet(cfg), since = core.isoToDateNum(lp.since), d = read();
    const from = core.dateNumToISO(since - (lp.lookbackDays || 180));
    const js = await api.getServiceJobs(cfg, { statusCodes: [...closed], includeCompleted: true, dateFrom: from, loadEntries: false, loadStatusHistory: true, loadTags: true });
    const out = [];
    for (const j of js) {
      if (!closed.has(Number(j.statusCode))) continue;
      const row = closingRow(j, closed);
      if (!row || Number(row.dateNum) < since || Number(row.setByCode) === paula(cfg) || !(Number(row.setByCode) > 0) || !wasWithTeam(j, cfg)) continue;
      const prev = d[j.code];
      const retryable = prev && /FAILED$/.test(prev.outcome || '') && !prev.entry;   // a failed check that posted nothing is tried again
      if (prev && !retryable && !(prev.outcome === 'reopened-answer-tag-needed' && prev.rowCode !== row.code) && prev.outcome !== 'waiting-full-check') continue;  // one check per job (a tag reopen gets one more)
      out.push({ job: j, row });
    }
    return out.sort((a, b) => a.row.dateNum - b.row.dateNum || a.row.timeNum - b.row.timeNum);
  }

  function due(cfg) { const lp = L(cfg); return !!(lp.enabled && lp.since) && Date.now() - lastSweep >= (lp.everyMinutes || 15) * 60000; }
  async function sweep(cfg, exe) {
    const lp = L(cfg);
    if (!due(cfg)) return;
    lastSweep = Date.now();
    try {
      const list = await candidates(cfg);
      for (const { job, row } of list.slice(0, lp.maxPerSweep || 6)) if (await checkClosed(cfg, exe, job, row) === 'abort') return;
      if (await writeUpSweep(cfg, exe) === 'abort') return;
    } catch (e) { log('closing sweep failed: ' + e.message); }
  }

  return { due, sweep, checkClosed, recheckWriteUp, candidates, closingRow, writeUpAddedRow, writeUpsToRecheck, writeUpSweep, takeKbGapAnswers, kbGapQuestion };
};
