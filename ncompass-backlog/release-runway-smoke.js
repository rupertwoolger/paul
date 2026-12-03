// Behavioural smoke test for release-runway.html: runs the page's own <script> against a tiny
// DOM built from the page markup and checks that links and per-row checkboxes are created.
// node --check only proves the script parses; 24 Sep proved a gutted script parses fine.
const fs = require('fs');
const html = fs.readFileSync(process.argv[2] || 'release-runway.html', 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const fail = [];

// 1. static markers — every core piece exactly once
for (const m of ['linkify card and PR numbers', 'one checkbox per queue entry', 'var store = null',
  'function rowOf', 'function paint', 'function recount', 'addEventListener("change"', 'filter: one person',
  'plan notes: one per viewer']) {
  const n = script.split(m).length - 1;
  if (n !== 1) fail.push(`marker "${m}" x${n}`);
}
if (!/var PLAN = "\d{4}-\d{2}-\d{2}";/.test(script)) fail.push('the plan date is not stamped into the script (var PLAN)');
// the masthead names the current schema branch, exactly once, inside the header (Rupert, 19 Oct)
const mast = (html.match(/<header class="mast">[\s\S]*?<\/header>/) || [''])[0];
const schemaLines = html.match(/<p class="mast-schema"[^>]*>Schema branch: <strong>releases\/\d{4}<\/strong>/g) || [];
const schemaShown = (mast.match(/data-schema-branch="(releases\/\d{4})"/) || [])[1] || null;
// "Last updated: Mon 19 Oct, 18:05" from the build time, exactly once, inside the header (Rupert, 19 Oct)
const updatedLines = html.match(/<p class="mast-updated">Last updated: <time datetime="[^"]+">[A-Z][a-z]{2} \d{1,2} [A-Z][a-z]{2,3}, \d{2}:\d{2}<\/time><\/p>/g) || [];
if (updatedLines.length !== 1 || !/class="mast-updated"/.test(mast)) fail.push(`the masthead "Last updated: <weekday date, HH:MM>" line is missing or repeated (x${updatedLines.length}, in header: ${/class="mast-updated"/.test(mast) ? 'yes' : 'no'})`);
// the date line under the title stays short and wraps (David, 26 Oct): who is in or off belongs in the strip, not here
const mastDateText = ((mast.match(/<span class="mast-date">([\s\S]*?)<\/span>/) || [])[1] || '').replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/gi, 'x').trim();
if (mastDateText.length > 60) fail.push(`the masthead date line is ${mastDateText.length} characters (at most 60): "${mastDateText.slice(0, 70)}..."`);
const mastDateCss = (html.match(/\.mast-date\s*\{[^}]*\}/) || [''])[0];
if (/white-space:\s*nowrap/.test(mastDateCss)) fail.push('the .mast-date style uses white-space: nowrap, so a long date line runs off the page');
if (schemaLines.length !== 1 || !schemaShown) fail.push(`the masthead schema-branch line ("Schema branch: releases/NNMM") is missing or repeated (x${schemaLines.length}, in header: ${schemaShown || 'no'})`);

// 1b. today's list first (Rupert, 20 Oct 2026): the name chips come straight after the masthead - before the
// lanes and before every piece of background - and the lead's reference detail sits in one collapsed <details>.
const at = s => html.indexOf(s);
// "Gone fishing" (22 Oct 2026): all four dedicated people off on the plan day - no chips, no running orders, no lanes
const FISH = /<section class="today fishing" id="today" data-variant="gone-fishing"/.test(html);
const firstChip = at('data-filter="'), relAt = at('aria-label="Where each release stands"'), firstLane = at('<section class="lane"');
const headerEnd = at('</header>');
if (firstChip < 0 && !FISH) fail.push('no name chips (data-filter) on the page');
if (relAt < 0) fail.push('the "Where each release stands" section is missing');
if (firstChip >= 0 && relAt >= 0 && firstChip > relAt) fail.push('the name chips come after the release-standing section: today\'s list must come first');
if (firstChip >= 0 && firstLane >= 0 && firstChip > firstLane) fail.push('the name chips come after the first lane');
if (firstChip >= 0 && firstChip < headerEnd) fail.push('the name chips are inside the masthead');
if (!FISH && (!/<h2 class="today-h" id="today-h">What do I need to do today\?<\/h2>/.test(html) || at('id="today-h"') > firstChip)) fail.push('the "What do I need to do today?" heading is missing or not above the chips');
const bgOpen = (html.match(/<details class="background" id="background"([^>]*)>/) || [])[1];
// the background's own </details>, counting nested <details> (the progress table view sits inside it since 22 Oct)
const bgStart = at('<details class="background" id="background"'), bgEnd = (() => {
  if (bgStart < 0) return -1;
  const re = /<details\b|<\/details>/g; re.lastIndex = bgStart; let depth = 0, m;
  while ((m = re.exec(html))) { depth += m[0] === '</details>' ? -1 : 1; if (!depth) return m.index; }
  return -1;
})();
if (bgOpen === undefined) fail.push('the collapsed "Background and decisions" section (details#background) is missing');
else if (/\bopen\b/.test(bgOpen)) fail.push('the background section is open by default; it must be collapsed');
const inBg = (label, s) => { const i = at(s); if (i < 0) fail.push(label + ' is missing'); else if (!(i > bgStart && i < bgEnd)) fail.push(label + ' is not inside the collapsed background section'); };
if (bgStart >= 0) {
  if (bgStart < firstChip || (!FISH && firstLane >= 0 && bgStart < firstLane)) fail.push('the background section is above the chips or the lanes');
  inBg('the release-standing section', 'aria-label="Where each release stands"');
  inBg('the decisions section', '<section id="decisions"');
  inBg('the steering list', '<div class="steer">');
  inBg('the constraint tiles', 'aria-label="Binding constraints"');
  inBg('the notes summary', 'id="notesSum"');
  if (at('id="ledger"') >= 0) inBg('the pull-request ledger', 'id="ledger"');
}
// the decisions count above the fold, jumping into the background
const nDecs = (html.match(/<div class="dec">/g) || []).length;
const jump = html.match(/<a class="jump" href="#decisions">(\d+) decisions? for Rupert/);
if (nDecs && (!jump || +jump[1] !== nDecs)) fail.push(`the "${nDecs} decisions for Rupert" link is missing or miscounted (${jump ? jump[1] : 'none'})`);
if (jump && (at(jump[0]) > (firstLane < 0 ? Infinity : firstLane) || at(jump[0]) < firstChip)) fail.push('the decisions link is not between the chips and the lanes');
// the masthead shows only the thesis lead; the rest is behind "More about today"
const leadText = ((mast.replace(/<details class="thesis-more">[\s\S]*?<\/details>/, '').match(/<p class="thesis">([\s\S]*?)<\/p>/) || [])[1] || '').replace(/<[^>]+>/g, '');
if (!leadText.trim()) fail.push('the masthead thesis lead is empty');
else if (leadText.length > 400) fail.push(`the masthead thesis lead is ${leadText.length} characters; cut it to a sentence or two (the rest goes in "More about today")`);

// 1c. links are real links (David, 20 Oct 2026): every card and pull-request number is an <a href target="_blank"
// rel="noopener"> in the page SOURCE, so a middle-click or Ctrl/Cmd+click opens a background tab natively - no
// numeric span left for the script to convert, no link wrapped in a <label>, and nothing listening for auxclick.
const srcBody = html.slice(html.indexOf('<div class="wrap">'), html.indexOf('<script>'));
const srcSpans = srcBody.match(/<span class=["']id(?: [a-z]+)*["']>\s*\d{3,6}\s*<\/span>/g) || [];
if (srcSpans.length) fail.push(`${srcSpans.length} card/PR numbers are spans in the page source, not <a href> links (e.g. ${srcSpans[0]})`);
const srcLinks = srcBody.match(/<a class="id[^"]*"[^>]*>/g) || [];
const badSrc = srcLinks.filter(a => !/ href="https:\/\/findesolutions\.visualstudio\.com\/[^"]*(_workitems\/edit|pullrequest)\/\d+"/.test(a) || !/ target="_blank"/.test(a) || !/ rel="noopener"/.test(a));
if (!srcLinks.length) fail.push('no card or PR links in the page source');
if (badSrc.length) fail.push(`${badSrc.length} card/PR links lack an href, target="_blank" or rel="noopener" (e.g. ${badSrc[0]})`);
const labelLinks = (srcBody.match(/<label\b[\s\S]*?<\/label>/g) || []).filter(l => /<a\b|class=["']id\b/.test(l));
if (labelLinks.length) fail.push(`${labelLinks.length} links sit inside a <label>, which turns a click on them into a tick`);
for (const [re, what] of [[/addEventListener\(\s*["'](auxclick|mousedown|mouseup|pointerdown)["']/, 'listens for auxclick / mousedown / pointer events'], [/window\.open\s*\(/, 'calls window.open']]) {
  if (re.test(script)) fail.push('the page script ' + what + ': links must open natively');
}
// 1d. actionable-only running orders (Ian, 20 Oct 2026): an item gated on someone else is marked is-waiting, names who
// it waits on (data-wait) and carries no number; every other item is numbered, contiguous from 1 per person; and no
// numbered list holds a row the export flags as gated (NOT YET, BLOCKED, or a To Do merge waiting on its test)
const itemTags = [...srcBody.matchAll(/<li class="item([^"]*)" data-who="([^"]+)"([^>]*)>/g)].map(m => ({ cls: m[1], who: m[2], rest: m[3] }));
const seqBy = {};
for (const t of itemTags) {
  const waiting = /\bis-waiting\b/.test(t.cls), seqM = / data-seq="(\d+)"/.exec(t.rest), waitM = / data-wait="([^"]*)"/.exec(t.rest);
  if (waiting && seqM) fail.push(`a waiting item of ${t.who}'s carries a running-order number (${seqM[1]})`);
  if (waiting && !(waitM && waitM[1].trim())) fail.push(`a waiting item of ${t.who}'s does not name who it waits on`);
  if (!waiting && !seqM) fail.push(`an actionable item of ${t.who}'s has no running-order number`);
  if (!waiting && seqM) (seqBy[t.who] = seqBy[t.who] || []).push(+seqM[1]);
}
for (const [w, l] of Object.entries(seqBy)) { const sorted = l.slice().sort((a, b) => a - b); if (sorted.some((x, i) => x !== i + 1)) fail.push(`${w}'s running order is not contiguous from 1: ${sorted.join(',')}`); }
const gatedRows = [...srcBody.matchAll(/<li class="item(?![^"]*is-waiting)[^"]*" data-who="([^"]+)"[\s\S]*?\n      <\/li>/g)]
  .flatMap(m => (m[0].match(/<ol class="prq">[\s\S]*?<\/ol>/g) || []).flatMap(ol => ol.split('<li>').slice(1)).filter(r => /NOT YET|BLOCKED:|· after (the|[A-Z][a-z]+(, [A-Z][a-z]+)*'s) test/.test(r)).map(r => m[1] + ': ' + r.replace(/<[^>]+>/g, '').slice(0, 60)));
if (gatedRows.length) fail.push(`${gatedRows.length} gated rows are still in a numbered list (they belong under "Waiting on others"): ${gatedRows.slice(0, 3).join(' | ')}`);

// 1e. hero of the day and Paul (Rupert, 20 Oct 2026): at most one hero line, inside the masthead and above the chips;
// it never names Paul, or anyone off on the plan's day (steering.json beside the page) or without a chip; every mascot
// is an inline <svg>, aria-hidden, with no script, event handler or external reference; Paul's chip renders when he
// has a list. The page carries exactly one <script>, its own.
const heroLines = srcBody.match(/<p class="hero-line">/g) || [];
if (heroLines.length > 1) fail.push(`the hero line appears ${heroLines.length} times (at most once)`);
const heroWho = (srcBody.match(/<div class="hero" data-hero="([^"]*)"/) || [])[1] || null;
const heroText = ((srcBody.match(/<p class="hero-line">([\s\S]*?)<\/p>/) || [])[1] || '').replace(/<[^>]+>/g, '');
if (heroLines.length && !heroWho) fail.push('the hero line has no data-hero naming who it is');
if (heroWho) {
  const named = (heroText.match(/^Hero of the day: ([^,—(]+)/) || [])[1];
  if (!named) fail.push('the hero line does not open "Hero of the day: <name>"');
  if (heroWho === 'Paul' || /^Paul\b/.test((named || '').trim())) fail.push('the hero line names Paul: Paul is never the hero');
  if (!new RegExp('data-filter="' + heroWho + '"').test(srcBody)) fail.push(`the hero, ${heroWho}, has no name chip on the page (off today?)`);
  const hi = srcBody.indexOf('<div class="hero"'), mastEnd = srcBody.indexOf('</header>'), chip1 = srcBody.indexOf('data-filter="');
  if (!(hi < mastEnd && hi < chip1)) fail.push('the hero line is not in the masthead above the name chips');
  if (heroText.split(/(?<=[.!?])\s+/).filter(Boolean).length > 2) fail.push('the hero line is more than two sentences');
  // the hero is whoever unblocks the most of other people's work (Rupert, 20 Oct 2026): their count is above 0, the
  // lead over the next person is clear (2 more, or 25% more), the count matches the waiting entries on the page that
  // name them (Paul's and their own excepted), and the line never quotes a multi-day backlog as a queue size
  // the chain count (20 Oct): data-tasks lists the downstream task ids credited to the hero; with open-tasks.json beside
  // the page each must be open, someone else's (never Paul's), on a card where the hero holds an earlier chain step
  const hb = srcBody.match(/<div class="hero" data-hero="[^"]*" data-unblocks="(\d+)" data-next="(\d+)" data-tasks="([\d,]*)"/);
  if (!hb) fail.push('the hero block does not carry its unblock count, the next person\'s and the tasks counted (data-unblocks, data-next, data-tasks)');
  else {
    const u = +hb[1], nx = +hb[2], ids = hb[3].split(',').filter(Boolean).map(Number);
    if (!(u > 0)) fail.push('the hero unblocks nothing (data-unblocks 0)');
    if (!(u >= nx + 2 || u >= 1.25 * nx)) fail.push(`the hero's lead is not clear: ${u} vs ${nx} (needs 2 more or 25% more)`);
    if (ids.length !== u || new Set(ids).size !== ids.length) fail.push(`the hero's count ${u} does not match the ${ids.length} tasks listed (or one is listed twice)`);
    if (!new RegExp('\\b' + u + ' items\\b').test(heroText)) fail.push(`the hero line does not state the ${u} items unblocked`);
    const otFile = require('path').join(require('path').dirname(process.argv[2] || 'release-runway.html'), 'open-tasks.json');
    if (fs.existsSync(otFile)) {
      const OT = JSON.parse(fs.readFileSync(otFile, 'utf8').replace(/^﻿/, '')).items;
      const STAGE = k => /^(Coding|Compile)\b/i.test(k) ? 1 : /^Code Review\b/i.test(k) ? 2 : /^(Test|Preliminary)/i.test(k) ? 3 : /^M[ae]rge (after testing|and (build|compile)|(open )?pull request)/i.test(k) ? 4 : 0;
      const kindOf = t => String(t.fields['System.Title']).split(' - ')[0], whoOf = t => t.fields['System.AssignedTo'] ? t.fields['System.AssignedTo'].displayName : '';
      const bad = ids.filter(id => {
        const t = OT.find(x => x.id === id); if (!t) return true;
        const w = whoOf(t);
        if (!w || w === 'Copilot Coding' || w.split(' ')[0] === heroWho || !STAGE(kindOf(t))) return true;
        return !OT.some(x => x.fields['System.Parent'] === t.fields['System.Parent'] && whoOf(x).split(' ')[0] === heroWho && STAGE(kindOf(x)) && STAGE(kindOf(x)) < STAGE(kindOf(t)));
      });
      if (bad.length) fail.push(`${bad.length} tasks counted for the hero are not open downstream tasks of someone else behind the hero's step: ${bad.slice(0, 5).join(', ')}`);
    }
  }
  if (/\b\d+ (h|hours?)\b/.test(heroText) && !/\btoday\b/.test(heroText)) fail.push('the hero line quotes hours that are not today\'s work');
  const planDate = (script.match(/var PLAN = "(\d{4}-\d{2}-\d{2})";/) || [])[1];
  const steerFile = require('path').join(require('path').dirname(process.argv[2] || 'release-runway.html'), 'steering.json');
  if (planDate && fs.existsSync(steerFile)) {
    const S = JSON.parse(fs.readFileSync(steerFile, 'utf8').replace(/^﻿/, ''));
    const wd = new Date(planDate + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short' });
    const full = Object.keys((S.people && S.people.schedule) || {}).find(k => k.split(' ')[0] === heroWho);
    if (full) {
      const ex = ((S.people && S.people.scheduleExceptions) || []).filter(x => x.who === full && planDate >= x.from && planDate <= (x.to || x.from));
      const v = S.people.schedule[full];
      const isIn = ex.some(x => x.type === 'off') ? false : ex.some(x => x.type === 'extra') ? true : !(v.days && !v.days.includes(wd));
      if (!isIn) fail.push(`the hero line names ${heroWho}, who is off on ${wd} ${planDate}`);
    }
  }
}
const allSvgs = srcBody.match(/<svg\b[\s\S]*?<\/svg>/g) || [];
const svgs = allSvgs.filter(s => !/^<svg class="tl-svg"/.test(s));
// the release timeline (Rupert, 26 Oct 2026): directly under the masthead and above the who's-in strip and the name chips;
// inline SVG only, no script or handler, every card a real link, one bar group per scheduled item, a release flag with a date
const tlSec = (srcBody.match(/<section class="tl" id="timeline"[\s\S]*?<\/section>/) || [''])[0];
if (fs.existsSync(require('path').join(require('path').dirname(process.argv[2] || 'release-runway.html'), 'timeline.json'))) {
  const TLD = JSON.parse(fs.readFileSync(require('path').join(require('path').dirname(process.argv[2] || 'release-runway.html'), 'timeline.json'), 'utf8').replace(/^﻿/, ''));
  if (!tlSec) fail.push('timeline.json is beside the page but the release timeline is missing');
  else if (!TLD.empty && TLD.scenarios && TLD.scenarios.realistic && TLD.scenarios.realistic.last && TLD.scenarios.best && TLD.scenarios.best.last) {
    const iTl = srcBody.indexOf('<section class="tl" id="timeline"'), iHead = srcBody.indexOf('</header>');
    const iStaff = srcBody.search(/class="staff[ -"]/), iChips = srcBody.indexOf('class="chips chips-core"'), iHero = srcBody.indexOf('<div class="hero"');
    if (iTl < iHead || (iStaff > 0 && iTl > iStaff) || (iChips > 0 && iTl > iChips)) fail.push('the release timeline is not directly under the masthead, above the who\'s-in strip and the name chips');
    if (iHero > 0 && iHero > iTl) fail.push('the hero line is below the release timeline');
    for (const sc of ['realistic', 'best']) {
      const svg = (tlSec.match(new RegExp('<svg class="tl-svg" data-scenario="' + sc + '"[\\s\\S]*?</svg>')) || [''])[0];
      if (!svg) { fail.push(`the ${sc} timeline chart is missing`); continue; }
      const want = TLD.scenarios[sc].items.length, got = (svg.match(/ data-tl-item="/g) || []).length;
      if (got !== want) fail.push(`the ${sc} timeline draws ${got} bars for ${want} scheduled items`);
      if (!/ready to release (Mon|Tue|Wed|Thu|Fri) \d{1,2} [A-Z][a-z]{2}<\/text>/.test(svg)) fail.push(`the ${sc} timeline has no release flag with a date`);
      if (/<script|\son[a-z]+=|<use\b|<image\b|<foreignObject/i.test(svg)) fail.push(`the ${sc} timeline carries a script, handler or external object`);
      const tlLinks = svg.match(/<a\b[^>]*>/g) || [];
      const badTl = tlLinks.filter(a => !/ href="https:\/\/findesolutions\.visualstudio\.com\/[^"]*_workitems\/edit\/\d+"/.test(a) || !/ target="_blank"/.test(a) || !/ rel="noopener"/.test(a));
      if (badTl.length) fail.push(`${badTl.length} timeline links lack an href, target="_blank" or rel="noopener" (e.g. ${badTl[0]})`);
      if (/url\((?!#tl-hatch-)/.test(svg) || / href="(?!https:\/\/findesolutions\.visualstudio\.com\/)/.test(svg)) fail.push(`the ${sc} timeline references something outside the page`);
    }
    if (!/<input class="tl-radio" type="radio" name="tl-sc" id="tl-sc-real" checked>/.test(tlSec)) fail.push('the timeline\'s realistic / best-case switch is missing');
  }
}
for (const s of svgs) {
  if (!/^<svg\b[^>]*\baria-hidden="true"/.test(s)) { fail.push('an inline mascot <svg> is not aria-hidden'); break; }
  if (/<script|\son[a-z]+=|<use\b|<image\b|<foreignObject|href=|url\(|<title|<desc/i.test(s)) { fail.push('an inline mascot <svg> carries a script, handler, external reference or text'); break; }
}
if (/<img\b[^>]*\.svg|runway-icons\//i.test(html)) fail.push('a mascot is linked as a file, not inlined');
if (heroLines.length && !/<div class="hero"[^>]*><svg\b/.test(srcBody)) fail.push('the hero line has no inline mascot');
if ((html.match(/<script\b/gi) || []).length !== 1) fail.push(`the page carries ${(html.match(/<script\b/gi) || []).length} <script> elements; only its own one is allowed`);
const paulItems = itemTags.filter(t => t.who === 'Paul').length;
const paulChip = /<button class="chip[^"]*" type="button" data-filter="Paul"[^>]*>[\s\S]*?Paul<\/button>/.test(srcBody);
if (paulItems && !paulChip) fail.push('Paul has a list but no name chip');
if (paulChip && !paulItems) fail.push('Paul has a name chip but no list');
console.log(`hero: ${heroWho ? heroWho + ' — ' + heroText.slice(0, 90) : 'none'} · mascots inline: ${svgs.length} · Paul: ${paulChip ? 'chip + ' + paulItems + ' items' : 'not on this page'}`);

// 1e. who's in (22 Oct 2026): the staffing strip sits between the masthead and the chips, one avatar per dedicated person,
// greyed with a reason when the steering file has them off on the plan's day (steering.json beside the page), each with an
// "Off today" toggle; "Skeleton crew" exactly when two or more of the four (not all) are off; "Gone fishing" exactly when all
// are, with no chips and no work lanes; a five-working-day look-ahead after the plan's day, steering-file absences only.
{
  const PLAN_D = (script.match(/var PLAN = "([^"]*)";/) || [])[1] || '';
  const staffAt = at('<section class="staff" id="staff"'), todayAt = at('id="today"');
  const staff = staffAt < 0 ? '' : html.slice(staffAt, html.indexOf('</section>', staffAt));
  if (staffAt < 0) fail.push('the "Who\'s in" staffing strip (section#staff) is missing');
  else if (staffAt < headerEnd || (todayAt >= 0 && staffAt > todayAt)) fail.push('the staffing strip is not between the masthead and the name chips');
  const avs = [...staff.matchAll(/<li class="av( is-in| is-off)" data-person="([^"]+)" data-date="([^"]+)"(?: data-reason="([a-z]+)")?>([\s\S]*?)<\/li>/g)].map(m => ({ off: m[1] === ' is-off', who: m[2], date: m[3], reason: m[4], body: m[5] }));
  const wd = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short' });
  const stF = require('path').join(require('path').dirname(process.argv[2] || 'release-runway.html'), 'steering.json');
  const ST = fs.existsSync(stF) ? JSON.parse(fs.readFileSync(stF, 'utf8').replace(/^﻿/, '')) : null;
  const ded = ST && ST.people && Array.isArray(ST.people.dedicated) ? ST.people.dedicated : null;
  const steerOff = (full, iso) => {
    const ex = ((ST.people.scheduleExceptions) || []).filter(x => x && x.who === full && iso >= x.from && iso <= (x.to || x.from));
    if (ex.some(x => x.type === 'off')) return true;
    if (ex.some(x => x.type === 'extra')) return false;
    const v = (ST.people.schedule || {})[full];
    return !!(v && v.days && !v.days.includes(wd(iso)));
  };
  if (staffAt >= 0) {
    if (ded && avs.length !== ded.length) fail.push(`the staffing strip shows ${avs.length} avatars, expected one per dedicated person (${ded.length})`);
    if (!avs.length) fail.push('the staffing strip has no avatars');
    for (const a of avs) {
      if (a.date !== PLAN_D) fail.push(`${a.who}'s avatar is for ${a.date}, not the plan's day ${PLAN_D}`);
      if (a.off && !a.reason) fail.push(`${a.who} is greyed out with no reason`);
      if (!/<button type="button" class="av-toggle is-hidden" data-toggle="[^"]+" aria-pressed="false">Off today<\/button>/.test(a.body)) fail.push(`${a.who}'s avatar has no hidden "Off today" toggle`);
      const full = ded && ded.find(f => f.split(' ')[0] === a.who);
      if (full && steerOff(full, PLAN_D) !== a.off && a.reason !== 'page') fail.push(`${a.who} is shown ${a.off ? 'off' : 'in'} on ${PLAN_D}, but the steering file says ${a.off ? 'in' : 'off'}`);
    }
    const offN = avs.filter(a => a.off).length, all = avs.length && offN === avs.length;
    const skel = (staff.match(/data-banner="skeleton"/g) || []).length;
    if (offN >= 2 && !all && skel !== 1) fail.push(`${offN} of ${avs.length} are off but the "Skeleton crew" banner shows ${skel} times`);
    if ((offN < 2 || all) && skel) fail.push(`the "Skeleton crew" banner shows with ${offN} of ${avs.length} off`);
    if (skel && !/covers? reviews and merges|reviews and merges wait/.test(staff)) fail.push('the "Skeleton crew" banner does not say who covers reviews and merges');
    if (!!all !== FISH) fail.push(all ? 'all four are off but the page is not the "Gone fishing" variant' : 'the page is the "Gone fishing" variant with someone in');
    if (FISH && (firstChip >= 0 || (firstLane >= 0 && firstLane < bgStart))) fail.push('the "Gone fishing" page still carries name chips or work lanes');
    if (FISH && !/Next working day: <strong>|Nobody of the four is in/.test(html)) fail.push('the "Gone fishing" page does not name the next working day');
    // the look-ahead: five weekdays after the plan's day, in order, one row per avatar, steering-file absences only
    const days = [...staff.matchAll(/<th scope="col" data-date="(\d{4}-\d{2}-\d{2})">/g)].map(m => m[1]);
    if (days.length !== 5 || days.some((d, i) => d <= (i ? days[i - 1] : PLAN_D) || ['Sat', 'Sun'].includes(wd(d)))) fail.push('the look-ahead is not the next five working days after the plan: ' + days.join(','));
    const cells = [...staff.matchAll(/<td class="la( is-in| is-off)" data-person="([^"]+)" data-date="([^"]+)"(?: data-reason="([a-z]+)")?/g)];
    if (cells.length !== days.length * avs.length) fail.push(`the look-ahead has ${cells.length} cells, expected ${days.length * avs.length}`);
    if (cells.some(m => m[4] === 'page')) fail.push('the look-ahead shows an "off today" toggle; it is for steering-file absences only');
    if (ded) for (const m of cells) { const full = ded.find(f => f.split(' ')[0] === m[2]); if (full && steerOff(full, m[3]) !== (m[1] === ' is-off')) { fail.push(`the look-ahead shows ${m[2]} ${m[1].trim()} on ${m[3]}, against the steering file`); break; } }
    console.log(`who's in: ${avs.map(a => a.who + (a.off ? ' off (' + a.reason + ')' : '')).join(', ')}${skel ? ' · skeleton crew' : ''}${FISH ? ' · gone fishing' : ''} · look-ahead ${days.join(' ')}`);
  }
  if ((script.split('off today: one toggle per avatar').length - 1) !== 1) fail.push('the page script lost its "Off today" toggle code');
}
// 1f. release progress (22 Oct 2026): one stacked bar per release row, "% closed (N of M)" agreeing with its own segments,
// every segment a known stage with a label, a legend naming each testing area, and a table view of the same numbers
{
  const relSec = html.slice(relAt, html.indexOf('</section>', relAt));
  // one chunk per row: from its opening tag to the next row (or the table view)
  const rows = relSec.split('<div class="prog-row').slice(1).map(c => c.split('<details class="prog-table">')[0]).map(c => {
    const m = /^([^"]*)" data-release="([^"]+)" data-total="(\d+)" data-done="(\d+)" data-pct="(\d+)">/.exec(c) || [];
    return [c, m[2] || '?', m[3] || '0', m[4] || '0', m[5] || '0', c, /is-empty/.test(m[1] || '') || !m[0] ? 'empty' : ''];
  });
  const tableRows = ((relSec.match(/<table class="relstat prog-tbl">[\s\S]*?<\/table>/) || [''])[0]).match(/<th scope="row" class="pt-rel">/g) || [];
  const mainRows = ((relSec.match(/<table class="relstat">[\s\S]*?<\/table>/) || [''])[0].match(/<th scope="row">/g) || []).length;
  const KNOWN = ['done', 'docs', 'merge', 'test-desk', 'test-any', 'test-sync', 'test-ncm', 'test-was', 'dev'];
  if (!rows.length) fail.push('no release progress bars in "Where each release stands"');
  if (rows.length !== mainRows) fail.push(`${rows.length} release progress rows, but the release table has ${mainRows}`);
  if (tableRows.length !== rows.length) fail.push(`the progress table view has ${tableRows.length} rows, expected ${rows.length}`);
  let bars = 0;
  for (const m of rows) {
    if (m[6]) continue;
    const [, rel, total, done, pct, body] = m;
    const segs = [...body.matchAll(/<span class="seg seg-([a-z-]+)" role="img" tabindex="0" style="flex-grow:(\d+)" data-seg="([a-z-]+)" data-n="(\d+)" aria-label="([^"]+)"/g)];
    const sum = segs.reduce((s, x) => s + +x[4], 0), d = segs.filter(x => x[3] === 'done').reduce((s, x) => s + +x[4], 0);
    bars++;
    if (!segs.length) { fail.push(`${rel}: ${total} cards but no bar segments`); continue; }
    if (sum !== +total) fail.push(`${rel}: the bar segments add up to ${sum}, not the ${total} cards`);
    if (d !== +done) fail.push(`${rel}: ${done} closed, but the done segment holds ${d}`);
    if (+pct !== Math.round(+done / +total * 100)) fail.push(`${rel}: ${pct}% closed does not match ${done} of ${total}`);
    if (!body.includes(`<span class="prog-pct">${pct}%</span>`) || !body.includes(`closed (${done} of ${total})`)) fail.push(`${rel}: the "% closed (N of M)" headline is missing`);
    if (segs.some(x => !KNOWN.includes(x[1]) || x[1] !== x[3])) fail.push(`${rel}: a bar segment is not a known stage`);
  }
  for (const lbl of ['Done', 'Awaiting merge', 'Testing, by area:', 'Development']) if (!relSec.includes(lbl)) fail.push(`the progress legend does not name "${lbl}"`);
  for (const k of KNOWN) if (!relSec.includes(`sw-${k}"`)) fail.push(`the progress legend has no swatch for ${k}`);
  console.log(`release progress: ${rows.length} rows, ${bars} bars · ${rows.filter(m => !m[6]).map(m => m[1] + ' ' + m[4] + '%').join(', ')}`);
}

// 2. behaviour — a minimal DOM that supports exactly what the script touches
class El {
  constructor(tag, attrs = {}, parent = null) { this.tagName = tag.toUpperCase(); this.attrs = attrs; this.children = []; this.parentNode = parent; this._text = ''; this.listeners = {}; this.dataset = {}; this.style = {};
    for (const [k, v] of Object.entries(attrs)) if (k.startsWith('data-')) this.dataset[k.slice(5).replace(/-(.)/g, (_, c) => c.toUpperCase())] = v;
    this.classList = { _s: new Set((attrs.class || '').split(/\s+/).filter(Boolean)), contains: c => this.classList._s.has(c), add: c => this.classList._s.add(c), remove: c => this.classList._s.delete(c), toggle: (c, on) => { (on === undefined ? !this.classList._s.has(c) : on) ? this.classList._s.add(c) : this.classList._s.delete(c); } };
  }
  get className() { return [...this.classList._s].join(' '); } set className(v) { this.classList._s = new Set(v.split(/\s+/).filter(Boolean)); }
  get id() { return this.attrs.id || ''; } set id(v) { this.attrs.id = v; }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(''); } set textContent(v) { this._text = v; this.children = []; }
  set innerHTML(v) { this._text = ''; this.children = []; }
  get firstChild() { return this.children[0] || null; } get nextSibling() { const p = this.parentNode; if (!p) return null; return p.children[p.children.indexOf(this) + 1] || null; }
  setAttribute(k, v) { this.attrs[k] = v; } getAttribute(k) { return this.attrs[k]; }
  appendChild(c) { if (c.parentNode) c.remove(); c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) { if (c.parentNode) c.remove(); c.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; i < 0 ? this.children.push(c) : this.children.splice(i, 0, c); return c; }
  remove() { const p = this.parentNode; if (p) p.children.splice(p.children.indexOf(this), 1); this.parentNode = null; }
  replaceWith(n) { const p = this.parentNode; const i = p.children.indexOf(this); n.parentNode = p; p.children[i] = n; this.parentNode = null; }
  addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); }
  matches(sel) { return sel.split(',').some(s => matchOne(this, s.trim())); }
  closest(sel) { let e = this; while (e && e.tagName) { if (e.matches(sel)) return e; e = e.parentNode; } return null; }
  querySelectorAll(sel) { const out = []; const walk = e => { for (const c of e.children) { if (c.matches(sel)) out.push(c); walk(c); } }; walk(this); return out; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
function matchOne(e, s) {
  const desc = s.split(/\s+/); if (desc.length > 1) { if (!matchOne(e, desc[desc.length - 1])) return false; let p = e.parentNode; const rest = desc.slice(0, -1).join(' '); while (p && p.tagName) { if (matchOne(p, rest)) return true; p = p.parentNode; } return false; }
  let m; let t = s;
  const attrRe = /\[([\w-]+)(?:=(?:"|')?([^\]"']*)(?:"|')?)?\]/g; while ((m = attrRe.exec(s))) { const v = e.attrs[m[1]] ?? (m[1].startsWith('data-') ? e.dataset[m[1].slice(5)] : undefined); if (v === undefined || (m[2] !== undefined && String(v) !== m[2])) return false; } t = t.replace(attrRe, '');
  const not = t.match(/:not\(([^)]*)\)/); if (not) { if (matchOne(e, not[1])) return false; t = t.replace(not[0], ''); }
  const tag = t.match(/^[a-zA-Z]+/); if (tag && e.tagName !== tag[0].toUpperCase()) return false;
  for (const c of (t.match(/\.[\w-]+/g) || [])) if (!e.classList.contains(c.slice(1))) return false;
  const id = t.match(/#([\w-]+)/); if (id && e.id !== id[1]) return false;
  return true;
}
// parse the body markup into El nodes (tags + text only; enough for this page) - a function, so a check can
// run the page script again on a fresh copy of the page (the remembered-name checks below)
const body = html.slice(html.indexOf('<div class="wrap">'), html.indexOf('<script>'));
const VOID = new Set(['input', 'br', 'img', 'link', 'meta']);
function parseBody(src) {
  const top = new El('body'); let cur = top; let m;
  const tagRe = /<\/?([a-zA-Z0-9]+)((?:\s+[\w-]+(?:="[^"]*"|='[^']*')?)*)\s*\/?>|([^<]+)/g;
  while ((m = tagRe.exec(src))) {
    if (m[3] !== undefined) { if (m[3].trim()) { const t = new El('#text', {}, cur); t._text = m[3]; t.tagName = undefined; cur.children.push(t); } continue; }
    const full = m[0], name = m[1].toLowerCase();
    if (full.startsWith('</')) { while (cur !== top && cur.tagName !== name.toUpperCase()) cur = cur.parentNode; if (cur !== top) cur = cur.parentNode; continue; }
    const attrs = {}; (m[2] || '').replace(/([\w-]+)(?:="([^"]*)"|='([^']*)')?/g, (_, k, a, b) => { attrs[k] = a ?? b ?? ''; });
    const el = new El(name, attrs, cur); cur.children.push(el);
    if (!VOID.has(name) && !full.endsWith('/>')) cur = el;
  }
  return top;
}
const docOf = r => ({ listeners: {}, addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); }, querySelectorAll: s => r.querySelectorAll(s), querySelector: s => r.querySelector(s), getElementById: id => r.querySelectorAll('#' + id)[0] || null, createElement: t => new El(t) });
const root = parseBody(body);
const byId = id => root.querySelectorAll('#' + id)[0] || null;
const document = docOf(root);
let windowOpened = 0;
const window = { claude: undefined, listeners: {}, addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); }, open() { windowOpened++; return null; } };
try { new Function('document', 'window', 'Map', script)(document, window, Map); }
catch (e) { fail.push('script threw: ' + e.message); }

// with no shared store the "Off today" toggles stay hidden (nothing a viewer could not save), and no avatar is marked
if (root.querySelectorAll('button.av-toggle').some(b => !b.classList.contains('is-hidden'))) fail.push('an "Off today" toggle shows with no shared store');
if (root.querySelectorAll('.av.is-marked').length) fail.push('an avatar is marked off today with no shared store');
const qRows = root.querySelectorAll('.prq').reduce((n, ol) => n + ol.children.length, 0);
const subs = root.querySelectorAll('input.sub');
const links = root.querySelectorAll('a.id');
const leftSpans = root.querySelectorAll('span.id').filter(s => /^\d{3,6}$/.test(s.textContent.trim()));
// the page sets a.href as a property, not an attribute
const hrefOf = a => a.href || a.attrs.href || '';
const wiLinks = links.filter(a => /_workitems\/edit\/\d+$/.test(hrefOf(a)));
const prLinks = links.filter(a => /pullrequest\/\d+$/.test(hrefOf(a)));
const badLinks = links.filter(a => !/_workitems\/edit\/\d+$|pullrequest\/\d+$/.test(hrefOf(a)));
if (badLinks.length) fail.push(badLinks.length + ' links with a malformed href');
// a middle-click or a Ctrl/Cmd/Shift-click on any link, and a plain click on a card or PR link, reaches no handler that
// cancels it: every listener on the link, its ancestors, the document and the window is run with that event
{
  const hijacks = [];
  const fire = (a, type, init) => {
    let stopped = false, prevented = false;
    const ev = Object.assign({ type, button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, target: a, currentTarget: a,
      preventDefault() { prevented = true; }, stopPropagation() { stopped = true; }, stopImmediatePropagation() { stopped = true; } }, init);
    const chain = []; for (let e = a; e && e.tagName; e = e.parentNode) chain.push(e);
    chain.push(document, window);
    for (const node of chain) for (const f of ((node.listeners || {})[type] || [])) { try { f.call(node, ev); } catch (e) { hijacks.push(`${type} handler threw: ${e.message}`); } }
    return prevented || stopped;
  };
  const all = root.querySelectorAll('a');
  const kinds = [['auxclick', { button: 1 }], ['click', { button: 1 }], ['click', { ctrlKey: true }], ['click', { metaKey: true }], ['click', { shiftKey: true }], ['mousedown', { button: 1 }]];
  const before = windowOpened;
  for (const a of all) {
    const isId = a.classList.contains('id');
    for (const [t, init] of kinds.concat(isId ? [['click', {}]] : [])) if (fire(a, t, init)) hijacks.push(`${t} ${JSON.stringify(init)} on ${a.className || 'a'} ${a.textContent.trim().slice(0, 20)}`);
  }
  if (windowOpened !== before) hijacks.push('a click called window.open');
  if (hijacks.length) fail.push(`${hijacks.length} link clicks were cancelled or rerouted by the page (middle-click and Ctrl/Cmd+click must open a background tab): ${hijacks.slice(0, 3).join(' | ')}`);
  console.log(`link clicks: ${all.length} links x middle / Ctrl / Cmd / Shift click (and a plain click on card and PR links) - ${hijacks.length ? hijacks.length + ' intercepted' : 'none intercepted'}`);
}
const subIds = subs.map(s => s.id), dupSub = subIds.filter((x, i) => subIds.indexOf(x) !== i);
if (!links.length) fail.push('no links created');
if (leftSpans.length) fail.push(leftSpans.length + ' numeric span.id left unlinked');
if (subs.length !== qRows) fail.push(`per-row checkboxes ${subs.length} != queue rows ${qRows}`);
if (dupSub.length) fail.push('duplicate row checkbox ids: ' + dupSub.slice(0, 5).join(','));
// plan notes: every item gets its own note control and note area, and the summary block exists
const items = root.querySelectorAll('.item'), noteAdds = root.querySelectorAll('.note-add'), noteBoxes = root.querySelectorAll('.notes');
if (noteAdds.length !== items.length || noteBoxes.length !== items.length) fail.push(`note controls ${noteAdds.length} / note areas ${noteBoxes.length} != items ${items.length}`);
if (root.querySelectorAll('#notesSum').length !== 1) fail.push('the notes summary block (#notesSum) is missing');
// 2b. picking a name (Rupert, 20 Oct): the running order appears straight under the chips, numbered from 1;
// "Everyone" puts every item back where it was; the last name picked is remembered per viewer when the browser
// allows it, and the page works the same when storage is missing or throws.
{
  const click = el => { try { (el.listeners.click || []).forEach(f => f({ preventDefault() {} })); } catch (e) { fail.push(`clicking ${el.dataset.filter ? 'the ' + el.dataset.filter + ' chip' : el.className} threw: ${e.message}`); } };
  const order = r => r.querySelectorAll('.item').map(it => it.querySelector('input.tick:not(.sub)').id + '@' + (it.parentNode && it.parentNode.parentNode ? it.parentNode.parentNode.className : ''));
  const panelOf = r => r.querySelectorAll('.runorder')[0];
  const checkPicked = (r, who, label) => {
    const panel = panelOf(r);
    if (!panel || panel.classList.contains('is-hidden')) { fail.push(`${label}: no running order shown for ${who}`); return; }
    const want = r.querySelectorAll('.item').filter(it => it.dataset.who === who && !it.classList.contains('is-waiting')).length;
    const got = panel.querySelectorAll('.items')[0].children.filter(c => c.tagName === 'LI');
    if (got.length !== want || got.some(li => li.dataset.who !== who)) fail.push(`${label}: running order for ${who} holds ${got.length} rows, expected their ${want} actionable items`);
    if (got.some(li => li.classList.contains('is-waiting'))) fail.push(`${label}: a waiting item is numbered in ${who}'s running order`);
    // "Waiting on others (n)": the person's gated items, collapsed, after the numbered list
    const wantW = r.querySelectorAll('.item').filter(it => it.dataset.who === who && it.classList.contains('is-waiting'));
    const wbox = panel.querySelectorAll('details.runorder-wait')[0];
    if (!wbox) fail.push(`${label}: the running order has no "Waiting on others" section`);
    else {
      const gotW = wbox.querySelectorAll('.item');
      if (gotW.length !== wantW.length || gotW.some(li => li.dataset.who !== who)) fail.push(`${label}: "Waiting on others" for ${who} holds ${gotW.length}, expected ${wantW.length}`);
      if (wantW.length && wbox.classList.contains('is-hidden')) fail.push(`${label}: ${who} has ${wantW.length} waiting items but the section is hidden`);
      if (!wantW.length && !wbox.classList.contains('is-hidden')) fail.push(`${label}: an empty "Waiting on others" section shows for ${who}`);
      if (wbox.open) fail.push(`${label}: "Waiting on others" is open by default; it must be collapsed`);
      const sum = wbox.querySelectorAll('summary')[0];
      if (wantW.length && (!sum || sum.textContent !== 'Waiting on others (' + wantW.length + ')')) fail.push(`${label}: the waiting summary reads "${sum && sum.textContent}"`);
      if (gotW.some(li => !(li.dataset.wait || '').trim())) fail.push(`${label}: a waiting entry does not name who it waits on`);
    }
    const seqs = got.map(li => +li.dataset.seq);
    if (seqs.some((s, i) => s !== i + 1)) fail.push(`${label}: ${who}'s running order is not numbered 1..${got.length}: ${seqs.join(',')}`);
    const today = r.querySelectorAll('#today')[0];
    if (!today || today.nextSibling !== panel) fail.push(`${label}: the running order is not straight after the name chips`);
    const prompt = r.querySelectorAll('#todayPrompt')[0];
    if (prompt && !prompt.classList.contains('is-hidden')) fail.push(`${label}: the "tap your name" prompt still shows with a name picked`);
    const chip = r.querySelectorAll('.chip').find(c => c.dataset.filter === who);
    if (!chip || chip.getAttribute('aria-pressed') !== 'true') fail.push(`${label}: ${who}'s chip is not pressed`);
  };
  const panel0 = panelOf(root);
  if (!panel0 || !panel0.classList.contains('is-hidden')) fail.push('with no name picked, the running-order panel is showing');
  const prompt0 = root.querySelectorAll('#todayPrompt')[0];
  if (!FISH && (!prompt0 || prompt0.classList.contains('is-hidden'))) fail.push('with no name picked, the "tap your name" prompt is missing or hidden');
  const people = [...new Set(root.querySelectorAll('.item').map(it => it.dataset.who))];
  const chipFor = w => root.querySelectorAll('.chip').some(c => c.dataset.filter === w);
  // pick someone with waiting items when there is one, so the collapse is exercised
  const who = people.find(w => chipFor(w) && root.querySelectorAll('.item').some(it => it.dataset.who === w && it.classList.contains('is-waiting'))) || people.find(chipFor);
  if (!who && !FISH) fail.push('no chip matches anyone with items');
  else if (who) {
    const before = order(root).join('|');
    click(root.querySelectorAll('.chip').find(c => c.dataset.filter === who));
    checkPicked(root, who, 'click');
    click(root.querySelectorAll('.chip').find(c => c.dataset.filter === 'all'));
    if (order(root).join('|') !== before) fail.push('after picking a name and then "Everyone", the items are not back in their original order');
    if (!panelOf(root).classList.contains('is-hidden')) fail.push('"Everyone" did not hide the running-order panel');
    // the remembered name: a fresh copy of the page, its script run with storage that recalls it
    const stored = {};
    const r2 = parseBody(body);
    try { new Function('document', 'window', 'Map', script)(docOf(r2), { claude: undefined, localStorage: { getItem: k => stored[k] === undefined ? who : stored[k], setItem: (k, v) => { stored[k] = v; } } }, Map); }
    catch (e) { fail.push('script threw with storage present: ' + e.message); }
    checkPicked(r2, who, 'remembered name');
    click(r2.querySelectorAll('.chip').find(c => c.dataset.filter === 'all'));
    if (!Object.values(stored).includes('all')) fail.push('picking "Everyone" was not remembered');
    // storage that throws on every access (blocked site data): the page still renders everyone's lanes
    const r3 = parseBody(body);
    const blocked = { claude: undefined }; Object.defineProperty(blocked, 'localStorage', { get() { throw new Error('blocked'); } });
    try { new Function('document', 'window', 'Map', script)(docOf(r3), blocked, Map); }
    catch (e) { fail.push('script threw when storage is blocked: ' + e.message); }
    if (!panelOf(r3) || !panelOf(r3).classList.contains('is-hidden')) fail.push('with storage blocked, the page did not fall back to everyone\'s lanes');
    if (r3.querySelectorAll('a.id').length !== links.length) fail.push('with storage blocked, the links were not all created');
  }
  // Paul's chip shows his list like anyone's, and "Everyone" puts it back
  const paulBtn = root.querySelectorAll('.chip').find(c => c.dataset.filter === 'Paul');
  if (paulBtn) {
    const before = order(root).join('|');
    click(paulBtn);
    checkPicked(root, 'Paul', 'Paul chip');
    click(root.querySelectorAll('.chip').find(c => c.dataset.filter === 'all'));
    if (order(root).join('|') !== before) fail.push('after picking Paul and then "Everyone", the items are not back in their original order');
  }
  // the decisions link opens the collapsed background before jumping
  const jumpA = root.querySelectorAll('a.jump')[0], bg = root.querySelectorAll('#background')[0];
  if (jumpA && bg) { click(jumpA); if (bg.open !== true) fail.push('the decisions link does not open the collapsed background section'); }
}
// 3. test then merge (5 Oct): with plan-data.json beside the page, every actionable Merge task is
// rendered under its developer, and a card whose only open work is the merge is never listed as
// release-notes-only (drafted / WRITE rows) - its code is not on the release branch.
const dataFile = require('path').join(require('path').dirname(process.argv[2] || 'release-runway.html'), 'plan-data.json');
if (fs.existsSync(dataFile)) {
  const D = JSON.parse(fs.readFileSync(dataFile, 'utf8').replace(/^﻿/, ''));
  if (D.schemaBranch && schemaShown && D.schemaBranch !== schemaShown) fail.push(`the masthead shows schema branch ${schemaShown} but plan-data says ${D.schemaBranch}`);
  // a ready merge gated by the chain (NOT YET) is a waiting entry of its developer's - still under their name
  const rowsOf = who => root.querySelectorAll('.item').filter(it => it.dataset.who === who).flatMap(it => it.classList.contains('is-waiting') ? [it] : it.querySelectorAll('.prq li'));
  const names = li => li.querySelectorAll('a.id, span.id').map(e => e.textContent.trim());
  // a developer with no item at all is not working the plan's day (build.js refuses items for them), so
  // their ready merges cannot be on the page: say so rather than fail
  const onPage = new Set(root.querySelectorAll('.item').map(it => it.dataset.who));
  let mergesChecked = 0;
  for (const [who, list] of Object.entries(D.merges || {})) for (const x of list) {
    if (!onPage.has(who)) { console.log(`test-then-merge: ready Merge task on ${x.card} belongs to ${who}, who has no items on this page (off that day) — not checked`); continue; }
    mergesChecked++;
    if (!rowsOf(who).some(li => names(li).includes(String(x.card)))) fail.push(`ready Merge task on ${x.card} is not rendered under ${who}`);
  }
  const rnRows = root.querySelectorAll('.prq li').filter(li => /\b(drafted|WRITE)\b/.test(li.textContent));
  for (const c of D.mergeOnly || []) {
    if (rnRows.some(li => names(li).includes(String(c)))) fail.push(`card ${c} has only its Merge task open but is listed as release-notes-only`);
    if ((D.rnOnly || []).some(x => x.card === c)) fail.push(`card ${c} has only its Merge task open but plan-data lists it in rnOnly`);
  }
  console.log(`test-then-merge: ${mergesChecked} ready merges checked against their developer's rows · ${(D.mergeOnly || []).length} merge-only cards checked against the release-notes rows`);
} else {
  console.log('test-then-merge: no plan-data.json beside the page, merge checks skipped');
}
console.log(`links ${links.length} (work items ${wiLinks.length}, PRs ${prLinks.length}) · unlinked numbers ${leftSpans.length} · queue rows ${qRows} · row checkboxes ${subs.length} · note controls ${noteAdds.length}/${items.length} items`);
console.log('sample work-item href:', wiLinks[0] ? hrefOf(wiLinks[0]) : '(none)');
console.log(fail.length ? 'SMOKE FAIL:\n  ' + fail.join('\n  ') : 'SMOKE OK');
process.exit(fail.length ? 1 : 0);
