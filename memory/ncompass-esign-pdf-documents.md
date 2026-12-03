---
name: ncompass-esign-pdf-documents
description: "eSign (PBI 23689) builds on Admin > PDF Documents; 23691 adds field types/word wrap/font fallback; PDF storage moves to a new attachments store - not yet, crosses another session"
metadata:
  node_type: memory
  type: project
  originSessionId: c5555e43-7ef4-4bf0-a4e3-f26d7de5e364
  modified: 2026-11-09T10:25:36.259Z
---

eSign Integration is PBI 23689 (Rupert's). Its signing forms are the existing **PDF Documents** feature
(`PdfDocument`/`PdfDocumentPlaceholder` tables, `frmPdfDocumentAdmin`, `PdfPlaceholderInserter`). Card **23691**
(related to 23689, raised 9 Nov 2026) adds per-box Field type (Text + Signer Name/Position/Signature Date/
Signature/Initials, left blank for the eSign service), Text fit (shrink vs word wrap) and a missing-Arial
fallback. The drag-and-drop box designer was mocked up only, not built.

**Planned, no action yet:** `PdfDocument.FilePath` holds only a path to the PDF. Rupert intends a **new
attachments store holding the PDF templates and the filled-in copies ready for signature**, replacing the path.
Do not start it from a PDF Documents task: it crosses with another session's work (9 Nov 2026).

**How to apply:** when 23689 work resumes, raise the storage question with Rupert first; keep 23691-style changes
off the file storage. Related: [[ncompass-sibling-repos]].
