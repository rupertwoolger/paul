#!/bin/bash
cd "C:/Users/RupertWoolger/.claude/ncompass-backlog/work/20586" || exit 1
mkdir -p bugs
P='<p><em>Unconfirmed: found by reading the release 11.19 code while drafting the NCompass User Guide (card 20586), not by using the screen. If it does not stand up on a live system, please close it as No Fault.</em></p>'

cat > bugs/b1-desc.html <<'EOF'
<p><strong>Screen:</strong> Issue New Loyalty Card (<code>frmLoyaltyCard_IssueNew</code>), <em>Sales &gt; Loyalty Cards &gt; Issue New Card...</em>.</p>
<p>The <code>NewCardState</code> property setter has two <code>Case newcard_State.CardAlreadyIssued_AnotherCustomer</code> arms and no arm for <code>CardAlreadyIssued_ThisCustomer</code>. The second arm carries the "already been issued to this customer" text but is unreachable, so that state falls through to <code>Case Else</code> and the help label reads <code>&lt;Unknown window state&gt;</code>. <code>cmdConfirm_Click</code> shows <code>labHelp.Text</code> as a message when the state is not Valid, so the user sees the same placeholder in a dialog.</p>
<p>Likely fix: change the second arm to <code>Case newcard_State.CardAlreadyIssued_ThisCustomer</code>.</p>
EOF
cat > bugs/b1-repro.html <<'EOF'
<ol><li>Pick a customer who already holds an issued loyalty card.</li><li>Open <em>Sales &gt; Loyalty Cards &gt; Issue New Card...</em>, <strong>Pick Customer...</strong> that customer.</li><li>Scan or swipe the card already issued to them.</li><li>Read the help line; click <strong>Confirm Card</strong>.</li></ol>
EOF
cat > bugs/b1-actual.html <<'EOF'
<p>Help line reads "&lt;Unknown window state&gt;" and Confirm Card repeats it in a message. Expected: "This card has already been issued to this customer - please use another card if required".</p>
EOF

cat > bugs/b2-desc.html <<'EOF'
<p><strong>Screen:</strong> Loyalty Card Enquiry (<code>frmLoyaltyCard_Enquiry</code>), <em>Sales &gt; Loyalty Cards &gt; Enquiry...</em>.</p>
<p>The <strong>Customer</strong> tick box (<code>chkCustomer</code>) is set by the <code>CustomerCode</code> property setter but never read: the getter returns <code>myCustomerCode</code> regardless of <code>chkCustomer.Checked</code>, and <code>DoSearch</code> filters on <code>Me.CustomerCode &lt;&gt; -999</code>. Unticking the box therefore leaves the <code>IssuedToCustomerCode</code> filter in force. Compare <code>frmWeddingListEnquiry.CustomerCode</code>, whose getter honours its tick box - the intended pattern.</p>
<p>The same screen's <strong>Card</strong> tick box (<code>chkJobNo</code>) is honoured, so the two filters behave differently.</p>
EOF
cat > bugs/b2-repro.html <<'EOF'
<ol><li>Open <em>Sales &gt; Loyalty Cards &gt; Enquiry...</em>; note the list shows all cards.</li><li><strong>Pick Customer...</strong> a customer with one card; the list narrows to it.</li><li>Untick <strong>Customer</strong> and click <strong>Search</strong>.</li></ol>
EOF
cat > bugs/b2-actual.html <<'EOF'
<p>The list stays limited to the picked customer's cards. Expected: unticking Customer removes the filter and all cards are listed again.</p>
EOF

cat > bugs/b3-desc.html <<'EOF'
<p><strong>Screen:</strong> Loyalty Card Administration (<code>frmLoyaltyCard_Admin</code>), <em>Sales &gt; Loyalty Cards &gt; Manage Cards...</em>.</p>
<p>The Details frame contains an <strong>Expired</strong> tick box (<code>chkExpired</code>, tooltip "Click to Expire the rate" - copied from another admin form). No code in the form reads or handles it: <code>cmdSave_Click</code> writes only <code>EarnsPointsUntilDateNum</code> and <code>AllowSpendingToDateNum</code>, <code>LoadEntry</code> never sets it, and <code>UpdateQuery_List</code> always calls <code>UpdateQuery_ADO2_List(listSC, "LoyaltyCard", True)</code> (include expired). Ticking it does nothing.</p>
<p>Either wire it (to <code>LoyaltyCard.Expired</code>, and filter the list) or remove it from the designer so the screen does not offer a control that has no effect.</p>
EOF
cat > bugs/b3-repro.html <<'EOF'
<ol><li>Open <em>Sales &gt; Loyalty Cards &gt; Manage Cards...</em>.</li><li>Highlight a card, click <strong>Edit &gt;</strong>, tick <strong>Expired</strong>, click <strong>Save</strong>.</li><li>Re-select the card.</li></ol>
EOF
cat > bugs/b3-actual.html <<'EOF'
<p>Nothing is saved; the tick box comes back unticked and the card still earns and spends points. Expected: either the card is expired, or the tick box is not there.</p>
EOF

cat > bugs/b4-desc.html <<'EOF'
<p><strong>Screen:</strong> Loyalty Card Administration (<code>frmLoyaltyCard_Admin</code>).</p>
<p><code>txtDescription_KeyPress</code> (handles <code>txtCardNumber.KeyPress</code>) calls <code>cmdSave_Click</code> and then unconditionally <code>cmdCreateNew_Click</code> on Enter. <code>cmdSave_Click</code> is a Sub with no success result, so when validation fails (blank, non-numeric, or duplicate number) the message is shown and <code>cmdCreateNew_Click</code> then runs <code>LoadEntry(-999)</code> and clears <code>txtCardNumber</code>. The user loses the number they typed and cannot correct it.</p>
<p>Likely fix: make the save report success (or check <code>Me.Editing</code> after it - it is set False only on a successful save) and only start a new card when it succeeded.</p>
EOF
cat > bugs/b4-repro.html <<'EOF'
<ol><li>Open <em>Sales &gt; Loyalty Cards &gt; Manage Cards...</em>, click <strong>Create New &gt;</strong>.</li><li>Type a card number that already exists (or letters) and press Enter.</li></ol>
EOF
cat > bugs/b4-actual.html <<'EOF'
<p>The validation message appears, then the Card Number box is emptied and a fresh new card is started. Expected: the message appears and the typed number stays so it can be corrected.</p>
EOF

cat > bugs/b5-desc.html <<'EOF'
<p><strong>Screen:</strong> Loyalty Card Activity (<code>frmLoyaltyCard_Activity</code>), reached from <strong>View Activity...</strong> on Loyalty Card Enquiry.</p>
<p>The <strong>Itemise points earned by item</strong> tick box (<code>chkItemiseEntriesForInvoice</code>) exposes <code>ShowDetailedEntriesForInvoices</code> and re-runs the query on change, but <code>UpdateQuery_Entries</code> calls <code>Me.Card.ActivityForDisplay(True, Me.ShowAllForCustomer)</code> with <code>SummariseInvoiceEntries</code> hard-coded to <code>True</code>. The tick box therefore has no effect; sale entries are always summarised one line per sale.</p>
<p>Likely fix: pass <code>Not Me.ShowDetailedEntriesForInvoices</code> as the first argument.</p>
EOF
cat > bugs/b5-repro.html <<'EOF'
<ol><li>Open Loyalty Card Enquiry, highlight a card that has earned points on a multi-line sale, click <strong>View Activity...</strong>.</li><li>Tick and untick <strong>Itemise points earned by item</strong>.</li></ol>
EOF
cat > bugs/b5-actual.html <<'EOF'
<p>The list does not change; the sale is always one line. Expected: ticked shows one line per item on the sale.</p>
EOF

cat > bugs/b6-desc.html <<'EOF'
<p><strong>Screen:</strong> Wedding List Enquiry (<code>frmWeddingListEnquiry</code>), <em>Sales &gt; Wedding Lists &gt; Wedding List Enquiry...</em>.</p>
<p>The <code>WeddingDateNum</code> read-only property contains <code>DateToNumber(CDate(txtDate.Text))</code> as a bare statement - the result is discarded and the function's return value is left at its default of 0 when <strong>Wedding</strong> is ticked and the date is valid. <code>RunQuery</code> then tests <code>If WeddingDateNum &lt;&gt; -999</code>, which is true for 0, and appends <code>AND WeddingDateNum=0</code>. No list has a date number of 0, so any search with a date typed returns nothing.</p>
<p>Likely fix: <code>WeddingDateNum = DateToNumber(CDate(txtDate.Text))</code> (or <code>Return ...</code>).</p>
EOF
cat > bugs/b6-repro.html <<'EOF'
<ol><li>Create a wedding list with a known wedding date and confirm it.</li><li>Open <em>Sales &gt; Wedding Lists &gt; Wedding List Enquiry...</em>; the list is shown.</li><li>Tick <strong>Wedding</strong>, type that date in <strong>Date</strong>, click <strong>Search</strong>.</li></ol>
EOF
cat > bugs/b6-actual.html <<'EOF'
<p>The list is empty. Expected: the list with that wedding date is shown.</p>
EOF

cat > bugs/b7-desc.html <<'EOF'
<p><strong>Screen:</strong> Wedding List Enquiry (<code>frmWeddingListEnquiry</code>).</p>
<p><code>RunQuery</code> builds <code>" AND Surname Like '" + Surname + "'"</code> from the raw text of <code>txtSurname</code> with no <code>DbSafeString</code> (the loyalty card enquiry on the same menu does use it). A surname containing an apostrophe - O'Brien, D'Souza - closes the string literal early and the query fails with a SQL syntax error. Also worth noting for the fix: with no wildcards the <code>Like</code> is an exact whole-surname match, and the surname is saved through <code>SmartText</code> on the edit screen, so the search is case-insensitive only because of collation.</p>
EOF
cat > bugs/b7-repro.html <<'EOF'
<ol><li>Create and confirm a wedding list with surname O'Brien.</li><li>Open Wedding List Enquiry, tick <strong>Wedding</strong>, type O'Brien in <strong>Surname</strong>, click <strong>Search</strong>.</li></ol>
EOF
cat > bugs/b7-actual.html <<'EOF'
<p>An unexpected error (SQL syntax) rather than a result. Expected: the O'Brien list is found.</p>
EOF

cat > bugs/b8-desc.html <<'EOF'
<p><strong>Screen:</strong> Customer Details, <strong>Hot-links</strong> button &gt; <strong>New Wedding List...</strong> (<code>frmCustomerDetailsR.NewWeddingListToolStripMenuItem_Click</code>).</p>
<p>The handler calls <code>modSales_Functions.WeddingList_New(Me.Code)</code>. That overload (<code>modSales.vb</code>, <code>WeddingList_New(Optional CustomerCode As Long = -999)</code>) builds the <code>WeddingList</code>, sets the customer and does <code>Dim frm As New frmWeddingListEdit(obj)</code> - but never calls <code>ShowCentre(frm)</code> or <code>frm.Show()</code>. The menu-driven overload (<code>&lt;ncMenuCodeFor(modSales_WeddingListsNewWeddingList)&gt;</code>) does call <code>ShowCentre</code>. Setting <code>MdiParent</code> in the form constructor does not make the child visible, so the Hot-links item appears to do nothing and the customer pre-fill is lost.</p>
<p>Likely fix: <code>ShowCentre(frm)</code> in the customer-code overload, matching the menu overload.</p>
EOF
cat > bugs/b8-repro.html <<'EOF'
<ol><li>Open any customer's details (Customer Enquiry &gt; <strong>Details...</strong>).</li><li>Click the <strong>Hot-links</strong> button and choose <strong>New Wedding List...</strong>.</li></ol>
EOF
cat > bugs/b8-actual.html <<'EOF'
<p>No screen opens. Expected: the Wedding List screen opens with this customer already selected.</p>
EOF

cat > bugs/b9-desc.html <<'EOF'
<p><strong>Screen:</strong> Gift Card Details (<code>frmGiftVoucher_Find</code>), <em>Sales &gt; Gift Cards &gt; Gift Card Balance Top-Up...</em> and the gift-card payment step on a sale.</p>
<p>In the <code>GiftVoucherCode</code> property setter, an expired card sets <code>labBalance.BackColor = Color.Red</code>, but the non-expired branch only resets <code>labBalance.ForeColor = Color.Black</code> - <code>BackColor</code> is never restored. Once an expired card has been loaded, every card loaded afterwards in the same screen instance shows its balance on a red background, which reads as "expired".</p>
<p>Likely fix: reset <code>BackColor</code> in the non-expired branch (and use the same colour property in both branches).</p>
EOF
cat > bugs/b9-repro.html <<'EOF'
<ol><li>Open Gift Card Details and scan both barcodes of an expired gift card - balance shows red with "expired".</li><li>Without closing the screen, scan both barcodes of a valid, unexpired card.</li></ol>
EOF
cat > bugs/b9-actual.html <<'EOF'
<p>The valid card's balance is still shown on a red background. Expected: normal colouring for an unexpired card.</p>
EOF

cat > bugs/b10-desc.html <<'EOF'
<p><strong>Screen:</strong> Gift Card Details (<code>frmGiftVoucher_Find</code>).</p>
<p><code>cmdTopup_Click</code> only checks that a card is selected (<code>GiftVoucherCode &lt;&gt; -999</code>) before opening <code>frmLedgerPayment.GiftVoucherTopup</code>. It does not check <code>GiftCard_ExpiryDateForCode</code>, which <code>Valid()</code> does check before a spend. A customer can therefore pay to top up a card that has already expired, and the credit cannot then be spent on a sale ("This Gift Card has expired, and cannot be used"). The screen already knows the card is expired - it shows the balance in red with the date.</p>
<p>Suggested behaviour: refuse the top-up with a message, or warn and ask, when the card's expiry date is before today. Whether a top-up should extend the expiry is a business question worth settling at the same time.</p>
EOF
cat > bugs/b10-repro.html <<'EOF'
<ol><li>Open Gift Card Details and scan both barcodes of an expired gift card (balance shown red with "expired").</li><li>Click <strong>Top up</strong>, enter an amount and take the payment.</li><li>Try to pay for a sale with the card.</li></ol>
EOF
cat > bugs/b10-actual.html <<'EOF'
<p>The top-up is accepted and the balance rises, but the card is refused at the sale as expired. Expected: the top-up is refused (or the user is warned) on an expired card.</p>
EOF

# prepend the unconfirmed paragraph to every description
for f in bugs/b*-desc.html; do
  { echo "$P"; cat "$f"; } > "$f.tmp" && mv "$f.tmp" "$f"
done
ls bugs | wc -l
