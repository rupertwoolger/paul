---
name: devops-chris-weeks-duplicate-identity
description: Assigning Chris Weeks by bare email fails as ambiguous (a NOCONFLICT_..._DUPLICATE identity shares cweeks@); assign by "Chris Weeks" or "Chris Weeks <cweeks@findesolutions.com>" (30 Nov 2026)
metadata:
  type: reference
---

DevOps holds two identities that answer to cweeks@findesolutions.com:
- the real one, display name "Chris Weeks", id 63820592-eeaf-4a5c-89bd-9d8d9d0b6205;
- a duplicate whose display name is the email itself, account `NOCONFLICT_E7446992-73CA-4884-99B8-D6EAD913F16F_DUPLICATE.cweeks@findesolutions.com`.

Assigning by the bare email fails with "ambiguous", so devops-link's Owner lookup failed on 20577. Assigning by "Chris Weeks" or "Chris Weeks <cweeks@findesolutions.com>" resolves to the real account (checked with a validateOnly PATCH, 30 Nov 2026). Rupert is cleaning it up (Organization settings > Users, search the email or NOCONFLICT); until then, put the display-name form in every brief that assigns Chris. Related: [[ncompass-devops-link-env]].
