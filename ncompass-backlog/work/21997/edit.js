const fs=require('fs');const p='C:/Work/nc-agent/NCompass.System/NCompass/frmLedgerPayment.vb';
let s=fs.readFileSync(p,'utf8');
const rep=(a,b)=>{a=a.replace(/\n/g,'\r\n');b=b.replace(/\n/g,'\r\n');if(!s.includes(a))throw new Error('missing: '+a.slice(0,80));s=s.replace(a,b);};
rep(`    ''' <param name="referencePrefix">Shown before the invoice number; blank uses Invoice / Order / Quote from the record's type</param>
    Private Sub AddSalePayments(saleNCCtrl As SaleNCController, invoiceCode As Long, loadedInvoiceCodes As Generic.List(Of Long), ByRef paymentMethodCode As Long, Optional referencePrefix As String = "")`,
`    ''' <param name="refundedLedgerEntryCode">The ledger line being refunded: the credit note's own "Ledger" posting to it is skipped (#21997)</param>
    ''' <param name="referencePrefix">Shown before the invoice number; blank uses Invoice / Order / Quote from the record's type</param>
    Private Sub AddSalePayments(saleNCCtrl As SaleNCController, invoiceCode As Long, loadedInvoiceCodes As Generic.List(Of Long), ByRef paymentMethodCode As Long, refundedLedgerEntryCode As Long, Optional referencePrefix As String = "")`);
rep(`            For Each PaymentItem As SalePayment In saleNCCtrl.LoadPayments(invoiceCode, True)
`,
`            'The credit note's own ledger posting is the line being refunded, not a payment towards it - listing it put a
            'blank-method "Ledger" row first, which also cleared the default payment method (#21997, task 22150)
            For Each PaymentItem As SalePayment In saleNCCtrl.LoadPayments(invoiceCode, True).Where(Function(p) Not p.IsPostingToLedgerEntry(refundedLedgerEntryCode))
`);
rep(`                AddSalePayments(saleNCCtrl, orderCode, loadedInvoiceCodes, paymentMethodCode, referencePrefix)`,
`                AddSalePayments(saleNCCtrl, orderCode, loadedInvoiceCodes, paymentMethodCode, refundedLedgerEntryCode, referencePrefix)`);
rep(`                Dim paymentmethodCode As Long = LoadOriginalPayments(myCreditNoteInvoiceCode)`,
`                Dim paymentmethodCode As Long = LoadOriginalPayments(myCreditNoteInvoiceCode, SelectedLedgerEntryCode())`);
rep(`    Private Function SelectedLineIsInvoiceEntry() As Boolean
        Return lvItem IsNot Nothing AndAlso lvItem.SubItems(SubItemIndex_LedgerEntryType).Text = "1"
    End Function
`,
`    Private Function SelectedLineIsInvoiceEntry() As Boolean
        Return lvItem IsNot Nothing AndAlso lvItem.SubItems(SubItemIndex_LedgerEntryType).Text = "1"
    End Function

    ''' <summary>LedgerEntry.Code of the selected ledger line, -999 when there is none</summary>
    Private Function SelectedLedgerEntryCode() As Long
        Dim code As Long
        If lvItem IsNot Nothing AndAlso Long.TryParse(lvItem.SubItems(SubItemIndex_LedgerEntryCode).Text, code) Then
            Return code
        Else
            Return -999
        End If
    End Function
`);
fs.writeFileSync(p,s);
console.log('done');
