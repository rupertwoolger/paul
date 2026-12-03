// One-off edit of release-runway-steering.json for Rupert's 14 Oct 2026 instructions.
const fs = require('fs');
const P = process.env.USERPROFILE + '/.claude/ncompass-backlog/release-runway-steering.json';
const raw = fs.readFileSync(P, 'utf8').replace(/^﻿/, '');
const S = JSON.parse(raw);
fs.writeFileSync(P + '.bak-2026-10-14', raw);

// keep the 5 Oct order for reference, then replace it
const old = S.standingPriorityOrder;
const out = {};
for (const [k, v] of Object.entries(S)) {
  if (k === 'standingPriorityOrder') {
    out.standingPriorityOrder = {
      _setBy: 'Rupert, 2026-10-14 ~09:30 (replaces the 5 Oct order, kept as standingPriorityOrder_until_2026_10_14)',
      _applies: "every lane and every person's running order; export-plan.ps1 sorts each queue on one composite rank (Rank): a tier digit, then the keys within the tier",
      keys: [
        "1. Cards already tagged for a release (a numeric Coding Version, e.g. 11.18) come first, lower versions first; the live list is backlog.json runReleaseBranches. Within a release the 5 Oct sub-order still applies: code already merged into the release, then SchemaChange, then customer (Reliant / ReliantSprint / BAW / Smiths, one equal group), then Service Job Number, then the Priority field, then shortest test / review, then card id.",
        "2. Then, among cards with no explicit release (the 'Next Release After Tested OK' placeholder, or blank), customer cards for BAW, Reliant and Smiths that are already at PR stage (an active pull request) - ranked by the Priority field alone - to get them over the line.",
        "3. Then everything else with no explicit release, by the 5 Oct sub-order (merged, schema, customer, SJ, Priority)."
      ],
      overrides: old.overrides
    };
    out.standingPriorityOrder_until_2026_10_14 = old;
  } else out[k] = v;
}

// dated exceptions to the normal working pattern; build.js and dayreview.js honour them
out.people.scheduleExceptions = [
  { who: 'Ian Woodcock', from: '2026-10-19', to: '2026-10-20', type: 'extra', note: 'Rupert, 14 Oct: Ian works all five days w/c 19 Oct as a one-off (Mon 19 and Tue 20 added to his usual Wed-Fri).' },
  { who: 'Neil Cumpstey', from: '2026-10-26', to: '2026-10-30', type: 'off', note: 'Rupert, 14 Oct: Neil and Ian both off w/c 26 Oct (Mon 26 - Fri 30 Oct).' },
  { who: 'Ian Woodcock', from: '2026-10-26', to: '2026-10-30', type: 'off', note: 'Rupert, 14 Oct: Neil and Ian both off w/c 26 Oct (Mon 26 - Fri 30 Oct).' }
];
out.people._scheduleExceptionsNote = "Dated one-off changes to people.schedule: type 'off' removes a working day, 'extra' adds one; ISO dates, inclusive. Drop entries once they have passed.";

out.decisions.push(
  { date: '2026-10-14', status: 'standing', what: 'New priority order (Rupert): explicit-release cards first, lower versions first; then BAW / Reliant / Smiths cards already at PR stage, by Priority; then the rest. Applied in export-plan.ps1 Rank (tier digit) and standingPriorityOrder.' },
  { date: '2026-10-14', status: 'done', what: 'Resolves the flagged 8/9 Oct note (Neil and Ian closed nothing): Ian was away and is back Wed 14 Oct (Rupert). Ian needs work queued from today.' },
  { date: '2026-10-14', status: 'dated-deferral', expires: '2026-10-30', what: 'Schedule exceptions recorded in people.scheduleExceptions: Ian extra Mon 19 + Tue 20 Oct; Neil and Ian off Mon 26 - Fri 30 Oct. Plan nobody on those off days, and nothing waits on them.' }
);
fs.writeFileSync(P, JSON.stringify(out, null, 2));
console.log('ok', Object.keys(out).join(','));
