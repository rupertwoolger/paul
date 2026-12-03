---
name: card-comments-sectioned-layout
description: "DevOps comments for people (esp. Sam, ops/server staff) must be laid out in short headed sections with bullets and numbered steps - never a wall of paragraphs (Rupert, 30 Nov 2026)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-30T13:04:30.947Z
---

Write every DevOps comment, and every task description that asks a person to do something, in short headed sections:
- `<h3>` headings such as "Already settled", "Still open", "What to do", "Before go-live";
- one fact per bullet, with the key value in bold (server name, folder, port);
- numbered steps for anything to do in order, with a nested list for the answers to each prompt;
- the answers the person has already given are echoed back first, so they can see what is settled;
- questions are numbered so they can answer "1. yes, 2. ...".

**Why:** Sam found the 24929 server set-up comment (five paragraphs) hard to read. Rupert said the sectioned repost "is a much better layout, can you do that in future?" (30 Nov 2026).

**How to apply:** this applies to all comments and task descriptions written for people, including agents' card comments. Still plain HTML with mentions, per [[devops-fields-markdown]]. Tell agents in their brief when they will post a comment for a person. Related: [[sam-comms-via-devops]], [[test-steps-plain-language]].
