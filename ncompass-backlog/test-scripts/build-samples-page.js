// Builds the "Test Script Samples" review page from samples/*.md.
// The parse() function is a first cut of the Test Script grammar the runner will read.
const fs = require('fs');
const path = require('path');

const dir = __dirname;
const order = ['23257', '22996', '21811', '22271'];
const blurbs = {
  '23257': 'The card already had numbered steps with "You should see". Step 6 checked two things, so it became T6 and T7, and each test now says what evidence it needs.',
  '22996': 'Already well laid out as four tests. The regression bullets became four short tests, and the SQL checks now ask for the result to be pasted.',
  '21811': 'Prose only on the card. It is now 18 tests in five groups. The card\'s "Changed since the last test round" paragraph became a re-run list, and each affected test carries a "Changed in round 2" tag.',
  '22271': 'A long card with SQL, nine test products and a "make the sweep run now" routine repeated in several steps. The routine is now a named procedure the steps refer to, and the products are a Test data list.',
};

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = s => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/(^|[\s(])_([^_]+)_(?=[\s.,;:)]|$)/g, '$1<em>$2</em>');

// Script -> { title, build, sections: [{kind, title, ...}] }
function parse(md) {
  const lines = md.replace(/\r/g, '').split('\n');
  const doc = { title: '', build: '', sections: [] };
  let section = null, test = null, step = null, list = null, code = null, codeIndent = 0;
  const target = () => test || section;
  const push = block => { const t = target(); if (t) (t.blocks = t.blocks || []).push(block); };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    if (code) {
      if (raw.trim().startsWith('```')) { code = null; continue; }
      code.text.push(raw.slice(Math.min(codeIndent, raw.length - raw.trimStart().length)));
      continue;
    }
    const fence = raw.match(/^(\s*)```(\w*)/);
    if (fence) {
      codeIndent = fence[1].length;
      code = { type: 'code', lang: fence[2], text: [] };
      if (codeIndent > 0 && step) (step.blocks = step.blocks || []).push(code);
      else if (codeIndent > 0 && list && list.items.length) (list.items[list.items.length - 1].blocks ||= []).push(code);
      else { push(code); step = null; }
      continue;
    }
    let m;
    if ((m = raw.match(/^# (.+)/))) { doc.title = m[1]; continue; }
    if ((m = raw.match(/^Build: (.+)/)) && !section) { doc.build = m[1]; continue; }
    if ((m = raw.match(/^## (.+)/))) {
      const title = m[1];
      const kind = /^Group /.test(title) ? 'group' : /^Changed since/.test(title) ? 'changed'
        : /^Before you start/.test(title) ? 'before' : /^Procedures/.test(title) ? 'procedures'
        : /^Notes for the tester/.test(title) ? 'notes' : 'info';
      section = { kind, title, blocks: [], tests: [] };
      doc.sections.push(section); test = null; step = null; list = null; continue;
    }
    if ((m = raw.match(/^### (T\d+) (.+)/))) {
      test = { id: m[1], title: m[2], tags: [], blocks: [] };
      section.tests.push(test); step = null; list = null; continue;
    }
    if ((m = raw.match(/^### (.+)/))) {
      test = { id: '', title: m[1], tags: [], blocks: [] };
      section.tests.push(test); step = null; list = null; continue;
    }
    if (test && (m = raw.match(/^Evidence: (.+)/))) {
      test.tags = m[1].split(' · ');
      continue;
    }
    if ((m = raw.match(/^Before: (.+)/))) { push({ type: 'before', text: m[1] }); continue; }
    if ((m = raw.match(/^Re-run: (.+)/))) { push({ type: 'rerun', text: m[1] }); continue; }
    if ((m = raw.match(/^(\d+)\. (.+)/))) {
      if (!list || list.type !== 'steps') { list = { type: 'steps', items: [] }; push(list); }
      step = { n: m[1], text: m[2], see: [], blocks: [] };
      list.items.push(step); continue;
    }
    if (step && (m = raw.match(/^\s+You should see: (.+)/))) { step.see.push(m[1]); continue; }
    if (step && (m = raw.match(/^\s{3,}(\S.*)/))) { step.extra = (step.extra ? step.extra + ' ' : '') + m[1]; continue; }
    if ((m = raw.match(/^- \[ \] (.+)/))) {
      if (!list || list.type !== 'check') { list = { type: 'check', items: [] }; push(list); }
      list.items.push({ text: m[1] }); step = null; continue;
    }
    if ((m = raw.match(/^- (.+)/))) {
      if (!list || list.type !== 'bullets') { list = { type: 'bullets', items: [] }; push(list); }
      list.items.push({ text: m[1] }); step = null; continue;
    }
    if (list && list.items.length && (m = raw.match(/^\s+(\S.*)/)) && !step) {
      list.items[list.items.length - 1].text += ' ' + m[1]; continue;
    }
    if (raw.trim() === '') { list = list && list.type === 'steps' ? list : null; continue; }
    push({ type: 'para', text: raw.trim() }); list = null; step = null;
  }
  return doc;
}

const codeHtml = b => `<pre class="code"><code>${esc(b.text.join('\n'))}</code></pre>`;

function blockHtml(b) {
  switch (b.type) {
    case 'para': return `<p>${inline(b.text)}</p>`;
    case 'before': return `<p class="before"><span class="label">Before</span>${inline(b.text)}</p>`;
    case 'rerun': return `<p class="rerun"><span class="label">Re-run</span>${inline(b.text)}</p>`;
    case 'code': return codeHtml(b);
    case 'check': return `<ul class="check">${b.items.map(it => `<li><span class="box" aria-hidden="true"></span><span>${inline(it.text)}${(it.blocks || []).map(blockHtml).join('')}</span></li>`).join('')}</ul>`;
    case 'bullets': return `<ul class="bullets">${b.items.map(it => `<li>${inline(it.text)}</li>`).join('')}</ul>`;
    case 'steps': return `<ol class="steps">${b.items.map(s => `<li><span class="n">${s.n}</span><div class="step-body"><p>${inline(s.text)}${s.extra ? ' ' + inline(s.extra) : ''}</p>${s.blocks.map(blockHtml).join('')}${s.see.map(t => `<p class="see"><span class="label">You should see</span>${inline(t)}</p>`).join('')}</div></li>`).join('')}</ol>`;
  }
  return '';
}

function tagHtml(tag) {
  const ev = tag.match(/^(screenshot|file|sql|none)$/);
  if (ev) return `<span class="chip ev-${ev[1]}">${ev[1] === 'none' ? 'no evidence' : ev[1]}</span>`;
  if (/^About/.test(tag)) return `<span class="chip time">${esc(tag.replace('About ', ''))}</span>`;
  if (/round/i.test(tag)) return `<span class="chip changed">${esc(tag)}</span>`;
  return `<span class="chip">${esc(tag)}</span>`;
}

function scriptHtml(id, doc) {
  const tests = doc.sections.flatMap(s => s.tests.filter(t => t.id));
  const groups = doc.sections.filter(s => s.kind === 'group');
  const shots = tests.filter(t => t.tags.includes('screenshot')).length;
  const changed = tests.filter(t => t.tags.some(x => /round/i.test(x))).length;
  const stats = [`${tests.length} tests`, `${groups.length} groups`, `${shots} need a screenshot`];
  if (changed) stats.push(`${changed} changed this round`);

  const sections = doc.sections.map(s => {
    const testsHtml = s.tests.map(t => `
      <article class="test${t.id ? '' : ' proc'}">
        <header><h4>${t.id ? `<span class="tid">${t.id}</span>` : ''}${inline(t.title)}</h4><div class="chips">${t.tags.map(tagHtml).join('')}</div></header>
        ${t.blocks.map(blockHtml).join('')}
      </article>`).join('');
    return `<section class="sec sec-${s.kind}"><h3>${inline(s.title)}</h3>${s.blocks.map(blockHtml).join('')}${testsHtml}</section>`;
  }).join('');

  return `<div class="script-head"><h2>${inline(doc.title.replace(/^Test script - /, ''))}</h2>
    <p class="build">${inline(doc.build)}</p>
    <p class="stats">${stats.map(esc).join(' · ')}</p>
    <p class="blurb">${esc(blurbs[id])}</p></div>${sections}`;
}

const docs = order.map(id => ({ id, md: fs.readFileSync(path.join(dir, 'samples', id + '.md'), 'utf8') }))
  .map(d => ({ ...d, doc: parse(d.md) }));

const tabs = docs.map((d, i) => `<button type="button" role="tab" id="tab-${d.id}" aria-controls="panel-${d.id}" aria-selected="${i === 0}" data-id="${d.id}"><span class="tab-id">${d.id}</span><span class="tab-title">${esc(d.doc.title.replace(/^Test script - \d+ /, ''))}</span></button>`).join('');
const panels = docs.map((d, i) => `<div class="panel" role="tabpanel" id="panel-${d.id}" aria-labelledby="tab-${d.id}"${i === 0 ? '' : ' hidden'}>
  <div class="view-switch"><button type="button" class="vs on" data-view="read">As the tester reads it</button><button type="button" class="vs" data-view="raw">As stored in the field</button></div>
  <div class="view view-read">${scriptHtml(d.id, d.doc)}</div>
  <div class="view view-raw" hidden><pre class="code raw"><code>${esc(d.md)}</code></pre></div>
</div>`).join('');

const template = fs.readFileSync(path.join(dir, 'samples-page.template.html'), 'utf8');
const out = template.replace('<!--TABS-->', tabs).replace('<!--PANELS-->', panels);
fs.writeFileSync(path.join(dir, 'test-script-samples.html'), out);
console.log('wrote test-script-samples.html', out.length, 'bytes;', docs.map(d => `${d.id}: ${d.doc.sections.flatMap(s => s.tests.filter(t => t.id)).length} tests`).join(', '));
