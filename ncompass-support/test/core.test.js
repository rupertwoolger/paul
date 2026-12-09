'use strict';
const assert = require('assert');
const c = require('../lib/core');

const COP = 900;
const API = { copilotSupportSalespersonCode: COP, reviewStatusCode: 40, returnStatusCode: 41 };
const PEOPLE = [{ code: 101, name: 'Sam', fullName: 'Sam Jones' }, { code: 102, name: 'Ian S', fullName: 'Ian Smith' },
  { code: 103, name: 'Ian B', fullName: 'Ian Brown' }, { code: 104, name: 'Dan', fullName: 'Dan Hudson' }, { code: COP, name: 'Copilot Support', fullName: 'Copilot Support' }];
const h = (code, statusCode, setBy, assignedTo, d = 46349, t = 30000) => ({ code, statusCode, setByCode: setBy, assignedToCode: assignedTo, dateNum: d, timeNum: t });
const e = (code, author, text, d = 46349, t = 30000) => ({ code, authorCode: author, authorName: { 101: 'Sam', 104: 'Dan', 900: 'Copilot Support' }[author] || 'P' + author, text, dateNum: d, timeNum: t });
function job(over = {}) {
  return Object.assign({ code: 1, statusCode: 12, assignedToCode: COP, assignedToName: 'Copilot Support',
    history: [h(7001, 10, 101, 101, 46344), h(7002, 12, 104, COP, 46349, 33000)],
    entries: [e(1, 101, 'question', 46349, 32000)] }, over);
}
const rec = (j, people = PEOPLE) => c.resolveRecipient(j, { api: API, activePeople: people });

// ---------------------------------------------------------------- recipients
test('recipient: the person who assigned the job to Copilot Support (history), not the last author', () => {
  const r = rec(job());
  assert.strictEqual(r.toCode, 104); assert.strictEqual(r.rule, 'assigner'); assert.strictEqual(r.reassign, true);
});
test('recipient: a uniquely named person in the latest non-Copilot entry wins', () => {
  const r = rec(job({ entries: [e(1, 101, 'q'), e(2, 101, 'please send it back to Sam when done', 46349, 33100)] }));
  assert.strictEqual(r.toCode, 101); assert.strictEqual(r.rule, 'named');
});
test('recipient: a full name picks one of two people sharing a first name', () => {
  const r = rec(job({ entries: [e(2, 101, 'reply to Ian Brown please')] }));
  assert.strictEqual(r.toCode, 103);
});
test('recipient: an ambiguous name falls back to the assigner and says why', () => {
  const r = rec(job({ entries: [e(2, 101, 'reply to Ian')] }));
  assert.strictEqual(r.toCode, 104); assert.strictEqual(r.namedRequest.result, 'ambiguous');
  assert.deepStrictEqual(r.namedRequest.matches.map(m => m.code).sort(), [102, 103]);
});
test('recipient: an unknown name falls back to the assigner', () => {
  const r = rec(job({ entries: [e(2, 101, 'send back to Zoe')] }));
  assert.strictEqual(r.toCode, 104); assert.strictEqual(r.namedRequest.result, 'unknown');
});
test('recipient: a name request in an older entry is ignored - only the latest non-Copilot entry counts', () => {
  const r = rec(job({ entries: [e(1, 101, 'reply to Sam', 46349, 1000), e(2, 104, 'more detail here', 46349, 2000)] }));
  assert.strictEqual(r.rule, 'assigner');
});
test('recipient: "reply to me" means the author of that entry', () => {
  const r = rec(job({ entries: [e(2, 101, 'reply to me please')] }));
  assert.strictEqual(r.toCode, 101);
});
test('recipient: with no history the author of the latest non-Copilot entry gets it', () => {
  const r = rec(job({ history: null, entries: [e(1, 104, 'q', 46349, 1000), e(2, 101, 'more', 46349, 2000), e(3, COP, 'old answer', 46349, 3000)] }));
  assert.strictEqual(r.toCode, 101); assert.strictEqual(r.rule, 'last-author');
});
test('recipient: never Copilot Support itself - not as assigner, not by name, not as a candidate', () => {
  const j = job({ history: [h(7002, 12, COP, COP)], entries: [e(1, 101, 'q', 46349, 1000), e(2, 101, 'reply to Copilot Support', 46349, 2000)] });
  const r = rec(j);
  assert.strictEqual(r.toCode, 101);
  assert.ok(r.candidates.every(x => x.code !== COP));
});
test('recipient: an inactive person on the job is not matched by name when the active list is known', () => {
  const j = job({ entries: [e(1, 105, 'q', 46349, 1000), e(2, 101, 'reply to Pat', 46349, 2000)] });
  j.entries[0].authorName = 'Pat';
  assert.strictEqual(rec(j).namedRequest.result, 'unknown');
  assert.strictEqual(rec(j, null).toCode, 105); // no people list: names on the job only
});
test('recipient: review mode never reassigns and ignores a name request', () => {
  const j = job({ statusCode: 40, assignedToCode: 104, assignedToName: 'Dan', history: [h(7003, 40, 101, 104)], entries: [e(2, 101, 'reply to Sam')] });
  const r = rec(j);
  assert.strictEqual(r.mode, 'review'); assert.strictEqual(r.reassign, false); assert.strictEqual(r.toCode, 104);
  assert.strictEqual(r.namedRequest.result, 'ignored-review-mode');
});

// ---------------------------------------------------------------- modes
test('mode: assigned to Copilot Support only -> reassign, status untouched', () => {
  assert.deepStrictEqual(c.selectMode({ assignedToCode: COP, statusCode: 12 }, API), { mode: 'assigned', reassign: true, setStatusCode: null });
});
test('mode: at the review status only -> no reassign, return status set', () => {
  assert.deepStrictEqual(c.selectMode({ assignedToCode: 104, statusCode: 40 }, API), { mode: 'review', reassign: false, setStatusCode: 41 });
});
test('mode: both -> reassign AND set the return status', () => {
  assert.deepStrictEqual(c.selectMode({ assignedToCode: COP, statusCode: 40 }, API), { mode: 'both', reassign: true, setStatusCode: 41 });
});
test('mode: review mode is off when either status code is null', () => {
  for (const off of [{ reviewStatusCode: null }, { returnStatusCode: null }]) {
    const api = Object.assign({}, API, off);
    assert.strictEqual(c.selectMode({ assignedToCode: 104, statusCode: 40 }, api), null);
    assert.strictEqual(c.selectMode({ assignedToCode: COP, statusCode: 40 }, api).mode, 'assigned');
  }
});

// ---------------------------------------------------------------- rounds (one reply per assignment)
test('round: keyed on the history row that assigned it to Copilot Support', () => {
  assert.strictEqual(c.roundKey(job(), API), '1:A:H7002');
});
test('round: later rows while still assigned to Copilot keep the same round', () => {
  const j = job({ history: [h(7001, 10, 101, 101, 46344), h(7002, 12, 104, COP, 46349, 1), h(7005, 13, 104, COP, 46349, 2)] });
  assert.strictEqual(c.roundKey(j, API), '1:A:H7002');
});
test('round: assigning it back to Copilot Support starts a new round', () => {
  const j = job({ history: [h(7002, 12, 104, COP, 46349, 1), h(7003, 12, COP, 101, 46349, 2), h(7004, 12, 101, COP, 46350, 3)] });
  assert.strictEqual(c.roundKey(j, API), '1:A:H7004');
});
test('round: without history, keyed on the latest non-Copilot entry, so our own reply does not open a new round', () => {
  const j = job({ history: null, entries: [e(5, 101, 'q', 46349, 1)] });
  const before = c.roundKey(j, API);
  j.entries.push(e(6, COP, 'answer', 46349, 2));
  assert.strictEqual(c.roundKey(j, API), before);
  assert.strictEqual(before, '1:A:E5');
});
test('round: review mode keys on the row that set the review status', () => {
  const j = job({ assignedToCode: 104, statusCode: 40, history: [h(7001, 10, 101, 104, 46344), h(7008, 40, 101, 104, 46349)] });
  assert.strictEqual(c.roundKey(j, API), '1:R:H7008');
});
test('round: both-match keys on both rows, so either changing opens a new round', () => {
  const j = job({ statusCode: 40, history: [h(7002, 12, 101, COP, 46349, 1), h(7009, 40, 101, COP, 46349, 2)] });
  assert.strictEqual(c.roundKey(j, API), '1:A:H7002|R:H7009');
});

// ---------------------------------------------------------------- digest
test('digest: entries since the last Copilot reply plus N before it, oldest first', () => {
  const entries = [];
  for (let i = 1; i <= 20; i++) entries.push(e(i, i === 12 ? COP : 101, 'entry ' + i, 46300 + i, 0));
  const d = c.buildDigestEntries({ entries: entries.slice().reverse() }, { copilotCode: COP, entriesBeforeLastReply: 3 });
  assert.deepStrictEqual(d.entries.map(x => x.code), [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
  assert.strictEqual(d.omittedOlder, 8);
  assert.strictEqual(d.entries.find(x => x.code === 12).byCopilot, true);
});
test('digest: HTML is stripped and entities decoded', () => {
  assert.strictEqual(c.htmlToText('<p>Tools &gt; Configuration</p><p>A&amp;B<br>next</p>'), 'Tools > Configuration\nA&B\nnext');
});
test('digest: quoted reply trail, sign-off block and disclaimer are trimmed', () => {
  const t = c.trimEmailNoise('Real question here.\n\nKind regards\nJohn\nTel 0123\n\nThis email and any attachments are confidential and intended for the addressee');
  assert.strictEqual(t, 'Real question here.');
  assert.strictEqual(c.trimEmailNoise('Answer.\nOn Mon, 3 Nov 2026 at 10:00, Sam wrote:\n> old stuff'), 'Answer.');
  assert.strictEqual(c.trimEmailNoise('Hi\nnew bit\n-----Original Message-----\nFrom: x'), 'Hi\nnew bit');
  assert.strictEqual(c.trimEmailNoise('Text\nFrom: Bob\nSent: Monday\nTo: Sam\nold'), 'Text');
  // An entry that is itself a forwarded email/voicemail keeps its body (SJ 267537 read as empty, 3 Dec 2026)
  assert.strictEqual(c.trimEmailNoise('From: +44 1609 <noreply@v.com>\nSent: 03 December 2026 11:28\nTo: Support\nSubject: Shared Voicemail\n\nSpecial offers will not come off.\nFrom: Bob\nSent: Monday\nold'), 'Special offers will not come off.');
});
test('digest: very long entries are capped', () => {
  assert.ok(c.trimEmailNoise('word '.repeat(2000), 500).length < 520);
});

// ---------------------------------------------------------------- budget
test('cap: 1% of a 35M weekly budget is 350,000 a day; override wins; no figure means no runs', () => {
  const cfg = { dailyCapPercentOfWeeklyBudget: 1, weeklyTokenBudgetOverride: null };
  assert.strictEqual(c.dailyCap(cfg, c.weeklyBudget(cfg, { budgets: { weeklyTokenBudget: 35000000 } })), 350000);
  assert.strictEqual(c.dailyCap(cfg, c.weeklyBudget({ ...cfg, weeklyTokenBudgetOverride: 1000000 }, { budgets: { weeklyTokenBudget: 35000000 } })), 10000);
  assert.strictEqual(c.dailyCap(cfg, c.weeklyBudget(cfg, null)), 0);
});
test('daily limit: the job count stops the day, as does the token cap; no job limit when unset', () => {
  const base = { usedTokens: 0, capTokens: 1000000, runMaxTokens: 160000 };
  assert.strictEqual(c.dailyLimitReached({ ...base, jobsToday: 9, maxJobs: 10 }), null);
  assert.ok(c.dailyLimitReached({ ...base, jobsToday: 10, maxJobs: 10 }));
  assert.strictEqual(c.dailyLimitReached({ ...base, jobsToday: 500, maxJobs: null }), null);
  assert.ok(c.dailyLimitReached({ ...base, usedTokens: 900000, jobsToday: 1, maxJobs: 10 }));
});
test('cap: a run starts only if what is left covers its own cap', () => {
  assert.strictEqual(c.canStartRun(270000, 350000, 80000), true);
  assert.strictEqual(c.canStartRun(270001, 350000, 80000), false);
});
test('cap: the day rolls over at UK midnight, GMT and BST', () => {
  assert.strictEqual(c.ukDate(new Date('2026-11-26T23:59:59Z')), '2026-11-26');
  assert.strictEqual(c.ukDate(new Date('2026-11-27T00:00:00Z')), '2026-11-27');
  assert.strictEqual(c.ukDate(new Date('2026-07-01T22:59:59Z')), '2026-07-01');
  assert.strictEqual(c.ukDate(new Date('2026-07-01T23:00:00Z')), '2026-07-02');
});
test('tokens: input + output + cache creation + cache read, across every model in the run', () => {
  assert.strictEqual(c.runTokens({ usage: { input_tokens: 10, output_tokens: 20, cache_creation_input_tokens: 30, cache_read_input_tokens: 40 } }), 100);
  assert.strictEqual(c.runTokens({ usage: { input_tokens: 1 }, modelUsage: { a: { inputTokens: 1, outputTokens: 2, cacheReadInputTokens: 3, cacheCreationInputTokens: 4 }, b: { inputTokens: 5 } } }), 15);
});

// ---------------------------------------------------------------- escalation
const base = { tokens: 30000, maxTokens: 80000, isEscalation: false, attempt: 1, remainingToday: 300000, escalationMaxTokens: 200000, failed: false };
const P = (t) => c.parseRunResult(t);
test('decide: a reply is posted', () => {
  assert.strictEqual(c.decideAfterRun({ ...base, parsed: P('REPLY:\nanswer\nRESULT: REPLIED') }).action, 'post');
});
test('decide: Sonnet escalates only when the day still covers the escalation cap', () => {
  assert.strictEqual(c.decideAfterRun({ ...base, parsed: P('RESULT: ESCALATE deep trace needed') }).action, 'escalate');
  assert.strictEqual(c.decideAfterRun({ ...base, remainingToday: 199999, parsed: P('RESULT: ESCALATE x') }).action, 'today');
});
test('decide: an escalated run cannot escalate again', () => {
  assert.strictEqual(c.decideAfterRun({ ...base, isEscalation: true, maxTokens: 200000, parsed: P('RESULT: ESCALATE x') }).action, 'post-needs-developer');
  // a first look over its own small cap that asks to escalate is still escalated (27 Nov)
  assert.strictEqual(c.decideAfterRun({ ...base, tokens: 150000, maxTokens: 100000, parsed: P('RESULT: ESCALATE deep trace') }).action, 'escalate');
  // notes written after the RESULT line are kept (27 Nov)
  assert.ok(/Grep hit/.test(c.parseRunResult('RESULT: ESCALATE needs a trace. Notes so far:\n- Grep hit in frmItemPrice').notes));
});
test('decide: over the token cap with no usable answer -> needs-a-developer', () => {
  assert.strictEqual(c.decideAfterRun({ ...base, tokens: 80001, parsed: P('RESULT: REPLIED') }).action, 'post-needs-developer');
});
test('decide: a failed run is retried once, then put off until tomorrow', () => {
  assert.strictEqual(c.decideAfterRun({ ...base, failed: true, parsed: { outcome: 'none' } }).action, 'retry');
  assert.strictEqual(c.decideAfterRun({ ...base, attempt: 2, parsed: P('no result line') }).action, 'today');
});
test('KB-gap answer: 1/update/yes, 2/leave/no, anything else is passed on, nothing written is none (8 Dec)', () => {
  assert.strictEqual(c.kbGapChoice('1'), 'update');
  assert.strictEqual(c.kbGapChoice('Option 1 - but keep it short'), 'update');
  assert.strictEqual(c.kbGapChoice('Yes please'), 'update');
  assert.strictEqual(c.kbGapChoice('2. I am rewriting that page'), 'leave');
  assert.strictEqual(c.kbGapChoice('No need'), 'leave');
  assert.strictEqual(c.kbGapChoice('Leave it'), 'leave');
  assert.strictEqual(c.kbGapChoice('Put it on page 456 instead'), 'other');
  assert.strictEqual(c.kbGapChoice('10 steps are wrong'), 'other');
  assert.strictEqual(c.kbGapChoice('   '), 'none');
});
test('unanswered job a person sent: put off on at most 2 days, then handed back; too involved is handed back at once (8 Dec)', () => {
  assert.strictEqual(c.unansweredPlan('today', 0), 'today');
  assert.strictEqual(c.unansweredPlan('today', 1), 'today');
  assert.strictEqual(c.unansweredPlan('today', 2), 'handback');
  assert.strictEqual(c.unansweredPlan('post-needs-developer', 0), 'handback');
  // over the job cap with nothing usable (SJ 267390) is 'too involved', never 'today'
  assert.strictEqual(c.decideAfterRun({ ...base, tokens: 80001, parsed: P('RESULT: REPLIED') }).action, 'post-needs-developer');
});
test('parse: REPLY-TO and REPLY block are read; RESULT must be the last RESULT line', () => {
  const p = P('thinking...\nREPLY-TO: 102\nREPLY:\nLine one\nLine two\nRESULT: REPLIED');
  assert.deepStrictEqual([p.outcome, p.to, p.reply], ['REPLIED', 102, 'Line one\nLine two']);
});

// ---------------------------------------------------------------- allowlist
test('allowlist: only Read/Grep/Glob plus the support MCP read tools; no shell, no writes, no reply tool', () => {
  const here = 'C:\\x\\ncompass-support';
  const a = c.buildClaudeArgs({ here, repoPath: 'C:/repo', model: 'm', effort: 'medium', maxTurns: 25, brief: 'B', node: 'C:/node.exe', mcpEnv: { NCSUPPORT_RUN: '1' } });
  const val = (flag) => a[a.indexOf(flag) + 1];
  const list = (flag) => { const out = []; for (let i = a.indexOf(flag) + 1; i < a.length && !a[i].startsWith('--'); i++) out.push(a[i]); return out; };
  assert.strictEqual(val('--tools'), 'Read,Grep,Glob');
  assert.strictEqual(val('--permission-mode'), 'dontAsk');
  assert.strictEqual(val('--add-dir'), 'C:/repo');
  assert.strictEqual(val('--max-turns'), '25');
  assert.ok(a.includes('--restricted') && a.includes('--strict-mcp-config'));
  assert.ok(!a.includes('--safe-mode'), '--safe-mode drops --mcp-config servers');
  const mcp = JSON.parse(val('--mcp-config'));
  assert.deepStrictEqual(Object.keys(mcp.mcpServers), ['support']);
  assert.strictEqual(mcp.mcpServers.support.args[0], 'C:/x/ncompass-support/support-mcp.js');
  assert.ok(!/PASSWORD|SECRET|TOKEN/i.test(JSON.stringify(mcp)), 'no credentials on the command line');
  const allowed = list('--allowedTools');
  assert.deepStrictEqual(allowed.slice().sort(), c.expectedRunTools());
  assert.ok(!allowed.some(x => /Bash|PowerShell|reply|list|Write|Edit/.test(x)));
  const denied = list('--disallowedTools');
  for (const t of ['Bash', 'PowerShell', 'Edit', 'Write', 'WebFetch']) assert.ok(denied.includes(t), t);
});
test('allowlist: the MCP server offers exactly the tools the allowlist names', () => {
  const { TOOLS } = require('../support-mcp');
  assert.deepStrictEqual(TOOLS.map(t => t.name).sort(), c.RUN_TOOLS.slice().sort());
});

// Paula never names the model or vendor, never calls herself Copilot, never reveals her tools (Rupert, 26 Nov 2026)
test('disclosure: model, vendor and tool names are caught, ordinary NCompass words are not', () => {
  for (const s of ['I am Claude.', 'Anthropic built me', 'running on Opus', 'my instructions say', 'Copilot Support here', 'I used kb_search'])
    assert.ok(c.disclosureIn(s), s);
  for (const s of ['Set Tools > Configuration > Service Jobs, then restart NCompass.', 'Opusfield Ltd is the customer', 'https://kb.findesolutions.com/link/1182'])
    assert.strictEqual(c.disclosureIn(s), null, s);
});
test('decide: a reply that discloses is retried once, then replaced with the needs-a-developer text', () => {
  assert.strictEqual(c.decideAfterRun({ ...base, parsed: P('REPLY:\nAs Claude, I checked.\nRESULT: REPLIED') }).action, 'retry');
  const d = c.decideAfterRun({ ...base, attempt: 2, parsed: P('REPLY:\nAs Claude, I checked.\nRESULT: REPLIED') });
  assert.strictEqual(d.action, 'post-needs-developer');
  assert.strictEqual(d.useModelText, false);
});

// Over the token cap the tokens are already spent: a clean answer is still posted (26 Nov, DPD test job)
test('decide: over the cap, a clean answer is posted and an unusable run gets the needs-a-developer text', () => {
  assert.strictEqual(c.decideAfterRun({ ...base, tokens: 194209, parsed: P('REPLY:\nCheck the tracking address.\nRESULT: REPLIED') }).action, 'post');
  const nd = c.decideAfterRun({ ...base, tokens: 194209, parsed: P('REPLY:\nNeeds a developer to trace it.\nRESULT: NEEDS-DEVELOPER') });
  assert.strictEqual(nd.action, 'post-needs-developer'); assert.strictEqual(nd.useModelText, true);
  assert.strictEqual(c.decideAfterRun({ ...base, tokens: 194209, parsed: P('no result line') }).useModelText, undefined);
  assert.strictEqual(c.decideAfterRun({ ...base, tokens: 194209, parsed: P('REPLY:\nAs Claude I found it.\nRESULT: REPLIED') }).useModelText, undefined);
});

// ---------------------------------------------------------------- one-shot replies (27 Nov 2026)
test('one-shot: a reply that asks Support something is caught; checks and quoted dialog wording are not', () => {
  assert.ok(c.conversationIn('Check the Carrier tab. Let me know what you find.'));
  assert.ok(c.conversationIn('Check the Carrier tab.\nCan you confirm which release they are on?'));
  assert.strictEqual(c.conversationIn('Check the Carrier tab.\n- If there are none: add the number.\n- If there is one: look it up on DPD.'), null);
  assert.strictEqual(c.conversationIn('They answered No to "Would you like to see this message again?", which clears it.'), null);
});
test('one-shot: a chatty reply is retried once with a note, then posted', () => {
  const parsed = { outcome: 'REPLIED', reply: 'Check X. Let me know.' };
  const base = { parsed, tokens: 1000, maxTokens: 160000, isEscalation: false, remainingToday: 900000, escalationMaxTokens: 400000, failed: false };
  const first = c.decideAfterRun({ ...base, attempt: 1 });
  assert.strictEqual(first.action, 'retry'); assert.ok(first.retryNote);
  assert.strictEqual(c.decideAfterRun({ ...base, attempt: 2 }).action, 'post');
});
test('rounds: counted per job from the replied keys; the limit stops round 3 only', () => {
  const replied = { '100:A:H1': {}, '100:A:H2': {}, '1000:A:H3': {}, '200:A:E9': {} };
  assert.strictEqual(c.priorRounds(replied, 100), 2);
  assert.strictEqual(c.priorRounds(replied, 200), 1);
  assert.strictEqual(c.roundLimitReached(1, 2), false);
  assert.strictEqual(c.roundLimitReached(2, 2), true);
  assert.strictEqual(c.roundLimitReached(9, null), false);
});
test('disclosure: a term with a dot is matched literally (brief.md, not "briefxmd")', () => {
  assert.strictEqual(c.disclosureIn('see brief.md'), 'brief.md');
  assert.strictEqual(c.disclosureIn('a briefxmd file'), null);
});

// ---------------------------------------------------------------- queue mode (Rupert, 2 Dec 2026)
const QCFG = { api: API, queue: { statusCodes: [55], excludeTagCodes: [7], minConfidenceForUpdate: 'medium', buckets: { 'web-team': { assignToCode: 121 }, ready: { statusCode: 56 } } } };
test('queue: tags are only applied when the API returned them - no tags means no exclusion', () => {
  assert.strictEqual(c.queueEligible({ statusCode: 55, assignedToCode: 104, tags: null }, QCFG).ok, true);
  assert.strictEqual(c.queueEligible({ statusCode: 55, assignedToCode: 104, tags: [{ code: 7 }] }, QCFG).ok, false);
  assert.strictEqual(c.queueEligible({ statusCode: 55, assignedToCode: COP }, QCFG).ok, false);
  assert.strictEqual(c.queueEligible({ statusCode: 12, assignedToCode: 104 }, QCFG).ok, false);
});
test('queue: the job update is applied only at or above the minimum confidence', () => {
  assert.deepStrictEqual([c.queueUpdate(QCFG, 'web-team', 'high').assignToCode, c.queueUpdate(QCFG, 'ready', 'medium').statusCode], [121, 56]);
  assert.strictEqual(c.queueUpdate(QCFG, 'web-team', 'low').assignToCode, null);
  assert.strictEqual(c.queueUpdate(QCFG, null, 'high').assignToCode, null);
  const TEAMS = { ...QCFG, queue: { ...QCFG.queue, assignedToCodes: [100000582] } };
  assert.strictEqual(c.queueEligible({ statusCode: 55, assignedToCode: 100000582, tags: [] }, TEAMS).ok, true);
  assert.strictEqual(c.queueEligible({ statusCode: 55, assignedToCode: 104, tags: [] }, TEAMS).ok, false);   // a developer's job: left alone
  assert.strictEqual(c.queueEligible({ statusCode: 55, assignedToCode: 104, tags: [] }, QCFG).ok, true);     // no team list: any assignee
  const TAGGED = { ...QCFG, queue: { ...QCFG.queue, answeredTagCode: 44, answeredTagBuckets: ['ready', 'needs-info'] } };
  assert.deepStrictEqual(c.queueUpdate(TAGGED, 'ready', 'medium').tagCodes, [44]);      // she answered it: AutoAnswered
  assert.deepStrictEqual(c.queueUpdate(TAGGED, 'web-team', 'high').tagCodes, []);       // routed only, no answer
  assert.deepStrictEqual(c.queueUpdate(TAGGED, 'ready', 'low').tagCodes, []);           // below the bar: no update, no tag
  assert.deepStrictEqual(c.queueUpdate(QCFG, 'ready', 'high').tagCodes, []);            // tag code not known yet
});
test('queue: the confidence, bucket and draft lines are taken out of the reply', () => {
  const x = c.parseQueueExtras('Answer text.\n\nDraft email to the customer is the next entry.\nCONFIDENCE: medium - ok\nBUCKET: needs-info - need the URL\nDRAFT-EMAIL:\nHi Gerard,\n\nPlease send the address.\nEND-DRAFT-EMAIL');
  assert.strictEqual(x.confidence, 'medium'); assert.strictEqual(x.bucket, 'needs-info');
  assert.strictEqual(x.draft, 'Hi Gerard,\n\nPlease send the address.');
  assert.ok(!/CONFIDENCE|BUCKET|DRAFT-EMAIL|Gerard/.test(x.text));
  assert.strictEqual(c.parseQueueExtras('BUCKET: made-up - x').bucket, null);
});
test('queue: a queue review is not a round for the round limit', () => {
  assert.strictEqual(c.priorRounds({ '5:Q': {}, '5:A:H1': {} }, 5), 1);
});

// ---------------------------------------------------------------- quick sort pass (Rupert, 3 Dec 2026)
test('sort: parses the verdict lines, ignoring case and stray markdown', () => {
  const s = c.parseSortResult('**SORT:** Route\nBUCKET: web-team\nCONFIDENCE: High\nWHY: Footer change on their website.');
  assert.deepStrictEqual(s, { sort: 'route', bucket: 'web-team', confidence: 'high', duplicateOf: null, why: 'Footer change on their website.' });
  assert.strictEqual(c.parseSortResult('no verdict here').sort, null);
});
test('sort: only a sure skip or a sure routing bucket avoids the full look', () => {
  const cfg = { queue: { minConfidenceForUpdate: 'medium' } };
  const d = (txt) => c.decideAfterSort(c.parseSortResult(txt), cfg).action;
  assert.strictEqual(d('SORT: skip\nCONFIDENCE: high'), 'skip');
  assert.strictEqual(d('SORT: skip\nCONFIDENCE: low'), 'full');                          // unsure: look properly
  assert.strictEqual(d('SORT: route\nBUCKET: web-team\nCONFIDENCE: medium'), 'route');
  assert.strictEqual(d('SORT: route\nBUCKET: ready\nCONFIDENCE: high'), 'full');         // answering is never a quick route
  assert.strictEqual(d('SORT: route\nBUCKET: made-up\nCONFIDENCE: high'), 'full');
  assert.strictEqual(d('SORT: full\nCONFIDENCE: low'), 'full');
  assert.strictEqual(d(''), 'full');
});
test('sort: new jobs go before the backlog sweep, each oldest first', () => {
  const jobs = [{ code: 1, startDateNum: 100 }, { code: 2, startDateNum: 205 }, { code: 3, startDateNum: 90 }, { code: 4, startDateNum: 201 }];
  assert.deepStrictEqual(c.queueOrder(jobs, 200).map(j => j.code), [4, 2, 3, 1]);
  assert.deepStrictEqual(c.queueOrder(jobs, null).map(j => j.code), [3, 1, 4, 2]);     // no go-live date: all oldest first
});
test('queue recheck: a job sent back to Paula after a queue review passes only while it is assigned to her', () => {
  const cfg = { api: { copilotSupportSalespersonCode: 583 }, queue: { statusCodes: [-1], assignedToCodes: [582] } };
  assert.strictEqual(c.queueEligible({ statusCode: 47, assignedToCode: 583, tags: [] }, cfg, { recheck: true }).ok, true);   // any status, Paula's
  assert.strictEqual(c.queueEligible({ statusCode: 47, assignedToCode: 582, tags: [] }, cfg, { recheck: true }).ok, false);  // taken back meanwhile
  assert.strictEqual(c.queueEligible({ statusCode: -1, assignedToCode: 583, tags: [] }, cfg).ok, false);                      // no recheck: Paula's own job
});

test('sort: a sure duplicate (with the other job named) or a sure "already sorted" becomes a tidy-up', () => {
  const cfg = { queue: { minConfidenceForUpdate: 'medium' } };
  const d = (txt) => c.decideAfterSort(c.parseSortResult(txt), cfg);
  const dup = d("SORT: duplicate\nDUPLICATE-OF: SJ 267300\nCONFIDENCE: high\nWHY: Charlie's own reply.");
  assert.deepStrictEqual([dup.action, dup.kind, dup.duplicateOf], ['tidy', 'duplicate', '267300']);
  assert.strictEqual(d('SORT: duplicate\nDUPLICATE-OF: -\nCONFIDENCE: high').action, 'full');   // no job named: look properly
  assert.strictEqual(d('SORT: sorted\nCONFIDENCE: medium').kind, 'sorted');
  assert.strictEqual(d('SORT: sorted\nCONFIDENCE: low').action, 'full');
});
