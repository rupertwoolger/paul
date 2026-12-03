// Shared release constants for the runway and BAW scripts, read once from backlog.json (the runner's
// state file) so no script carries its own version list. Load it beside the script when it has been
// copied there (a scratch folder, a fixture), else from the state folder:
//   const RR = require(fs.existsSync(__dirname + '/release-runway-config.js') ? __dirname + '/release-runway-config.js'
//     : require('os').homedir() + '/.claude/ncompass-backlog/release-runway-config.js');
// backlog.json is likewise looked for beside this file first (a test fixture), then in the state folder.
//
// A card whose Coding Version is the placeholder ("Next Release After Tested OK", the exact picklist
// value) is coded against the schema branch and gets its real version only when its Merge task is
// completed, so it ranks WITH the schema-branch release everywhere and is shown as "Next release".
const fs = require('fs');
const path = require('path');
const os = require('os');

const STATE_DIR = path.join(os.homedir(), '.claude', 'ncompass-backlog');
const file = [path.join(__dirname, 'backlog.json'), path.join(STATE_DIR, 'backlog.json')].find(f => fs.existsSync(f));
if (!file) throw new Error('release-runway-config: backlog.json not found beside the script or in ' + STATE_DIR);
const b = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));

const placeholder = 'Next Release After Tested OK';
const schemaBranch = String(b.runSchemaBranch || '');
const sm = /^releases\/(\d\d)(\d\d)$/.exec(schemaBranch);
if (!sm) throw new Error(`release-runway-config: runSchemaBranch "${schemaBranch}" in ${file} is not releases/NNMM`);
const schemaVersion = `${sm[1]}.${sm[2]}`;
const map = b.runReleaseBranches || {};
const versions = Object.keys(map).filter(k => /^\d\d\.\d\d$/.test(k)).sort((x, y) => x.localeCompare(y, undefined, { numeric: true }));
if (!versions.length) throw new Error(`release-runway-config: runReleaseBranches in ${file} has no NN.MM versions`);
const digitsOf = v => v.replace('.', '');
const isPlaceholder = v => String(v == null ? '' : v).trim().toLowerCase() === placeholder.toLowerCase();
// DO NOT START (Rupert, 19 Nov 2026): the live spelling is the Coding Version picklist value "DO NOT START" (a Charge
// accepted card reaches the runway whatever its version); a System.Tags tag of the same words counts too. Such a card
// stays listed, marked held, but takes no capacity and is never in today's numbered work. Takes a cards-by-version
// item ({ tags: [...], fields: {...} }), a saved-query item ({ tags, codingVersion }) or a bare fields object.
const DNS_RE = /^\s*do[\s_-]*not[\s_-]*start\s*$/i;
const isDoNotStart = c => {
  if (!c) return false;
  const f = c.fields || c;
  const tags = [].concat(c.tags || [], String(f['System.Tags'] || '').split(';'));
  return DNS_RE.test(String(f['Custom.CodingVersion'] || c.codingVersion || c.ver || '')) || tags.some(t => DNS_RE.test(String(t)));
};

module.exports = {
  // The work order held in Azure DevOps (card 25144; Rupert, 1 Dec 2026) - the runway's only DevOps write, Backlog
  // Priority on open cards and their tasks (release-runway-order.js). Nothing is written until the seed has set its
  // marker (release-runway-order-state.json seededAt); write: false turns the seed and the nightly maintenance off.
  // exclude: assignees whose tasks are never written - the bot's own tasks are its inbox, which reads who changed them last.
  order: { write: true, exclude: ['Copilot Coding'] },
  file,
  placeholder,
  isPlaceholder,
  isDoNotStart,                                   // DO NOT START: listed, held, no time planned (19 Nov 2026)
  label: v => isPlaceholder(v) ? 'Next release' : String(v == null ? '' : v),   // what a customer or the team sees
  schemaBranch,                                   // releases/1118
  schemaVersion,                                  // 11.18
  schemaDigits: digitsOf(schemaVersion),          // 1118
  versions,                                       // ['11.17', '11.18', ...] ascending
  digits: versions.map(digitsOf),                 // ['1117', '1118', ...]
  branches: versions.map(v => map[v] || 'releases/' + digitsOf(v)),
  branchOf: v => isPlaceholder(v) ? schemaBranch : (map[v] || (/^\d\d\.\d\d$/.test(String(v)) ? 'releases/' + digitsOf(String(v)) : null)),
  supportVersions: versions.slice(0, Math.max(2, versions.filter(v => v.localeCompare(schemaVersion, undefined, { numeric: true }) < 0).length)),   // 21 Oct run: the two oldest, or every release older than the schema branch if that is more (11.16 joined; 11.17 empty)
  range: `${versions[0]}-${versions[versions.length - 1]}`
};
