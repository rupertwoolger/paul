const fs = require('fs');
const head = `<p><b>Cocoder triage &mdash; routed to another developer (<code>cocoder-other-dev</code>)</b></p>`;

const body = {
  15446: `<p>Four of six child tasks are Done, including the coding. What remains is <i>Test</i> (Ready to Start) and <i>Update release notes</i> &mdash; a test pass and documentation on completed work.</p>`,

  15797: `<p>Seven of eight child tasks are Done and the card is in <i>Procedure Guides Only</i>, which says exactly what is left: the documentation. Billing is already <i>Charge billed</i>, so the work itself is finished and invoiced.</p>`,

  17797: `<p>Coding, Code Review and Internal Release Notes are all Done. The Coding Notes record the diagnosis and the fix &mdash; the incorrect API was being used, and the WOO system was creating a <code>&quot; &quot;</code> (space) value for the discontinued-status attribute.</p>
<p><b>What remains is not Cocoder work.</b> The open <i>Web - Check Discontinued Status</i> task asks the Web team to confirm that an expired or discontinued product reaches a reinstated state via the sync tool, and the Coding Notes say that if it does not, a new card or a new item on this card should be raised. That is a verification against a live site by another team, and it may generate fresh scope.</p>
<p>Two housekeeping notes while the card is open: <i>Compile code</i> is still To Do even though Code Review is Done, which is out of order; and the Coding Version reads <code>51.11.16.</code> with a trailing dot.</p>`,

  18359: `<p>Seven of ten child tasks are Done, including the coding. What remains is <i>Documentation</i> and <i>Test</i>, both Ready to Start.</p>`,

  18952: `<p>The coding is Done and <i>Test</i> is already In Progress, with <i>Documentation</i> Ready to Start behind it. The card is mid-test, not waiting for code.</p>`,

  18998: `<p>Coding and Internal Release Notes are Done; Compile code is Removed. What remains is <i>Test</i>, <i>Code Review</i>, <i>Documentation</i> and <i>Update release notes</i>.</p>
<p>Worth noting for whoever picks up the review: the card's whole description is &ldquo;SN needs some endpoints to test a theory about adodb blocking concurrent processes in IIS&rdquo;. It is exploratory work with a named person's theory behind it, so the review and test want that person involved rather than being judged against a written specification &mdash; there is not one.</p>`,

  18999: `<p>Five of seven child tasks are Done, including the coding. Only <i>Documentation</i> remains (Ready to Start).</p>`,

  19065: `<p>Seven of eight child tasks are Done, including the coding. Only <i>Testing</i> remains (Ready to Start).</p>`,

  19878: `<p>The coding is Done &mdash; the change is in the repository as commit <code>651b0c7</code>, &ldquo;#19878 &mdash; Preserve BigCommerce pre-order purchasability on zero-stock updates&rdquo;. What remains is <i>Documentation</i> (Ready to Start) and <i>Testing</i> (To Do).</p>
<p><b>Data issue worth correcting:</b> the Coding Version field on this card contains <code>feature/7563_Testing_4_AIReview-add-logging</code> &mdash; a branch name, not a version. Anything that resolves a base branch from that field will get it wrong here.</p>`,

  20321: `<p>The coding is Done &mdash; the change is in the repository as commit <code>8dfdcad</code>, &ldquo;#20321 &mdash; complete API call logging coverage for the BigCommerce sync&rdquo; on branch <code>feature/20321-bigcommerce-add-logging</code>. The only open task is <i>Code Review</i> (Ready to Start).</p>
<p>This card is being actively worked right now, so it is out of scope for the unattended queue regardless of its state.</p>
<p>Related: card 20289 asks for the equivalent logging gap on the <b>Magento</b> order download (<code>salesOrderList</code> allocates a correlation id but never calls <code>LogWebsiteCall</code>). It was raised out of this same review and has been triaged ready to build.</p>`
};

for (const [id, html] of Object.entries(body)) fs.writeFileSync(`comments/od-${id}.html`, head + '\n' + html);
console.log('wrote', Object.keys(body).length, 'comments');
