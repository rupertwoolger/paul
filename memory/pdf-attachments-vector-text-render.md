---
name: pdf-attachments-vector-text-render
description: "How to read a DevOps PDF attachment whose text is vector outlines (Outlook \"print to PDF\") when the Read tool cannot render PDFs on this machine"
metadata: 
  node_type: memory
  type: reference
  originSessionId: baf5eca5-43d2-4b92-8e95-f9f7c827946b
  modified: 2026-09-09T06:14:29.770Z
---

Outlook-printed PDFs on DevOps cards (e.g. 19744's "Service Handling Email.pdf") have NO text layer: glyphs are
filled paths, so stream text extraction returns nothing, and the Read tool fails with "pdftoppm is not installed".
No Ghostscript/ImageMagick/mutool/Python on this machine; headless Edge screenshots silently write nothing.

**What works (2026-09-09):** `C:\Users\RupertWoolger\.claude\ncompass-backlog\attachments\19744\_x\pdf2svg.js`
converts each page's content stream (q/Q/cm/rg/m/l/c/re/f/W/Do) to an SVG, then `@resvg/resvg-js`
(npm-installed in the session scratchpad, per [[ncompass-web-customer-sync-kb]]) renders PNGs the Read tool can
view. Clip paths must wrap the element in a `<g clip-path>` rather than sit on the transformed path, or every
glyph is clipped away. `pdfimg.js` next to it dumps embedded JPEGs (screenshots) directly. Download attachments with
`devops-link attachments <id> --all --out <dir>`.

**How to apply:** copy the two scripts, `npm i @resvg/resvg-js` in the scratchpad, run pdf2svg then resvg at
width 1600; six pages took under a minute.
