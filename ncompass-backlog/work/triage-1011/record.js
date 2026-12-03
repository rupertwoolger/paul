// Record triage batch auto-1011 into items/*.md, batches/, backlog.json.
const fs = require('fs');
const H = process.env.USERPROFILE + '/.claude/ncompass-backlog/';
const at = new Date().toISOString();
const v = [
  [22014, 'cocoder-ready-opus', '11.18', 'Fix is in the SYNC TOOL (MagentoAPILink.Common/SyncTools.vb ~8431-8448): Magento ConsentGranted Post/Telephone/Email SelectedValue (consent given) are passed unchanged into the API HideFrom*Mailshots params (opted out) - inverted. Pass Not ... for post/telephone/email; SMS/followups/third-party already positive. Card Area says NCompass - code is Sync Tool (51.11.18); never touch Area, note it in Coding Notes.'],
  [21257, 'cocoder-ready-opus', '11.18', 'Culprit 24a5074526: TodayController.vb:50 passes Nothing as owner form; WebMessage.vb:680 DoWithInvoke(frmMDI,...) returns early so RA123ToSend never runs. Fix: resolve the form via modGlobal.MDIForm_ForInvoke (never MDIContainer default instance off-thread) or backport 1119 RentalArrearsLetters.QualifyingAgreementCount_RA123. Check other Compute sections using ownerForm.'],
  [22270, 'cocoder-ready-opus', '11.18', 'AutoRunTasks shows "Are you sure you want to close NCompass?" after completion; suppress for the auto-run path per AC.'],
  [18184, 'cocoder-ready-opus', '11.19', 'clsProducts.GetProductFeatures: ProductIsExpired only set at ~8742 inside the ars2 (ListedItemWeb x manfsupp) row; EOF branch ~8608 leaves it False. Set from objProduct.Expired after Load (~8413). Repro has LIVE CREDENTIALS - never repeat them; comment posted asking for rotation.'],
  [20700, 'cocoder-ready-opus', '11.19', 'Sales Enquiry Stock Allocated All/None captions reversed; SQL correct - swap captions in designer only.'],
  [22219, 'cocoder-ready-opus', '11.19', 'NCM repo: filter for cancelled field calls, copy Show on stop calls toggle; default hidden, independent of Show completed.'],
  [22220, 'cocoder-ready-fable', '11.19', 'BJS DeliveryInstructions: add Customer.DeliveryNotes (nvarchar 200) of FieldCall2.CustomerCode (already the destination customer) to ncConsignmentDetails (FieldCalls.vb ~15834), join in BJS builder only with " - ", skip "Instructions" placeholder. BJS length limit unknown.'],
  [18446, 'cocoder-questions', '11.19', 'No regression found by code read 1115-1121; questions posted (which screen, header vs line branch, which releases). Queries task 22325.'],
  [22105, 'cocoder-other-dev', null, 'Allens BigCommerce parity review - investigation of live data, no defect. Comment posted.'],
];
const b = JSON.parse(fs.readFileSync(H + 'backlog.json', 'utf8'));
const lines = [];
for (const [id, tag, cv, note] of v) {
  fs.writeFileSync(`${H}items/${id}.md`, `# ${id} - triage auto-1011 (${at})\n\n- Tag: ${tag}\n- Coding Version: ${cv ?? '(empty)'}\n- ${note}\n- Pass-1 + pass-2 detail: work/triage-1011/\n`, { flag: 'a' });
  b.items[id] = Object.assign(b.items[id] || {}, { status: tag.replace('cocoder-', ''), tag, triagedAt: at, triageBatch: 'auto-1011', codingVersion: cv });
  lines.push(`- ${id} ${tag} (${cv ?? '-'}): ${note.slice(0, 160)}`);
}
b.lastSeenChangedDate = b.lastSeenChangedDate || {};
b.lastSeenChangedDate['18446'] = '2026-10-11T22:35:41Z';
b.lastTriageAt = at;
b.lastTriageRun = at;
fs.mkdirSync(H + 'batches', { recursive: true });
fs.writeFileSync(H + 'batches/triage-auto-1011.md', `# Triage auto-1011 (${at}) - from /backlog-run step 3, unattended\n\n${lines.join('\n')}\n`);
fs.writeFileSync(H + 'backlog.json', JSON.stringify(b, null, 2));
console.log('recorded', v.length);
