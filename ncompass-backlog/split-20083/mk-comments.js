// One comment per card recording how the answers were read and what changed.
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'answers');
const plan = JSON.parse(fs.readFileSync(path.join(dir, 'plan.json'), 'utf8')).cards;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

for (const c of plan) {
  const changed = c.tokens !== c.was.tokens || c.review !== c.was.review || c.test !== c.was.test;
  let h = '<p><b>Answers received - card unblocked.</b> Recording how they were read, so any misreading is easy to spot and correct before coding starts.</p>';
  h += '<p><b>Read as:</b> ' + esc(c.reading) + '</p>';
  h += '<p><b>Effect on scope:</b> ' + esc(c.scopeChange) + '</p>';
  if (changed) {
    h += '<p><b>Estimates revised:</b> code review ' + c.was.review + ' &rarr; ' + c.review +
         ' mins, test ' + c.was.test + ' &rarr; ' + c.test + ' mins, token load ' +
         c.was.tokens + 'k &rarr; ' + c.tokens + 'k.</p>';
  } else {
    h += '<p><b>Estimates unchanged:</b> code review ' + c.review + ' mins, test ' + c.test +
         ' mins, token load ' + c.tokens + 'k.</p>';
  }
  if (c.blocks) h += '<p><b>Ordering:</b> ' + esc(c.blocks) + '</p>';
  h += '<p>Tag moved to <code>' + esc(c.tag) + '</code>, and the Queries task for this card has been closed. ' +
       'Billing still reads "No charge" from automatic creation - please set it deliberately before this is treated as agreed work.</p>';
  h += '<p><i>One thing that applies to every card in this family: the answer on 20096 confirmed the page is meant to run inside the NCompass desktop shell as well, so each card now has to implement BOTH transports rather than the REST route alone. That is the main reason the estimates moved.</i></p>';

  fs.writeFileSync(path.join(dir, 'comment-' + c.id + '.html'), h);
}
console.log('comments written:', plan.length);
