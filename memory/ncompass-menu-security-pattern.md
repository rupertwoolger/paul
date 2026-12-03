---
name: ncompass-menu-security-pattern
description: How to add a secured menu item + new licence to the NCompass desktop app (files and pattern)
metadata: 
  node_type: memory
  type: project
  originSessionId: 32c4a9f7-e3b5-4cae-a59e-1c1d7a88a0f6
---

Adding a menu item to the NCompass desktop app (verified July 2026, SASHostTools migration):

1. `ncFunctionCode` enum + entry in `ReturnAllFunctions()` — both in `Libraries\NCompassLib\SecurityManagementFunctions.vb` (function catalogue is code, not DB; `.FunctionPath` like "eBusiness>Group>Item...").
2. Menu declaration in `NCompass.System\NCompass\modDynamicMenus.vb` (`GetMenu_Commerce` = eBusiness); submenu groups are `NCompassMenuItem(ncFunctionCode.NoAction, "Group Name")` with ChildItems.
3. Click handler: `Public Shared Sub` in `modCommerce_functions` (`NCompass.System\NCompass\modCommerce.vb`) with `<ncMenuCodeFor(...)>` attribute, body `If Security.CheckAccess(System.Reflection.MethodBase.GetCurrentMethod) Then ... ShowCentre(New frmX(GetDb, Settings, GUIMessage))` — wiring is via reflection, no Handles.

New licence = 5 edits: `ncNCompassModule` enum + `ncSettingID` in `Enums\SettingEnums.vb` + `AddSettingToGCE(...)` in `clsSchemaUpdate.vb` + `ReadOnly Property` in `clsSettings.vb` using `GetAsBoolean(...)` + `Case` in the licence Select in `SecurityManagement.vb`.

Notes: forms take `(clsNCompassDb, clsSettings, iGUIHandler)` constructor injection; main-app globals are `GetDb`/`Settings`/`GUIMessage`. New-area forms go in `UI\<Area>\` folders of NCompass.vbproj. git is NOT on PATH on this machine (inspect `.git\` files directly). MSBuild: `C:\Program Files\Microsoft Visual Studio\18\Insiders\MSBuild\Current\Bin\MSBuild.exe`.
