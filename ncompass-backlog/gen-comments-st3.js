const fs = require('fs');
const out = 'comments';

const projects = {
  17316: 'Add filtering levels by Mine / Cost Centre / All',
  17325: 'Derived Parent Timing with Sub-tasks + New Checklists Section',
  17334: 'Task Sort Order And Drag-Drop Reordering',
  17352: 'Project Templates',
  17360: 'Outlook Task Title Update',
  17376: 'Project Enquiry Ownership Grouping in Enquiry'
};
const projectState = {
  17316: 'Coding and Compile are Done; Documentation and Test are Ready to Start.',
  17325: 'Coding and Compile are Done; Documentation and Test are Ready to Start.',
  17334: 'Coding, Compile, Code Review and Test are all Done; only Documentation remains.',
  17352: 'Coding, Compile and Code Review are Done; Test is In Progress and Documentation is Ready to Start.',
  17360: 'Coding, Compile and release notes are Done; Code Review is To Do and Test is Ready to Start.',
  17376: 'Compile, Code Review, Test and Documentation are all Done.'
};
const projectFiles = {
  17316: 'the Project table, <code>Project.CostCentreCode</code> and Admin &gt; Projects',
  17325: 'Task Edit, sub-tasks and task timing',
  17334: 'the Projects module task list and Task Enquiry',
  17352: '<code>frmTask_Edit.vb</code>, <code>Tasks.vb</code> and <code>Projects.vb</code>',
  17360: 'Outlook calendar sync for tasks',
  17376: 'Project Enquiry and the current user’s Salesperson <code>CostCentreCode</code>'
};

for (const [id, sub] of Object.entries(projects)) {
  const html = `<p><b>Cocoder triage &mdash; routed to another developer (<code>cocoder-other-dev</code>)</b></p>
<p>This card is filed under Area <code>NCompass Advanced Retail\\Sync Tool</code>, so it reached the Sync Tool triage queue. Two things take it out of that queue.</p>
<ol>
<li><b>The work is already done.</b> ${projectState[id]} There is no coding left for anyone to pick up, let alone for Cocoder.</li>
<li><b>It is not Sync Tool code.</b> The card describes ${projectFiles[id]}, and its Coding Version is <code>11.16</code> &mdash; NCompass versioning. The Sync Tool repository has no Projects module; its entire user interface is five forms (<code>frmMain</code>, <code>frmUtilities</code>, <code>frmExportUtilities</code>, <code>frmNewSiteSetup</code>, <code>frmTest</code>).</li>
</ol>
<p><b>A question rather than a correction.</b> Six <i>Projects &mdash; &hellip;</i> cards sit on the Sync Tool area in this state, all at Coding Version 11.16 and all already built. That is consistent enough to look deliberate, so triage has <b>not</b> touched the Area field. If the Sync Tool area is being used as a work bucket rather than as a statement about the repository, that is worth knowing &mdash; it means area-based routing cannot be trusted for this project, and triage should stop reading it as evidence. If instead these were mis-filed, a bulk re-file would fix all six at once.</p>
<p>No Queries task has been raised: the card is not blocked on an answer, and putting one in <i>Ready to Start</i> against completed work would be noise.</p>`;
  fs.writeFileSync(`${out}/od-${id}.html`, html);
}

const others = {
  1417: `<p><b>Cocoder triage &mdash; routed to another developer (<code>cocoder-other-dev</code>)</b></p>
<p>The whole of this card&rsquo;s description is &ldquo;Review this feature to confirm it still works&rdquo;. There is no change requested, no repro, and no acceptance criteria &mdash; it is a verification task against a named customer&rsquo;s configuration (J C Campbell), not a coding task.</p>
<p>Verifying that a live customer feature still behaves needs that customer&rsquo;s data and a person to judge the result, which is the standing reason a card goes to another developer rather than to Cocoder.</p>
<p><b>If something is actually wrong with it</b>, a card describing the misbehaviour &mdash; what was expected, what happened instead &mdash; would be classifiable and very likely buildable. Raise that and it can be triaged normally.</p>`,

  16644: `<p><b>Cocoder triage &mdash; routed to another developer (<code>cocoder-other-dev</code>)</b></p>
<p>This card is already delivered. Coding, Compile, Code Review and Test are all Done, and the Coding Notes record the fix: IW/RHW amended the sync tool order download to copy the <code>ShippingSelectedOption</code> object into the <code>ExtensionAttributes</code> object.</p>
<p>The only open task is <i>Update release notes</i>. That is documentation on someone else&rsquo;s completed change, so there is nothing here for Cocoder to build.</p>`,

  16676: `<p><b>Cocoder triage &mdash; routed to another developer (<code>cocoder-other-dev</code>)</b></p>
<p>This card is already delivered. Coding, Compile and Code Review are Done, and the Coding Notes record all three steps as complete: the table migration to NCompassSirius2025 with DF, the matching-process change to drop the EPI3 phase, and the 1115 build of the Server GUI and EPI utilities for DF to deploy.</p>
<p>What remains &mdash; Test, Update Procedure Guides, Update release notes &mdash; is testing and documentation on completed work.</p>
<p>Separately, the change described (EPI3, the matching process, NCompassSirius2025, the Server GUI and EPI utilities) is not Sync Tool code, so even the coding would not have been Cocoder work from this repository. The Area field has been left untouched.</p>`,

  14702: `<p><b>Cocoder triage &mdash; needs input (<code>cocoder-questions</code>)</b></p>
<p>This is real Sync Tool work and the requirement is unusually clearly written &mdash; orders stop completing at download, and Shipped/Complete are instead driven by the same events the Shopify sync already uses, gated on the existing complete-on-download config. Two things stop it being queued.</p>
<ol>
<li><b>The card is in the <i>Queries</i> state with an open <i>Environment Provisioning</i> task</b> (Ready to Start), and the Coding Notes say &ldquo;@ to add environment details before Ian reaches the card&rdquo;. The environment has not been supplied, so nobody can exercise a change to order status handling.</li>
<li><b>The Coding Notes open with &ldquo;IMPORTANT &mdash; SEE 17868&rdquo;</b>, and the backlog survey flagged this card as a possible duplicate. Whether 17868 supersedes this card, is a sub-part of it, or is simply related needs settling before any code is written, or the same order-status change gets built twice.</li>
</ol>
<p><b>Questions</b></p>
<ol>
<li>What is the relationship between this card and 17868 &mdash; does one supersede the other, and which one should be built?</li>
<li>Has the environment named in the Coding Notes been provisioned? If so, please add the details here and move the Environment Provisioning task on.</li>
<li>The requirement says this applies to all orders rather than only finance orders, and is enabled by disabling the config that currently completes orders at download. Is that config the switch for the whole feature &mdash; i.e. existing sites keep today&rsquo;s behaviour until someone turns it off?</li>
</ol>
<p>No separate Queries task has been raised: the Environment Provisioning task already shows this card as blocked.</p>
<p>Reply in a comment on this card &mdash; the answers are picked up automatically. Remove the <code>cocoder-questions</code> tag to take the card away from Cocoder entirely.</p>`
};

for (const [id, html] of Object.entries(others)) {
  fs.writeFileSync(`${out}/${id === '14702' ? 'q' : 'od'}-${id}.html`, html);
}
console.log('wrote', Object.keys(projects).length + Object.keys(others).length, 'comment files');
