# Building and testing NCompass in the agent worktree

Machine-independent version of what used to live only in the `ncompass-build-test-infra` memory,
so a fresh install has it. The allow-msbuild hook auto-approves only the exact executable paths
and project patterns in its allowlist — see `claude/hooks/README.md` for the one-line file-logger
command shape that is guaranteed to pass without a prompt.

- **What to test (Rupert, 26 Oct 2026; Joe, 26 Nov 2026).** Test what could break silently: calculations, rules and
  their edge cases, permission gates, parsing and conversion, state changes. Keep code where it is used: never move a
  SQL clause, message or label into a helper so a test can compare it - a WHERE clause built up from conditions stays
  inline beside the others. Check SQL by running it on a test database, never by comparing its text. Never assert on
  exact SQL or message text, trivial getters, constants or one-line mappings. A test must state a rule that stays true
  however the code is worded; a few that do beat many that restate the code.
- **One build at a time on this machine: `C:\Temp\nc-build.lock`.** Parallel agents share one CPU
  and the NuGet cache. Create the lock only if it is absent, writing your card and purpose in it; if
  it exists, retry every couple of minutes for up to 30 minutes, then report. Delete it straight
  after the build and test run, and only if you created it.
- **Never pipe MSBuild into `Select-Object -First N`**: it closes the pipeline mid-build, MSBuild
  exits -1 and the log is cut short. Write the full log to a file and filter that. `Tee-Object` and
  `>` in Windows PowerShell write UTF-16, so read such logs with `Select-String`, not `grep`.
- MSBuild: `C:\Program Files\Microsoft Visual Studio\18\Insiders\MSBuild\Current\Bin\MSBuild.exe`.
- Unit tests live in `Libraries\NCompassLib.Tests` (MSTest 3.x, net462, **x86**). Run with:
  `"C:\Program Files\Microsoft Visual Studio\18\Insiders\Common7\IDE\CommonExtensions\Microsoft\TestWindow\vstest.console.exe" "Libraries\NCompassLib.Tests\bin\Debug\NCompassLib.Tests.dll" /Platform:x86`
- **`SolutionDir` must be the .sln's own folder, NOT the repo root.** The post-build step copies
  `$(SolutionDir)..\referenced-libraries\...`; passing the repo root makes MSBuild exit 1 on the
  xcopy *after* a clean compile — which reads exactly like an environment fault and is not one.
  Re-run with the right SolutionDir before believing such a report.
  - `NCompass.System\NCompass\NCompass.vbproj` standalone needs `/p:SolutionDir=<repo>\NCompass.System\`
    (trailing backslash), or build via the .sln.
  - `NCompass.Services\NCompass.ServerGui\NCompass.ServerGui.vbproj` standalone needs BOTH
    `/restore` and `/p:SolutionDir=<repo>\NCompass.Services\`.
  - Building the .sln with `/t:<project>` fails (MSB4057) — MSBuild pushes the target into every
    project.
- A **fresh worktree** has no `packages\` folder, so projects fail with `Type 'IFileSystem' is
  not defined` / missing `project.assets.json`. Run BOTH restores once, at solution level:
  `MSBuild NCompass.System\NCompass.System.sln /t:Restore` and
  `MSBuild NCompass.System\NCompass.System.sln /t:Restore -p:RestorePackagesConfig=true`.
- NCompassLib.dll is 32-bit; to load it in PowerShell use
  `C:\Windows\SysWOW64\WindowsPowerShell\v1.0\powershell.exe`.

## WebUI unit tests (Karma)

- **Parallel e2e runs:** a static server another agent left on port 4310 is silently reused, so your run tests *their* WebUI build. When other agents may be running e2e, set `E2E_ANYWHERE_PORT`, `E2E_API_PORT` and `E2E_REST_PORT` to ports of your own (#24849, 26 Nov 2026).
No Chrome is installed and Edge fails to launch as ChromeHeadless: set `CHROME_BIN` to the puppeteer Chrome under `~/.cache/puppeteer/chrome/win64-*/chrome-win64/chrome.exe` before `npm test` (22855, 28 Oct).
A WebUI card with a page change also runs `npm run e2e` then `npm run e2e:desktop`, separately (both routes, plus phone width; `e2e:all` breaks the Anywhere sign-in - see ncompass.webui/CLAUDE.md) on its own `NCompass<id>Test` database before hand-over, holding `C:\Temp\nc-desktop.lock` for the desktop route (agent-brief section 8).

## Driving NCompass startup dialogs from a script
UI Automation hangs on the modal "NCompass AutoUpdate" prompt: click startup dialogs with Win32 instead (`EnumChildWindows` + `PostMessage BM_CLICK`) (22407, 16 Nov).

## Timing SQL on a restored test database
The NCompassDev backups have AUTO_CLOSE ON, so a restored copy flushes its plan cache whenever its last connection closes: `ALTER DATABASE ... SET AUTO_CLOSE OFF` before timing compiles or plan reuse (#24197, 17 Nov).

## Sync Tool notes
- `MagentoAPILink.Common/SyncTools.vb` has no BOM and is UTF-8 on releases/51.11.16 and later (and master), Windows-1252 up to 51.11.15: check the bytes on your branch (`iconv -f UTF-8 -t UTF-8`) and write it back in that same encoding (#22686).
- Magento creates and updates are both `POST /V1/products`: in the test harness tell a create by the `type_id` in its body, not by the verb (`SyncRunHarness.ProductCreates`, #22686).
- Magento OAuth signing is `MAGENTO_Methods.BuildOAuthSignatureBaseString` (SyncTools.vb): .NET Framework's `Uri.Query` already escapes `[`/`]`, so unescape names and values before escaping, and Magento (Laminas) orders names with PHP strnatcmp, not byte order (#24944).
- Magento stores each OAuth nonce per consumer and refuses a repeat ("nonce is already being used"): build it from a GUID, never the clock - UtcNow repeats within milliseconds (#24944).
- Magento `OrderImport_RequireStoreID`/`OrderImport_StoreViewID` set the REST route for every Magento call, not only order import; `Prices_Magento_StoreID`/`WebsiteID` set the id inside price payloads - the two are independent (#20577).
- The NCompass API sends every price with its ex-VAT figure already worked out (product VAT rate, 2 places, half to even): the Sync Tool picks `PriceExVAT` or `PriceIncVAT` by `SendProductPricesWithoutVAT` and never works VAT out itself (#25006).

## Reading outside docs
- developer.xero.com pages are script-rendered and fetch as a bare title: read `https://developer.xero.com/__gatsby/page-data/<page path>/page-data.json` instead (#20885).

## Feed harnesses
- Running `AutoFeed_Euronics.ProcessSpreadsheet` outside the app needs `modServiceProvider.ServiceProvider` set to return an `EuronicsDataReader`, or it fails with "Value cannot be null. Parameter name: provider" (#20789).

- **In-process harness: settings are cached (25286 pre-review, 2 Dec 2026).** A setting written to ConfigSettingInstance does not read back in the same process - the database object caches settings, and waiting does not help. Read it back in a fresh process. Window constructors that call `InitializeMDIWindow` (`frmNC_CurrencyAdmin`, `frmExchangeRateServices`) run `MDIContainer.Show()`, i.e. a real NCompass launch with background polling - do not construct those in a pre-review harness.

- **Hosting StockSales / NCompass.API in IIS Express (3 Dec 2026).** The committed StockSales `web.config` sets `SQLServer` (twice) to `SUPPORT-SVR2\NCOMPASS`, the Support server; card 1266's retest reached for it before its own override. Before the first call, set every `SQLServer` value in the hosted copy to `localhost\NCOMPASS` and the database to your own `...Test` one, and confirm the target. Never let a hosted build reach another server.

- **In-process test of a desktop admin window (24721 pre-review, 3 Dec 2026).** Build its controls without the constructor (`GetUninitializedObject` + the Form constructor + `InitializeComponent`) and call modAdmin's `AdminLoadTxtADO`/`AdminEditMode`/`AdminSaveTxtADO` by reflection. Never call the window's `Valid()`: its lists are filled only by the constructor, so it raises a message box. Run such harnesses through `run-on-hidden-desktop.ps1` (test/24721) with a kill timeout.
