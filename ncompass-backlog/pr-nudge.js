#!/usr/bin/env node
// pr-nudge.js - the overnight check for PR comments left for Paul with no task (team process, 9 Dec 2026).
//
// Review comments no longer start a fix round on their own: the reviewer finishes commenting, sets their Code Review
// task back to To Do and raises "Coding - Review Comments - <card>" for Copilot Coding. Once a night (backlog-watch.js
// runs this after 01:00, no tokens spent) every comment thread still put to the bot and unanswered gets one reply that
// tags whoever spoke last and asks whether they forgot to raise that task. The reply carries the fixed phrase
// `pr inbox` recognises, so the thread leaves the everyday list but a fix round on that PR still answers it; a person
// replying in the thread brings it back, and it is nudged again the next night.
//
// Skipped (no nudge):
//   - a comment less than 60 minutes old (they may still be writing the review);
//   - a thread on a PR whose card already has an open send-back or an open task assigned to Copilot Coding
//     (the round is already coming).
//
// Usage: node pr-nudge.js [--dry-run]     Writes pr-nudge-last.json and appends to pr-nudge.log.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const H = __dirname;
const LOG = path.join(H, 'pr-nudge.log'), LAST = path.join(H, 'pr-nudge-last.json');
const dry = process.argv.includes('--dry-run');
const log = m => { try { fs.appendFileSync(LOG, `${new Date().toISOString()} ${m}\n`); } catch {} };
const PATHPREFIX = ['C:\\Program Files\\nodejs', path.join(process.env.APPDATA || '', 'npm'), path.join(process.env.LOCALAPPDATA || '', 'Programs\\Git\\cmd')].join(';');

function botPat() {
  if (process.env.DEVOPS_LINK_PAT) return process.env.DEVOPS_LINK_PAT;
  try { return cp.execSync('powershell -NoProfile -Command "[Environment]::GetEnvironmentVariable(\'DEVOPS_LINK_PAT\',\'User\')"', { encoding: 'utf8' }).trim(); } catch { return ''; }
}
const env = { ...process.env, Path: PATHPREFIX + ';' + (process.env.Path || process.env.PATH || ''), DEVOPS_LINK_PAT: botPat() };
function devops(args) {
  const out = cp.execFileSync('cmd.exe', ['/d', '/c', 'devops-link', ...args], { cwd: 'C:\\Work\\nc-agent', env, encoding: 'utf8', timeout: 180000, maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
  return JSON.parse(out);
}

const OPEN = s => !['done', 'removed', 'closed'].includes(String(s || '').toLowerCase());
const roundComing = new Map();
function cardHasRoundComing(cardId) {
  if (!roundComing.has(cardId)) {
    let coming = false;
    try {
      const t = devops(['tasks', String(cardId)]);
      coming = (t.openReviewChanges || []).length > 0 || (t.openFailedTesting || []).length > 0 ||
        (t.tasks || []).some(x => OPEN(x.state) && /copilot coding/i.test(String(x.assignedTo || '')));
    } catch (e) { log(`tasks ${cardId} failed: ${String(e.message || e).slice(0, 200)} - treated as no round coming`); }
    roundComing.set(cardId, coming);
  }
  return roundComing.get(cardId);
}

const result = { at: new Date().toISOString(), dryRun: dry, nudged: [], skipped: [], failed: [] };
try {
  const inbox = devops(['pr', 'inbox']);
  for (const item of inbox.items || []) {
    const key = `${item.pullRequestId}#${item.threadId}`;
    const ageMin = (Date.now() - Date.parse(item.lastCommentDate)) / 60e3;
    const cards = item.workItemIds || [];
    if (ageMin < 60) { result.skipped.push({ key, why: 'less than an hour old' }); continue; }
    const coming = cards.find(cardHasRoundComing);
    if (coming) { result.skipped.push({ key, why: `card ${coming} already has a round coming` }); continue; }
    const who = item.lastCommentBy || {};
    if (!who.id) { result.skipped.push({ key, why: 'no author id to tag' }); continue; }
    const args = ['pr', 'reply', String(item.pullRequestId), '--thread', String(item.threadId), '--awaiting-task', '--mention', who.id,
      '--project', item.project, '--repo', item.repositoryId].concat(dry ? ['--dry-run'] : []);
    try {
      devops(args);
      result.nudged.push({ key, to: who.displayName, cards, url: item.url });
    } catch (e) { result.failed.push({ key, error: String(e.message || e).slice(0, 200) }); }
  }
} catch (e) { result.failed.push({ key: 'pr inbox', error: String(e.message || e).slice(0, 300) }); }

fs.writeFileSync(LAST, JSON.stringify(result, null, 2));
log(`${dry ? 'dry run: ' : ''}nudged ${result.nudged.map(n => `${n.key}->${n.to}`).join(', ') || '-'}; skipped ${result.skipped.length}; failed ${result.failed.length}`);
console.log(JSON.stringify({ nudged: result.nudged.length, skipped: result.skipped.length, failed: result.failed.length }));
