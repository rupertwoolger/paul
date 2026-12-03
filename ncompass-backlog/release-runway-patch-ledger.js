// Adds the PR ledger (id, counter, rebase list, body wrapper) to the P5 lane of a freshly built page.
// Run once per build, on build.js output only - it is not idempotent and refuses a page that has it.
const fs = require('fs');
let h = fs.readFileSync('release-runway.html', 'utf8');
if (h.includes('id="ledger"')) { console.error('ledger already present - rebuild first'); process.exit(2); }
const D = JSON.parse(fs.readFileSync('plan-data.json', 'utf8'));
const n = D.prCount;
const confs = D.prs.filter(p => p.merge === 'conflicts');
// real links in the page source, like every other card and PR number (David, 20 Oct: middle-click opens a background tab)
const PRURL = 'https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_git/NCompass%20Advanced%20Retail/pullrequest/';
const conf = confs.map(p => `<a class="id pr" href="${PRURL}${p.id}" target="_blank" rel="noopener" title="Pull request ${p.id} in Azure DevOps">${p.id}</a>`).join(' ');

// the pull-request lane is found by its title, whatever rank it carries (P5 until 4 Oct, P4 from 5 Oct)
const ti = h.indexOf('<h2 class="lane-title">Cutting the pull-request list');
if (ti < 0) { console.error('no pull-request lane ("Cutting the pull-request list")'); process.exit(2); }
const rs = h.lastIndexOf('<span class="lane-rank"', ti);
const rank = h.slice(rs, h.indexOf('</span>', rs) + '</span>'.length);
const i = h.indexOf(rank);
const secStart = h.lastIndexOf('<section class="lane"', i);
h = h.slice(0, secStart) + '<section class="lane" id="ledger"' + h.slice(secStart + '<section class="lane"'.length);

const tail = '</p>\n      </div>\n    </div>';
const headEnd = h.indexOf(tail, h.indexOf(rank)) + tail.length;
const top = `
    <div class="ledger-top" style="margin-top:16px;">
      <span class="ledger-count"><span id="prFrom">${n}</span> <span class="to">→ <span id="prTo">${n}</span></span></span>
      <span class="ledger-note">tick a PR to see the list shrink · <span id="prSaved">0</span> removed so far</span>
    </div>
    <div class="conflicts" data-kind="pr">
      <b>${confs.length} PRs cannot merge until rebased:</b> ${conf}
    </div>`;
h = h.slice(0, headEnd) + top + h.slice(headEnd);
h = h.replace(/(<section class="lane" id="ledger">[\s\S]*?<\/div>\n    <\/div>\n)(\s*<div class="ledger-top"[\s\S]*?<\/div>\n)(\s*<ul class="items">[\s\S]*?<\/ul>)/,
  (m, a, b, c) => a + b + '    <div class="ledger-body">' + c + '\n    </div>');
fs.writeFileSync('release-runway.html', h, 'utf8');
console.log('ledger: id=' + h.includes('id="ledger"') + ' body=' + h.includes('<div class="ledger-body">') + ' count=' + n + ' rebase=' + confs.length);
