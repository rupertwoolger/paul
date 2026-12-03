// Emits <nn>-desc.html, <nn>-repro.html, <nn>-actual.html for each bug below.
const fs = require("fs");
const path = require("path");
const out = __dirname;

const preamble = "<p><strong>Unconfirmed.</strong> Found by reading the code of release 11.19 while drafting the Products user guide (card 20595), not by using the screen. Please close as No Fault if it does not stand up on a live system.</p>";

const bugs = [
  {
    key: "01",
    title: "Claimback Enquiry: Output > Preview/Print ignore the Credited/Uncredited tick boxes and print the Claimed status as the Credit Status",
    desc: `<p><code>frmClaimback_Enquiry.RunReport</code> builds the Crystal selection for <code>ClaimBacks.rpt</code> from the screen's filters. The Credited / Uncredited pair is applied to the on-screen list (<code>UpdateQuery_Results</code>, <code>PR.SupplierInvoiceItemCode</code> tests) but in <code>RunReport</code> the equivalent selection lines are commented out (lines 548-555), so the printed report always includes both credited and uncredited claims regardless of the tick boxes.</p>
<p>In addition, line 547 sets the report parameter with the wrong variable: <code>.set_Formulas(7, $"param_CreditStatus=""{ClaimedStatus}""")</code> - it should be <code>{CreditStatus}</code>. The report header therefore shows the Claimed/Unclaimed choice under the Credit Status caption.</p>
<p>Expected: the report honours the same Credited/Uncredited filter as the list, and its Credit Status parameter reflects those tick boxes.</p>`,
    repro: `<ol><li>Products &gt; Claimbacks / Price Repositions &gt; Claimback Enquiry.</li><li>Untick <strong>Credited</strong>, leave <strong>Uncredited</strong> ticked, click <strong>Search</strong> - the list shows only uncredited claims.</li><li>Click <strong>Output &gt;</strong> &gt; <strong>All Listed</strong> &gt; <strong>Preview</strong>.</li></ol>`,
    actual: `<p>The preview includes credited claims as well, and the Credit Status shown in the report header reads the Claimed/Unclaimed choice (e.g. "[Both Claimed/Unclaimed]") rather than "[Uncredited]".</p>`
  },
  {
    key: "02",
    title: "Approve Field Call Carrier Charges: Extra Cost and Extra Cost Description typed into the list are not saved on approval",
    desc: `<p><code>frmFieldCallApproveFieldCalls.Update_GridSize</code> makes the <strong>Base Cost Ex Vat</strong>, <strong>Extra Cost Ex Vat</strong>, <strong>Extra Cost Description</strong> and <strong>Total Ex Vat</strong> columns editable (<code>ReadOnly = False</code>), and <code>dgFieldCallCostings_CellEndEdit</code> recalculates the total from base + extra. But <code>ValidateSelected</code> captures only <code>TOTAL EX VAT</code> into <code>FieldCallGrid.Amount</code>, and <code>MarkAsApproved</code> writes only <code>CarrierInvoiceApprovedEx</code>/<code>CarrierInvoiceApprovedVAT</code>, <code>ChargeApprovedDateNum</code>, <code>ChargeApprovedSalespersonCode</code> and <code>ApprovalNotes</code>. <code>CarrierSundryCostEx</code> and <code>CarrierSundryCostDescription</code> are never updated.</p>
<p>Because the query derives Base Cost as <code>CarrierInvoiceApprovedEx - CarrierSundryCostEx</code>, an edited extra cost is silently folded into the base cost after approval and the typed description is lost.</p>
<p>Expected: either the extra cost and its description are saved with the approval, or those two columns are read-only so the user is not invited to type into them.</p>`,
    repro: `<ol><li>Products &gt; Purchase Invoicing &gt; Approve Field Call Carrier Charges for Payment.</li><li>Choose an Approval Salesperson. On an unapproved row, type 5.00 into <strong>Extra Cost Ex Vat</strong> and "Congestion charge" into <strong>Extra Cost Description</strong>.</li><li>Highlight the row and click <strong>Mark as Approved</strong>, then <strong>Search</strong>.</li></ol>`,
    actual: `<p>The row shows Approved with the total including the 5.00, but Extra Cost Ex Vat is back to its previous value (the 5.00 now appears inside Base Cost) and the Extra Cost Description is blank.</p>`
  },
  {
    key: "03",
    title: "Approve Field Call Carrier Charges: a rejected field call cannot be approved afterwards, and the refusal message and the rejection title are wrong",
    desc: `<p><code>frmFieldCallApproveFieldCalls.ValidateSelected</code> refuses any selected row whose <strong>Approval Status</strong> is not "-", with the message "Some entries in this list include already approved field calls". A rejected call shows "Rejected" in that column, so it is refused too - yet <code>MarkAsApproved</code> deliberately clears <code>RejectedDatenum</code> and <code>ChargeRejectedSalespersonCode</code>, which only makes sense if approving a previously rejected call was intended.</p>
<p>Two smaller faults in the same routines: <code>UpdateRejection</code> shows its error dialog with the title "Mark field call entries as Approved" (should say Rejected), and the same <code>ValidateSelected</code> is used for both buttons so its dialog title always says "Mark Selected field call entries as Approved" even when the user clicked <strong>Mark as Rejected</strong>.</p>
<p>Expected: either rejected calls can be re-approved (validation allows status "Rejected" for the approve path), or the message says the entry is already rejected; and the rejection path uses its own titles.</p>`,
    repro: `<ol><li>Products &gt; Purchase Invoicing &gt; Approve Field Call Carrier Charges for Payment; choose an Approval Salesperson.</li><li>Highlight an unapproved row and click <strong>Mark as Rejected</strong>.</li><li>Tick <strong>Rejected</strong> in the Status filters, Search, highlight that row and click <strong>Mark as Approved</strong>.</li></ol>`,
    actual: `<p>A message titled "Mark Selected field call entries as Approved" says "Some entries in this list include already approved field calls" and nothing is approved. There is no way to reverse a rejection from this screen.</p>`
  },
  {
    key: "04",
    title: "Supplier Ledger and Suppliers with Unallocated Ledger Credits: prompts refer to a Customer on supplier screens",
    desc: `<p>Cosmetic. Two prompts on supplier-side ledger screens still use customer wording:</p>
<ul>
<li><code>frmLedgerSupplierUnallocatedCredits.cmdLedger_Click</code>: clicking <strong>Ledger...</strong> with no row highlighted shows "Please select a Customer" (the sibling <strong>Supplier Details...</strong> button correctly says "Please select a Supplier").</li>
<li><code>frmLedger.cmdPayment_Click</code>, supplier-mode branch: clicking <strong>Payment...</strong> with no supplier chosen shows "Please select the Customer making the Payment".</li>
</ul>
<p>Expected: "Please select a Supplier" / "Please select the Supplier to pay".</p>`,
    repro: `<ol><li>Products &gt; Purchase Invoicing &gt; Suppliers With Unallocated Ledger Credits; with no row highlighted click <strong>Ledger...</strong>.</li><li>Products &gt; Purchase Invoicing &gt; Supplier Ledger; with no supplier chosen click <strong>Payment...</strong>.</li></ol>`,
    actual: `<p>Step 1 shows "Please select a Customer". Step 2 shows "Please select the Customer making the Payment".</p>`
  },
  {
    key: "05",
    title: "Purchase Order Request: a duplicate POR Number is reported but the request is still sent for approval",
    desc: `<p><code>frmPurchaseOrderRequest.Valid</code> checks for another request with the same <code>PurchaseOrderRequestNumber</code> and shows "A Purchase Order Request with number '...' already exists. Please enter a different number." - but the branch never sets <code>fail = True</code>, so <code>Valid</code> still returns True and <code>cmdSendIt_Click</code> goes on to save the request with status Closed Pending Approval and offers to print it.</p>
<p>Expected: the duplicate-number message blocks the send, as the message implies, and focus returns to the POR Number box.</p>`,
    repro: `<ol><li>Products &gt; Purchase Ordering &gt; New Purchase Order Request. Note the POR Number allocated, add an item, click <strong>Confirm</strong>.</li><li>Open New Purchase Order Request again, overtype the POR Number with the number from step 1, add an item, click <strong>Send for Approval</strong> and answer Yes.</li></ol>`,
    actual: `<p>The duplicate-number message appears, but after dismissing it the request is sent for approval anyway (the print prompt follows and the screen closes). Pending Purchase Order Requests then lists two requests with the same number.</p>`
  },
  {
    key: "06",
    title: "Purchase Order screen: Refresh Status button shows 'This feature is not currently available'",
    desc: `<p><code>frmPurchaseOrder.Editable</code> setter (line 458) renames <code>cmdSendIt</code> to <strong>Refresh Status</strong> once an order has been placed and enables it when the supplier supports an EDI order-status request. <code>cmdSendIt_Click</code> (lines 2211-2233) handles the non-editable case with the <code>Else</code> branch, which shows "This feature is not currently available - please contact Support for assistance" (title "Refresh Purchase Order Status"). The comment on line 2231 reads "This should now refresh the order status".</p>
<p>Expected: the button refreshes the order status from the supplier, or is hidden until that is implemented so it does not generate support calls.</p>`,
    repro: `<ol><li>Open a purchase order that has been placed (Ordered) with a supplier whose EDI integration supports order-status requests.</li><li>Click <strong>Refresh Status</strong>.</li></ol>`,
    actual: `<p>A message "This feature is not currently available - please contact Support for assistance" appears and nothing is refreshed.</p>`
  },
  {
    key: "07",
    title: "Purchase Order screen: Edit Quantity... button is permanently disabled",
    desc: `<p><code>frmPurchaseOrder.Designer.vb</code> line 237 sets <code>cmdEdit.Enabled = False</code> and nothing in the solution ever enables it. The handler <code>cmdEdit_Click</code> (line 3384) is fully written - it prompts "Please enter the new quantity:" and applies it to the selected lines - and carries the comment "Code for once the Edit button is enabled".</p>
<p>Expected: the button is enabled while the order is editable, or removed so the guide does not have to explain a greyed-out button.</p>`,
    repro: `<ol><li>Products &gt; Purchase Ordering &gt; New Purchase Order; create an order and add a product.</li><li>Highlight the line under Items on Order and look at <strong>Edit Quantity...</strong>.</li></ol>`,
    actual: `<p>The button is greyed out and cannot be clicked, whatever the state of the order or the selection.</p>`
  },
  {
    key: "08",
    title: "Purchase Order screen: changing the Delivery Type filter under Items Requested does not refresh the list",
    desc: `<p><code>frmPurchaseOrder.cmbDeliveryType_SelectedIndexChanged</code> (line 4038) has no <code>Handles</code> clause and is never attached with <code>AddHandler</code>. The chosen delivery type is read by <code>UpdateQuery_PORItems_DataLoad</code> (line 1222), so it takes effect the next time some other filter causes a refresh, but changing the list on its own does nothing.</p>
<p>Expected: choosing a delivery type refreshes Items Requested like the other filters on that panel do.</p>`,
    repro: `<ol><li>Open a new purchase order with requested items showing under Items Requested, including at least one direct-delivery request.</li><li>Change the <strong>Delivery Type</strong> list.</li></ol>`,
    actual: `<p>The list does not change until another filter (for example a Sales/Service tick box) is toggled, at which point the delivery type is applied as well.</p>`
  },
  {
    key: "09",
    title: "Purchase Order screen: the centrally/locally ordered permission check tests an unloaded product",
    desc: `<p><code>frmPurchaseOrder.VerifyPermissionToAddItem(liCode)</code> (lines 970-986) creates <code>Dim product As New Product(GetDb, Settings, GUIMessage)</code> but never calls <code>product.Load(liCode)</code>. It then reads <code>product.CentrallyOrdered</code> and <code>product.Summary</code> from the empty object, so the checks against <code>Settings.PO_PermitCentralOrdering</code> / <code>PO_PermitLocalOrdering</code> are made on default values rather than the product being added, and the two refusal messages ("The Product ... is a Centrally Ordered item, and you do not have permission to order it" / "... is not a Centrally Ordered item ...") name a blank product.</p>
<p>Expected: the product is loaded before its Centrally Ordered flag is tested, so users without central-ordering permission cannot add centrally ordered products (and vice versa).</p>`,
    repro: `<ol><li>Log in as a user whose configuration denies central ordering (Permit Central Ordering = No) but allows local ordering.</li><li>Open a new purchase order and use <strong>Add...</strong> to add a product flagged as Centrally Ordered.</li></ol>`,
    actual: `<p>Expected the "is a Centrally Ordered item, and you do not have permission to order it" refusal. The outcome depends on the unloaded object's default flag, so either every product is refused with a blank name or none is - not the product-specific check the code intends.</p>`
  },
  {
    key: "10",
    title: "Create New Purchase Order: the EDI Location Code boxes never appear",
    desc: `<p><code>frmPurchaseOrderNew.cmbSupplier_Leave</code> (lines 416-425) is the only code that shows <code>labEDIOrderingLocationID</code>, <code>labEDIDeliveryLocationID</code>, <code>txtEDIOrderingLocationID</code> and <code>txtEDIDeliveryLocationID</code> for an EDI supplier, but it has no <code>Handles</code> clause and is never attached. <code>Start</code> (lines 211-214) explicitly hides all four. The <code>EDIOrderingLocationID</code> / <code>EDIDeliveryLocationID</code> properties return an empty string while their boxes are invisible, so <code>ConfirmNew</code> and <code>ConfirmNewChild</code> always receive empty location codes, and <code>SetChildMode</code>'s copy of the parent's codes (lines 250, 260) is discarded.</p>
<p>Expected: for a supplier whose EDI integration uses location codes, the two Location Code boxes are shown after the supplier is chosen and their values are saved on the order.</p>`,
    repro: `<ol><li>Products &gt; Purchase Ordering &gt; New Purchase Order.</li><li>Choose a supplier configured for EDI ordering with location codes and move to the next box.</li></ol>`,
    actual: `<p>No Location Code boxes appear; the order is created with blank ordering and delivery location codes.</p>`
  },
  {
    key: "11",
    title: "Purchase Order screen: Tradeplace direct-delivery address checks look up the wrong supplier record",
    desc: `<p><code>frmPurchaseOrder.isTradeplaceIntegration(MandSuppCode)</code> (lines 3077-3084) ignores its parameter and queries <code>GetLongField(GetDb, "ManfSupp", "EDIType", "Code=" &amp; Me.Code, ...)</code> - i.e. the ManfSupp row whose Code equals the purchase order's own code. The only caller (line 2892, inside <code>SendIt</code>) passes <code>Me.SupplierCode</code>. The result decides whether <code>ValidateTradeplaceDeliveryDetails</code> runs its telephone / town / email / postcode checks on a Deliver-Direct-To-Customer order.</p>
<p>Expected: <code>Code=" &amp; MandSuppCode</code>, so the Tradeplace checks fire for Tradeplace suppliers and only for them.</p>`,
    repro: `<ol><li>Create a purchase order for a Tradeplace supplier with <strong>Deliver Direct To:</strong> ticked and a customer whose address has no telephone number.</li><li>Add a product and use <strong>Complete &amp;&amp; Send</strong> &gt; Save Order and Send Now via Integration.</li></ol>`,
    actual: `<p>The "must include a Telephone Number" check is skipped (or fires for a non-Tradeplace supplier) depending on which unrelated ManfSupp row happens to share the purchase order's code.</p>`
  },
  {
    key: "12",
    title: "Purchase Order screen: the missed-savings count is inflated in normal (non-summary) mode",
    desc: `<p><code>frmPurchaseOrder.dgPOItems_ReviewPossibleSavings</code> (lines 1392-1400). In summary mode the loop filters on <code>x.LICode = objOrderProduct.LICode</code>; in normal mode it loops every <code>PurchaseOrderItemSummary</code> row and tests only <code>row.UnitCostPrice &gt; objOrderProduct.BestCostPriceCurrentQuantity</code> with no product filter, so every line on the order whose unit cost exceeds <em>this</em> product's best price is counted against this product. On a multi-product order the "x N" missed-savings figure and the "savings exist for N items in this order" prompt on completion are overstated.</p>
<p>Expected: the non-summary branch filters on the same LICode as the summary branch.</p>`,
    repro: `<ol><li>With Use Summary Mode unticked, create a purchase order with two different products: A at a unit cost above its best cost price, B at its best price but with a unit cost higher than A's best price.</li><li>Read the "* Review" / missed-savings counters and click <strong>Complete Order</strong>.</li></ol>`,
    actual: `<p>The missed-savings count reports 2 (and the completion prompt says savings exist for 2 items) although only product A is above its best price.</p>`
  },
  {
    key: "13",
    title: "Purchase Order screens: cosmetic caption and message faults",
    desc: `<p>Several small faults on <code>frmPurchaseOrder</code> / <code>frmPurchaseOrderNew</code>, grouped here:</p>
<ul>
<li><code>frmPurchaseOrder.Designer.vb</code> line 487: the group box shown in Batch Add mode (holding Add To Order / Remove / Normal Mode) is captioned <strong>"Frame2"</strong>.</li>
<li>Complete Order menu caption "Save Order and Send Now via Integration Now" has a duplicated "Now".</li>
<li><code>ctlItemGrid_MoveToNewPurchaseOrderRequested</code> line 4156: <code>GUIMessage.ShowError(Me.Text, "You can't completely empty the purchase order.")</code> - arguments are (message, title) everywhere else, so the window title appears as the message body and the explanation becomes the dialog caption.</li>
<li><code>SubmitBatchFromList</code> line 746: the singular/plural verb for "There ... products that did not have a cost price" is taken from <code>notProductCount</code> instead of <code>lstErrors.Count</code>, giving "There was 3 products ... so was ignored".</li>
<li><code>CheckLockAndLock</code> line 630: the edit-lock refusal says "ask the other user to close the sale" on a purchase order.</li>
<li><code>frmPurchaseOrderNew.Valid</code> line 309 builds <code>PurchaseOrderNumber Like '&lt;typed&gt;'</code> without <code>CleanString</code>, so a PO number containing an apostrophe throws on this screen (the same check in <code>frmPurchaseOrder.Valid</code> line 1905 is escaped).</li>
<li><code>cmdPrintPDF_Click</code> (1967-1969) and <code>cmdSendIt_Click</code> (2223-2228) set menu items' Enabled after calling <code>.Show</code>; and <code>RenameMenuPrint</code> unconditionally re-enables Email PDF, undoing the ordered/filter check.</li>
</ul>`,
    repro: `<ol><li>New Purchase Order &gt; <strong>Batch Add</strong>: read the caption of the group holding Add To Order.</li><li>Click <strong>Complete Order</strong> and read the first menu entry.</li><li>Select every line on an order, right-click &gt; Move to new Purchase Order...</li><li>On Create New Purchase Order, type a PO number containing an apostrophe and click Create.</li></ol>`,
    actual: `<p>1: "Frame2". 2: "Save Order and Send Now via Integration Now". 3: a dialog captioned "You can't completely empty the purchase order." whose body is the window title. 4: an unhandled SQL error.</p>`
  },
  {
    key: "14",
    title: "Purchase Invoice: the maximum invoice confirmation value is not enforced when Check totals match is on",
    desc: `<p><code>frmSupplierInvoiceEdit.GetInvoiceTotal</code> (lines 1238-1245) reads the total from the <code>labInc</code> label with <code>IsNumeric(labInc.Text)</code>. <code>UpdateQuery_InvoiceItems</code> (line 626) appends " (expected n.nn)" to that label whenever <code>mySupplierInvoice.CheckTotals</code> is true, so the text is not numeric, <code>GetInvoiceTotal</code> returns 0, and the <code>If GetInvoiceTotal() &gt; MaximumInvoice</code> test in <code>Confirm</code> (line 1164) never fires. <code>Settings.Security_PurchaseInvoice_MaximumInvoiceConfirmationValue</code> ("Maximum Purchase Invoice Confirmation Value") is therefore only enforced on invoices entered with Check totals match off - which is the opposite of the default.</p>
<p>Expected: the total is taken from the invoice object or the summed grid, not from a display label, so the ceiling applies to every invoice.</p>`,
    repro: `<ol><li>Set Maximum Purchase Invoice Confirmation Value to 100 for the workstation.</li><li>Products &gt; Purchase Invoicing &gt; New Purchase Invoice with <strong>Check totals match</strong> ticked and Invoice total ex 1000; Create.</li><li>Add a 1000.00 sundry line and click <strong>Confirm</strong>.</li></ol>`,
    actual: `<p>The invoice is confirmed. Repeating with Check totals match unticked gives the expected "This invoice exceeds the maximum value that can be confirmed on this workstation" and saves it for later.</p>`
  },
  {
    key: "15",
    title: "Purchase Invoice: Confirm && New... on an already-confirmed invoice just closes the screen",
    desc: `<p><code>frmSupplierInvoiceEdit.SetUpFromSupplierInvoice</code> (lines 236-249) hides Add, Add Now, Remove, Close for later and the tab strip for a Confirmed invoice but leaves <strong>Confirm &amp;&amp; New...</strong> visible. <code>Confirm(True)</code> (lines 1127, 1228-1231) starts with <code>If cmdAdd.Enabled Then ... Else Me.Close()</code>; <code>cmdAdd.Enabled</code> is False on a Confirmed invoice, so the button closes the window and never opens the new invoice its caption promises.</p>
<p>Expected: the button is hidden on a confirmed invoice (like its neighbours), or it opens a new invoice for the same supplier.</p>`,
    repro: `<ol><li>Products &gt; Purchase Invoicing &gt; Purchase Invoice Enquiry; open a confirmed invoice with <strong>Display...</strong>.</li><li>Click <strong>Confirm &amp;&amp; New...</strong>.</li></ol>`,
    actual: `<p>The invoice screen closes and no new purchase invoice is started.</p>`
  },
  {
    key: "16",
    title: "Add Item to Purchase Invoice: the debit-note value validation can never fail",
    desc: `<p><code>frmSupplierInvoiceItemEdit.Valid</code> line 295 and <code>DebitNoteValueEx</code> (lines 191-200) do <code>CurrTotal = Split(labDebitOutstanding.Text, " ")</code> and then test <code>IsNumeric(UBound(CurrTotal))</code> / <code>CDec(UBound(CurrTotal))</code>. <code>UBound</code> returns the array's upper index, always numeric, so the check "Please enter a valid value for the Debit Note, or untick the Debit Note option" (line 296) can never trigger, and <code>DebitNoteValueEx</code> returns a word count rather than a money value. Both should read <code>CurrTotal(UBound(CurrTotal))</code>.</p>`,
    repro: `<ol><li>On a purchase invoice, Add From Delivery a fully-tracked item whose delivered cost differs from the invoice price, so <strong>Raise debit note(s) for price difference</strong> is available.</li><li>Tick it, leave the claims grid with no amount, click <strong>Confirm</strong>.</li></ol>`,
    actual: `<p>No "Please enter a valid value for the Debit Note" message; the line is accepted with whatever the grid holds.</p>`
  },
  {
    key: "17",
    title: "Add Invoice Files to Process: files added with Process Now show Add Type 'Unknown', and the source-code sentinel is 999 not -999",
    desc: `<ul>
<li><code>frmPurchaseInvoices_AddNew.dgFiles_CellFormatting</code> (lines 225-238) maps <code>ncAuto_Unprocessed</code> to "Auto AI" and <code>ncManual_Unprocessed</code> to "Manual". When <strong>Process Now</strong> is ticked the flag written is <code>ncAuto_Processing</code>, so every row just added is labelled <strong>Unknown</strong>.</li>
<li><code>AddFiles</code> line 188: <code>If lngSupplierInvoiceSourceCode &lt;&gt; 999 AndAlso ...ncAuto_Processing Then Await Sweep_ProcessAutoInvoices(...)</code>. The sentinel elsewhere is -999; as written a genuine source code of 999 would skip processing and a failed add (-999) would be processed.</li>
<li>Same routine: <code>obj.AddNewInvoiceFile(...).Result</code> blocks the UI thread inside an <code>Async Sub</code> (line 176).</li>
</ul>`,
    repro: `<ol><li>Products &gt; Purchase Invoicing &gt; Invoice Assistant &gt; Add Invoice Files to Process.</li><li>Select a supplier set up for automatic processing, tick <strong>Process Now</strong>, click <strong>Add Invoice(s)...</strong> and choose a PDF.</li></ol>`,
    actual: `<p>The added row's Add Type column reads "Unknown" instead of "Auto AI".</p>`
  },
  {
    key: "18",
    title: "Process Invoice Files: the Mark As Sundry button is never shown",
    desc: `<p><code>frmSupplierInvoiceAutoMatchReview.Designer.vb</code> line 607 sets <code>cmdRowSundry.Visible = False</code> and nothing in the code makes it visible (the only reference is its handler at line 299). The handler toggles <code>IsSundry</code> on the selected lines and the downstream <code>AddSourceRowsToInvoice</code> honours the flag by adding the line as a sundry, so the feature exists but cannot be reached. Related: <code>cmdRowReject_Click</code> (lines 285-297) computes a sundry-aware value for <code>AddToInvoice</code> and then unconditionally overwrites it on line 293, so a sundry line that is Ready for Review is skipped regardless.</p>
<p>Expected: the button is visible when a file's lines are shown, so an invoice line that is not a product (carriage, fuel surcharge) can be included as a sundry.</p>`,
    repro: `<ol><li>Products &gt; Purchase Invoicing &gt; Invoice Assistant &gt; Process Invoice Files; select an auto-processed file with a carriage line the assistant could not match.</li><li>Look for a way to include that line as a sundry.</li></ol>`,
    actual: `<p>There is no Mark As Sundry button; the line can only be skipped and added by hand on the purchase invoice afterwards.</p>`
  },
  {
    key: "19",
    title: "Purchase Invoice screens: cosmetic and focus faults",
    desc: `<ul>
<li><code>frmSupplierInvoiceNew.Valid</code> line 437: the duplicate invoice number message is followed by <code>SetFocus2(cmbSupplier)</code> instead of the Invoice Number box.</li>
<li><code>frmSupplierInvoiceNew_DoubleClick</code> (360-362): double-clicking the form background shows a message box containing the raw supplier code - debug code.</li>
<li><code>frmSupplierInvoiceEdit.AddItem</code> lines 985, 995, 1010: the Field Calls and Recurring Charges "please select" messages focus <code>dgClaims</code> (the Claim Credits grid).</li>
<li><code>frmSupplierInvoiceEdit.Start</code> line 203: the Purchase Order initial filter assigns a <code>ListItem</code> to <code>cmbDeliveryRef.SelectedValue</code> (the Delivery branch on line 199 correctly uses <code>SelectedItem</code>); the failure is swallowed, so a PO-based hand-over from Create leaves the list unset.</li>
<li><code>frmSupplierInvoiceEdit</code> lines 1268 and 1311: missing space - "value of 3sundry items", "remove 3items".</li>
<li><code>frmPurchaseInvoices_AddNew</code>: the "Please select a supplier." dialog is titled "Add New Files", the error dialog is titled "Add Files" and reads "NCompass encounted errors" (line 202); the form itself is titled "Purchase Invoice Assistant - Add Files For Processing".</li>
</ul>`,
    repro: `<ol><li>New Purchase Invoice: enter an Invoice Number that already exists for the supplier and click Create - note where the cursor lands.</li><li>Double-click an empty part of the New Purchase Invoice screen.</li><li>On a purchase invoice, Remove three items and read the confirmation.</li></ol>`,
    actual: `<p>1: the cursor lands on Supplier. 2: a message box showing a number appears. 3: "remove 3items".</p>`
  },
  {
    key: "20",
    title: "Outstanding Items To Order: Cost Price... with nothing selected shows the Item History message, and the after-sale prompt title reads 'Oustanding'",
    desc: `<p>Cosmetic. <code>frmRequestedItems.cmdCostPrice_Click</code> (line 918) shows "Please select the item to view the history for, and try again" when no line is selected - the message belongs to <strong>Item History...</strong>. The dialog raised after a sale (<code>CheckForItemsToOrder_ContinueAfterItemLoad</code>, lines 685 and 692) is titled "Oustanding Items for ..." / "Oustanding Item for ..." (missing the t in Outstanding).</p>`,
    repro: `<ol><li>Products &gt; Purchase Ordering &gt; Outstanding Items To Order; with no line highlighted click <strong>Cost Price...</strong>.</li><li>With "Offer PO after new sale" on, complete a sale for a product not in stock and read the title of the prompt that follows.</li></ol>`,
    actual: `<p>1: "Please select the item to view the history for, and try again". 2: the prompt is titled "Oustanding Items for NC...".</p>`
  }
];

for (const b of bugs) {
  fs.writeFileSync(path.join(out, b.key + "-desc.html"), preamble + "\n" + b.desc + "\n", "utf8");
  fs.writeFileSync(path.join(out, b.key + "-repro.html"), b.repro + "\n", "utf8");
  fs.writeFileSync(path.join(out, b.key + "-actual.html"), b.actual + "\n", "utf8");
}
fs.writeFileSync(path.join(out, "titles.json"), JSON.stringify(bugs.map(b => ({ key: b.key, title: b.title })), null, 2), "utf8");
console.log("wrote", bugs.length, "bugs");
