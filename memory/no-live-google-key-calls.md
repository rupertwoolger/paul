---
name: no-live-google-key-calls
description: "Agents never call Google APIs with a real (billed) key; stub Google in harnesses; testers make real lookups themselves (Postman) - David's concern, Rupert 2 Dec 2026"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-02T09:59:47.355Z
---

Agents must never call Google Maps/Geocoding (or any billed third-party API) with a real key, and never read the Google key from setting 1018 (`FieldCalls_Routing_APIKey`) in NCompassDev or any restored database. Harnesses use a stubbed Google reply. When a real lookup is needed, post the exact request (endpoint, parameters, address strings - no key) on the tester's Test task and the tester runs it in Postman with their own key.

**Why:** on 2 Dec 2026 an agent read the shared key from NCompassDev to make 4 real lookups for 21224 (Rupert had approved one lookup). David Fogarty rightly objected to agents having access to a billing-enabled key; the same key sits in every local database copy.

**How to apply:** test briefs say "no live Google/third-party API calls; stub them"; any card needing a real lookup gets a Postman-ready request for the tester instead. Related: [[nc-launch-check-database-before-yes]], [[ncompass-test-database]].
