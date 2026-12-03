const fs = require('fs');
const head = `<p><b>Cocoder triage &mdash; needs input (<code>cocoder-questions</code>)</b></p>`;
const foot = `<p>Reply in a comment on this card &mdash; the answers are picked up automatically. Remove the <code>cocoder-questions</code> tag to take the card away from Cocoder entirely.</p>`;
const split = `<p><b>Why this is a split question rather than a spec question.</b> Cocoder works one repository per run, and this card's Sync Tool half cannot compile until the NCompass half exists. Splitting is not bureaucracy here &mdash; it is what makes any part of the card startable.</p>`;

const c = {
  1366: `${head}
<p>The requirement is clear and the API shapes are given, but this card carries at least four separate deliverables across three codebases, which is why it has never started.</p>
<ul>
<li><b>NCompass API</b> &mdash; build the availability logic (local stock, then supplier stock with the supplier's date, else out of stock), and the lead-time/quantity fallback settings on the ManfSupp form.</li>
<li><b>NCompass</b> &mdash; move the Evolution stock logic out of the Evolution class so other integrations can use it.</li>
<li><b>Sync Tool</b> &mdash; remove the force-in-stock config setting, error on a config file that still contains it, and send the conditional <code>is_in_stock</code>/<code>qty</code>/available-from/lead-time values.</li>
<li><b>WP11 / website</b> &mdash; the delivery offset described in the Coding Notes.</li>
</ul>
${split}
<p><b>Questions</b></p>
<ol>
<li>Can this be split, with the Sync Tool changes on their own card? That part is well enough specified to build once the API returns the availability data.</li>
<li>Removing the force-in-stock setting is a breaking change for every site using it. Should the Sync Tool error and refuse to run on a config that still has it (as the Coding Notes say), or warn and ignore it?</li>
<li>Card 14699 (&ldquo;Web stock availability text&rdquo;) covers overlapping ground &mdash; local vs Euronics stock, back-order and lead times. It is currently marked <i>To Quote</i> / <i>DO NOT START</i>. Are these two the same piece of work?</li>
</ol>${foot}`,

  1401: `${head}
<p>The card asks for a review of multi-site config handling, checking that logging and caching work at the syncPair level rather than the app level. The technical target is clear; what is missing is what counts as done.</p>
<p><b>Questions</b></p>
<ol>
<li><b>Is the deliverable an assessment or a fix?</b> &ldquo;Review how this is working&rdquo; could mean a written finding, or it could mean changing app-level logging and caching to be per-syncPair. Those are very different pieces of work.</li>
<li>If a fix is wanted: is there a known symptom driving it &mdash; two sync pairs' log lines interleaving in one file, or one pair's cached data being served to another? A concrete instance would let the change be verified. Without one, &ldquo;make caching per-pair&rdquo; is a refactor of unknown size against no test.</li>
<li>Which caches are meant? Naming even one would anchor the scope.</li>
</ol>
<p>Triage's honest reading is that the assessment is a small, safe piece of work and the fix could be a large one, so the two want separating before either starts.</p>${foot}`,

  6749: `${head}
<p>This is one of the largest cards in the Sync Tool backlog &mdash; the survey estimated 600k tokens and 8 hours of code review &mdash; and almost all of the work described is in NCompass, not the Sync Tool.</p>
<p><b>What the Coding Notes actually ask for</b></p>
<ul>
<li><b>NCompass schema</b> &mdash; new <code>ProductURL</code>, <code>SyncResultCode</code>, <code>SyncResultError</code> and <code>SyncResultDateTime</code> columns on three tables (<code>ListedItemWeb</code>, <code>ListedItemWebContent</code>, <code>SpecificItemCondition</code>).</li>
<li><b>NCompass API</b> &mdash; two new endpoints (<code>Put_ProductURL</code>, <code>Put_ProductSyncResult</code>) plus an extension to <code>ProductFeatures</code> returning <code>ProductURL_Requested</code> and <code>ProductURL_Historic</code>.</li>
<li><b>NCompass config</b> &mdash; four new Web Domain settings, one of which replaces an existing Sync Tool setting.</li>
<li><b>Sync Tool</b> &mdash; take the URL from the API instead of generating it, maintain the redirect mapping list, and resolve URL collisions.</li>
</ul>
${split}
<p><b>Questions</b></p>
<ol>
<li>Can this be split along the repository boundary, with the Sync Tool consumer work as its own card, blocked on the NCompass side?</li>
<li>The collision rule says to append <code>_1</code> and retest for up to 30 cycles. What should happen on the 31st &mdash; fail the product's sync, or sync it with the last URL tried?</li>
<li>Moving URL generation into NCompass changes URLs for existing products on existing sites. Is a one-off migration expected, or does the new behaviour apply only to products that change after the upgrade?</li>
</ol>${foot}`,

  9250: `${head}
<p>The specification here is genuinely good &mdash; the checkbox, the default, the mapping to <code>is_used_for_promo_rules</code>, the FeatureDirty trigger and the Magento-2-only scope are all stated. The blocker is not the spec, it is that the card spans two repositories.</p>
<p>The NCompass half (the checkbox on department feature definitions, storing it, and returning it from the API) must exist before the Sync Tool half has anything to read. The Sync Tool half is small on its own: stop hardcoding <code>&quot;is_used_for_promo_rules&quot;: &quot;0&quot;</code> and send the value the API supplies.</p>
${split}
<p><b>Questions</b></p>
<ol>
<li>Can the Sync Tool half be split onto its own card, blocked on the NCompass side? On its own it is a small, well-specified change.</li>
<li>Has the NCompass side already been built? If the API already returns the flag, the Sync Tool card can start immediately.</li>
<li>The card says changing the value raises a FeatureDirty to resync all live products, but that null to 1 is not a change. On an existing site every attribute is currently null &mdash; so the first time someone unchecks and rechecks a box, does that resync every product using that feature? Worth confirming that is intended.</li>
</ol>${foot}`,

  11670: `${head}
<p>This is real Sync Tool work with a clear purpose &mdash; report per-change success back so one failure in a batch stops forcing the whole batch to retry. Two things need settling first.</p>
<p><b>1. It overlaps card 1304, and the two are sequential rather than duplicate.</b> Card <a href="https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_workitems/edit/1304">#1304</a> (&ldquo;Sync tool EPI error handling&rdquo;) describes building the per-change failure tracking, and says in as many words that it is so &ldquo;we can later on upgrade the changelist to only clear changes that have succeeded&rdquo;. That later upgrade is this card. Building this one first would mean building 1304's tracking array anyway, under a different card number.</p>
<p><b>2. Part of it is an NCompass API change.</b> The new optional error-cut-off parameter on <code>GetChangeList</code>, and the endpoint that accepts the posted-back results, are not Sync Tool code.</p>
<p><b>Questions</b></p>
<ol>
<li>Should 1304 be built first, with this card following it? That is the order the two cards themselves imply.</li>
<li>Can the <code>GetChangeList</code> parameter and the post-back endpoint be split onto an NCompass card, leaving the Sync Tool side here?</li>
<li>The default error cut-off is given as 10. Does a change that exceeds it stay in the changelist forever, or should it be reported somewhere so it is not silently dropped?</li>
</ol>${foot}`,

  14703: `${head}
<p>This card is a design exploration rather than a specification &mdash; it asks &ldquo;how could we achieve something to the effect of the following example within ncompass?&rdquo; and then sets out concepts (Master Listed Item as parent, child products linked by Master LI Code, features that define the variant). There is no agreed behaviour to build to.</p>
<p><b>Questions</b></p>
<ol>
<li>Has the design been settled since this was raised? If it has, the decisions want writing onto the card &mdash; particularly which features define a variant, and how custom dimensions per variant are stored in NCompass.</li>
<li>Which platform is in scope? The card names Magento, but cards 1420 and 16416 cover variant options on BigCommerce, and the two platforms model variants quite differently.</li>
<li>How does this relate to the variant work already in the product &mdash; the shared-option handling on BigCommerce, and the variant adoption code? This may be an extension of what exists rather than a new mechanism.</li>
</ol>
<p>Until the first of those is answered the card cannot be estimated honestly, let alone built. The survey's 450k token estimate should be read as &ldquo;unknown and large&rdquo;.</p>${foot}`,

  19568: `${head}
<p>This card is <b>in flight and going well</b> &mdash; the question is only about its size, not its substance.</p>
<p><b>What triage verified in the repository</b></p>
<ul>
<li>Branch <code>origin/feature/19568-shopify-modernise-integration</code> exists.</li>
<li>All three spec documents are present on <code>releases/51.11.18</code>: <code>docs/RNW-Shopify-Integration-Spec-v2.md</code>, <code>docs/Shopify-New-Integration-Plan.md</code>, <code>docs/Spec-Review-Queries-RNW-Shopify.md</code>. (The card's Description spells them with a lowercase L &mdash; <i>lntegration</i> &mdash; so the links do not resolve; worth correcting on the card.)</li>
<li>The plan sets out seven phases, and the Coding Notes record Phases 1&ndash;3 as delivered. Phase 4 is Orders, which the plan's own estimate calls &ldquo;modest &mdash; download plus one metafield write-back&rdquo;. Phases 5&ndash;6 are tests and cutover.</li>
</ul>
<p><b>The problem is that the card as a whole cannot be queued.</b> The survey estimated 400k tokens and 5 hours of review across the remaining phases, which is beyond what one unattended run should take on. But Phase 4 on its own is exactly the right size.</p>
<p><b>Questions</b></p>
<ol>
<li>Should Phase 4 (Orders, spec &sect;13) be raised as its own card, based on <code>feature/19568-shopify-modernise-integration</code>, leaving this card as the parent for the programme?</li>
<li>Is that branch still the right base, and are Phases 1&ndash;3 merged anywhere yet, or does everything continue on it?</li>
<li>Phase 0 needs the RNW dev store and app registration. Is that in place? Phase 4 cannot be tested without it.</li>
</ol>${foot}`
};

for (const [id, html] of Object.entries(c)) fs.writeFileSync(`comments/q-${id}.html`, html);
console.log('wrote', Object.keys(c).length, 'comments');
