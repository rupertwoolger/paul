const fs = require('fs'), path = require('path');
const dir = __dirname;
const s = JSON.parse(fs.readFileSync(path.join(dir, 'split-20104.json'), 'utf8'));
const esc = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ul = a => '<ul>' + a.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
const u = id => 'https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_workitems/edit/' + id;

fs.mkdirSync(path.join(dir, 'desc104'), { recursive: true });

for (const c of s.newCards) {
  let h = '<p><i>Split from <a href="' + u(20104) + '">#20104 - task detail page with full field editing</a>, which is itself part of the split of <a href="' + u(s.parent) + '">#' + s.parent + '</a>. When the question "does <b>all the options within the task</b> really mean everything" was answered <b>yes, all are required</b>, 20104 grew to roughly 1200k of work - too large for one reviewable pull request. It has been cut four ways: 20104 keeps the core detail page and field editing, and the three sub-systems each get their own card. This is one of them.</i></p>';

  h += '<h3>Requirement</h3>' + ul(c.requirement);
  h += '<h3>Scope</h3><p>' + esc(c.scope) + '</p>';
  h += '<h3>What is already known</h3><p>' + esc(c.known) + '</p>';

  h += '<h3>Both transports</h3><p><b>This is an NCompass Anywhere (WebUI) card.</b> The same Angular pages run inside NCompass over WebView2 messages and externally over the NCompass.API REST api, and a change to a data path must land on both or it is silently absent in one host. It was confirmed on <a href="' + u(20096) + '">#20096</a> that this page IS intended to run in the desktop shell, so the WebView2 route is in scope - it is not REST-only. <b>#20096 repairs that transport and should land first.</b></p>';

  h += '<h3>Open questions</h3><p>These do not block a start, but should be settled before the behaviour is finalised.</p>' + ul(c.questions);
  h += '<h3>Risk</h3><p>' + esc(c.risk) + '</p>';
  h += '<h3>Depends on</h3><p>' + esc(c.dependsOn) + '</p>';
  h += '<h3>Estimates</h3><p>Code review ' + c.review + ' mins, test ' + c.test + ' mins, token load ' + c.tokens + 'k. Suggested tier: ' + esc(c.tier) + '.</p>';
  h += '<p><i>Raised automatically when splitting 20104. Billing defaults to "No charge" on creation - nobody chose that, so please set it deliberately before treating this as agreed work.</i></p>';

  fs.writeFileSync(path.join(dir, 'desc104', c.key + '.html'), h);
  console.log(c.key, h.length, 'chars -', c.title);
}
