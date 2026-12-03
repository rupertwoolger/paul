const fs = require('fs');
const head = `<p><b>Cocoder triage &mdash; routed to another developer (<code>cocoder-other-dev</code>)</b></p>`;

const body = {
  5254: `<p>Every one of this card's seven child tasks is <b>Done</b>, yet the card itself is still <i>In Progress</i>. There is no outstanding work of any kind here &mdash; the card simply needs closing.</p>`,

  15388: `<p>Six of the seven child tasks are <b>Done</b> and the seventh is Removed, so nothing is open, yet the card is still <i>In Progress</i>. There is no outstanding work &mdash; the card needs closing.</p>`,

  3355: `<p>Eleven of fourteen child tasks are Done. The only thing still open is <i>Update release notes/documentation</i> (Ready to Start), which is documentation on completed work.</p>`,

  1354: `<p>Five of seven child tasks are Done. The only thing still open is <i>Deploy and test changes</i> (Ready to Start) &mdash; a deployment and a test pass against a real environment, not a code change.</p>`,

  6950: `<p>Five of seven child tasks are Done. The only thing still open is <i>Update Procedure Guides</i> (Ready to Start), which is documentation on completed work.</p>`,

  7563: `<p>Eighteen of twenty-one child tasks are Done. What remains is <i>TESTING</i> (Ready to Start) and <i>Documentation</i> (To Do) &mdash; a test pass against the Allens BigCommerce store and the documentation that follows it. Neither is a code change.</p>
<p>Noted for anyone scheduling related work: card 1420 (BigCommerce shared-option indices for variants) covers the same variant code and has been triaged ready to build. It would be worth letting this card's testing settle before starting that one, so the two do not edit the same area at once.</p>`,

  14698: `<p>Four of six child tasks are Done and the coding is among them. The only thing still open is <i>Code Review</i> (Ready to Start) &mdash; review of someone else's completed change, which is a person's job.</p>`,

  14700: `<p>Coding, Compile, Code Review, Test, Internal Release Notes and release notes are all <b>Done</b>, and the Coding Notes record the rule as implemented: visibility for search and catalogue is set from ClassCode and image count during product create and update.</p>
<p><b>One thing worth a second look.</b> There is a <i>Coding 2</i> task in <i>To Do</i>, but nothing anywhere on the card describes what it is for &mdash; the Coding Notes record only the first round, as complete. Either a second round of work was anticipated and never written down, or the task is a leftover that should be removed. As it stands it is the only thing suggesting this card is unfinished, and it says nothing.</p>`,

  1425: `<p>The Coding Notes record the whole implementation as complete &mdash; the <code>AutoCreatedFromLink</code> field added in the 1022 schema update, <code>GetChangeList4</code> with backward compatibility for GetChangeList2 and 3, the <code>CreateLinkedDirties</code> process, Works Both Ways link types handled, and testing done. The final line is &ldquo;Perform show &amp; tell to JL&rdquo;, and the only open task is the one assigned to JL, in Ready to Start.</p>
<p>So this card is waiting on a person's acceptance, not on code. Nothing here can be handed to Cocoder.</p>`,

  1422: `<p><b>First, a security matter.</b> The Description and Repro Steps contain a CSSADMIN URL, a username and a <b>plain-text password</b> for a staging environment, alongside the database server and database name. Anyone with read access to this work item has those credentials. They should be rotated and removed from the card. Triage has deliberately not repeated them here. (Card 16438 has the same problem, so this is worth checking for across the area rather than fixing one card at a time.)</p>
<p><b>On the work itself</b>: the IW task is Done and the only open task is the one assigned to JL, in Ready to Start. The card is waiting on a person's verification of the graded-item rule against that staging site, not on a code change.</p>`
};

for (const [id, html] of Object.entries(body)) {
  fs.writeFileSync(`comments/od-${id}.html`, head + '\n' + html);
}
console.log('wrote', Object.keys(body).length, 'comments');
