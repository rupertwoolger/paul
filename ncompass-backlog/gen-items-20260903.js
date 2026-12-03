const fs = require('fs');
const path = require('path');
const base = 'C:\\Users\\RupertWoolger\\.claude\\ncompass-backlog';
const itemsDir = path.join(base, 'items');

const A = JSON.parse(fs.readFileSync(path.join(base, 'batches', 'pass1-groupA.json'), 'utf8'));
const B = JSON.parse(fs.readFileSync(path.join(base, 'batches', 'pass1-groupB.json'), 'utf8'));
const all = A.concat(B);

// Pass-2 recon outcomes, keyed by card id.
const pass2 = {
  18349: { verdict: 'ready-opus', file: 'batches/pass2-18349.md',
    headline: 'Design SETTLED: suppress at resolution (option b), NOT block at setup (option a). Option (a) would have been wrong at department level - the row is department->product and only becomes self-association because the product lives in that department, so blocking it would forbid a legitimate configuration. Fixing at resolution also repairs existing customer data with no script.',
    est: '25 / 45 / 60 (was 30 / 45 / 80)' },
  1280: { verdict: 'ready-opus', file: 'batches/pass2-1280.md',
    headline: 'Scope worry RESOLVED: all 14 send sites funnel through one compose form (frmEmailContent.vb) via modReports.SendEmail_ConfirmContent, plus one small sibling form. One place to change, so the card stays small. TRAP: NCompass.System/NCompass/modGlobal.vb:742 IsValidEmail is a stub returning True for anything non-empty - use Libraries/NCompassLib/modGlobal.vb:2658 IsValidEmailAddress instead.',
    est: '35 / 60 / 70 (was 30 / 45 / 60)' },
  19155: { verdict: 'ready-fable', file: 'batches/pass2-19155.md',
    headline: 'Confirmed WORKABLE without the customer database - three code-visible faults: (1) FindCalls does a full linear scan of an unindexed cache per day per engineer (~11x the one-day work); (2) the Salesperson list is re-queried once per day inside the loop; (3) ctlFieldCallGroup has an O(n^2) FindAll whose guard is always true due to VB operator precedence.',
    est: '120 / 240 / 220 (was 90 / 300 / 200)' },
};

const skippedPass2 = {
  14731: 'Billing is "To Quote" (blocked), so it cannot be tagged ready whatever recon found. Pass 2 would not have changed the outcome.',
  17643: 'Blocked on a customer feed file that no amount of code reading can supply.',
  14024: 'Small card (80k); worst case is the implementer asking a question. Not worth 79k of recon.',
};

const tagFor = (c) => {
  if (c.skipWrongRepo) return null;
  if (c.billingHold) return null;
  return { 'ready-opus': 'cocoder-ready-opus', 'ready-fable': 'cocoder-ready-fable',
           'questions': 'cocoder-questions', 'other-dev': 'cocoder-other-dev' }[c.category];
};

let written = 0;
for (const c of all) {
  const p = path.join(itemsDir, `${c.id}.md`);
  const exists = fs.existsSync(p);
  const tag = tagFor(c);
  const L = [];
  L.push('');
  L.push(`## 2026-09-03 - TRIAGED (auto-batch from /backlog-run step 3, queue empty)`);

  if (c.skipWrongRepo) {
    L.push(`**SKIPPED - wrong repo.** \`route.verdict: other-repo\` (${c.route.basis}). ${c.title}`);
    L.push('Deliberately **not tagged**, so the Sync Tool run still finds it untriaged. Area untouched.');
  } else if (c.billingHold) {
    L.push(`**Classified \`${c.category}\` but deliberately LEFT UNTAGGED.**`);
    L.push(`Billing is **"${c.billing.value}"** -> \`decision: ${c.billing.decision}\`, so the work is not`);
    L.push('commercially agreed and must not be queued for building. The Billing field was **not** changed -');
    L.push('a person accepts a quote, not this loop.');
    L.push(`- Rationale: ${c.rationale}`);
  } else {
    L.push(`- **Category**: \`${tag}\`${c.tier ? ` (tier **${c.tier}**)` : ''}, confidence ${c.confidence}`);
    L.push(`- **Rationale**: ${c.rationale}`);
    L.push(`- **Route**: \`${c.route.verdict}\` (basis ${c.route.basis}); **Billing**: ${c.billing.value === null ? 'unset' : `"${c.billing.value}"`} -> ${c.billing.decision}`);
    const e = c.estimates || {};
    L.push(`- **Estimates**: review ${e.reviewMins} / test ${e.testMins} / tokenLoad ${e.tokenLoad}${c.estimatesExisting ? ' (already on the card, kept)' : ' (newly written)'}`);
    if (c.relatedIds && c.relatedIds.length) L.push(`- **Related**: ${c.relatedIds.join(', ')}`);
    if (c.branchSlug) L.push(`- **Suggested branch**: \`feature/${c.branchSlug}\``);
    if (c.hasImages) L.push('- **Has images**: yes - a screenshot carries information the text pass could not see.');
    if (c.questions && c.questions.length) {
      L.push('');
      L.push('### Questions posted to the card (comment + Queries task, both 2026-09-03)');
      for (const q of c.questions) L.push(`- ${q.replace(/^\d+\.\s*/, '')}`);
    }
  }

  if (pass2[c.id]) {
    const p2 = pass2[c.id];
    L.push('');
    L.push('### Pass 2 code recon');
    L.push(`**Verdict: \`${p2.verdict}\`.** Estimates revised to ${p2.est}.`);
    L.push(p2.headline);
    L.push(`Full findings: \`${p2.file}\``);
  } else if (skippedPass2[c.id]) {
    L.push('');
    L.push(`**Pass 2 deliberately skipped**: ${skippedPass2[c.id]}`);
  }

  fs.appendFileSync(p, L.join('\n') + '\n');
  written++;
  if (!exists) console.log(`  (new file) ${c.id}`);
}
console.log(`items notes written/appended: ${written}`);
