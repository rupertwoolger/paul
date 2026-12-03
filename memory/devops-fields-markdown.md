---
name: devops-fields-markdown
description: "Write every Azure DevOps rich-text field in markdown; when the field is currently HTML, convert it to markdown as part of the write (Rupert 2026-10-19)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: b18fa1fe-1050-432d-b922-297b83364fd3
  modified: 2026-11-30T13:04:55.612Z
---

When writing any Azure DevOps multiline field (Coding Notes, Acceptance Criteria, Internal Release Notes, Notes for Testing, Draft Release Notes, Release Notes Content, Description), always write markdown. If the field is currently stored as HTML, convert its existing content to markdown and switch the field's format.

When appending, never leave the field as HTML with markdown tacked on. Until devops-link converts the existing content itself, read the field, convert the existing HTML to markdown, and overwrite the whole field in markdown with the new entry at the end. Never drop existing content.

**Comments are HTML, never markdown.** On 12 Nov 2026 Rupert found markdown and code formatting did not display in comments, so no `**`, `#`, backticks, tables or [text](url) links. Simple HTML does display: on 30 Nov the 24929 comment in <h3> sections with <ul>/<ol>/<li>, <b> and <a href> was what Rupert asked for in future ([[card-comments-sectioned-layout]]). Use <p>, <h3>, <ul>/<ol>/<li>, <b> and <a href> only.
- Mentions use the DevOps @mention element, `<a href="#" data-vss-mention="version:2.0,<identity id>">@Name</a>`. That is how DevOps stores a mention, it displays as a plain @Name, and it is what sends the person an email.
- Put this rule into every brief that posts comments.

**Why:** Rupert, 19 Oct 2026. This replaces the earlier practice of matching each field's existing format; 17461's fields were HTML and had been written as HTML.

**How to apply:** this rule goes into every subagent brief that writes card fields, and into every manifest template (`"format":"markdown"`).

Related: [[notes-replace-not-append-on-open-cards]], [[card-spec-as-implemented]].
