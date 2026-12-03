---
name: ncompass-anywhere-test-server-24928
description: "Anywhere test builds on in-house IIS (24928 code, 24929 Sam's server set-up) - <card>.test.findesolutions.com, wildcard site + rewrite; decisions of 30 Nov 2026"
metadata:
  node_type: memory
  type: project
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-30T10:52:27.691Z
---

Rupert, 30 Nov 2026: Azure staging is for merged release branches only; feature-branch Anywhere builds go to an in-house IIS test server so several cards can be tested at once.

- **Decided:** one address per card, `https://<card>.test.findesolutions.com` (Rupert chose sub-domains over `/anywhere/<card>/` paths). One IIS site, wildcard binding + wildcard cert, URL Rewrite maps host to `cards\<card>\` (file else index.html) - no IIS change per deploy. Separate hosts keep Capacitor Preferences apart, so no app change.
- **24928** (owner Rupert, assigned Neil, P2, placeholder version): one card for both repos (NCompass pipelines + NCompass Test Queue). Cocoder builds after Neil's Spec Review task **24931**; Neil reviews code. New pipeline with YAML on a fixed branch + branch parameter (because a build runs the scripts of the branch it builds), hosted build, deploy job on pool **AnywhereTest** on the test server; staging deploy refused from non-releases/* branches; list page; nightly clean-up (PR closed or 30 days).
- **24929** (Sam Newsome): server set-up - confirm server, domain (test.findesolutions.com assumed) and public reach first; IIS 10 + URL Rewrite, wildcard DNS + cert (DNS challenge), agent in pool AnywhereTest, write-only service account.
- Domain/pool are settings until Sam confirms.

Related: [[ncompass-build-pipeline-single-agent]], [[testtools-build-pipeline]].
