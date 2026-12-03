# -*- coding: utf-8 -*-
import io

p = r'C:\Work\nc-agent\NCompass.System\NCompass\UI\Test\frmTestElrond.Designer.vb'
s = io.open(p, encoding='utf-8-sig', newline='').read()


def crlf(t):
    return t.replace('\r\n', '\n').replace('\n', '\r\n')


def sub(src, old, new):
    old, new = crlf(old), crlf(new)
    assert src.count(old) == 1, 'pattern count %d: %r' % (src.count(old), old[:80])
    return src.replace(old, new)


# 1. instantiations
s = sub(s,
        "        Me.tabReports = New System.Windows.Forms.TabPage()\n"
        "        Me.cmdServiceStatusAnalysisReport = New System.Windows.Forms.Button()\n",
        "        Me.tabReports = New System.Windows.Forms.TabPage()\n"
        "        Me.gbxLargeReport = New System.Windows.Forms.GroupBox()\n"
        "        Me.labSyntheticRows = New System.Windows.Forms.Label()\n"
        "        Me.txtSyntheticRows = New System.Windows.Forms.TextBox()\n"
        "        Me.labSyntheticColumns = New System.Windows.Forms.Label()\n"
        "        Me.txtSyntheticColumns = New System.Windows.Forms.TextBox()\n"
        "        Me.cmdCreateSyntheticReport = New System.Windows.Forms.Button()\n"
        "        Me.cmdOpenSyntheticReport = New System.Windows.Forms.Button()\n"
        "        Me.cmdRunSyntheticReportTimings = New System.Windows.Forms.Button()\n"
        "        Me.txtReportTimingOutput = New System.Windows.Forms.TextBox()\n"
        "        Me.cmdServiceStatusAnalysisReport = New System.Windows.Forms.Button()\n")

# 2. suspend layout
s = sub(s,
        "        Me.tabReports.SuspendLayout()\n",
        "        Me.tabReports.SuspendLayout()\n"
        "        Me.gbxLargeReport.SuspendLayout()\n")

# 3. resume layout
s = sub(s,
        "        Me.tabReports.ResumeLayout(False)\n",
        "        Me.gbxLargeReport.ResumeLayout(False)\n"
        "        Me.gbxLargeReport.PerformLayout()\n"
        "        Me.tabReports.ResumeLayout(False)\n")

# 4. add group box to the tab
s = sub(s,
        "        Me.tabReports.Controls.Add(Me.cmdServiceStatusAnalysisReport)\n"
        "        Me.tabReports.Controls.Add(Me.cmdServiceJobStatusReport)\n",
        "        Me.tabReports.Controls.Add(Me.gbxLargeReport)\n"
        "        Me.tabReports.Controls.Add(Me.cmdServiceStatusAnalysisReport)\n"
        "        Me.tabReports.Controls.Add(Me.cmdServiceJobStatusReport)\n")

block = """        '
        'gbxLargeReport
        '
        Me.gbxLargeReport.Controls.Add(Me.txtReportTimingOutput)
        Me.gbxLargeReport.Controls.Add(Me.cmdRunSyntheticReportTimings)
        Me.gbxLargeReport.Controls.Add(Me.cmdOpenSyntheticReport)
        Me.gbxLargeReport.Controls.Add(Me.cmdCreateSyntheticReport)
        Me.gbxLargeReport.Controls.Add(Me.txtSyntheticColumns)
        Me.gbxLargeReport.Controls.Add(Me.labSyntheticColumns)
        Me.gbxLargeReport.Controls.Add(Me.txtSyntheticRows)
        Me.gbxLargeReport.Controls.Add(Me.labSyntheticRows)
        Me.gbxLargeReport.Location = New System.Drawing.Point(11, 80)
        Me.gbxLargeReport.Name = "gbxLargeReport"
        Me.gbxLargeReport.Size = New System.Drawing.Size(748, 322)
        Me.gbxLargeReport.TabIndex = 11
        Me.gbxLargeReport.TabStop = False
        Me.gbxLargeReport.Text = "Large report timing harness"
        '
        'labSyntheticRows
        '
        Me.labSyntheticRows.AutoSize = True
        Me.labSyntheticRows.Location = New System.Drawing.Point(11, 30)
        Me.labSyntheticRows.Name = "labSyntheticRows"
        Me.labSyntheticRows.Size = New System.Drawing.Size(38, 17)
        Me.labSyntheticRows.TabIndex = 0
        Me.labSyntheticRows.Text = "Rows"
        '
        'txtSyntheticRows
        '
        Me.txtSyntheticRows.Location = New System.Drawing.Point(95, 27)
        Me.txtSyntheticRows.Name = "txtSyntheticRows"
        Me.txtSyntheticRows.Size = New System.Drawing.Size(95, 22)
        Me.txtSyntheticRows.TabIndex = 1
        Me.txtSyntheticRows.Text = "50000"
        '
        'labSyntheticColumns
        '
        Me.labSyntheticColumns.AutoSize = True
        Me.labSyntheticColumns.Location = New System.Drawing.Point(210, 30)
        Me.labSyntheticColumns.Name = "labSyntheticColumns"
        Me.labSyntheticColumns.Size = New System.Drawing.Size(61, 17)
        Me.labSyntheticColumns.TabIndex = 2
        Me.labSyntheticColumns.Text = "Columns"
        '
        'txtSyntheticColumns
        '
        Me.txtSyntheticColumns.Location = New System.Drawing.Point(288, 27)
        Me.txtSyntheticColumns.Name = "txtSyntheticColumns"
        Me.txtSyntheticColumns.Size = New System.Drawing.Size(95, 22)
        Me.txtSyntheticColumns.TabIndex = 3
        Me.txtSyntheticColumns.Text = "20"
        '
        'cmdCreateSyntheticReport
        '
        Me.cmdCreateSyntheticReport.Location = New System.Drawing.Point(404, 25)
        Me.cmdCreateSyntheticReport.Name = "cmdCreateSyntheticReport"
        Me.cmdCreateSyntheticReport.Size = New System.Drawing.Size(166, 28)
        Me.cmdCreateSyntheticReport.TabIndex = 4
        Me.cmdCreateSyntheticReport.Text = "Create/update report"
        Me.cmdCreateSyntheticReport.UseVisualStyleBackColor = True
        '
        'cmdOpenSyntheticReport
        '
        Me.cmdOpenSyntheticReport.Location = New System.Drawing.Point(576, 25)
        Me.cmdOpenSyntheticReport.Name = "cmdOpenSyntheticReport"
        Me.cmdOpenSyntheticReport.Size = New System.Drawing.Size(160, 28)
        Me.cmdOpenSyntheticReport.TabIndex = 5
        Me.cmdOpenSyntheticReport.Text = "Open in WebUI"
        Me.cmdOpenSyntheticReport.UseVisualStyleBackColor = True
        '
        'cmdRunSyntheticReportTimings
        '
        Me.cmdRunSyntheticReportTimings.Location = New System.Drawing.Point(11, 61)
        Me.cmdRunSyntheticReportTimings.Name = "cmdRunSyntheticReportTimings"
        Me.cmdRunSyntheticReportTimings.Size = New System.Drawing.Size(279, 28)
        Me.cmdRunSyntheticReportTimings.TabIndex = 6
        Me.cmdRunSyntheticReportTimings.Text = "Run in process and time the stages"
        Me.cmdRunSyntheticReportTimings.UseVisualStyleBackColor = True
        '
        'txtReportTimingOutput
        '
        Me.txtReportTimingOutput.Font = New System.Drawing.Font("Consolas", 8.25!)
        Me.txtReportTimingOutput.Location = New System.Drawing.Point(11, 97)
        Me.txtReportTimingOutput.Multiline = True
        Me.txtReportTimingOutput.Name = "txtReportTimingOutput"
        Me.txtReportTimingOutput.ReadOnly = True
        Me.txtReportTimingOutput.ScrollBars = System.Windows.Forms.ScrollBars.Both
        Me.txtReportTimingOutput.Size = New System.Drawing.Size(725, 213)
        Me.txtReportTimingOutput.TabIndex = 7
        Me.txtReportTimingOutput.WordWrap = False
        '
        'cmdServiceStatusAnalysisReport
        '
"""

s = sub(s,
        "        '\n"
        "        'cmdServiceStatusAnalysisReport\n"
        "        '\n",
        block)

# 6. field declarations
s = sub(s,
        "    Friend WithEvents cmdCleanUpAuthTokens As Button\n",
        "    Friend WithEvents cmdCleanUpAuthTokens As Button\n"
        "    Friend WithEvents gbxLargeReport As GroupBox\n"
        "    Friend WithEvents labSyntheticRows As Label\n"
        "    Friend WithEvents txtSyntheticRows As TextBox\n"
        "    Friend WithEvents labSyntheticColumns As Label\n"
        "    Friend WithEvents txtSyntheticColumns As TextBox\n"
        "    Friend WithEvents cmdCreateSyntheticReport As Button\n"
        "    Friend WithEvents cmdOpenSyntheticReport As Button\n"
        "    Friend WithEvents cmdRunSyntheticReportTimings As Button\n"
        "    Friend WithEvents txtReportTimingOutput As TextBox\n")

io.open(p, 'w', encoding='utf-8-sig', newline='').write(s)
print('ok')
