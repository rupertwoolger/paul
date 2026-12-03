// Paul, the team's helper bot (Rupert, 20 Oct 2026): what he is doing, what is ready for him and what waits on
// someone else, read from DevOps data, written to paul.json for build.js. Read-only: it never writes to a work item.
//
// Inputs, beside this script (copy it into the run's scratch folder as paul.js):
//   paul-inbox.json      `devops-link inbox` (Tasks assigned to Copilot Coding in Ready to Start / In Progress)
//   paul-query.json      the saved query, `devops-link query --id <savedQueryId> --fields ...` (cards tagged cocoder-*)
//   paul-questions.json  open cards tagged cocoder-questions (backlog-run step 7 WIQL)
//   open-tasks.json      the runway gather's open tasks (the Queries task on each question card, and who holds it)
//   dq.json              the Decision Queue, read with ArtifactData: { pageKeys: [...], answers: { key: {actioned: bool} } }
// Missing inputs fall back to the tick's copies in the state folder (tick\inbox.json, query-latest.json,
// questions-latest.json); a missing dq.json means the decision count is not shown.
//
// Naming: the page calls him "Paul". "Cocoder" and "Copilot Coding" stay only where they are DevOps data.
const fs = require('fs'), path = require('path');
const STATE = path.join(require('os').homedir(), '.claude', 'ncompass-backlog');
const read = (f, ...alts) => {
  for (const p of [f, ...alts]) if (p && fs.existsSync(p)) return { data: JSON.parse(fs.readFileSync(p, 'utf8').replace(/^﻿/, '')), from: p, at: fs.statSync(p).mtime.toISOString() };
  return null;
};
const inbox = read('paul-inbox.json', path.join(STATE, 'tick', 'inbox.json'));
const query = read('paul-query.json', path.join(STATE, 'query-latest.json'));
const quest = read('paul-questions.json', path.join(STATE, 'questions-latest.json'));
const tasks = read('open-tasks.json');
const dq = read('dq.json');
if (!inbox || !query) { console.error('paul.js: no inbox or saved-query data - run devops-link inbox / query first'); process.exit(2); }

// 1. working on now and next: In Progress first, then Ready to Start oldest first
const order = { 'In Progress': 0, 'Ready to Start': 1 };
const now = (inbox.data.items || []).filter(x => order[x.state] !== undefined)
  .sort((a, b) => order[a.state] - order[b.state] || String(a.createdDate).localeCompare(String(b.createdDate)))
  .map(x => ({ task: x.taskId, title: x.title, state: x.state, card: x.parent && x.parent.id, cardTitle: x.parent && x.parent.title,
    from: x.createdBy || '', at: x.createdDate || '', handedBack: !!(x.createdBy && x.createdBy !== 'Copilot Coding') }));

// the shared DO NOT START test (release-runway-config.js), beside this script or in the state folder
const isDns = (() => { try { const c = [path.join(__dirname, 'release-runway-config.js'), path.join(STATE, 'release-runway-config.js')].find(p => fs.existsSync(p)); return require(c).isDoNotStart || (() => false); } catch (e) { return () => false; } })();
// 2. the ready queue: cards tagged cocoder-in-progress / cocoder-priority / cocoder-ready-* in the saved query, in that order
const tagRank = t => t.includes('cocoder-in-progress') ? 0 : t.includes('cocoder-priority') ? 1 : 2;
const ready = (query.data.items || []).filter(c => (c.tags || []).some(t => /^cocoder-(ready-|priority|in-progress)/.test(t)))
  .map(c => ({ card: c.id, title: c.title, state: c.state, tags: (c.tags || []).filter(t => /^cocoder-/.test(t)),
    ver: (c.fields || {})['Custom.CodingVersion'] || null, prio: (c.fields || {})['Microsoft.VSTS.Common.Priority'] || null,
    // DO NOT START (19 Nov 2026): build.js lists the card on his lane as held, never in the ordered ready queue
    dns: isDns(c) }))
  .sort((a, b) => tagRank(a.tags) - tagRank(b.tags) || (a.prio || 9) - (b.prio || 9) || a.card - b.card);

// 3. waiting on others: question cards whose Queries task is open with someone, and unanswered Decision Queue cards
const questions = [];
if (quest && tasks) {
  const open = tasks.data.items;
  for (const c of quest.data.items || []) {
    const q = open.filter(t => t.fields['System.Parent'] === c.id && /^(Quer|Query)/i.test(String(t.fields['System.Title'])));
    for (const t of q) {
      const who = t.fields['System.AssignedTo'] ? t.fields['System.AssignedTo'].displayName : '';
      if (!who || who === 'Copilot Coding') continue;
      questions.push({ card: c.id, title: c.title, task: t.id, who });
    }
  }
}
let decisions = null;
if (dq) {
  const keys = [...new Set((dq.data.pageKeys || []).filter(k => /^k[\w-]+$/.test(k)))];
  const ans = dq.data.answers || {};
  const openKeys = keys.filter(k => !ans[k]);                       // no answer yet: waits on Rupert
  const toAction = keys.filter(k => ans[k] && !ans[k].actioned);    // answered, not yet actioned: Paul's own work
  decisions = { total: keys.length, open: openKeys.length, openKeys, toAction: toAction.length, readAt: dq.data.readAt || dq.at };
}

const out = {
  builtAt: new Date().toISOString(),
  sources: { inbox: inbox.from + ' @ ' + inbox.at, query: query.from + ' @ ' + query.at, questions: quest ? quest.from + ' @ ' + quest.at : null, decisions: dq ? dq.from + ' @ ' + dq.at : null },
  now, handedBack: now.filter(x => x.handedBack).length, ready, questions, decisions
};
fs.writeFileSync('paul.json', JSON.stringify(out, null, 2));
console.log(`paul.json: ${now.length} inbox tasks (${out.handedBack} handed back) · ${ready.length} ready cards · ${questions.length} open questions with others` +
  (decisions ? ` · Decision Queue ${decisions.open} open of ${decisions.total} (${decisions.toAction} answered, not yet actioned)` : ' · no Decision Queue read'));
