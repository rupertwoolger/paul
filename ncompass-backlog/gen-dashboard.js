const fs = require("fs");
const b = JSON.parse(fs.readFileSync("backlog.json", "utf8"));
const style = fs.readFileSync("dashboard.html", "utf8").split("</style>")[0] + "</style>";
const E = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const rows = Object.entries(b.items).map(([k, v]) => Object.assign({}, v, { id: v.id || Number(k) }));
const cnt = s => rows.filter(r => r.status === s).length;
const est = r => r.estimates || {};

const ready = rows.filter(r => r.status === "ready").sort((a, c) => (est(a).codeReviewMins || 999) - (est(c).codeReviewMins || 999));
const held = rows.filter(r => r.status === "held-fable-budget" || r.status === "blocked-billing");
const questions = rows.filter(r => r.category === "questions").sort((a, c) => a.id - c.id);
const otherDev = rows.filter(r => r.category === "other-dev").sort((a, c) => a.id - c.id);
const inReview = cnt("handed-over") + cnt("review") + cnt("pr-raised");

const chip = t => t === "opus" ? '<span class="chip chip-opus">Opus</span>'
  : t === "fable" ? '<span class="chip chip-fable">Fable</span>'
  : '<span class="chip chip-parked">&mdash;</span>';

const estStr = r => {
  const e = est(r);
  if (!(e.codeReviewMins || e.testMins || e.tokenLoadThousands)) return "";
  return '<span class="slug">' + (e.codeReviewMins || "?") + " review &middot; " + (e.testMins || "?") + " test &middot; " + (e.tokenLoadThousands || "?") + "k</span>";
};

const tbl = (list, tierFn, whyFn) =>
  '<div class="tablewrap"><table>\n<thead><tr><th>Card</th><th>Title</th><th>Tier</th><th>Why</th></tr></thead><tbody>\n' +
  list.map(r => '<tr><td class="c-id">' + r.id + '</td><td class="c-title">' + E(r.title || "(untitled)") +
    '</td><td class="c-tier">' + tierFn(r) + '</td><td class="why">' + whyFn(r) + "</td></tr>").join("\n") +
  "\n</tbody></table></div>";

const body = [
'',
'<div class="page">',
'',
'  <header class="masthead">',
'    <div class="eyebrow">Friday 28 Aug 2026, 16:25 &middot; triage batch 15 (NCompass session): the triage queue is clear &mdash; 10 cards read, 6 queued, 2 routed, 2 deliberately held</div>',
'    <h1>NCompass Backlog Queue</h1>',
'    <p class="standfirst">',
'      <strong>The triage queue is clear.</strong> Every card in the CopilotAuto query now carries a',
'      disposition except the two held on purpose &mdash; 19740, which needs Fable at a moment when Fable is',
'      nearly spent, and 14731, which is waiting on a quote. <strong>Six Opus cards are queued and ready to',
'      build.</strong>',
'      Three things want your attention. <strong>13344 takes a customer&rsquo;s money and loses the order</strong>,',
'      is confirmed still live in 11.17, has been open across seven releases, and has now cycled through',
'      triage three times to the same answer because nobody with a card terminal owns it.',
'      <strong>19760 has lost its tag twice</strong> &mdash; either somebody is rejecting the answer that a',
'      person writes KB pages, or something is clearing tags. And <strong>19740 was quietly rewritten</strong>:',
'      the investigation card triaged on 26 Aug is now a coding spec, so its old classification was stale',
'      rather than missing.',
'    </p>',
'  </header>',
'',
'  <div class="stats">',
'    <div class="stat is-live">',
'      <div class="stat-label">Ready to work</div>',
'      <div class="stat-value">' + ready.length + '</div>',
'      <div class="stat-note">all Opus &middot; ' + held.length + ' more held</div>',
'    </div>',
'    <div class="stat">',
'      <div class="stat-label">Awaiting review</div>',
'      <div class="stat-value">' + inReview + '</div>',
'      <div class="stat-note">draft PRs already raised</div>',
'    </div>',
'    <div class="stat">',
'      <div class="stat-label">Blocked on you</div>',
'      <div class="stat-value">' + questions.length + '</div>',
'      <div class="stat-note">each has a Queries task</div>',
'    </div>',
'    <div class="stat">',
'      <div class="stat-label">Another dev</div>',
'      <div class="stat-value">' + otherDev.length + '</div>',
'      <div class="stat-note">reason on each card</div>',
'    </div>',
'    <div class="stat is-zero">',
'      <div class="stat-label">Weekly budget</div>',
'      <div class="stat-value">76%</div>',
'      <div class="stat-note">7.1M of ~9.4M &middot; Fable at 90% of its own 3.75M &middot; resets Mon 15:59</div>',
'    </div>',
'  </div>',
'',
'  <section class="notes">',
'    <h2>Before anything else</h2>',
'',
'    <div class="note">',
'      <div class="note-label">13344 &middot; money taken, order lost &mdash; and nobody owns it</div>',
'      <p>Invoicing an order with an integrated card payment completes the transaction and prints receipts,',
'      then saves neither order nor invoice: the sale never appears in Sales Enquiry. Present from 10.27,',
'      <strong>retested in 11.17 and still occurring</strong>, on WorldPay as well as the integrated path.',
'      The card&rsquo;s own note reads &ldquo;Because no one has actually investigated this.&rdquo; It needs an',
'      EFT terminal (Ocius P400), which Cocoder does not have, so it has been routed to another dev for the',
'      third time. The log extract narrows it to <code>frmInvoice</code>, <code>cmdAddPayment_Click</code>',
'      through <code>cmdConfirm</code>. <strong>This wants an owner, not another triage pass.</strong></p>',
'    </div>',
'',
'    <div class="note">',
'      <div class="note-label">19760 &middot; the tag keeps coming off</div>',
'      <p>Tagged <code>cocoder-other-dev</code> today for the third time; the item record shows it arriving',
'      untagged once before. Confirmed against the card itself with <code>az</code>, not the query&rsquo;s',
'      known-stale tags array, so this is a real loss rather than the query defect. Either somebody is',
'      clearing it deliberately &mdash; in which case the answer that a human writes KB pages is being',
'      rejected and needs discussing &mdash; or something is clearing tags. Flagged rather than re-tagged a',
'      fourth time. 13344 showed the same discrepancy today.</p>',
'    </div>',
'',
'    <div class="note">',
'      <div class="note-label">19740 &middot; the card was rewritten, so the old triage was stale</div>',
'      <p>It was <code>cocoder-other-dev</code> on 26 Aug as an <em>investigation</em> card at Coding Version',
'      11.16. It is now a concrete coding spec at 11.19 &mdash; that triage&rsquo;s own recommendation, to split',
'      the coding request onto its own card, appears to have been actioned in place. Its',
'      <code>skipped-wrong-repo</code> record came from the Sync Tool session and does not apply here.',
'      Re-classified <strong>ready-fable</strong>, and held only because of the budget.</p>',
'    </div>',
'',
'    <div class="note">',
'      <div class="note-label">Worth knowing &middot; a new config setting is not a schema change</div>',
'      <p>Four cards this batch were &ldquo;add a setting&rdquo;, which the rubric would push to Fable as a',
'      schema migration. Settings are enum members in <code>SettingEnums.vb</code> registered by one',
'      <code>AddSettingToGCE(...)</code> line in <code>EnsureGCE()</code> &mdash; a flat idempotent list, not',
'      a <code>Case NNNN</code> step, so <code>lngDatabaseSchemaVersion</code> never moves. All four stayed',
'      Opus. They still consume an enum value from the shared sequence, so the run allocates that from the',
'      schema branch.</p>',
'    </div>',
'  </section>',
'',
'  <section>',
'    <h2>Ready to work <span class="count">' + ready.length + '</span></h2>',
'    <p class="section-intro">Ordered by review minutes, cheapest first. All Opus tier &mdash; no Fable card',
'    was queued this batch, deliberately.</p>',
tbl(ready, r => chip(r.tier), r => E(r.note || "") + " " + estStr(r)),
'  </section>',
'',
'  <section>',
'    <h2>Held on purpose <span class="count">' + held.length + '</span></h2>',
'    <p class="section-intro">Both are classified and written up. Neither is waiting on triage &mdash; adding',
'    one tag releases 19740, and a billing decision releases 14731.</p>',
tbl(held, r => chip(r.tier || "fable"), r => E(r.note || "") + " " + estStr(r)),
'  </section>',
'',
'  <section>',
'    <h2>Blocked on your answer <span class="count">' + questions.length + '</span></h2>',
'    <p class="section-intro">Each has questions in a comment on the card and a <code>Queries</code> task on',
'    the board. Reply in a comment; mark the task Done when you have.</p>',
tbl(questions, () => '<span class="chip chip-ask">Ask</span>', r => E(r.note || "")),
'  </section>',
'',
'  <section>',
'    <h2>Routed to another dev <span class="count">' + otherDev.length + '</span></h2>',
'    <p class="section-intro">Reason commented on each card. Remove the <code>cocoder-other-dev</code> tag to',
'    send one back to the queue.</p>',
tbl(otherDev, () => '<span class="chip chip-parked">Dev</span>', r => E(r.note || "")),
'  </section>',
'',
'  <dl class="prov">',
'    <div><dt>Generated</dt><dd>28 Aug 2026, 16:25 &middot; triage batch 15</dd></div>',
'    <div><dt>Source</dt><dd>Saved query <code>bed6d905</code> &middot; 27 rows &middot; ' + rows.length + ' items tracked</dd></div>',
'    <div><dt>Repo</dt><dd>NCompass Advanced Retail &middot; Sync Tool triaged in a separate session</dd></div>',
'    <div><dt>Triage queue</dt><dd><strong>Clear</strong> &middot; nothing eligible remaining</dd></div>',
'    <div><dt>Worker status</dt><dd>Stopped &middot; ' + ready.length + ' Opus cards ready if restarted</dd></div>',
'  </dl>',
'',
'</div>',
''].join("\n");

fs.writeFileSync("dashboard.html", style + body);
console.log("ready=" + ready.length, "held=" + held.length, "questions=" + questions.length,
  "otherDev=" + otherDev.length, "inReview=" + inReview, "items=" + rows.length,
  "size=" + fs.statSync("dashboard.html").size);
