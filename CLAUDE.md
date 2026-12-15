# -board: notes for Claude sessions

-board is a home-server dashboard and home screen widget. Two versions:
- **iOS / Scriptable**: released as numbered folders `ios-X.Y/`, each with `-board-ios-X.Y.js` (the whole script) and
  `board_User_Manual_iOS.docx`. **The latest is `ios-4.0/`.** For a new iOS version: copy the latest folder to
  `ios-X.Y/`, rename the script to `-board-ios-X.Y.js`, set `BOARD_VERSION`, update the manual's date/version line,
  "What's new" and the file name in "Copy the script" and the requirements table, and the README's iOS paths; commit,
  push, send both files. (Before 2.4 the script was the unnumbered `board_Blank.js`.)
- **Android** (Kotlin, Jetpack Compose, Glance widget): released as numbered folders `android-X.Y/`, each with
  `board-X.Y.apk`, `board-android-source-X.Y.zip` and `board_User_Manual_Android.docx`.
  **The latest is `android-4.1/` (same features as iOS 4.0; versions jumped 2.6 → 4.0 to match; `BOARD_VERSION` stays the feature level "4.0"). Always start from the newest zip** (unzip it into a scratch folder; it contains
  `board-android-source/android/...` and the manual and README).

## How the user works
- Requests come as bullet lists of fixes, ending with "build me the new source code and apk file as vX.Y and update
  the android user manual and send them here". For that:
  1. bump `versionCode` (+1) and `versionName` in `android/app/build.gradle.kts` (4.1 = versionCode 19);
  2. make the changes, build, run the unit tests;
  3. update the manual (add the new version's items to the "What's new in 1.3 to X.Y" section, set the date/version
     line under the title, fix every section the change touches) and the README's "New in Android X.Y" section;
  4. package: put the new APK at `android/dist/board.apk` inside the source, zip as `board-android-source-X.Y.zip`
     (top folder `board-android-source/`, no build/, .gradle/, .kotlin/, local.properties), then rebuild from the
     packaged copy to check it builds on its own;
  5. write `android-X.Y/` in this repo, commit, push to the session's branch, and **send the three files** with
     SendUserFile;
  6. reply with a short summary of what changed. Say plainly that it wasn't tried on a phone (no emulator here).
- Keep user-facing text plain and short (hints, toasts, manual). The manual writes the name as "‑board" with a
  non-breaking hyphen (U+2011).

## Building (cloud container)
- JDK 21, Android SDK at `/opt/android-sdk` (platform 35), Gradle at `/opt/gradle-8.14.3/bin/gradle`.
- In `android/`: `echo "sdk.dir=/opt/android-sdk" > local.properties`, then
  `/opt/gradle-8.14.3/bin/gradle --no-daemon assembleRelease testReleaseUnitTest -q`
  (add `--offline` once the Gradle cache is filled). APK: `app/build/outputs/apk/release/app-release.apk`.
- Maven Central sometimes answers 429 through the proxy on the first fetch: wait and retry with `--max-workers=2`.
- Check the APK with `/opt/android-sdk/build-tools/35.0.0/aapt2 dump badging` and `apksigner verify --print-certs`
  (signer must be `CN=-board development, O=-board`).

## Signing
- Release builds are signed with the project key `android/keystore/board-dev.jks` (password `board-dev`, alias
  `board`), so every build installs over the last one. Never switch back to the machine's debug key.
- 1.2 was signed with someone else's debug key: going 1.2 → 1.3+ needs Export → uninstall → install → Import
  (documented in the manual and README).

## Editing the Android manual
- Edit the latest `board_User_Manual_Android.docx` in place with python-docx so styles stay identical; helpers are in
  `tools/docx_edit.py` (`find`, `setp` with `**bold**`, `after`/`before` copying a paragraph's style, `cell`,
  `addrow`, `delrow`). Bullets: copy the style of the paragraph starting "Home screen widget that you can resize";
  body text: "It is battery-friendly"; Heading 2: "Add the widget".
- Check the result by converting to PDF (`soffice --headless --convert-to pdf`) and looking at a page or two.

## Android code map (app/src/main/java/app/board)
- `BoardVM.kt`: ViewModel. Live loop (Glances first, LIVE probes skipped while Glances answers on the main address),
  pull-to-refresh (`refreshNow`), reboot watch (`powerWatch`, `watchTick`), Settings form + autosave
  (`openSettings`, `formChanged`, `applyForm`, `closeSettings`), widget snapshot on leaving the dashboard.
  The open popup (`dlg`), `delName` and the Settings sheet (`sheet: SettingsForm`) live here.
- `SettingsForm.kt`: form state, `validateForm` (invalid values are reverted to saved ones and listed as problems),
  `TestLine`/`Fix` (one-tap fixes), page names.
- `ui/SettingsSheet.kt`: pages This server (Server, Monitoring, Test connection, Delete server), Widget, Buttons,
  Appearance, Backup, About. Everything saves as it changes; header has Cancel (`cancelSettings`: puts back the settings
  as they were at open) and Save; "Discard changes?" only for values that can't be saved. Popups (`Modal`) ignore taps
  outside since 1.7: they close with their own buttons or Back.
- `Store.kt` + `DataFile.kt`: `board-data.json`, saved via .tmp + .bak + atomic rename; a damaged file is restored
  from the backup and kept aside, never saved over (`Store.loadNote`, `Store.readOnly`).
- `AutoLogo.kt` (2.2): one logo lookup for Auto and every Pick from (dashboard-icons first via the weekly
  `tree.json` / `metadata.json` index and loose name matching; the server's own icon only as a fallback).
- `Certs.kt` (2.1): trust on first use for https. `PinTrust` (system trust + name, else `CertStore.check` per
  host:port), `CertChanged` -> `CertStore.asked` -> `CertAskDialog` in `ui/App.kt`. The checks client keeps trust-all.
- `ZimaMore.kt` + `ui/ZimaPanel.kt` (2.5): the ZimaOS panel (chip next to Widget layout, `Dlg.ZimaPanel`): tabs
  System / Storage / Shares / Apps / Alerts, one `Part` per API call (404/405 -> `ZimaMore.NOT_OFFERED`), changes via
  `BoardVM.zTry` / `zDo`. Hold menu "Details and settings" -> `ZAppDetailDialog` -> `ZComposeDialog` (edit the compose
  YAML, PUT as exactly application/yaml). Endpoints are the open-source CasaOS ones (map in README "New in Android
  2.5"); on iOS since 4.0 as the Control tab's System / Storage / Shares / Notices (the 2.6 / 2.7 port had stayed on Loading
  before 3.0's `go()` queue; 4.0 calls go through `rpc` on that queue). 2.6 (tried on ZimaOS 1.8.0 by the user): 1.8 paths first, older CasaOS ones as fallback
  (`v2or1`, `Part(hideMissing)`): OTA `/v2/installer/*`, storage `/v2/local_storage/storages|raid|disk`, shares
  `/v2_1/files/share|connect`, alerts `/v2/message_bus/ysk`, compose edit `/zimaapp/v2app/files/compose` with Etag /
  If-Match. On 1.8.0 these older ones 404: /v1/storage, /v1/disks/usb, /v1/samba/*, /v2/casaos/health|zt, /v1/sys/logs,
  /v2/users/events. Sources for 1.8 APIs: npm `@icewhale/*-openapi` packages, `zimaos-mcp`, github.com/HSinghHira/IceDash.
- `Net.kt`: two OkHttp dispatchers: main (24 per host) and checks (32 per host) used by `pingUrl`/`reachProbe`.
- `Ctr.kt`: containers on non-ZimaOS types (hold menu Start / Stop / Restart / Logs): one driver per type (Proxmox,
  TrueNAS, Synology, Unraid, helper for OMV/Linux), `Ctrs.match` links a button by hand-picked `ctr`, address, port or
  name; a `CtrErr.fix` makes the menu show a setup button (`BoardVM.openSetup` scrolls Settings there). "Pick from ..." in the + popup (`CtrAddDialog`, `BoardVM.addCtrButtons`) adds containers as linked buttons. ZimaOS keeps its own code in `Zima.kt`. 2.3 adds the ZimaOS App Store there (`store` / `install` / `uninstall`; `ZimaStoreDialog`, `BoardVM.zInstall`, Uninstall in the hold menu); ported to iOS in 2.4. Helper v2 (`assets/helper.py`) has the `/containers` endpoints.
- `Widget.kt` + `WidgetSnap.kt`: Glance widget; uses the dashboard's snapshot when it's under 3 minutes old and was
  taken with the same settings; otherwise asks Glances first and probes LIVE only if Glances doesn't answer.
- `ui/Look.kt`: press feedback (`pressScale`, `squish`, `glint`): Liquid Glass squish, Classic shrink + dim.
- `ui/Components.kt`: `Modal` (Back / scrim, `onBack`, `scrollKey`), `DiscardAsk`, `Haptic`.
- Manifest: `MainActivity` handles configuration changes itself, so rotation / dark mode / font size don't recreate it.
- 4.0 (port of iOS 2.5 / 3.0 / 4.0; map in the zip's README "New in Android 4.0"): `I18n.kt` (assets/i18n: `keys.json`
  + one file per language exported from the script's `I18N_KEYS` / `I18N_DATA`, plus `android.json` for Android-only
  texts as `{english: {de: ..}}`; `T()` / `tr()` translate exact, capitals, other case and `{placeholder}` patterns;
  `fill()` keeps a message English until shown, `tt()` translates at once; add every new user-facing text to
  `android.json` in all 7 languages, `I18nTest.androidTableIsComplete` checks it). `Wizard.kt` + `ui/WizardUI.kt`
  (setup guide), `Control.kt` + `BoardVM4.kt` + `ui/ControlTab.kt` + `ui/Sheets.kt` (Control tab, sheets `Sh.*`, logs,
  compose editor + `ComposeLint.kt`, Portainer), `Plate.kt` + `ui/Graphite.kt` (Graphite plate, `TabBar`),
  `ui/Kit.kt` + `ui/IconData.kt` (4.0 building blocks and the script's icons), `ui/ServersTab.kt` (Servers, search),
  `Fleet.kt` (History `board-history.json`, Alerts `board-alerts.json` + notifications, Problems `board-log.json`).
  ZimaOS panel tabs now live in Control (the chip is gone). 4.1: the button hold menu (`MenuDialog`) is a `Sheet` like
  the script's `showMenu` / `menuCtr4` (tiles, app/container group, button group; Details opens `Sh.Item` / `Sh.Guest`). Helper 4 = the script's `HELPER_PY` with UTF-8 / error fixes.
- Unit tests in `app/src/test/java/app/board` (DataFileTest, NetTest, FailoverTest, LogicTest, ZimaTest, ZimaMoreTest, CtrTest, CertTest, AutoLogoTest, I18nTest, ComposeLintTest, FleetTest, ControlTest).
- UI check without a phone (scratchpad only, not in the zip): a copy of the project with Robolectric 4.14 + Roborazzi
  (Google's Maven mirror `maven-central.storage-download.googleapis.com/maven2` when Maven Central answers 429; set
  `robolectric.dependency.repo.url` to it), a mock Glances and the real helper with a fake `docker`; advance the main
  looper with `ShadowLooper.idleMainLooper(100, MILLISECONDS)` so delayed checks run.

## iOS script
- The ZimaOS panel's features are in the iOS Control tab since 4.0. Remember: iOS passes on only the last of several `location.href` changes
  made in one go, so page -> script requests must be sent one at a time (the Chromium test bridge must copy that).
- The script (`ios-X.Y/-board-ios-X.Y.js`) saves the same safe way (`safeWrite`, `readDataFile` with `.tmp` / `.bak`, `LOAD_NOTE` alert).
  Exports move between the iOS and Android versions (same JSON shape).
- **Keep the iOS script pure ASCII** (a copy read as Latin-1 showed `Â·` / `â€º`): write other characters as
  `\u00B7` escapes (`\\u00B7` inside `LIVE_HTML`, a template literal; plain `\u00B7` in `LIVE_EXTRA` and the script).
  Check with `grep -nP "[^\x00-\x7F]" ios-X.Y/-board-ios-X.Y.js`. `unGarble` repairs saved text from such a copy.
- Since the 2.4 port it has the same features as Android 2.4 (`BOARD_VERSION`), except trust-on-first-use
  certificates, haptics and autosave (Scriptable can't). Layout: Scriptable side (Request, Keychain, files) plus a
  WebView page (`LIVE_HTML`, a template literal: double every backslash) and the newer page code in `LIVE_EXTRA`
  (`String.raw`, injected at load). Page -> script: `location.href = "xxx://go?d=..."` caught in `shouldAllowRequest`
  (`set://` Settings, `pwr://`, `rpc://` -> `rpcOp` -> `rpcReply` for apps / containers / logos / refresh); script ->
  page: `wv.evaluateJavaScript`. Container drivers, ZimaOS, AutoLogo, `uniqueName`: the "Apps and containers" section.
- 2.5 (page): overlays scroll (`align-items:flex-start`, `.modal{margin:auto}`), Settings body `#sbody` scrolls under a
  fixed header; `#qv` confirm popup (`askConfirm`); `sDirty` + Discard on Cancel; `sFail` jumps to `sf-<key>`. Script:
  `pageLoading` (no navigation after load), `tip://` (tips card), ops `lists`, `importPeek` / `import`, `exportFile`.
- 3.0: page requests use `go(url)` (a queue drained by the script via `__drain()` after one `q://` signal); never add a
  plain `location.href` request. Lock Screen / all-servers / error widgets (`buildWidget` dispatches on family and
  Parameter `server;metric` / `all`), `probeServer` (any server without switching CUR), `board-history.json`
  (`addHistory`, `historyOf`), alerts (`alertsCheck`, `widgetAlerts`, `board-alerts.json`), Siri / Shortcuts
  (`runShortcut`), problems log (`logError`, `board-log.json`, Settings > About > Diagnostics). Page font sizes are
  rewritten to `calc(Npx * var(--ts,1))` at load (text size). Settings page Alerts is shared.
- 4.0 (the big one): Graphite look (style `plate`, body class `graphite`; optional, Classic is the default; `migrate40`
  moves installs that an early 4.0 build switched to Graphite back to Classic once, flag `lookV2`; the guide's look step
  `wz_look` shows previews `lkPreview`), tab bar Overview / Control / Servers, rating plate (`plateBuild`, `plate(f)`, facts from
  `plateFacts`), Control tab (`ctlCaps` decides sections per server type; page `ctlRender`; script `ctlOp`: ops `p.caps`,
  `p.list`, `p.detail`, `p.act`, `p.stacks`, `p.stackAct`, `p.compose`, `p.composeSave`, `p.stackNew`, `p.guestAct`,
  `p.snap`, `p.sys`, `p.storage`, `p.z`, `p.ptSetup`, `p.ptForget`, `p.addCtr`), compose editor (`openEditor`, `yLint`,
  inline find row: Scriptable's web view has no `prompt()`), setup guide (`wzOpen`, steps `wz_*`; script `wzOp`, ops
  `p.wz*`), search (`palOpen`), Portainer (`ptReq`, token `board-portainer-token`), helper v4 (`HELPER_PY`, `/compose`
  endpoints, `/system`), Graphite widgets (`plateBg`, `plateBarImg`, `plateFont` = DIN faces that ship with iOS).
- 4.0 layout of the file: the new code sits between `// ==================== 4.0 additions ====================` and
  `// ==================== end of 4.0 additions ====================` (before `// ---------- Run ----------`): script
  side, then `I18N_KEYS` / `I18N_DATA`, then `LIVE_PRO_CSS` (page CSS + Barlow Semi Condensed as base64, SIL OFL) and
  `LIVE_PRO` (page code), both `String.raw` (no backticks, no dollar-brace, a backslash stays a backslash). They are
  injected at load: `LIVE_PRO_CSS` before `</style>`, `LIVE_EXTRA` + `LIVE_PRO` before `</script></body>`. Non-ASCII
  is written as `\uXXXX` everywhere in that region too.
- `STORE` (top of the script, normally "board") names every file in Scriptable's folder and every Keychain entry
  (`kname`). A blank copy for trying the setup guide is the same script with `const STORE = "board-blank";`: it starts
  empty and never touches the main copy's settings.
- Old page CSS has unscoped classes (`.in`, `.hint`, `.sec`, `.seg` ...): new page parts never reuse them (4.0 uses
  `tin`, `fhint`, `segc`, `wzin` ...). Graphite overrides go under `body.graphite`.
- Languages (4.0): English strings are the keys. `I18N_KEYS[i]` is the English text, `I18N_DATA[lang][i]` its
  translation (`0` = not translated, an object `{one, few, many, other}` = plural forms, Polish uses few/many). To add
  a string: append it to `I18N_KEYS` and a value at the same index to each of de, es, fr, it, pt, nl, pl. The page
  translates text nodes and placeholder / aria-label / title as they appear (MutationObserver, `l10nText`); a key with
  `{name}` placeholders matches composed text (`{n}`, `{n2}`, `{count}`, `{pct}` match numbers only). Text that comes
  from the user or the server is skipped (`translate="no"`, `.nm`, `.mono`, `pre`, `textarea` ...). The script side
  uses `T(text, vars)` for widgets, notifications, alerts and Siri; never `T()` a server name. Settings > Appearance >
  Language (`language`: auto or a code); only the active dictionary goes to the page (`L10N_INIT`).
- Test harness used for 4.0 (scratchpad, not in the repo): the page in Playwright with iOS-like navigation, mock
  ZimaOS 1.8 / Glances / Portainer / Proxmox servers and the real helper with a fake `docker`; a language pass that
  lists leftover English and cut-off text; a widget renderer for the recorded ListWidget / DrawContext tree.
- Editing tools may turn `\u00B7`-style escapes into real characters: run the non-ASCII grep after every change.
- Test harness idea that worked (scratchpad only): Playwright page as the WebView with iOS-like navigation (only the
  last `location.href` of a turn gets through, optional cancel window), plus a widget mock that records the
  ListWidget tree and DrawContext ops and renders them to PNG for a look.
- The iOS manual writes "-board" with a plain hyphen. No phone here: check with `node --check`, and run the page in
  Chromium with a mock Scriptable (keep such test scripts in the scratchpad, not the repo).
