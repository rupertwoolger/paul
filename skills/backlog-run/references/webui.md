# Anywhere / WebUI cards

For cards whose area is `NCompass Advanced Retail\Anywhere` — `route.matchedArea` says so, and
`devops-link route`/`card` report `verdict: current-repo` from an NCompass checkout because the
code is in the NCompass repo and the base branches are the NCompass ones (`11.19` →
`releases/1119`; a `Next Release After Tested OK` card → the NCompass schema branch).
Hand this file to the implementation subagent for those cards, alongside `build-test.md`.

Anywhere is the **WebUI**: an Angular app at `NCompass.WebUI\ncompass.webui`. It is not a separate
product and not a separate repo — it is a second front end onto the same NCompass data, which is
why it is an additional *area* of the NCompass repo rather than a repo of its own.

## The two routes, and why both must be changed

The same pages run in two hosts, and they reach NCompass by completely different means:

| | Hosted **inside** NCompass | Running **externally** (browser / mobile) |
|---|---|---|
| Host id | `WebUIHosts.NCompassDesktop` (`'desktop'`) | `WebUIHosts.NCompassAnywhere` (`'anywhere'`) |
| Detected by | `NCompassDesktop` in the user agent | the default, or Capacitor native |
| Transport | WebView2 messages via `WebViewMessengerService` | HTTP via `@calculus/ncompass.api` |
| Angular implementation | `services/data-providers/**/ncompass-*-data-provider.service.ts` | `services/data-providers/**/api-*-data-provider.service.ts` |
| Server end | a routed controller in `NCompass.System\NCompass\WebViewApi\Controllers\*Controller.vb` (`<WebViewApiController()>` class, one `<WebViewApiRoute("get", "x")>` function per route), dispatched by `WebViewApiRouter` from the host form | `NCompass.System\NCompass.API\Controllers\Api\*Controller.vb` |

**Never add a `Case` to `frmReportWebUI.vb` (or any host form) for a new request, and never write a
provider that throws "Not implemented" for one host.** Desktop requests go through the routed
`WebViewApi` controllers that Neil built in September 2026; the old `Select Case` handler is legacy,
and extending it is what led to his rewrite of the 20083 work. Copy an existing controller
(`TagController`, `TaskController`) and keep the house pairing: request `get:x` answered by reply
type `x`, and a route that returns one row gets its own reply type, or the list page reloads.

The wiring is in `src/app/app.config.ts`: `getHost()` picks the host, then `NCompassServices` or
`ApiServices` supplies a different implementation of each abstract data-provider service
(`ProjectDataProviderService`, `TodayDataProviderService`, …). Components only ever see the
abstract class, so a component change is host-agnostic — **the data path is not**.

**So any change that touches how the page gets or saves data must land on both routes**, all four
ends of it:

1. the abstract provider (`*-data-provider.service.ts`),
2. the desktop implementation (`ncompass-*`) **and** its `WebViewApi` controller route,
3. the API implementation (`api-*`) **and** its Web API controller action,
4. any model/DTO the two ends share.

**Half of it does not fail loudly.** Adding an abstract method does break the build in both
subclasses, which is the one safety net. Everything else is silent: a request with no
`WebViewApiRoute` gets a 404 "Not found." reply from `WebViewApiRouter` at runtime, and a missing
Web API controller action is a 404 too — so a feature implemented on one route only looks perfect in the host you tried
and is simply absent in the other. State in Coding Notes which routes you changed, and if you
deliberately changed only one, say which and why.

Where a card genuinely applies to one route only (something that exists only inside the desktop
shell, or only on a phone), say so in Coding Notes rather than leaving it to be read as an
oversight.

## Unique pages, and pages that replace a desktop one

Some WebUI screens are new; others are the replacement for an existing NCompass desktop element,
which the desktop shell opens in a WebView2 host form. The Today dashboard is the worked example:
`frmMDI Container.vb` shows `New frmReportWebUI("NCompass Today Dashboard", "/ncompass-today-dashboard")`,
which supersedes the legacy NCompass Today built as HTML in `modWelcome.vb` / `WebMessage.vb`, and
`Services\TodayDashboardService.vb` serves it from the same section catalogue.

For a replacement page:

- Change the WebUI page. **Do not delete or rewrite the legacy desktop element as a side effect** —
  removing the old path is its own decision and usually its own card.
- Check whether the behaviour the card describes also lives in the legacy element. If it does, say
  in Coding Notes which one you changed, so nobody assumes both moved.
- Shared server-side services (`TodayDashboardService` and friends) are the seam where the two do
  meet — a fix there reaches both, and that is usually the better place for it.

## Building and verifying

- Build: `npm run build` in `NCompass.WebUI\ncompass.webui`. A type error there is a real failure —
  fix it or report it, within the same three-attempt bound as an MSBuild failure.
- **A `Property 'x' does not exist on type …` error from an `@calculus/ncompass.api` type is
  usually a stale `node_modules`, not your change.** Those packages are `file:lib/*.tgz` tarballs
  whose *version number does not change when their contents do*, so npm keeps the old copy after a
  checkout that swapped the tarball. Run `npm ci` once, then rebuild, before treating it as a
  defect. (Seen on the `releases/1119` worktree: `isPartitioned` on `ReportPage`.)
- If a server field really is missing from the tarball's types, declare it as an optional local
  extension of the API type — see `ReportSourcePage` in
  `src/app/areas/reports/models/report-page.model.ts` — never cast to `any`, and note in Coding
  Notes that it can go when the package is next rebuilt.
- Touching the VB side (a message handler, a controller, a DTO) means an MSBuild build of the
  affected project as well — `build-test.md` applies unchanged.
- **An unattended run cannot exercise either route**: the desktop route needs the app running with
  the bundle deployed (`dist\ncompass.webui\` copied to the running exe's folder, then
  `%TEMP%\EBWebView` deleted so WebView2 stops serving the cached bundle — see the repo's root
  `CLAUDE.md`), and the external route needs a hosted API. Say so plainly in the Coding Notes and
  put the manual steps for both routes in Notes for Testing, rather than implying it was tried.
