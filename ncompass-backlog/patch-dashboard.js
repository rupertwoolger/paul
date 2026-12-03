const fs = require("fs");
const P = "dashboard.html";
let h = fs.readFileSync(P, "utf8");
let applied = [], failed = [];

const WI = "https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_workitems/edit/";
const link = id => '<a href="' + WI + id + '">' + id + "</a>";

function rep(name, find, replace) {
  if (h.indexOf(find) === -1) { failed.push(name); return; }
  h = h.replace(find, replace);
  applied.push(name);
}
// Replace everything between two anchors (inclusive of start, exclusive of end)
function repBlock(name, startAnchor, endAnchor, replace) {
  const i = h.indexOf(startAnchor);
  if (i === -1) { failed.push(name + " (start)"); return; }
  const j = h.indexOf(endAnchor, i);
  if (j === -1) { failed.push(name + " (end)"); return; }
  h = h.slice(0, i) + replace + h.slice(j);
  applied.push(name);
}

/* ---------- A. eyebrow ---------- */
rep("eyebrow",
  "Wednesday 26 Aug 2026, 22:30 &middot; triage batch 14 (Sync Tool session): its whole queue drained &mdash; both routed cards now blocked on answers &middot; loop stopped",
  "Friday 28 Aug 2026, 16:25 &middot; triage batch 15 (NCompass session): the triage queue is clear &mdash; 10 cards read, 6 queued, 2 routed, 2 held on purpose");

/* ---------- B. standfirst ---------- */
repBlock("standfirst", '    <p class="standfirst">', "    </p>\n  </header>",
`    <p class="standfirst">
      <strong>The triage queue is clear.</strong> Every card in the CopilotAuto query now carries a
      disposition except two held deliberately: ${link(19740)}, which needs Fable at a moment when the
      Fable budget is nearly spent, and ${link(14731)}, which is waiting on a quote.
      <strong>Six Opus cards are queued and ready to build</strong> &mdash; the first new work in the
      queue since Wednesday.
      Three things want you. <strong>${link(13344)} takes a customer's money and loses the
      order</strong>: confirmed still live in 11.17, open across seven releases, and now round triage
      three times to the same answer because nobody with a card terminal owns it.
      <strong>${link(19760)} has lost its tag twice</strong> &mdash; either somebody is rejecting the
      answer that a person writes KB pages, or something is clearing tags.
      And <strong>${link(19740)} was rewritten since it was last triaged</strong>, so its old
      classification was stale rather than missing. Everything from batch 14 below still stands,
      including the live API key on ${link(14438)}.
`);

/* ---------- C. stats ---------- */
rep("stat ready",
  `      <div class="stat-label">Ready to work</div>
      <div class="stat-value">3</div>
      <div class="stat-note">1 Opus &middot; 2 Fable &middot; 3 more held</div>`,
  `      <div class="stat-label">Ready to work</div>
      <div class="stat-value">6</div>
      <div class="stat-note">all Opus &middot; 2 more held on purpose</div>`);

rep("stat review",
  `      <div class="stat-value">64</div>
      <div class="stat-note">PRs 3242&ndash;3312 &middot; all draft</div>`,
  `      <div class="stat-value">63</div>
      <div class="stat-note">PRs 3242&ndash;3308 &middot; all draft &middot; oldest since 20 Aug</div>`);

rep("stat otherdev",
  `      <div class="stat-label">Another dev</div>
      <div class="stat-value">9</div>`,
  `      <div class="stat-label">Another dev</div>
      <div class="stat-value">10</div>`);

rep("stat budget",
  `      <div class="stat-value">4%</div>
      <div class="stat-note">~0.4M of recalibrated ~9.4M, read 25 Aug &middot; resets Mon 15:59</div>`,
  `      <div class="stat-value">76%</div>
      <div class="stat-note">7.1M of ~9.4M &middot; <strong>Fable at 90% of its own 3.75M</strong> &middot; resets Mon 15:59</div>`);

/* ---------- D. new notes at the top of "Before anything else" ---------- */
rep("new notes",
  `    <h2>Before anything else</h2>
    <div class="note">
      <div class="note-label">New &middot; Three tagged cards have disappeared from the backlog query</div>`,
  `    <h2>Before anything else</h2>
    <div class="note">
      <div class="note-label">New &middot; ${13344} takes money and loses the order, and nobody owns it</div>
      <p>
        Invoicing an order with an integrated card payment completes the transaction and prints
        receipts, then saves neither order nor invoice &mdash; the sale never appears in Sales Enquiry.
        <strong>The retest earlier batches asked for has happened: ${link(13344)} was retested in 11.17
        and still occurs</strong>, on WorldPay as well as the integrated path, and the card's own note
        reads &ldquo;Because no one has actually investigated this.&rdquo; It needs an EFT terminal
        (Ocius P400), which this automation does not have, so it has been routed to another dev for the
        third time. The attached log narrows it to <code>frmInvoice</code>,
        <code>cmdAddPayment_Click</code> through <code>cmdConfirm</code>.
        <strong>This wants an owner, not another triage pass.</strong>
      </p>
    </div>
    <div class="note">
      <div class="note-label">New &middot; two cards were carrying a classification with no tag on the board</div>
      <p>
        ${link(13344)} and ${link(19760)} both had a recorded disposition but <strong>no
        <code>cocoder-*</code> tag on the card</strong> &mdash; checked against the cards themselves,
        not the saved query, whose tag array is known to lag. Both re-tagged and verified.
        <strong>For ${link(19760)} this is the second loss and the third time it has been tagged.</strong>
        Either somebody is clearing it deliberately, in which case the answer that a human writes KB
        pages is being rejected and is worth a conversation, or something is clearing tags. Flagged
        rather than re-tagged a fourth time. This is a different fault from the three cards that vanished
        from the query below &mdash; there the tags survive and the query drops the card.
      </p>
    </div>
    <div class="note">
      <div class="note-label">New &middot; ${19740} was rewritten, so its old triage was stale rather than missing</div>
      <p>
        It was tagged for another dev on 26 Aug as an <em>investigation</em> card at Coding Version
        11.16. It is now a concrete coding spec at 11.19: add a marketplace setting for the auto-book
        method and book field calls from shipping options, mirroring the Amazon and eBay configs. That
        earlier triage's own recommendation &mdash; split the coding request onto its own card &mdash;
        appears to have been actioned in place. Re-classified <strong>Fable</strong> and held only
        because of the budget. Its <code>skipped-wrong-repo</code> record came from the Sync Tool
        session and does not apply here.
      </p>
    </div>
    <div class="note">
      <div class="note-label">Worth knowing &middot; a new config setting is not a schema change</div>
      <p>
        Four cards this batch were &ldquo;add a setting&rdquo;, which the triage rubric would push to
        Fable as a schema migration. Settings are enum members in <code>SettingEnums.vb</code>
        registered by a single <code>AddSettingToGCE(...)</code> line in <code>EnsureGCE()</code>
        &mdash; a flat idempotent list, <strong>not a <code>Case NNNN</code> step</strong>, so
        <code>lngDatabaseSchemaVersion</code> never moves and <code>SchemaChanges.vb</code> is not
        touched. All four stayed Opus, which is why the queue below is cheaper than it looks. They do
        still take an enum value from the shared sequence, so the run allocates that from the schema
        branch as usual.
      </p>
    </div>
    <div class="note">
      <div class="note-label">Batch 14 &middot; Three tagged cards have disappeared from the backlog query</div>`);

/* ---------- E. what happens next ---------- */
repBlock("what next",
  '    <h2>What happens next <span class="count">3 ready &middot; loop stopped</span></h2>',
  "  </section>\n\n  <section>\n    <h2>Ready queue",
`    <h2>What happens next <span class="count">6 ready &middot; loop stopped</span></h2>
    <div class="empty">
      <strong>Six Opus cards are queued, cheapest review first: ${link(16936)} (20 min), ${link(19994)}
      and ${link(20035)} (30), ${link(18677)} and ${link(19983)} (45), then ${link(20034)} (60).</strong>
      Four of the six are a new configuration setting plus the behaviour behind it, which is the
      cheapest reliable shape of card this pipeline handles. None needs a schema migration.
      ${link(19983)} and ${link(19994)} carry Coding Version 11.19; the other four have none and would
      take the run default.
    </div>
    <div class="empty">
      <strong>Nothing Fable was queued, deliberately.</strong> The Fable allowance is a third limit,
      separate from the weekly one, and it sits at <strong>90% of its 3.75M</strong> against a 95%
      pause &mdash; roughly one item of headroom. ${link(19740)} is classified, written up and ready to
      release: <strong>adding <code>cocoder-ready-fable</code> is all it needs.</strong> Triage itself
      ran entirely on Opus, so this batch spent none of that budget.
      <br><br>
      <strong>The weekly budget is now the real constraint at 76%</strong>, not review capacity as it
      was on Wednesday &mdash; though the 63 draft PRs are still unmerged, the oldest since 20 August.
      <strong>Deliberately not being worked:</strong> ${link(14438)} until the key is rotated, and
      ${link(16194)} and ${link(18895)}, which ask for a written proposal rather than code.
    </div>
`);

/* ---------- F. ready queue ---------- */
const readyRow = (id, title, why, slug, tier) =>
`          <tr>
            <td class="c-id">${link(id)}</td>
            <td class="c-title">${title}
              <span class="why">${why}</span>
              <span class="slug">${slug}</span>
            </td>
            <td class="c-tier"><span class="chip chip-${tier}">${tier === "opus" ? "Opus" : "Fable"}</span></td>
          </tr>`;

repBlock("ready queue",
  '    <h2>Ready queue <span class="count">3 to work &middot; 3 held</span></h2>',
  "  </section>\n\n  <section>\n    <h2>Blocked on answers",
`    <h2>Ready queue <span class="count">6 to work &middot; 2 held</span></h2>
    <p class="section-intro">
      All six came out of batch 15 and all are Opus tier. Ordered by estimated review minutes, cheapest
      first &mdash; the three numbers on each row are review minutes, test minutes and token load.
      Test minutes carry the hardware cost, which is why two label-printing cards cost more to test than
      to review. Held cards sort to the bottom and are not waiting on triage.
    </p>
    <div class="tablewrap">
      <table>
        <thead>
          <tr><th scope="col">Card</th><th scope="col">Work</th><th scope="col">Tier</th></tr>
        </thead>
        <tbody>
${readyRow(16936, "Unable to enter colon when entering actual time in Overtime",
  "HR &gt; My Overtime View rejects the colon when recording actual time against approved overtime. Acceptance criteria state the wanted reading outright &mdash; accept colons and interpret as hours:minutes &mdash; so it is one control's accepted characters plus the parse behind it. " + link(17278) + " is blocked on questions on the same screen; read those first in case both move together.",
  "20 review &middot; 45 test &middot; 60k &middot; no version set (run default) &middot; 16936-overtime-actual-time-colon", "opus")}
${readyRow(19994, "Force Supplier Return Stock Room",
  "New setting listing stock rooms that are not expired or deleted, storing the stock room <strong>code</strong> while the combo shows the description. When set, Return To Supplier opens with that stock room selected and the control disabled, and the &lsquo;only search this stock room&rsquo; box disabled and ticked. Fully specified &mdash; population filter, stored value, default and both control states are all on the card.",
  "30 review &middot; 45 test &middot; 80k &middot; base 11.19 &middot; 19994-force-supplier-return-stock-room", "opus")}
${readyRow(20035, "Separate Goods In Label Copy Configuration to Fully Tracked and Count Only",
  "One setting becomes two, so Fully Tracked and Count Only stock can print a different number of goods-in labels. Both default to 1. <strong>One assumption to confirm on delivery:</strong> the card does not say what happens to a site's existing single value, and the only non-destructive reading is to carry it into both.",
  "30 review &middot; 120 test &middot; 80k &middot; no version set (run default) &middot; 20035-split-goods-in-label-copies", "opus")}
${readyRow(18677, "BAW - New engineer added is by default available for all areas on all days",
  "A new engineer with auto-suggest covers every area on every day until somebody edits and saves each day against them; the reporter lost two hours to it. <strong>The card offers two solutions and ranks them</strong> &mdash; no coverage by default where areas exist for other engineers, or, &ldquo;if the above is complex&rdquo;, a warning on save. That pre-authorised fallback is why this is queued rather than sent back for a decision. The risk is that &lsquo;covers everything&rsquo; may be implicit in the absence of restriction rows, which is what decides between the two.",
  "45 review &middot; 90 test &middot; 120k &middot; no version set (run default) &middot; 18677-new-engineer-area-coverage-default", "opus")}
${readyRow(19983, "Additional Report - Option to not run the report immediately until filters are applied",
  "A Reports configuration setting, &lsquo;Automatically run additional reports when first opened&rsquo;, default Yes. Set to No, the report waits until filters have been populated. Default preserves today's behaviour, so the blast radius is a single branch on the form's initial load.",
  "45 review &middot; 45 test &middot; 100k &middot; base 11.19 &middot; 19983-additional-report-defer-first-run", "opus")}
${readyRow(20034, "Sold Label Printing on Stock Allocation",
  "Sold Labels identify stock reserved for a customer at sites not using WAS, but today one prints only when a field call is booked &mdash; which does not match the sales process customers are trained in, so allocated stock sits in the warehouse unlabelled. Adds a setting choosing Field Call (current, the default) or Stock Allocation. <strong>The one thing to watch:</strong> stock reaches a sale by more than one route, and booking in against a back-ordered sale already prints a label, so the work is picking the trigger points without printing twice.",
  "60 review &middot; 240 test &middot; 150k &middot; needs a label printer to test &middot; no version set (run default) &middot; 20034-sold-label-on-stock-allocation", "opus")}
${readyRow(19740, "Reliant - Add support to auto book field calls for marketplace orders using shipping options",
  "<strong>Classified and held only because the Fable budget is nearly spent</strong> &mdash; adding <code>cocoder-ready-fable</code> releases it, and it should not be triaged again. A marketplace setting for the auto-book method, defaulting to Preferred Carrier and Area Management, with shipping options as the alternative; at web order creation, check the basket for a shipping option, add the shipping option product if one is found and flag the order not to auto book if none is. Fable because it spans marketplace config, order creation, shipping options and the auto-book flag, and the card leaves the lookahead setting optional.",
  "120 review &middot; 240 test &middot; 300k &middot; base 11.19 &middot; <strong>held: Fable budget</strong>", "fable")}
${readyRow(14731, "Reliant - Market Place Future Dates",
  "<strong>Held on two independent human instructions:</strong> Billing reads <em>To Quote</em>, so the billing gate gives a hard no, and the Coding Version field literally reads <code>DO NOT START</code>. Neither is this tooling's to move. Triaged and written up anyway, because that is allowed on a held card and an estimate is most useful on something awaiting a quote. Mirakl discount prices carry a date range, but NCompass only sets the start date when the promo begins, so Tesco and B&amp;Q cannot review a discount before it goes live. Worth checking whether the Euronics Evolution path already does this before scoping.",
  "90 review &middot; 180 test &middot; 200k &middot; <strong>held: awaiting a quote</strong>", "fable")}
        </tbody>
      </table>
    </div>
`);

/* ---------- G. 13344 row in the other-dev table ---------- */
rep("13344 otherdev row",
  `            <td class="c-title">Order vanishes after WorldPay card payment on invoicing
              <span class="why">Reproduction requires a live EFT terminal (Ocius P400/WorldPay) and card transaction hardware.</span>`,
  `            <td class="c-title">Invoicing an order with a card payment loses the order after payment is taken
              <span class="why"><strong>Retested in 11.17 on 28 Aug and it still occurs</strong> &mdash; the retest earlier batches asked for. Reproduction needs a live EFT terminal (Ocius P400/WorldPay) and a real card transaction, so this automation can neither reproduce it nor confirm a fix. Money is taken, receipts print, and neither order nor invoice is saved. Open since at least 10.27 and never investigated; the log pins the sequence to <code>frmInvoice</code>, <code>cmdAddPayment_Click</code> through <code>cmdConfirm</code>. Estimated 90 min review, 300 min test &mdash; the test figure is terminal setup, not change size.</span>`);

/* ---------- H. other-dev heading count ---------- */
rep("otherdev heading",
  '    <h2>Another developer <span class="count">9 items</span></h2>',
  `    <h2>Another developer <span class="count">10 items</span></h2>
    <p class="section-intro">
      A reason is commented on every card. Removing the <code>cocoder-other-dev</code> tag sends one
      back to the queue &mdash; which is worth knowing for ${link(19760)}, whose tag has now come off
      twice.
    </p>`);

/* ---------- I. routing note ---------- */
rep("routing note",
  `That session bounced
        <a href="${WI}19740">19740</a> (Amazon/eBay auto-booking) and
        <a href="${WI}20033">20033</a> (WooCommerce order import) back here on Area = NCompass, though both
        titles read as sync work &mdash; the areas may be misfiled.`,
  `That session bounced
        <a href="${WI}19740">19740</a> and
        <a href="${WI}20033">20033</a> (WooCommerce order import) back here on Area = NCompass.
        <strong>19740 is settled:</strong> checked from the NCompass checkout it routes here at high
        confidence on its area, and the card has since been rewritten from an Amazon/eBay investigation
        into a marketplace auto-booking spec, so it is genuinely this queue's work.`);

/* ---------- J. provenance ---------- */
repBlock("provenance", '  <dl class="prov">', "  </dl>",
`  <dl class="prov">
    <div>
      <dt>Today</dt>
      <dd>Batch 15 (NCompass): queue cleared &middot; 6 queued, 2 routed, 2 held</dd>
    </div>
    <div>
      <dt>This week</dt>
      <dd>7.1M of ~9.4M (76%) &middot; Fable 90% of its own 3.75M &middot; resets Mon 15:59</dd>
    </div>
    <div>
      <dt>Triage queue</dt>
      <dd><strong>Clear</strong> &middot; nothing eligible remaining</dd>
    </div>
    <div>
      <dt>Worker status</dt>
      <dd>Stopped &middot; 6 Opus cards ready if restarted</dd>
    </div>
`);

fs.writeFileSync(P, h);
console.log("APPLIED (" + applied.length + "): " + applied.join(", "));
console.log("FAILED  (" + failed.length + "): " + (failed.join(", ") || "none"));
console.log("size=" + fs.statSync(P).size);
