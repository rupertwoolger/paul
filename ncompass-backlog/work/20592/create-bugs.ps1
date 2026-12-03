$ErrorActionPreference = 'Continue'
$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT=[Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
Set-Location C:\Work\nc-agent
$out = "C:\Users\RupertWoolger\.claude\ncompass-backlog\work\20592"
$bugDir = Join-Path $out 'bugs'
New-Item -ItemType Directory -Force $bugDir | Out-Null
$fields = "Microsoft.VSTS.Build.FoundIn=1119;Custom.Owner=rhw@findesolutions.com"
$pre = '<p><strong>Unconfirmed.</strong> Found by reading the code of release 11.19 while drafting the Products chapter of the NCompass User Guide (card 20592), not by using the screen. Please close as No Fault if it does not stand up on a live system.</p>'

$bugs = @(
  @{ key='groupings-addall'; title='Groupings: Add All and Remove All buttons are permanently disabled and do nothing';
     desc = $pre + '<p><code>frmGroupsAddRem.Designer.vb</code> creates <code>cmdAddAll</code> ("&amp;Add All &gt;&gt;") and <code>cmdRemoveAll</code> ("&lt;&lt; &amp;Remove All") with <code>Enabled = False</code> (lines 135 and 175), and <code>frmGroupsAddRem.vb</code> has no <code>_Click</code> handler for either. They are visible on the screen (Products &gt; Groupings...) but can never be used. Either wire them (add/remove every listed group for the selected product) or remove them from the designer.</p>';
     repro = '<ol><li>Products &gt; Groupings...</li><li>Pick a product.</li><li>Look at the Add All &gt;&gt; and &lt;&lt; Remove All buttons between the two lists.</li></ol>';
     actual = '<p>Both buttons are greyed out whatever is selected, and there is no code behind them. Expected: either they move every group across, or they are not on the screen.</p>' },
  @{ key='balance-tier'; title='Products > Balance: opens with an Access Denied message for Tier 3 users';
     desc = $pre + '<p>The function <code>modProduct_Balance</code> has <code>DefaultTier = ncTiers.Tier3</code> (<code>SecurityManagementFunctions.vb</code> ~line 2985). Its handler <code>modProducts_Functions.StockBalance</code> calls <code>frmProductBalances.DoStockBalance()</code>, which sets <code>Me.ShowStockValues = True</code>. That ticks <code>chkShowStockValues</code>, and <code>chkShowStockValues_CheckStateChanged</code> (frmProductBalances.vb) does <code>If Security.Tier4 = False ... Security.AccessDenied("Show Stock Values")</code> and unticks it again. So a user at the menu''s own default tier gets an Access Denied dialog every time they open the entry, then the all-products totals load without values. Either the entry should default to Tier 4, or DoStockBalance should only tick the box when Tier 4.</p>';
     repro = '<ol><li>Log in as a user with Tier 3 but not Tier 4 access.</li><li>Products &gt; Balance...</li></ol>';
     actual = '<p>An "Access Denied - Show Stock Values" message appears before the screen has loaded; after OK the totals show without the Value/RRP columns. Expected: no error on a menu entry the user is allowed to open.</p>' },
  @{ key='pe-pofilter'; title='Product Enquiry: PO for Stock Only hides the Branch and Stock Room filters but keeps applying them';
     desc = $pre + '<p><code>frmProductEnquiry.ShowBranchStockBoxes</code> (frmProductEnquiry.vb ~3467-3483) hides <code>chkBranch</code>/<code>cmbBranch</code> and <code>chkIn</code>/<code>cmbStockRoom</code> when "PO for Stock &amp;Only" is ticked, but does not untick them. <code>SelectedBranchCode</code>/<code>SelectedStockRoomCode</code> test only <code>CheckState</code> (~2035/2049), so a branch or room chosen before ticking PO-only carries on filtering the query while invisible. Expected: unticking (or ignoring) the hidden filters.</p>';
     repro = '<ol><li>Products &gt; Product Enquiry...</li><li>Tick New Stock Only, tick Branch and choose a branch other than the one holding the product on order.</li><li>Untick New Stock Only, tick PO for Stock Only (the Branch box disappears).</li><li>Search for a product on order for the first branch.</li></ol>';
     actual = '<p>The product is not found because the hidden Branch filter is still applied. Expected: with no branch filter visible, results are company-wide.</p>' },
  @{ key='pe-localstock'; title='Product Enquiry: "Default to only show local stock" ticks are overwritten when the screen opens';
     desc = $pre + '<p>In the <code>frmProductEnquiry</code> constructor (~lines 163-168) <code>Settings.Stock_DefaultToLocalStockOnly</code> (with <code>General_LockBranchToDefault</code>) ticks <code>chkOnlyInStock</code> and <code>chkPOForStockOnly</code> and selects the default branch. <code>Init()</code> (~line 177) then runs and sets both tick boxes from <code>Settings.ProductEnquiry_DefaultStockOnlySetting</code>, overwriting them. On a site with local-stock-only on and default-stock-only off, the branch pre-selection survives but the stock ticks it was meant to accompany do not.</p>';
     repro = '<ol><li>Set Default to only show local stock = Yes and Lock branch to default = Yes; leave the Product Enquiry default stock-only setting = No.</li><li>Products &gt; Product Enquiry...</li></ol>';
     actual = '<p>Branch is pre-selected but New Stock Only / PO for Stock Only are unticked. Expected (from the constructor): both ticked.</p>' },
  @{ key='pe-channelid'; title='Product Enquiry: Quick Search channel-identifier shortcut can never match';
     desc = $pre + '<p><code>frmProductEnquiry.DoSearch_AfterAliasing</code> (~line 1966) tests <code>Strings.Left(str, Len(Settings.Serial)) = Settings.Serial</code> to recognise a channel identifier typed with the system serial prefix, but <code>str</code> has already been wrapped as <code>''%...%''</code> for the LIKE clause, so it always begins with a quote and a percent sign and the branch is dead. The intended <code>ListedItemChannelID.Code</code> match never runs. No user-visible error - the shortcut silently does nothing.</p>';
     repro = '<ol><li>Products &gt; Product Enquiry... with Quick Search enabled.</li><li>Type a channel identifier prefixed with the system serial into Quick Search and search.</li></ol>';
     actual = '<p>No match by channel identifier. Expected: the product carrying that channel identifier is returned. Fix: test the raw text before wrapping.</p>' },
  @{ key='pe-picker-category'; title='Product Enquiry as picker: customer category and effective date passed by callers are ignored';
     desc = $pre + '<p><code>frmProductEnquiry.StartSeach2</code> (~lines 3055 and 3077) contains <code>Me.EffectiveDate = EffectiveDate</code> and <code>Me.CategoryCode = CategoryCode</code>, which are self-assignments of the form''s own properties rather than of the parameters/settings; <code>ProductEnquirySettings.CustomerCategoryCode</code> and <code>EffectiveDateNum</code> are declared but never read. Any caller that relies on those settings to price the picker by customer category or date gets the defaults. Worth a developer confirming whether any live caller sets them.</p>';
     repro = '<ol><li>Developer check: search callers that set ProductEnquirySettings.CustomerCategoryCode or EffectiveDateNum.</li><li>Open the picker from such a caller and compare the prices shown with the category''s prices.</li></ol>';
     actual = '<p>The picker prices at the default category/date. Expected: the category and date the caller supplied.</p>' },
  @{ key='newproduct-permission'; title='New Product: count-only and non-controlled entries check the fully-tracked permission';
     desc = $pre + '<p><code>modProducts_Functions.ListedItemNew(DefaultSupplierCode, ClassCode)</code> (modProducts.vb ~line 2894) does <code>Security.CheckAccess(ncFunctionCode.modProduct_NewProduct_NewFullTrackedProduct)</code> regardless of ClassCode, after the menu handlers <code>ListedItemNew2</code>/<code>ListedItemNew5</code> have already checked their own codes. A role that allows only New Count-only Product or New Non-controlled Product and denies New Fully-tracked Product is therefore refused on the entry it is allowed. Expected: check the code matching ClassCode, or rely on the caller''s check.</p>';
     repro = '<ol><li>In Security Roles, deny New Fully-tracked Product and allow New Count-only Product for a role.</li><li>Log in as that role; Products &gt; New Product &gt; New Count-only Product...</li></ol>';
     actual = '<p>Access Denied. Expected: the count-only product screen opens.</p>' },
  @{ key='product-valid-nominal'; title='Product details Save: several validation checks are skipped when no Purchase Nominal Account is selected';
     desc = $pre + '<p><code>frmListedItemDetails.Valid</code> (~lines 948-953) has <code>If cmbNCAPurchaseAccount.SelectedIndex &lt; 0 Then</code> with its body commented out but the <code>Else</code> chain still attached. When no purchase nominal account is chosen - the normal state for a new product (<code>NCA_PurchaseAccountCode = -999</code>, inherited) - the checks in the Else branch (cost centre ticked but empty, commission multiplier, manufacturer guarantee months, rental rate, extended warranty template, SPIV commissions, maintenance scheme, box/product dimensions, barcode reminder) are silently skipped. Expected: remove the whole If, not just its body.</p>';
     repro = '<ol><li>Products &gt; New Product &gt; New Fully-tracked Product...</li><li>Fill in the mandatory General boxes; leave Purchase Nominal Account unset; type letters into a dimension box or clear the Labour Guarantee months.</li><li>Save.</li></ol>';
     actual = '<p>The product saves without the dimension/guarantee messages. Expected: "Please enter a valid figure for..." etc.</p>' },
  @{ key='product-valid-tab'; title='Product details Save: dimension validation errors switch to the Rental tab instead of Stock Control';
     desc = $pre + '<p><code>frmListedItemDetails.Valid</code> (~lines 1026-1067) sets <code>sstTabs.SelectedIndex = 4</code> before focusing the failing Number of Boxes / Box or Product Depth/Height/Width box. Index 4 is the Rental tab; those boxes are on the Stock Control tab (index 1) per the designer (<code>tabStockControl</code>, Label88-94 at ~3254-3410). Focus lands on a hidden control. (Only reachable once the skipped-validation bug on the same routine is fixed, or when a purchase nominal account is selected.)</p>';
     repro = '<ol><li>Open a product with a purchase nominal account selected, edit, type letters into Box Width.</li><li>Save.</li></ol>';
     actual = '<p>The message appears and the screen switches to the Rental tab. Expected: the Stock Control tab with the cursor in Box Width.</p>' },
  @{ key='kit-scan-validation'; title='Item Kit Details: scan-path check for discarded/returned kits tests an assignment type as if it were a stock number';
     desc = $pre + '<p><code>frmSpecificItemKit.ValidCanAddItems</code> calls <code>objProducts.CurrentAssignmentType(Me.KitAssignmentTypeCode)</code> - passing an assignment <em>type</em> (1, 2, 5, 6...) where <code>CurrentAssignmentType</code> expects a SpecificItem code - and then tests the result for 2 (discarded) or 6 (returned). <code>cmdAddItem_Click</code> does it correctly with <code>Select Case Me.KitAssignmentTypeCode</code>. So a component added by scan (or via the picker''s SISelected/LISelected path) into a discarded or returned kit is not blocked as intended. Low impact because editing such a kit already needs the Allow kit product editing permission.</p>';
     repro = '<ol><li>Open a kit that has been discarded (Item History &gt; Show Delivery...), click Edit Kit.</li><li>Scan a component barcode into Scan Barcode.</li></ol>';
     actual = '<p>The component is added (or the wrong item is looked up). Expected: "This Kit has been discarded, and cannot have items added to it" as an error line.</p>' },
  @{ key='anywhere-item-page'; title='NCompass Anywhere Stock management: scanning a stock-number label opens a page showing only "Item <code>"';
     desc = $pre + '<p><code>NCompass.WebUI/ncompass.webui/src/app/areas/stock-management/components/stock-management-item-page/stock-management-item-page.component.html</code> is a single line, <code>&lt;p&gt;Item {{itemCode}}&lt;/p&gt;</code>, and the component only reads the route parameter and re-arms the scanner. <code>StockManagementService.handleScan</code> routes a decoded specific-item barcode there. The product and pallet pages are complete; the item page appears to be a stub that shipped. Either the item page should show the item (serial numbers, condition, location, prices, label reprint - as the WAS Stock Management screen does) or a stock-number scan should fall back to the product page.</p>';
     repro = '<ol><li>NCompass Anywhere &gt; Stock management.</li><li>Scan (or enter) a stock-number label barcode.</li></ol>';
     actual = '<p>A page headed with the item''s code and nothing else. Expected: the item''s details.</p>' },
  @{ key='schema-itemhistory-seed'; title='Configuration seeding: Allow Item History setting is seeded twice, the second with the PO-number caption';
     desc = $pre + '<p><code>Libraries/NCompassLib/clsSchemaUpdate.vb</code> line 1467: <code>AddSettingToGCE(configSecurity_Stock_ItemHistory, "Allow Purchase Order Numbers to be editing", "Can you amend PO numbers from the auto-generated number (default YES)", ...)</code> - a copy of the line above it for <code>configSecurity_Stock_AllowPurchaseOrderNumberEditing</code> with the enum not changed. The same setting is seeded correctly at line 986 ("Allow Item History"). Both are in <code>EnsureGCE</code> and the earlier call populates <code>GCECache</code>, so the second is skipped today and there is no user-visible effect; but it is a wrong-enum line that would mis-caption the Item History permission if the order ever changed. Delete it (or point it at the enum it was meant for, if one is missing).</p>';
     repro = '<ol><li>Developer: open clsSchemaUpdate.vb at lines 986 and 1467.</li></ol>';
     actual = '<p>Two AddSettingToGCE calls for configSecurity_Stock_ItemHistory with different captions. Expected: one.</p>' }
)

$created = @()
$first = $true
foreach ($b in $bugs) {
  $descFile = Join-Path $bugDir "$($b.key)-desc.html"; Set-Content -Path $descFile -Value $b.desc -Encoding UTF8
  $reproFile = Join-Path $bugDir "$($b.key)-repro.html"; Set-Content -Path $reproFile -Value $b.repro -Encoding UTF8
  $actualFile = Join-Path $bugDir "$($b.key)-actual.html"; Set-Content -Path $actualFile -Value $b.actual -Encoding UTF8
  if ($first) {
    $dry = Join-Path $bugDir "dryrun.json"
    devops-link create --type "Bug" --title $b.title --sibling 20592 --tags "guide-finding" --field $fields --description-file $descFile --dry-run 1> $dry 2>$null
    Write-Output "DRYRUN exit $LASTEXITCODE"
    $dtext = Get-Content $dry -Raw
    Write-Output $dtext
    if ($LASTEXITCODE -ne 0 -or $dtext -notmatch 'FoundIn' -or $dtext -notmatch '1119' -or $dtext -notmatch 'Custom.Owner' -or $dtext -notmatch 'rhw@findesolutions.com') { Write-Output "STOP: dry-run did not echo both fields"; break }
    $first = $false
  }
  $attempt = 0; $id = $null
  while (-not $id -and $attempt -lt 3) {
    $attempt++
    $resFile = Join-Path $bugDir "$($b.key)-create.json"
    devops-link create --type "Bug" --title $b.title --sibling 20592 --tags "guide-finding" --field $fields --description-file $descFile 1> $resFile 2>$null
    if ($LASTEXITCODE -eq 0) { $j = Get-Content $resFile -Raw | ConvertFrom-Json; if ($j.id) { $id = $j.id } }
    if (-not $id) { Write-Output "attempt $attempt failed for $($b.key)"; Get-Content $resFile | Select-Object -First 8 }
  }
  if (-not $id) { Write-Output "FAILED to create bug $($b.key) - stopping"; break }
  $u1 = 0; $u2 = 0
  $a = 0; do { $a++; devops-link update $id --field repro-steps --file $reproFile --format html --mode overwrite 1> (Join-Path $bugDir "$($b.key)-repro.json") 2>$null; $u1 = $LASTEXITCODE } while ($u1 -ne 0 -and $a -lt 3)
  $a = 0; do { $a++; devops-link update $id --field actual-outcome --file $actualFile --format html --mode overwrite 1> (Join-Path $bugDir "$($b.key)-actual.json") 2>$null; $u2 = $LASTEXITCODE } while ($u2 -ne 0 -and $a -lt 3)
  Write-Output "BUG $id $($b.title) (repro exit $u1, actual exit $u2)"
  $created += [pscustomobject]@{ id=$id; key=$b.key; title=$b.title; reproExit=$u1; actualExit=$u2 }
}
$created | ConvertTo-Json -Depth 3 | Set-Content (Join-Path $out 'bugs.json')
Write-Output "bugs.json written with $($created.Count) bugs"
