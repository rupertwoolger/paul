// Generates a drafting brief for a user-guide documentation card from its cached `devops-link card` JSON.
// Usage: node make-guide-brief.js <cardId> [<outDir>]   -> writes <outDir>/brief-<id>.md (default: ./briefs)
// Per-card table below: target book, chapter name, sibling links. Extend it when new cards are added.
const fs = require("fs");
const path = require("path");

const CARDS = {
  20586: { book: 1086, bookName: "Sales", chapter: "Gift cards, loyalty cards and wedding lists", review: 60, tokens: 250 },
  20592: { book: 1091, bookName: "Products", chapter: "Enquiry, new products, kits and everyday stock tasks", review: 150, tokens: 600 },
  20593: { book: 1091, bookName: "Products", chapter: "Stock counts, checks, locations, goods in and transfers", review: 120, tokens: 500 },
  20594: { book: 1091, bookName: "Products", chapter: "Pricing and price tickets", review: 120, tokens: 500 },
  20595: { book: 1091, bookName: "Products", chapter: "Ordering, purchase invoicing and claimbacks", review: 120, tokens: 450 },
  20596: { book: 1091, bookName: "Products", chapter: "Promotions and product management", review: 90, tokens: 400 }
};

const id = process.argv[2];
const outDir = process.argv[3] || path.join(__dirname, "briefs");
const cfg = CARDS[id];
if (!cfg) { console.error("no config for card " + id); process.exit(1); }
const card = JSON.parse(fs.readFileSync(path.join(__dirname, "cards", `card-${id}.json`), "utf8"));
const md = card.markdown || "";
const m = md.match(/<<<CARD-DATA field="Description"[^>]*>>>([\s\S]*?)<<<END-CARD-DATA>>>/);
const description = (m ? m[1] : md).trim();
const outFolder = `C:\\Users\\RupertWoolger\\.claude\\ncompass-backlog\\work\\${id}\\`;

const brief = `# Brief: card ${id} — ${card.title} (documentation card)

You are drafting one chapter of the **${cfg.bookName}** book of the NCompass User Guide in BookStack, from the code, unattended.
This is a DOCUMENTATION card: **no git branch, no code change, no commit, no schema, no PR.** The deliverable is
BookStack pages plus HTML files for the orchestrator (Coding Notes account and docs-review description).

## Environment (every shell call)
- Use the PowerShell tool for \`devops-link\` calls. Start EVERY PowerShell command with:
  \`$env:Path = "C:\\Program Files\\nodejs;$env:APPDATA\\npm;$env:LOCALAPPDATA\\Programs\\Git\\cmd;$env:Path"; $env:DEVOPS_LINK_PAT=[Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User'); $env:BOOKSTACK_TOKEN_ID=[Environment]::GetEnvironmentVariable('BOOKSTACK_TOKEN_ID','User'); $env:BOOKSTACK_TOKEN_SECRET=[Environment]::GetEnvironmentVariable('BOOKSTACK_TOKEN_SECRET','User'); Set-Location C:\\Work\\nc-agent;\`
  (User-level env vars are not inherited; shell state does not persist between calls.)
- Redirect JSON output to a file (\`1> file\`) when it may be large; \`2>$null\` hides node deprecation noise. Exit 2 = a gate said no; exit 1 = real failure. In PowerShell, QUOTE any comma-separated argument (\`--fields "A,B"\`, \`--tags "a=b,c=d"\`) or PowerShell splits it into separate arguments.
- Code to survey: \`C:\\Work\\nc-agent\` (NCompass checkout, detached at origin/releases/1119). READ ONLY. Do not create branches, edit files or commit there. Use Grep/Read on it freely. Other sessions may be using this worktree concurrently: never run \`git checkout\`, \`git stash\` or anything that changes it.
- Output folder for your files: \`${outFolder}\` (create it; write each page's HTML there too, one file per page, so nothing is lost if a write fails).

## Read first (in this order)
1. \`C:\\Users\\RupertWoolger\\.claude\\skills\\devops-work-item\\references\\user-guide.md\` — the house style. Apply its checklist ("Four things a code survey gets wrong"), the six headings, the settings TABLE, the voice, the terminology, the guide-covers tags, the screenshot marker sentence, and "Probable defects -> Bug card".
2. \`C:\\Users\\RupertWoolger\\.claude\\skills\\devops-work-item\\references\\kb.md\` — sections *User Guide chapters*, *Read before you write*, *Writing*. (Do NOT raise the docs-review task yourself; the orchestrator does that.)
3. \`devops-link docs get 1075\` — NCompass Terminology (the vocabulary; it wins over the style file).
4. \`devops-link docs get 979\` — Projects *Task Enquiry*, the accepted standard to match. Also \`docs get 1065\` (Finding a Customer, the corrected pilot page) and \`docs get 1122\` (Sales Enquiry, drafted 2026-09-08) for finished examples of the six-heading shape, multi-code tagging and the settings table.
5. Existing guide pages to LINK rather than restate: Getting Started book 1085 — 1112 Logging in, 1120 Main window, 1116 NCompass Today, 1118 Favourites, 1114 Working with lists (grids, Save/Reset Layout — never re-explain these), 1119 Menus behind buttons, 1115 Printing, 1113 Tools > Configuration (states the three-level configuration fact ONCE — do NOT restate it), 1117 Help. Customers book 1064 — 1065 Finding a Customer, 1066 Customer Details, 1067 Customer History, 1068 Item List, 1069 The Customer Ledger, 1070 Batch Ledger Payments, 1071 Unallocated Ledger Credits, 1072 Merging Customers. Sales book 1086 chapter 1121 — 1122 Sales Enquiry, 1123 New Invoice, 1124 New Order, 1125 New Quotation, 1126 Refunds, 1127 Exchange Product, 1128 New Trade In, 1129 Print Pending Invoice Orders, 1130 Stock Late List, 1131 Payment from Finance House, 1132 Batch Finance House Settlement. Link as \`https://kb.findesolutions.com/link/<id>\`.

## Target
Book **${cfg.book} (${cfg.bookName})** on the NCompass User Guide shelf. This book has more than one card, so **create ONE chapter named "${cfg.chapter}"** and put every page in it:
\`devops-link docs chapter --name "${cfg.chapter}" --book ${cfg.book}\` (dry-run first; record the chapter id). **Before creating it**, read the book's current contents (\`Invoke-RestMethod -Uri "https://kb.findesolutions.com/api/books/${cfg.book}" -Headers @{Authorization="Token $($env:BOOKSTACK_TOKEN_ID):$($env:BOOKSTACK_TOKEN_SECRET)"}\`) — other chapters of this book may have been drafted earlier in the same run; reuse a chapter with this exact name if it already exists, link real page ids where sibling pages already exist, and never create a duplicate.

## The card (description as written)
${description}

## Rules that decide the shape
- **One page per screen.** Entries that open ONE screen with different pre-set filters or modes share a page and carry one \`guide-covers\` tag per function code. A "-" form in the table means the handler calls a routine rather than opening a named form — read the handler in \`frmMDI Container.vb\` / \`modDynamicMenus.vb\` / \`SecurityManagementFunctions.vb\` to find what it really opens. Menu captions come from the \`.Text\` values in \`frmMDI Container.Designer.vb\` where the menu is static and from the function \`Description\` where it is built dynamically — write *${cfg.bookName} &gt; ...* as the user sees it.
- **Every function code in the card's table must end up on some page's \`guide-covers\` tag.** Run \`node "C:\\Users\\RupertWoolger\\source\\repos\\DevOps-Link\\scripts\\user-guide-coverage.js" "C:\\Work\\nc-agent" --book "${cfg.bookName}" 1> <out>\\coverage-before.txt\` first: a row marked \`[?] looks like page NNNN\` means an existing page probably already documents that screen — read the handler; if it is the same screen, do NOT write a new page: \`docs get NNNN\`, then \`docs update NNNN --file <same body plus one sentence under Getting there naming this menu route> --mode overwrite --base-updated-at <the raw updatedAt string exactly as docs get printed it> --tags "guide-covers=<code>"\` (dry-run first; \`images.dropped\` must be empty). That is the ONLY docs update on an existing page you may do. Re-run the coverage script at the end and report this card's codes as covered (other cards' codes in the same book may still be missing — say which).
- Six h2 headings in this order: What <x> is for / Getting there / The screen / Doing the job / Things worth knowing / Settings that change this screen (a two-column table with no preamble, or \`None.\`). Grep each form for \`Settings.\` / \`mySettings.\` / \`Security.CheckAccess\` for the table; name settings by what they do (newer settings have their caption seeded by \`AddSettingToGCE\` in \`clsSchemaUpdate.vb\` — use it when present); mark *(security permission)* and *(not a system setting)* in the Setting cell; say which rows are defaults and which are gates. Where a licence or permission gates an entry, say so in the reader's terms.
- Every page created with \`--tags "guide-covers=<code>[,guide-covers=<code>...],review=1y"\` in the same \`docs create\`.
- No screenshots. This exact sentence at the top of every page: \`<p><em>Screenshots for this page are still to be added - please capture them when reviewing.</em></p>\`
- Cross-links: where a page mentions a guide screen that has no page yet, \`<a href="#guide:<ncFunctionCode>">Screen name</a>\`; where it has one, link it directly; where the support KB already explains something, link that page directly. Search the KB before each page (\`devops-link docs search "<text>"\`) and note \`excluded\` counts if non-zero.
- Flag what the code cannot settle as **To confirm when reviewing** notes; never invent a trap; never describe layout from code; say which search boxes match from the start and which anywhere.
- A suspected defect becomes a Bug card, sibling of this card, tag \`guide-finding\`, and is flagged on the page. First list the open ones so you do not duplicate: \`devops-link query --wiql "select [System.Id],[System.Title] from WorkItems where [System.TeamProject] = 'NCompass Advanced Retail' and [System.Tags] contains 'guide-finding' and [System.State] not in ('Done','Removed')" 1> <out>\\guide-finding.json\`. Then (from C:\\Work\\nc-agent):
  \`devops-link create --type "Bug" --title "<screen>: <what is wrong>" --sibling ${id} --tags "guide-finding" --field "Microsoft.VSTS.Build.FoundIn=1119;Custom.Owner=rhw@findesolutions.com" --description-file <file.html>\`
  then \`devops-link update <bugId> --field repro-steps --file <x.md> --format markdown --mode overwrite\` and \`devops-link update <bugId> --field actual-outcome --file <y.md> --format markdown --mode overwrite\`. Pass the two fields as ONE semicolon-separated \`--field\` argument. \`--dry-run\` the first create and check both fields echo back. Open every bug by saying it is unconfirmed (found by reading code on release 11.19, not by using the screen). Write the evidence for a developer.

## Writing the pages
- HTML body: \`<h2>\` headings, \`<p>\`, \`<ul>\`, \`<table>\` for the settings section, \`<em>\` menu paths, \`<strong>\` for buttons/field names, \`<code>\` for option names. British English. Terminology page wins.
- Create with: \`devops-link docs create --name "<Page title>" --chapter <chapterId> --file <page.html> --tags "..."\`. Run the FIRST create with \`--dry-run\` to validate flags, then create for real; create the rest directly. Record the \`url\`, \`id\` and \`tags\` each write returns. If a write fails, retry at most twice, then stop and report.
- Large forms: you may spawn at most two read-only survey subagents for the biggest forms, as the 20585 agent did; you do all the writing.
- Do NOT: create books, touch the card's fields/tags/state/comments, raise tasks, touch git, or \`docs update\` any page other than the coverage-script \`[?]\` case above.

## Deliverables (write all four files to the output folder)
1. \`pages.json\` — \`{ "chapterId": N, "pages": [ {id, name, url, tags[], guideCovers[], action: "created"|"updated"} ] }\`.
2. \`coding-notes.html\` — the account for the card's Coding Notes (HTML, no heading of its own; the orchestrator adds a dated heading): what was drafted (chapter, page names hyperlinked to their URLs, which codes each covers), decisions (page split, what was merged and why), what the reviewer must confirm (the To-confirm list), bugs raised (ids + one line each), and the coverage-script result. Under ~7000 characters.
3. \`docs-review.html\` — one or two short paragraphs for the reviewer (the card Owner): every page hyperlinked and marked *created* or *updated*, what to check first, that screenshots are still to be captured, whether anything was removed (it should not be). Under 2000 characters.
4. \`summary.md\` — under 3000 characters: pages created/updated (count + ids), bugs raised (ids), coverage result, problems hit, anything left undone.
Your final message = the content of summary.md. Do not paste page bodies into the final message.
`;

fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, `brief-${id}.md`);
fs.writeFileSync(out, brief);
console.log(JSON.stringify({ id: +id, title: card.title, book: cfg.book, chapter: cfg.chapter, review: cfg.review, tokens: cfg.tokens, brief: out, descriptionChars: description.length }));
