const fs = require('fs');
const recs = {
  1420: {
    title: 'BigCommerce Support for Maximum product Indices for variants',
    cat: 'ready', tier: 'fable', conf: 'high', tag: 'cocoder-ready-fable',
    est: [45, 120, 150], estKept: true, cv: 'Current sprint version',
    summary: 'When more than one NCompass item-condition note is populated, the sync errors processing the change. BigCommerce shared options need to support multiple indices rather than one.',
    why: 'BigCommerce variants and shared options are a marketplace integration with real payload shaping - the rubric sends that to fable. Not questions: the attached payload settles the shape.',
    recon: [
      'Attachment BigCommerceSharedOptions.json (390 bytes) decodes to a single shared option: display_name "Condition", type "rectangles", option_values (LN) Like New / (EX) Excellent / (GD) Good, and shared_option_id: 1.',
      'The Description screenshot is the NCompass "Specific Item Condition" window, with condition-note fields Top, Front, Left, Right, Back, Other. Only Top is populated in the shot; the card is about what happens when a second one is filled in.',
      'Repo grep for SharedOption finds frmUtilities.Designer.vb with labSharedOptionMainHeading and labSharedOption0 inside gbxVariantAlignment - a single index 0, which matches the card asking for more.'
    ],
    watch: 'Overlaps live work: 7563 (Used Item Creation Issue Allens Cameras BigCommerce, In Progress) and 20318 (Allens - BigCommerce Parity, cocoder-review). Check both before starting so the same variant code is not edited twice.'
  },
  4521: {
    title: 'Include checks for Supplier Stock in Sync tool Parity',
    cat: 'ready', tier: 'fable', conf: 'medium', tag: 'cocoder-ready-fable',
    est: [30, 120, 120], estKept: true, cv: 'TBC',
    summary: 'Sync tool parity performs no supplier-stock check. Add one, either inside the existing stock parity or as a new check.',
    why: 'Parity runs across every platform, so this is multi-module by construction - fable. The either/or is not an open business question: the author authorised both routes, which the batch-15 rubric note treats as a decision already made. The run must say in Coding Notes which it built.',
    recon: [],
    watch: 'Decide together with 16540 (Moores - EDI Stock level), which asks what the supplier-stock sync rule actually is. Whatever rule is agreed there is the rule parity should enforce here, so 16540 answering first would remove the guesswork. CodingVersion is the literal string "TBC".'
  },
  7817: {
    title: 'Error in rounding Shopify Orders',
    cat: 'questions', tier: null, conf: 'high', tag: 'cocoder-questions',
    est: [30, 90, 100], estKept: true, cv: null,
    summary: 'Shopify order import aborts with "Error In rounding When processing order: #1040. This order will not be imported."',
    why: 'The code is found and the mechanism understood, but which rounding is wrong depends on the numbers that produced the mismatch - and this arithmetic decides money on customer orders. A speculative fix could change totals on orders that import correctly today, which is worse than the current loud failure.',
    recon: [
      'Screenshot pins the exact error and build: NCompass/Synchronisation Utility 51.11.06.07, 17/12/2024, config SyncSettings_21022023_Shopify.config.',
      'Message originates at MagentoAPILink.Common\\SHOPIFY_API_REST_FUNCTIONS.vb:1546. The order is refused when Math.Abs(decTotal - decSTotal) > 1; a difference under 1 is absorbed into oItems(0).base_price.',
      'decSTotal sums price*qty minus discount. decTotal sums a per-line gross rebuilt through Int(...) and CInt(...) over price, discount and tax. CInt uses banker rounding, so the two can diverge on particular discount/tax/quantity combinations.'
    ],
    watch: 'Card is assigned to iwoodcockcalculus@outlook.com, an INACTIVE identity - devops-link task queries could not create the task against it (400, unknown identity). The Queries task was created with devops-link create and assigned to iwoodcock@findesolutions.com instead. The card assignee itself was left alone.'
  },
  8832: {
    title: 'EPI - Sync-Tool - Ensure Feature Performance/Throttling Issue - Add Multi-Threading',
    cat: 'ready', tier: 'fable', conf: 'high', tag: 'cocoder-ready-fable',
    est: [90, 120, 200], estKept: true, cv: null,
    summary: 'Feature create/update is slow and gets throttled. Put each feature call on its own thread and wait for all children before returning the updated feature cache.',
    why: 'Concurrency, which the rubric sends to fable without qualification. The spec is unusually complete for a threading card - it states the unit of work, the join point and the invariant (all IDs in the cache before returning).',
    recon: [],
    watch: 'Throttling is the reason for the card but the spec does not say what to do when the platform throttles anyway - a thread cap or backoff is implied and not specified. Not enough to block: implement a bounded degree of parallelism, and record the number chosen in Coding Notes.'
  },
  9266: {
    title: 'Gift Card Topup window showing Credit Note details',
    cat: 'questions', tier: null, conf: 'high', tag: 'cocoder-questions',
    est: [20, 45, 60], estKept: true, cv: null,
    summary: 'Gift Card Balance Top Up window shows Credit Note details; should match the Ledger Payment window.',
    why: 'ROUTING. Filed on the Sync Tool area, but the work is NCompass application UI. Area left untouched per standing rule - this tooling reports, a human re-files.',
    recon: [
      'Repro path is Sales > Gift Cards > Gift Card Balance Top Up - an NCompass menu.',
      'The Sync Tool app has five forms total: frmMain, frmUtilities, frmExportUtilities, frmNewSiteSetup, frmTest. No gift card, ledger or payment window exists here.',
      'GiftCard greps only into Web References/NCompassAPI/Reference.vb (generated proxy, hits on any NCompass domain word) and SyncTools.vb - neither is UI.'
    ],
    watch: ''
  },
  16540: {
    title: 'Moores - EDI Stock level',
    cat: 'questions', tier: null, conf: 'high', tag: 'cocoder-questions',
    est: [30, 120, 100], estKept: true, cv: '51.11.17',
    summary: 'EDI default stock level appears to be pushed to Shopify only when there is no local stock. Card asks whether that is correct, then states it should always sync.',
    why: 'Genuine Sync Tool work, but the card opens by asking whether the behaviour is even a defect, and its Coding Notes record "Requested environment from JL". The card is already in the Queries state.',
    recon: [],
    watch: 'NO Queries task was raised - the card is already in the Queries state, so the board already shows it blocked and a second marker would be noise. Pairs with 4521.'
  },
  16657: {
    title: 'New Reports Filter Type String/String',
    cat: 'questions', tier: null, conf: 'high', tag: 'cocoder-questions',
    est: [45, 90, 120], estKept: true, cv: '1116',
    summary: 'Add a filter type keyed on a bare string rather than a code/description pair, then move Supplier SKU Report filtering onto it.',
    why: 'ROUTING. NCompass reporting and filter framework; no such framework exists in the Sync Tool repository. Area left untouched.',
    recon: ['No reporting framework, no report filters and no Supplier SKU Report in the Sync Tool repo; its UI is five forms.'],
    watch: ''
  },
  20064: {
    title: 'Improve relevance of sidebar',
    cat: 'questions', tier: null, conf: 'high', tag: 'cocoder-questions',
    est: [45, 90, 100], estKept: true, cv: null,
    summary: 'Customer sidebar only updates on one specific path; should refresh when a sale, service job, agreement or customer window is activated or closed.',
    why: 'ROUTING. Every window named is NCompass. Area left untouched. A second, real question was asked alongside the routing one: whether the list of four windows is the agreed scope, since the card says "and possibly more".',
    recon: ['The Sync Tool app has no sidebar and none of those windows - five forms in total.'],
    watch: 'Card had no assignee, so devops-link task queries fell back to the bot. Queries task 20355 was reassigned to Neil Cumpstey, who raised the card. Related card 19460.'
  }
};

const taskFor = { 9266: 20353, 16657: 20354, 20064: 20355, 7817: 20356 };

for (const [id, r] of Object.entries(recs)) {
  const lines = [];
  lines.push(`# ${id} — ${r.title}`);
  lines.push('');
  lines.push(`- **Classification**: \`${r.tag}\`${r.tier ? ` (tier: ${r.tier})` : ''}, **${r.conf} confidence**`);
  lines.push(`- **Repo**: Sync Tool (route \`current-repo\`, basis area)`);
  lines.push(`- **Coding Version on card**: ${r.cv ? `\`${r.cv}\`` : '_not set_'}`);
  lines.push(`- **Estimates**: review ${r.est[0]} / test ${r.est[1]} / tokens ${r.est[2]} — ${r.estKept ? 'already on the card from the survey, kept unchanged' : 'written by triage'}`);
  if (taskFor[id]) lines.push(`- **Queries task**: ${taskFor[id]} (Ready to Start)`);
  lines.push(`- **Triaged**: 2026-09-02, Sync Tool sweep (ungated cards)`);
  lines.push('');
  lines.push('## Summary');
  lines.push('');
  lines.push(r.summary);
  lines.push('');
  lines.push('## Rationale');
  lines.push('');
  lines.push(r.why);
  if (r.recon.length) {
    lines.push('');
    lines.push('## Recon');
    lines.push('');
    for (const x of r.recon) lines.push(`- ${x}`);
  }
  if (r.watch) {
    lines.push('');
    lines.push('## Watch out');
    lines.push('');
    lines.push(r.watch);
  }
  lines.push('');
  fs.writeFileSync(`items/${id}.md`, lines.join('\n'));
  console.log('wrote items/' + id + '.md');
}
