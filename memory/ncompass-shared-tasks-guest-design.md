---
name: ncompass-shared-tasks-guest-design
description: "Shared tasks / guest access between NCompass systems (Rupert, 7-8 Dec 2026): generic - any licensed host shares tasks with guests, nothing names Calculus; built on the NC-to-NC supplier link; host licensed, guest free; spec card 25693 (12 decisions + generic, questions A-E), Spec Review task 25694"
metadata:
  node_type: memory
  type: project
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-08T13:41:00.949Z
---

**Card:** PBI 25693 "Projects - share tasks with guests (customers and third parties)", spec written 7 Dec 2026 (Owner Rupert, tags cocoder-skip + Spec, Related 22383/23168, no Coding Version); Spec Review task 25694 on Rupert, Ready to Start. Description = plain overview + 6 mock-ups + For developers (incl. the Magento sign-in handoff, phase 1b); AC = 44 phase 1 points + 12 open questions (7 = Magento first visit, 8 = Helpdesk move). Reviewed 7 Dec by Fable ("Review (7 Dec)" comment): AC 33 to 44, Q9-Q12 added (9 who a linked system can be, 10 sub-tasks, 11 your-turn emails, 12 files after phase 1), two code gaps found: no screen sets a project's customer, and tasks have no files. Mock-ups 1, 3, 4 redrawn after the review; 3-5 relabel only if Q9 = "customer only". Mock-ups: `~/.claude/ncompass-backlog/mockups/25693/` (`node boards.js`, `upload-images.ps1`, `notes/`).

Rupert's design direction, 7 Dec 2026, in chat; no code.

- **Need.** Let customers, and third parties without their own NCompass, see project tasks marked Customer Visible (`NCTaskPrivacyLevel.CustomerVisible`, already on the task) and those assigned to them. Later: service jobs, replacing the Magento Helpdesk view (which reads Calculus's NCompass for one logged-in customer code).
- **Model: federated.**
  - A host system gives each outside person a Guest login (an Anywhere guest role).
  - People without NCompass log in to the host's Anywhere as that guest.
  - People with their own NCompass add the guest link to their system, and their Anywhere merges "Shared with me" from every linked host, each item badged with its source.
- **Built on the NC-to-NC supplier link** (22383/22407/22408: pairing code, NCompass API WebCustomerAccount + LinkedUserCode, server-to-server, versioned, rate-limited). Additions:
  - per-person guests under the company pairing;
  - a separate "shared tasks" permission on the pairing (it must not ride on ordering);
  - a shared-data endpoint beside NCompassSupplier.asmx.
- **Licensing (Rupert, 7 Dec):**
  - Free to be a guest.
  - A licence is needed to be a host, and only a licensed host can share tasks to guests.
  - A system can be a host and also a guest of several others (many-to-many).
- **Projects (Rupert, 7 Dec):** a shared host project can be mapped to one of the guest system's own projects, and its shared tasks then show live, badged, in that project's task list and in My tasks. An unmapped shared project still shows, as a placeholder project per host project. Reporting is left out entirely: no local copy.
- **Local owner (Rupert, 7 Dec):** when a host is linked, the guest system picks the local salesperson who owns that host's shared tasks, so they appear in that person's lists and My tasks.
- **People without NCompass (Rupert, 7 Dec):**
  - They log in directly to the host that shared the tasks: a per-person guest login (invited by email) on the host's Anywhere, which shows only what is shared with them.
  - With the company link plus a local owner covering everyone who has their own NCompass, per-person guest logins are needed only for this case.
- **Later step (Rupert, 7 Dec):** different tasks in one project may be shared with different external parties. Design the share as rows per task and audience from phase 1 (a task-share table), even while phase 1 only shares with the project's customer, so per-task audiences need no rework.
- **Spec format (Rupert, 7 Dec):** the spec opens with a Jordan-style overview: a short plain-words summary first, then the technical detail under For developers (see [[testers-read-plain-words-first]]).
- **Decisions (Rupert, 8 Dec 2026), all in the card's AC:**
  - 1 separate "Task Sharing Host" licence;
  - 2 a Contacts tab on Customer Details, which reuses the `EmailAddress` table; guests link to contacts;
  - 3 per-comment "visible to guests" tick, ticked by default;
  - 4 guests change state freely, and Send back stays;
  - 5 two ncFunctionCodes, share if owner / share if member of the project;
  - 6 all parties see each other;
  - 7 invite first;
  - 8 the Helpdesk moves to the portal later;
  - 9 contractors in phase 2;
  - 10 sub-tasks go with their parent;
  - 11 two emails;
  - 12 task files on a follow-on card, for Rupert to raise.
- **Generic (decision 13):** any NCompass system with Projects and the Task Sharing Host licence can share tasks with guests; nothing names Calculus. Mock-ups use the made-up host Hartwell Appliances. The only shared piece is Anywhere's front end.
- **New questions A-E on the card:**
  - A: replace the Extra Contact Details tab?
  - B: who is a project member?
  - C: hold back Owner Only sub-tasks?
  - D: contractors without NCompass?
  - E: where the phase 1b shop POST lands, given Anywhere is one shared, possibly static, front end.

Related: [[ncompass-nc2nc-supplier-integration-22383]], [[ncompass-projects-webui-23168]].

**Decided by Rupert, 8 Dec 2026 (all 12 open questions, interactively):** separate "Task Sharing Host" licence; new Contacts tab on Customer Details (name, description, phone, email - like frmManfSupp's additional contacts) is what guests link to; per-comment visible tick; guests change state FREELY; two Security Role functions "Share tasks externally if owner of project" / "...if member of project"; ALL parties see each other and their comments; invite first from the shop; Helpdesk to the portal later; phase 2 includes contractors (per-task audiences brought forward); sub-tasks shared WITH their parent, made clear to the sharer; two "your turn" emails in phase 1; task files on a follow-on card. Spec revision agent started 8 Dec ~11:20.
**Generic, not Calculus (Rupert, 8 Dec 2026 ~13:40):** the feature is generic - any NCompass system with Projects and the Task Sharing Host licence is a host and can share tasks with any guest; nothing in the product, mock-ups or spec names Calculus. Phase 1b's website sign-in is the host's own linked site. Spec revised again for this; review page https://claude.ai/artifact/WT2aHyJbDpizQ1iCU3A62t republished from the card afterwards.
