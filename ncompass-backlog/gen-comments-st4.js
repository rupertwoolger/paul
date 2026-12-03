const fs = require('fs');
const foot = `<p>Reply in a comment on this card &mdash; the answers are picked up automatically. Remove the <code>cocoder-questions</code> tag to take the card away from Cocoder entirely.</p>`;
const head = `<p><b>Cocoder triage &mdash; needs input (<code>cocoder-questions</code>)</b></p>`;

const c = {
  10008: `${head}
<p><b>This card has no description at all.</b> The title &mdash; &ldquo;Hidden Sync Attribute Optomisations&rdquo; &mdash; is the entire content: Description, Acceptance Criteria, Repro Steps and Coding Notes are all empty, and there are no attachments and no child tasks.</p>
<p>Nothing can be built or estimated from a title. Triage has tagged it rather than guessing at what it means.</p>
<p><b>Questions</b></p>
<ol>
<li>What is the optimisation? &ldquo;Hidden Sync Attribute&rdquo; could mean the sync of an attribute that is hidden on the website, or the hiding of an attribute from the sync, or the internal attribute cache &mdash; these want quite different changes.</li>
<li>What is slow or wrong today, and what should happen instead?</li>
<li>Which platform(s) does it apply to &mdash; Magento, WooCommerce, Shopify, BigCommerce, or all of them?</li>
</ol>
<p>If nobody remembers why this was raised, closing it is a perfectly good answer.</p>${foot}`,

  10020: `${head}
<p><b>This card has no description</b> &mdash; the title &ldquo;Allens Error in 51.11.05.08&rdquo; is its entire content. But the repository suggests it may already be finished.</p>
<p><b>What triage found.</b> There is a branch <code>origin/feature/10020-51.11.05.08-AllensFix</code> carrying three commits that are not on <code>releases/51.11.05</code>:</p>
<ul>
<li><code>25efe4b</code> &mdash; &ldquo;100020 fix&rdquo;</li>
<li><code>a88a35e</code> &mdash; &ldquo;frmmain change for build 51.11.05.08A for allens&rdquo;</li>
<li><code>d12cab1</code> &mdash; &ldquo;Build 51.11.05.08B - Special for Allens&rdquo;</li>
</ul>
<p>That reads like the error was diagnosed and shipped to Allens as a special build, and the card was simply never closed.</p>
<p><b>Questions</b></p>
<ol>
<li>Did commit <code>25efe4b</code> fix this? If so the card can be closed &mdash; noting that the fix lives on a feature branch built specially for Allens and may never have been merged forward, which is worth checking separately.</li>
<li>If it is still open: what was the error? Nothing on the card records it.</li>
</ol>${foot}`,

  11211: `${head}
<p>Triage agrees with the assessment already written in this card&rsquo;s Coding Notes: <i>&ldquo;There is insufficient details/environment details on this card to allow progression&rdquo;</i>. The list of minimum requirements recorded there is exactly right, and is not repeated here.</p>
<p>The card describes a three-condition state &mdash; out of stock in all web-enabled stock rooms but in stock elsewhere, discontinued in NCompass, and on a purchase order with a delivery date or supplier availability &mdash; producing a product that is marked expired yet still reachable through catalog and search. Reproducing that needs the config and a product actually in that state; it cannot be reasoned out from the repository.</p>
<p>One further question worth settling alongside the environment, because it decides the shape of the fix:</p>
<ol>
<li>The acceptance criterion says the product should be &ldquo;treated as an active item and pushed with full visibility and stock availability only&rdquo;. Is that the rule for <b>any</b> discontinued item with incoming supply, or only when it is out of stock in web-enabled rooms specifically? The first is a change to how discontinued items sync generally; the second is a narrow fix to one combination.</li>
</ol>
<p>No separate Queries task has been raised &mdash; the card is already in the <i>Queries</i> state, so the board already shows it blocked.</p>${foot}`,

  12553: `${head}
<p>The defect itself is precisely reported and could be investigated as written: with <code>RootDepartmentCode</code> set to 569 (Refrigeration) in the attached Magento config, product SC13700 is pushed to the site despite not being in that department.</p>
<p>What blocks it is that the card then proposes a redesign, as an open question rather than a decision:</p>
<ul>
<li>move Root Department configuration to the Web Domain config,</li>
<li>have the API mark as suspended-from-channel any product not present in any department under that channel&rsquo;s root,</li>
<li>extend the filtering to web departments as well as the primary department.</li>
</ul>
<p>That is a materially different and much larger change than fixing the filter where it stands &mdash; it moves configuration between files, changes API behaviour, and alters what happens to products that are already live on a site.</p>
<p><b>Questions</b></p>
<ol>
<li>Which is wanted: the narrow fix (respect <code>RootDepartmentCode</code> where the filtering already happens), or the redesign described in the card?</li>
<li>If the redesign: moving Root Department to the Web Domain config is a breaking configuration change for every existing site. Is a migration expected, or does it apply to new configuration only?</li>
<li>If the redesign: products already synced that would now be out of scope &mdash; should they be actively suspended on the channel, or simply stop being updated?</li>
</ol>${foot}`,

  14115: `${head}
<p><b>This card has no description at all</b> &mdash; the title &ldquo;Woo Product Sync - unnecessary sync errors/noise&rdquo; is its entire content. Description, Repro Steps, Acceptance Criteria and Coding Notes are all empty, and there are no attachments.</p>
<p>&ldquo;Noise&rdquo; is the part that cannot be guessed. The WooCommerce product sync logs a great many things, and reducing the wrong ones would remove exactly the diagnostics someone relies on.</p>
<p><b>Questions</b></p>
<ol>
<li>Which messages are the noise? A few example lines from a log, or a screenshot of the error list, would be enough.</li>
<li>Are these errors that are genuinely harmless and should be downgraded or suppressed, or errors that are real and should be fixed at source so they stop occurring?</li>
<li>Is this about the on-screen error list in the sync tool, the log file, or both?</li>
</ol>${foot}`,

  16416: `${head}
<p><b>This card has no description at all</b> &mdash; &ldquo;Support Additional BigCommerce Variations&rdquo; is the entire content, with no attachments and no child tasks.</p>
<p><b>It may also be a duplicate.</b> Card <a href="https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_workitems/edit/1420">#1420</a> (&ldquo;BigCommerce Support for Maximum product Indices for variants&rdquo;) covers supporting multiple shared-option indices on BigCommerce variants, and has a decoded payload attached. That card has just been triaged as ready to build. If this card means the same thing, building both would mean doing the work twice.</p>
<p><b>Questions</b></p>
<ol>
<li>Is this the same requirement as #1420? If so it can be closed as a duplicate.</li>
<li>If it is different: which additional variation types are meant &mdash; more shared options, more option values per option, or something other than the condition-note options #1420 deals with?</li>
</ol>${foot}`
};

for (const [id, html] of Object.entries(c)) fs.writeFileSync(`comments/q-${id}.html`, html);
console.log('wrote', Object.keys(c).length, 'comments');
