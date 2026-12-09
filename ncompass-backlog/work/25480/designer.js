// Adds the #25480 "Orders created by this feed" group to frmProductFeedAdmin.Designer.vb (CRLF kept)
const fs = require('fs');
const file = process.argv[2];
let s = fs.readFileSync(file, 'utf8');
const NL = '\r\n';
function rep(find, repl) {
  if (!s.includes(find)) throw new Error('not found: ' + find);
  if (s.split(find).length !== 2) throw new Error('not unique: ' + find);
  s = s.replace(find, repl);
}
const P = 'System.Windows.Forms.';
const controls = [
  ['gbOrderImportDefaults', 'GroupBox'],
  ['labOrderImportInvoiceCustomer', 'Label'], ['txtOrderImportInvoiceCustomer', 'TextBox'],
  ['cmdOrderImportInvoiceCustomer', 'Button'], ['cmdOrderImportInvoiceCustomerClear', 'Button'],
  ['labOrderImportSaleStatus', 'Label'], ['cmbOrderImportSaleStatus', 'ComboBox'],
  ['labOrderImportSaleCategory', 'Label'], ['cmbOrderImportSaleCategory', 'ComboBox'],
  ['labOrderImportSaleAssignedTo', 'Label'], ['cmbOrderImportSaleAssignedTo', 'ComboBox'],
  ['labOrderImportSaleHistoryNote', 'Label'], ['txtOrderImportSaleHistoryNote', 'TextBox'],
  ['labOrderImportModelSwap', 'Label'], ['cmbOrderImportModelSwap', 'ComboBox'],
  ['labOrderImportModelSwapHelp', 'Label'],
];
// 1. instantiation
rep('        Me.gbOrderImportSettings = New System.Windows.Forms.GroupBox()' + NL,
  '        Me.gbOrderImportSettings = New System.Windows.Forms.GroupBox()' + NL +
  controls.map(([n, t]) => `        Me.${n} = New ${P}${t}()` + NL).join(''));
// 2. suspend
rep('        Me.gbOrderImportSettings.SuspendLayout()' + NL,
  '        Me.gbOrderImportSettings.SuspendLayout()' + NL + '        Me.gbOrderImportDefaults.SuspendLayout()' + NL);
// 3. add group to the tab page
rep('        Me.tpOrderImport.Controls.Add(Me.gbOrderImportSettings)' + NL,
  '        Me.tpOrderImport.Controls.Add(Me.gbOrderImportDefaults)' + NL + '        Me.tpOrderImport.Controls.Add(Me.gbOrderImportSettings)' + NL);
// 4. control setup, inserted before the gbOrderImportSettings block
const lines = [];
const add = (l) => lines.push('        ' + l);
lines.push("        '");
lines.push("        'gbOrderImportDefaults");
lines.push("        '");
controls.slice(1).forEach(([n]) => add(`Me.gbOrderImportDefaults.Controls.Add(Me.${n})`));
add('Me.gbOrderImportDefaults.Location = New System.Drawing.Point(18, 154)');
add('Me.gbOrderImportDefaults.Name = "gbOrderImportDefaults"');
add('Me.gbOrderImportDefaults.Size = New System.Drawing.Size(452, 243)');
add('Me.gbOrderImportDefaults.TabIndex = 1');
add('Me.gbOrderImportDefaults.TabStop = False');
add('Me.gbOrderImportDefaults.Text = "Orders created by this feed"');
let tab = 20;
function label(n, text, y) {
  lines.push("        '"); lines.push(`        '${n}`); lines.push("        '");
  add(`Me.${n}.Location = New System.Drawing.Point(6, ${y})`);
  add(`Me.${n}.Name = "${n}"`);
  add(`Me.${n}.Size = New System.Drawing.Size(116, 20)`);
  add(`Me.${n}.TabIndex = ${tab++}`);
  add(`Me.${n}.Text = "${text}"`);
  add(`Me.${n}.TextAlign = System.Drawing.ContentAlignment.MiddleRight`);
}
function combo(n, y) {
  lines.push("        '"); lines.push(`        '${n}`); lines.push("        '");
  add(`Me.${n}.DropDownStyle = System.Windows.Forms.ComboBoxStyle.DropDownList`);
  add(`Me.${n}.FormattingEnabled = True`);
  add(`Me.${n}.Location = New System.Drawing.Point(128, ${y})`);
  add(`Me.${n}.Name = "${n}"`);
  add(`Me.${n}.Size = New System.Drawing.Size(204, 22)`);
  add(`Me.${n}.TabIndex = ${tab++}`);
}
function button(n, text, x, y) {
  lines.push("        '"); lines.push(`        '${n}`); lines.push("        '");
  add(`Me.${n}.Location = New System.Drawing.Point(${x}, ${y})`);
  add(`Me.${n}.Name = "${n}"`);
  add(`Me.${n}.Size = New System.Drawing.Size(52, 23)`);
  add(`Me.${n}.TabIndex = ${tab++}`);
  add(`Me.${n}.Text = "${text}"`);
  add(`Me.${n}.UseVisualStyleBackColor = True`);
}
label('labOrderImportInvoiceCustomer', 'Invoice Customer:', 19);
lines.push("        '"); lines.push("        'txtOrderImportInvoiceCustomer"); lines.push("        '");
add('Me.txtOrderImportInvoiceCustomer.Location = New System.Drawing.Point(128, 19)');
add('Me.txtOrderImportInvoiceCustomer.Name = "txtOrderImportInvoiceCustomer"');
add('Me.txtOrderImportInvoiceCustomer.ReadOnly = True');
add('Me.txtOrderImportInvoiceCustomer.Size = New System.Drawing.Size(196, 20)');
add(`Me.txtOrderImportInvoiceCustomer.TabIndex = ${tab++}`);
add('Me.txtOrderImportInvoiceCustomer.TabStop = False');
button('cmdOrderImportInvoiceCustomer', "Select", 330, 17);
button('cmdOrderImportInvoiceCustomerClear', "Clear", 388, 17);
label('labOrderImportSaleStatus', 'Status:', 47);
combo('cmbOrderImportSaleStatus', 47);
label('labOrderImportSaleCategory', 'Sale Category:', 75);
combo('cmbOrderImportSaleCategory', 75);
label('labOrderImportSaleAssignedTo', 'Assigned To:', 103);
combo('cmbOrderImportSaleAssignedTo', 103);
label('labOrderImportSaleHistoryNote', 'Sale History Note:', 131);
lines.push("        '"); lines.push("        'txtOrderImportSaleHistoryNote"); lines.push("        '");
add('Me.txtOrderImportSaleHistoryNote.Location = New System.Drawing.Point(128, 131)');
add('Me.txtOrderImportSaleHistoryNote.MaxLength = 1000');
add('Me.txtOrderImportSaleHistoryNote.Multiline = True');
add('Me.txtOrderImportSaleHistoryNote.Name = "txtOrderImportSaleHistoryNote"');
add('Me.txtOrderImportSaleHistoryNote.ScrollBars = System.Windows.Forms.ScrollBars.Vertical');
add('Me.txtOrderImportSaleHistoryNote.Size = New System.Drawing.Size(312, 46)');
add(`Me.txtOrderImportSaleHistoryNote.TabIndex = ${tab++}`);
label('labOrderImportModelSwap', 'Model Swap:', 184);
combo('cmbOrderImportModelSwap', 184);
lines.push("        '"); lines.push("        'labOrderImportModelSwapHelp"); lines.push("        '");
add('Me.labOrderImportModelSwapHelp.ForeColor = System.Drawing.SystemColors.GrayText');
add('Me.labOrderImportModelSwapHelp.Location = New System.Drawing.Point(125, 210)');
add('Me.labOrderImportModelSwapHelp.Name = "labOrderImportModelSwapHelp"');
add('Me.labOrderImportModelSwapHelp.Size = New System.Drawing.Size(318, 28)');
add(`Me.labOrderImportModelSwapHelp.TabIndex = ${tab++}`);
add('Me.labOrderImportModelSwapHelp.Text = "A model with no free stock is swapped for an in-stock model in the same item group (Item Groups > Allow item swap within group)."');
rep("        'gbOrderImportSettings" + NL, lines.join(NL) + NL + "        '" + NL + "        'gbOrderImportSettings" + NL);
// 5. resume
rep('        Me.gbOrderImportSettings.PerformLayout()' + NL,
  '        Me.gbOrderImportSettings.PerformLayout()' + NL + '        Me.gbOrderImportDefaults.ResumeLayout(False)' + NL + '        Me.gbOrderImportDefaults.PerformLayout()' + NL);
// 6. declarations
rep('    Friend WithEvents gbOrderImportSettings As GroupBox' + NL,
  '    Friend WithEvents gbOrderImportSettings As GroupBox' + NL +
  controls.map(([n, t]) => `    Friend WithEvents ${n} As ${t}` + NL).join(''));
fs.writeFileSync(file, s);
console.log('ok, tab indexes to', tab);
