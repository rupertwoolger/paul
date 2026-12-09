#!/usr/bin/env node
// teams-notify.js - a Teams message to a person when Paul hands work back to them (Neil and Ian asked, 9 Dec 2026).
//
// Sends through ONE Power Automate workflow ("When a Teams webhook request is received" -> "Post card in a chat or
// channel" as Flow bot, in a chat with the recipient). Its URL is the User environment variable TEAMS_NOTIFY_WEBHOOK.
// Only people listed in teams-notify.json get a message; anyone else, or no URL yet, is a quiet no-op (exit 0), so a
// hand-back never fails because of Teams.
//
// Usage:
//   node teams-notify.js --to <email> --title "<one line>" --text "<what to do>" [--url <task or PR link>]
//                        [--link-text "Open task 25493"] [--dry-run]
// Prints one JSON line: {sent|skipped|failed, reason}. Exit 0 always except bad arguments (2).
const fs = require('fs'), path = require('path'), https = require('https'), cp = require('child_process');
const H = __dirname;
const CONFIG = path.join(H, 'teams-notify.json'), LOG = path.join(H, 'teams-notify.log');

const argv = process.argv.slice(2);
const flag = name => { const i = argv.indexOf(`--${name}`); return i >= 0 && i + 1 < argv.length ? argv[i + 1] : undefined; };
const dry = argv.includes('--dry-run');
const log = m => { try { fs.appendFileSync(LOG, `${new Date().toISOString()} ${m}\n`); } catch {} };
const out = o => { console.log(JSON.stringify(o)); log(JSON.stringify(o)); };

const to = (flag('to') || '').trim().toLowerCase(), title = flag('title'), text = flag('text');
if (!to || !title || !text) { console.log(JSON.stringify({ failed: true, reason: 'need --to, --title and --text' })); process.exit(2); }

let config = { people: [] };
try { config = JSON.parse(fs.readFileSync(CONFIG, 'utf8')); } catch {}
const optedIn = (config.people || []).map(p => String(p.email || p).toLowerCase());
if (!optedIn.includes(to)) { out({ skipped: true, to, reason: 'not in teams-notify.json' }); process.exit(0); }

function webhookUrl() {
  if (process.env.TEAMS_NOTIFY_WEBHOOK) return process.env.TEAMS_NOTIFY_WEBHOOK;
  try {
    return cp.execSync('powershell -NoProfile -Command "[Environment]::GetEnvironmentVariable(\'TEAMS_NOTIFY_WEBHOOK\',\'User\')"', { encoding: 'utf8' }).trim();
  } catch { return ''; }
}

const card = {
  type: 'AdaptiveCard', $schema: 'http://adaptivecards.io/schemas/adaptive-card.json', version: '1.4',
  body: [
    { type: 'TextBlock', text: title, weight: 'Bolder', wrap: true },
    { type: 'TextBlock', text, wrap: true }
  ],
  actions: flag('url') ? [{ type: 'Action.OpenUrl', title: flag('link-text') || 'Open in Azure DevOps', url: flag('url') }] : []
};
// The Teams webhook trigger expects the message shape; "recipient" is read by the workflow's Post card action.
const payload = { type: 'message', recipient: to, attachments: [{ contentType: 'application/vnd.microsoft.card.adaptive', content: card }] };

if (dry) { out({ skipped: true, to, reason: 'dry run', payload }); process.exit(0); }
const url = webhookUrl();
if (!url) { out({ skipped: true, to, reason: 'TEAMS_NOTIFY_WEBHOOK is not set yet' }); process.exit(0); }

const body = JSON.stringify(payload);
const req = https.request(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }, timeout: 30000 }, res => {
  let data = '';
  res.on('data', c => { data += c; });
  res.on('end', () => {
    const ok = res.statusCode >= 200 && res.statusCode < 300;
    out(ok ? { sent: true, to, title } : { failed: true, to, title, reason: `HTTP ${res.statusCode} ${data.slice(0, 200)}` });
    process.exit(0);
  });
});
req.on('timeout', () => req.destroy(new Error('timed out after 30 s')));
req.on('error', e => { out({ failed: true, to, title, reason: String(e.message || e).slice(0, 200) }); process.exit(0); });
req.end(body);
