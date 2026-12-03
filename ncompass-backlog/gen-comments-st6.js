const fs = require('fs');
const qHead = `<p><b>Cocoder triage &mdash; needs input (<code>cocoder-questions</code>)</b></p>`;
const odHead = `<p><b>Cocoder triage &mdash; routed to another developer (<code>cocoder-other-dev</code>)</b></p>`;
const foot = `<p>Reply in a comment on this card &mdash; the answers are picked up automatically. Remove the <code>cocoder-questions</code> tag to take the card away from Cocoder entirely.</p>`;

const c = {
  1026: `${odHead}
<p>The title says <i>[Meeting required]</i>, and that is the correct reading. Choosing a branching and release model for the Sync Tool &mdash; how PR builds are produced, how previous versions stay debuggable, how the newest fully tested build is identified &mdash; is a decision about how the team works, not a change to the code. Cocoder should not be picking it.</p>
<p>Worth noting for whoever runs that meeting: the repository already has <code>releases/51.11.NN</code> branches and <code>feature/&lt;id&gt;-&lt;slug&gt;</code> branches in active use, so the decision is partly about writing down and enforcing what already happens rather than designing from scratch.</p>`,

  1059: `${odHead}
<p>This is a Feature acting as a container &mdash; its entire description is a link to a SharePoint document, and it has one child (card 1026, the branch and PR structure card). There is no change described on the Feature itself for anyone to build.</p>
<p>Cocoder triage classifies cards that describe work. An epic whose content lives in a document outside DevOps needs a person to break it into cards first; once those exist they can be triaged normally.</p>`,

  1571: `${odHead}
<p>The card says the tester is &ldquo;almost functioning&rdquo; and &ldquo;needs a bit of time spending with Jordan, and some minor tweakage, to get it fully functioning and useful for real-life scenarios&rdquo;.</p>
<p>That is a description of pair work with a named person, against real-life scenarios only they can judge. There is no defect and no requirement written down that could be implemented independently &mdash; which is what Cocoder would need.</p>
<p>Worth noting: the tester is no longer in limbo. <code>SyncToolTesting</code>, <code>SyncToolTestingApp</code>, <code>SyncToolTests</code> and 19 YAML files under <code>Test definitions</code> are all present on <code>releases/51.11.18</code>. If &ldquo;fully functioning&rdquo; can be written down as specific gaps, those gaps would each make a buildable card.</p>`,

  17981: `${odHead}
<p>This card is already delivered. Coding, Compile, Code Review and Internal Release Notes are all Done, and the Coding Notes record the fix: IW corrected expired parent categories excluding child departments.</p>
<p>What remains is <i>Test</i> (Ready to Start) and <i>Update release notes</i> &mdash; testing and documentation on someone else&rsquo;s completed change.</p>`,

  1609: `${odHead}
<p>This card is already delivered &mdash; Coding, Compile, Code Review and Internal Release Notes are all Done, and only <i>Test</i> remains (Ready to Start).</p>
<p>It is worth saying plainly that this card could never have been given to Cocoder even before it was fixed. Its Repro Steps are &ldquo;Unknown &mdash; message just appeared at some point&rdquo; and its Acceptance Criteria are &ldquo;Message above does not appear, but not sure when or what triggered&rdquo;. A defect with no reproduction and no known trigger cannot be verified as fixed by anyone working from the card alone.</p>`,

  1355: `${qHead}
<p><b>This looks as though it has already been done.</b> The card asks for the sync tool tester to be migrated out of the abandoned V4 branch into <code>dev_inprogress_b</code>, with the project files reorganised.</p>
<p><b>What triage found in the repository</b></p>
<ul>
<li><code>origin/V4</code> and <code>origin/dev_inprogress_b</code> both still exist.</li>
<li>The tester is present on <b>all three</b> of <code>origin/V4</code>, <code>origin/dev_inprogress_b</code> and <code>origin/releases/51.11.18</code> &mdash; 74 files apiece under <code>SyncToolTesting</code>, <code>SyncToolTestingApp</code>, <code>SyncToolTests</code> and <code>Test definitions</code>.</li>
</ul>
<p>Being present on the current release branch is stronger than what the card asked for: the tester is not in limbo, it is in the mainline.</p>
<p><b>Questions</b></p>
<ol>
<li>Can this card be closed as done? If the migration happened under other work, that is what the repository shows.</li>
<li>If not: what specifically is still missing? The card mentions &ldquo;necessary reorganisation of the code files&rdquo; &mdash; if some particular restructuring is still wanted, naming it would make this buildable.</li>
</ol>
<p>Related: card 1571 covers finishing the tester off with Jordan, and has been routed to another developer.</p>${foot}`,

  2335: `${qHead}
<p><b>The card&rsquo;s state and its content disagree.</b> It is in <i>Tested OK</i>, which says the work is finished and verified &mdash; but the description reads as an unbuilt specification, asking for a new config setting (<code>&lt;Category_SyncURLKey&gt;</code>) and describing behaviour still to be designed (&ldquo;what might be required is reading back the existing url key and then replacing it&hellip;&rdquo;). It has no child tasks at all, and has not been touched since August 2024 &mdash; the oldest card in the Sync Tool area.</p>
<p><b>Questions</b></p>
<ol>
<li>Is this card finished, as its state says? If so it should be closed.</li>
<li>If the URL-key work was never built, the state is misleading and the card needs the specification finishing &mdash; in particular whether <code>&lt;Category_SyncURLKey&gt;</code> should be BigCommerce-only or general across platforms, which the card itself raises as an open question.</li>
<li>Is it still wanted at all after two years?</li>
</ol>${foot}`,

  16438: `${qHead}
<p><b>First, a security matter that should be dealt with regardless of what happens to this card.</b> The Description contains a live store URL, a username, a plain-text password, a database server and database name. Anyone with read access to this work item has those credentials. They should be rotated and removed from the card, and the connection details moved somewhere access-controlled. Triage has deliberately not repeated them here.</p>
<p><b>On the card itself</b>, three things stop it being queued:</p>
<ol>
<li><b>Its Coding Version is the literal string <code>DO NOT START</code></b> and it sits in the <i>Queries</i> state. Whatever that instruction was protecting, it has not been lifted.</li>
<li><b>It is the third card covering BigCommerce variant options.</b> Card 1420 (&ldquo;Maximum product Indices for variants&rdquo;) has a decoded shared-option payload attached and has been triaged ready to build; card 16416 (&ldquo;Support Additional BigCommerce Variations&rdquo;) is an empty card on the same ground. All three describe the same underlying limitation &mdash; more variant options than the current single shared-option index supports.</li>
<li>Billing is <i>Charge accepted</i> and the card demands daily time recording, which sits awkwardly with unattended work: Cocoder cannot record billable hours.</li>
</ol>
<p><b>Questions</b></p>
<ol>
<li>Which of 1420, 16416 and this card is the one to build? The other two should be closed as duplicates.</li>
<li>Has the <code>DO NOT START</code> instruction been lifted?</li>
<li>Given the daily time-recording requirement, should this be done by a person rather than by Cocoder even once unblocked?</li>
</ol>
<p>No separate Queries task has been raised &mdash; the card is already in the <i>Queries</i> state.</p>${foot}`
};

for (const [id, html] of Object.entries(c)) {
  const prefix = ['1355', '2335', '16438'].includes(id) ? 'q' : 'od';
  fs.writeFileSync(`comments/${prefix}-${id}.html`, html);
}
console.log('wrote', Object.keys(c).length, 'comments');
