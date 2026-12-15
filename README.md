# -board

A live home-server dashboard and home screen widget for [Scriptable](https://scriptable.app) on iOS.
The whole app is one file, released in numbered folders: the latest is [`ios-4.0/-board-ios-4.0.js`](ios-4.0/-board-ios-4.0.js).

**iPhone app (work in progress):** a real app (Swift, with a home screen widget) to install for free with SideStore or
AltStore. Not built yet; see [`ios/README.md`](ios/README.md).

**Android:** a native version (Kotlin + Jetpack Compose), released in numbered folders: the latest is
[`android-4.1/`](android-4.1/) with the app [`board-4.1.apk`](android-4.1/board-4.1.apk), its source
[`board-android-source-4.1.zip`](android-4.1/board-android-source-4.1.zip) and the
[Android user manual](android-4.1/board_User_Manual_Android.docx). Android 4.x has the same features as the script 4.0.
See also [Android app](#android-app) below.

The full step-by-step guide is the [iOS user manual](ios-4.0/board_User_Manual_iOS.docx) (Word document).

## New in the Scriptable script 4.0

- **Setup guide** (`wzOpen`, page `p_wizard` code in `LIVE_PRO`, script side `wzOp`): first run walks through
  language, server type (**Find my server** tries the usual `.local` names), name and address (checked before saving,
  with a type mismatch warning), the system login (checked, then Keychain), the Linux helper (key made with
  `crypto.getRandomValues`, one setup command), Monitoring (Glances probe, or the docker command to start it), which
  apps or containers become buttons, the look, and widget tips. It ends by stamping the new server's rating plate.
  Settings > About > Setup guide runs it again; + on the Servers tab adds a server with it.
- **Graphite look** (style `plate`, body class `graphite`, optional; Classic stays the default): the dashboard opens on the server's
  rating plate (model, system version, address, uptime, processor, memory, CPU / RAM / disk rating bars with ticks,
  network) on brushed graphite, safety colours only for state, Barlow Semi Condensed (embedded, SIL OFL) for labels.
  The widgets get the same plate (`plateBg`, rating rows `plateBarImg`, DIN faces that ship with iOS). Picked in
  Settings > Appearance or in the setup guide, whose look step shows a preview of each look.
- **Tabs and Control** (`#tabbar`: Overview, Control, Servers). Control shows, per server type (`ctlCaps`): apps and
  containers (search, running / stopped / updates filters, details with ports, folders, containers, environment,
  Start / Stop / Restart / Pause / Logs / Update / Remove), compose stacks, Proxmox guests with snapshots, the server's
  system, storage, shares and notices (ZimaOS), all behind tap-twice confirmations.
- **Compose editing**: ZimaOS apps (`/v2/app_management/zimaapp/v2app/files/compose`, Etag / If-Match, PUT as
  `application/yaml`), stacks through helper 4 (`docker compose config -q` check, `.bak` copy, `up -d`), and Portainer
  stacks. Editor with line numbers, highlighting, key bar, inline Find, and checks for tabs, smart quotes and repeated
  keys. New stack creates one in `/opt/board-stacks/<name>/compose.yaml`.
- **Portainer (optional)** on any server type: Settings > This server > Portainer (address + access token in the
  Keychain) for containers and stacks.
- **-board helper 4** (`HELPER_PY`, Linux / OpenMediaVault): `/compose` list, file GET / PUT, up / down / stop /
  restart / pull / logs, new stacks, container pause / unpause / kill / rm / inspect, `/system`. The v3 API stays.
- **Eight languages**: English, Deutsch, Español, Français, Italiano, Português, Nederlands, Polski. English strings
  are the keys (`I18N_KEYS` / `I18N_DATA`); the page translates text nodes and attributes as they appear, the script
  uses `T()` for widgets, notifications and Siri. Automatic follows the iPhone; Settings > Appearance > Language.
- **Search** (magnifying glass): services, apps, containers, stacks, servers, actions and settings pages.
- **Logs viewer**: find, 100 / 300 / 1000 lines, refresh, copy.

## New in the Scriptable script 3.0

- **Lock Screen widgets** (`accessoryCircular` / `accessoryRectangular` / `accessoryInline`, iOS 16+): one gauge,
  CPU / RAM / storage bars, or one line, drawn in white for iOS's one-colour Lock Screen. Widget Parameter grammar:
  `server[;metric]` with `cpu`, `ram`, `disk`, `up`, or `all` for every server (`widgetParamParts`, `widgetMode`).
  `extraLarge` on iPad, widget widths from a size table (`widgetInner`), gauges open their card (`?card=`), a widget
  that throws draws an error widget instead of Scriptable's.
- **All servers**: `probeServer(id)` checks any server (main, then failover; Glances quicklook / fs) without
  switching the one on screen; used by the `all` widget, the dashboard's All servers list (rpc `overview`), alerts
  and Shortcuts.
- **History** (`board-history.json`): one sample per server every 5 minutes at most (`[time, up, cpu, ram, disk]`,
  7 days), from widgets, the dashboard, alerts and Shortcuts. `historyOf` gives uptime %, last seen and 24 hourly
  blocks; the enlarged cards and the large widget show the last 24 hours.
- **Alerts** (Settings > Alerts, `board-alerts.json`): local notifications for watched servers: offline after 2
  failed checks 2+ minutes apart, back online, storage over a level, CPU temperature in the red, a button down.
  Checked after widget refreshes (`widgetAlerts`), by Shortcuts with `check`, and (state only) by the dashboard.
- **Siri / Shortcuts** (`config.runsWithSiri`): `runShortcut` returns one line per server via
  `Script.setShortcutOutput`; the input picks a server and/or `check`.
- **Page -> script bridge**: requests go into a queue (`go()`), one `q://` page load signals, Scriptable collects
  them with `evaluateJavaScript("__drain()")`; a lost signal is resent after 0.9 s. iOS drops all but the last of
  several page loads asked for close together, so 2.5's one-page-load-per-request could lose taps.
- **Dashboard**: offline card with last seen, tap the status pill to check now, Undo for a deleted button (rpc
  `undoDelete`), top containers from Glances in the CPU / RAM cards, polling backs off while Glances doesn't answer,
  button checks at most 8 at a time.
- **Accessibility**: page font sizes scale with `--ts` (follows Dynamic Type via `-apple-system-body`, or 100 / 115 /
  130 %), Reduce Motion turns animations off in both looks, VoiceOver roles / labels / states, keyboard focus.
- **Diagnostics** (Settings > About): recent problems from `board-log.json`, Copy diagnostics (no addresses or keys).
  A Content Security Policy keeps the page from making network requests of its own.

## New in the Scriptable script 2.5

- **Popups taller than the screen scroll** (overlays start at the top, below Scriptable's close button, with the modal
  centred by `margin:auto`); the Settings header with Cancel / Save stays put while `#sbody` scrolls.
- **Settings opens at once**: the drive and network lists come later (op `lists`). **Cancel** asks "Discard changes?"
  when something changed; **Save** errors name the page and jump to the field.
- **Backup**: Export to clipboard / Save to Files, Import from clipboard / Import from Files. Import shows what it
  replaces and asks to confirm (`importPeek`, then `import`); a saved login is kept only for a server whose type and
  addresses are unchanged.
- First-run **Set up your server** card and a **Tips** card; Restart and Update need a second tap (resets after 4 s);
  Pick from greys out Add until something is picked; tappable toasts; failed actions say so; bigger hints and tap
  targets; address and port checks in the Add forms; widget pill `UP 14:05`.
- **Fixes**: a damaged data file restored from `.bak` no longer starts with an empty server (startup order);
  `pruneLogos` keeps every server's logos; logins typed in the Reboot popup are saved only when accepted; sessions
  are dropped when a login changes; the ZimaOS install wait stops on a server switch.
- **Safety**: names, icons and Glances values are escaped; the page and widget open only http(s) addresses; the
  WebView allows no navigation after load; container actions are allow-listed; the helper refuses to start without a
  key.

## New in the Scriptable script 2.4 (the same features as Android 2.4)

- **Odd symbols fixed**: some iPhones showed `Â·`, `â€º` or broken emoji (`ð...`) in the dashboard and Settings because
  the script file was read with the wrong text encoding. The script is now plain ASCII (every other character is a
  `\u` escape), so it shows the same however it reaches the phone. Text saved garbled by an older copy (button icons,
  names) is repaired when the data file is read (`unGarble`).
- **ZimaOS App Store** (+ > ZimaOS App Store): search, category chips, app details, Install (the app's compose file is
  sent back to ZimaOS as exactly `application/yaml`), then the app list is checked every 5 s for up to 10 minutes and
  the app is added as a button. Store icons that don't load fall back to the dashboard-icons logo; apps with the same
  title show their author.
- **Uninstall** in a ZimaOS app's hold menu (tap twice; optionally deletes its data), which also deletes the button.

## New in the Scriptable script 2.2 (the same features as Android 2.2)

- **Containers on every server type** (hold a button): Start, Stop (tap twice), Restart and Logs for ZimaOS apps,
  Proxmox LXC containers and VMs (plus **Force stop**), TrueNAS apps, and Docker on Unraid, Synology, OpenMediaVault and
  Linux. One driver per type in the script (`pveList`, `tnList`, `synoList`, `unraidList`, `helperList`); `ctrMatch` finds
  a button's container by hand-picked `ctr`, the guest's address, the published port or the name. A missing login,
  helper or Monitoring shows a setup button that opens *Settings > This server* at that spot.
- **Pick from your server** in the + popup (*Pick from ZimaOS apps / Proxmox / TrueNAS apps / … containers*): Select all,
  running ones first, address + port + logo filled in, repeated names numbered (Sonarr 2).
- **Auto logo** (`autoLogo`): Auto and Pick from use the same search: dashboard-icons first through its weekly file
  list (`tree.json`, `metadata.json` aliases, kept as `board-logo-index.json`) with loose matching; the server's own
  icon (TrueNAS / ZimaOS) only when there's none.
- **ZimaOS:** app controls, logs, App Store updates (the ↑ N updates chip), CPU power draw and drive health.
- **Settings in pages** (This server, Widget, Buttons, Appearance, Backup, About); Test connection at the bottom of
  This server with a one-tap fix under each red line.
- **Dashboard:** pull to refresh, one-line folded Monitoring bar, dimmed old figures with "updated 40 s ago",
  REBOOTING… until the server is back, Glances asked first (no LIVE checks while it answers), popups close only with
  their own buttons, Classic press feedback. The widget takes the dashboard's latest figures when you close it
  (`board-snapshot.json`, used for 3 minutes).
- **Helper v3** (Linux and OpenMediaVault, the same as Android's): adds `/containers` endpoints and reads port ranges.
  Run *Copy setup command* again once.
- **Failover address** (merged from the earlier failover work).
- Not ported, because Scriptable can't: remembering self-signed certificates (trust on first use), haptic feedback,
  and saving Settings as you type (Save / Cancel as before).
- The script's page talks to Scriptable over `rpc://` (`rpcOp` / `rpcReply`); the new page code is `LIVE_EXTRA`.

## Works with

-board needs your **server's IP or name** (Settings > Server). The **LIVE / OFFLINE** status shows whether anything
on the server answers: its web ports, the server system's own address, Glances and your service buttons.

**Monitoring** (CPU, RAM, drives, network, temperatures) comes from Glances and works on every server. It's optional:
turn it off in *Settings > Monitoring* and the Monitoring panel and widget gauges go away, and -board sends no requests
to Glances (the widget then shows your service buttons). The panel is folded away by default.

Reboot / Shut down depends on the system the server runs:

| Server | Reboot / Shut down |
| --- | --- |
| **ZimaOS** | ZimaOS login. Nothing to install |
| **Proxmox VE** | Proxmox API (port 8006) with your Proxmox login, e.g. `root@pam`. Nothing to install |
| **TrueNAS** (SCALE / Community Edition, CORE) | TrueNAS login, over the WebSocket JSON-RPC API on 25.04 and newer, the REST API on older versions. Nothing to install |
| **Unraid** | Unraid login (`root`); sends what Unraid's own Reboot / Shut down buttons send. Nothing to install |
| **Synology DSM** | DSM Web API (port 5000 / 5001) with an administrator account. Nothing to install |
| **OpenMediaVault** | OpenMediaVault's API with an administrator account (`admin`). Nothing to install |
| **Linux** (Debian, Ubuntu Server, Fedora ...) | A tiny helper service. Settings gives you a one-time setup command |

**Pick your server type** in *Settings > Server > Server type* (ZimaOS, Proxmox, TrueNAS, Unraid, Synology, OMV or Linux).
A new install has none picked, so there's no Reboot / Shut down menu until you choose one. Settings then shows
only that system's options.

Accounts with two-factor login can't be used for Reboot / Shut down; make a separate administrator account for -board.
Logins are stored in the iOS Keychain. Enter a login ahead of time with **Enter login** under the server type in Settings
(it is checked against the server before it is saved), or wait to be asked the first time you use Reboot / Shut down.

## Several servers

Swipe the server name left or right to switch servers. The dots under the name show how many there are and which
one is on screen. Swipe left past the last one (or tap **+**) to add a server: it asks the same as Settings, in the same
order (name, server type, server address, and the login if the type uses one, checked before the server is added).

- Each server has its **own settings window** (the gear, titled with the server's name): server address and type,
  logins, Monitoring / Glances, and its own buttons, stacks and layout.
- Theme & look, the widget's refresh and rows, button options and export / import are **shared by all servers**
  (shown under "Shared by all servers" in every settings window).
- A **widget** shows one server: long-press it, **Edit Widget**, and type the server's name or number (`1`, `2` ...)
  under **Parameter**. Empty = the first server. Tapping the widget opens the dashboard on that server.
- **Failover address** (optional, per server, in Settings > Server and in Add server): a main server address plus a
  failover server address (e.g. VPN address + home network IP). When the main address doesn't answer, -board connects
  over the failover one (LIVE shows FAILOVER); buttons, Glances and Reboot / Shut down follow. A button whose address
  is left empty uses the server's address(es).
- **Delete server** is at the very bottom of each server's settings and asks to confirm first (your only server can't be deleted).
  Export / import covers every server.

Existing setups become server 1 with everything kept, including saved logins.

## 1. Run Glances on the server (optional, for Monitoring)

Docker (any OS):

```sh
docker run -d --name glances --restart unless-stopped -p 61208:61208 --pid host \
  -e GLANCES_OPT="-w" -v /var/run/docker.sock:/var/run/docker.sock:ro nicolargo/glances
```

Without Docker (Debian, Ubuntu, Proxmox host): `sudo apt install glances`, then run `glances -w`
(for example as a systemd service). Distro packages are often Glances 3.x, so pick **API version 3** in Settings.
*Test connection* tells you if the other API version answers.

## 2. Install the script

1. In Scriptable tap **+**, paste `-board-ios-4.0.js` and give it a name.
2. Run it. The **setup guide** opens: pick a language and your **server type** (or **Find my server**), type the
   **server address** (the IP or name, with a port only if it isn't the usual one for that type, e.g. `192.168.1.10` or
   `192.168.1.10:90`), enter the system's login when asked, switch Monitoring on if Glances answers, pick which apps
   become buttons and a look. You can also close the guide and fill in Settings > This server by hand, with
   **Test connection** at the bottom of the page.
3. Add a Scriptable widget to your home screen and pick this script.

## Looks

*Settings > Appearance*:

- **Style**: *Classic* (the default: the -board look with a theme and colour glows), *Graphite* (new in 4.0: machined
  graphite with the server's rating plate, and the same plate on the widgets) or *Liquid Glass* (iOS 26 style glass
  cards with a bright rim, a third background glow, springy animation, and glass rings and pills on the widget). The
  change previews live behind the Settings sheet; the setup guide shows a picture of each.
- **Language**: Automatic (the iPhone's language when -board has it) or one of the eight.
- **Startup animation**: a short animated -board logo when the dashboard opens (tap to skip). Off by default.

Themes, glow and card style apply to Classic and Liquid Glass; accent colour, corners, font, button size and text size
work with all three.

## Reboot / Shut down per server type

- **ZimaOS**: you're asked for your ZimaOS login the first time; it's saved in the iOS Keychain.
- **TrueNAS**: your admin login (`truenas_admin`, or `root` on older versions). Use plain http on your home network or VPN,
  or https with a certificate the iPhone trusts (TrueNAS's own self-signed certificate doesn't work for its WebSocket API).
- **Unraid**: `root` and your password. If Unraid redirects to an `https://...myunraid.net` address, -board tells you to use that as the server address.
- **Synology**: an administrator account without two-factor login. Pick https in the server address and port 5001 is used.
- **OpenMediaVault**: an administrator account, `admin` by default.
- **Proxmox**: you're asked for your Proxmox login (`root` or `root@pam`; any user with the `Sys.PowerMgmt` permission works).
  Accounts with two-factor login can't be used. In a cluster, enter the node name in Settings (otherwise it's found automatically).
- **Linux**: tap **Create key & copy setup command**, SSH into the server, paste and press Enter. It asks for sudo once and:
  - installs `/usr/local/bin/board-power` (one Python 3 file, standard library only),
  - stores the random secret key in `/etc/board-power.key` (readable by root only),
  - starts the `board-power` systemd service on port 61209 and opens that port in ufw / firewalld if they're active.

  The helper only answers `/health`, `/reboot`, `/shutdown` and the `/containers` endpoints (list, logs, start / stop /
  restart Docker or Podman containers), and only with the right key. Keep it on your LAN or VPN.
  To remove it:

  ```sh
  sudo systemctl disable --now board-power
  sudo rm /usr/local/bin/board-power /etc/board-power.key /etc/systemd/system/board-power.service
  ```

## Android app

[`android/`](android/) is a native Android port of the script (Kotlin, Jetpack Compose, a Jetpack Glance home screen widget)
with the same features, logic and look: several servers, LIVE / OFFLINE, Glances monitoring with the enlarged cards
(history graph, per-core load, top processes, drives, temperatures), service buttons with up/down dots, stacks,
drag to rearrange, Widget layout, Reboot / Shut down for ZimaOS, Proxmox, TrueNAS, Unraid, Synology, OpenMediaVault
and Linux (the same helper setup command), every theme and accent, Classic, Graphite and Liquid Glass, the startup
animation, and Settings with Test connection.

**Android 4.0** ports the script's 2.5, 3.0 and 4.0: the setup guide, tabs Overview / Control / Servers, the Control
tab (apps, containers, compose stacks with the editor, Proxmox guests and snapshots, system, storage, ZimaOS shares and
notices, Portainer), helper 4, the Graphite look, alerts (checked in the background about every 15 minutes), a week of
history with All servers, search, eight languages, text size, backup to a file, Diagnostics and Delete everything.
Not ported: Lock Screen widgets and Siri / Shortcuts (Scriptable-only). Developer notes per version are in the README
inside the source zip ("New in Android 4.0").

**Android 4.1:** the button hold menu is a sheet like the script's (tiles for Open, Stop / Start, Restart, Logs, then
the app or container, then the button).

Full guide: the [Android user manual](android-4.1/board_User_Manual_Android.docx) (Word document).

### ZimaOS integration (Android and the Scriptable script, ZimaOS servers only)

Only on servers whose type is **ZimaOS**, and only with the ZimaOS login saved (*Settings > This server > Enter login*).
Other server types don't show any of this.

- **Start, stop and restart apps:** hold a button that points at a ZimaOS app. The menu shows whether it's running and
  gives **Start** or **Stop** (Stop asks for a second tap), plus **Restart**, **Logs**, and **Update** when the App Store
  has a newer version. Buttons are linked to apps automatically by port (a button on the server's address and the port
  of exactly one app), so Jellyfin, Immich and the others work with no setup. Apps are checked once a minute.
- **App logs:** the last 300 lines in a scrollable popup with a **Refresh** button.
- **App updates:** when the App Store has newer versions, a **↑ 2 updates** chip appears next to *Widget layout*.
  It opens a list with an **Update** button per app. With nothing to update it stays hidden.
- **Add apps from ZimaOS:** the **+** popup has **Pick from ZimaOS apps** (with the login saved), which lists everything installed. Apps that
  already have a button are greyed out; the rest are added with their real address and icon.
- **CPU power draw:** the enlarged CPU card shows watts (the same figure ZimaOS shows; it needs a CPU with Intel RAPL
  and appears from the second reading on). If Glances has no CPU temperature, ZimaOS's is used.
- **Drive health:** the enlarged storage card shows each drive's health check (**OK** / **FAILING**) and temperature
  from ZimaOS, and drives without a Glances temperature get ZimaOS's, so no `drivetemp` module is needed.

These work the same way as in the Scriptable script's ZimaOS integration, and buttons added from ZimaOS stay linked
when settings are exported from one to the other.

**Install:** copy [`android/dist/board.apk`](android/dist/board.apk) to the phone and open it (allow installing from
that source when asked). Android 8.0 or newer. The APK is signed with a development key, so it installs
directly but isn't from the Play Store.

Differences from the iPhone version:
- **Settings move between the two.** *Settings > Data > Export* on either one copies the same format, and *Import*
  on the other reads it (all servers, buttons, stacks and layout; passwords stay on each phone).
- Logins are stored encrypted on the phone (Android Keystore) instead of the iOS Keychain.
- **Widget:** add it from the home screen's widget list. It asks which server to show (the Scriptable Parameter);
  long-press it and pick *Reconfigure* to change it on Android 12 and newer. Resize it for the small, medium or
  large layout. Android refreshes widgets at most every 15 minutes in the background; opening -board refreshes them too.
- Self-signed https certificates: Android remembers each server's certificate the first time and asks if it changes;
  the script accepts them for the server systems (Scriptable can't check a certificate).
- The *Rounded* font option uses Android's sans-serif (SF Pro Rounded is Apple-only).

**Build it yourself:** with JDK 17+ and the Android SDK (platform 35), run `./gradlew assembleRelease` in `android/`;
the APK is `app/build/outputs/apk/release/app-release.apk`. `./gradlew testReleaseUnitTest` runs the unit tests.

## iPhone app (SideStore / AltStore)

> **Work in progress:** not compiled or tested yet, so there is no build to install. See [`ios/README.md`](ios/README.md).

[`ios/`](ios/) is a native iPhone app version of the script. Its dashboard is the script's own page (so it looks and
behaves exactly the same), backed by a Swift port of the script's logic, plus a WidgetKit home screen widget. It needs
no Scriptable and no paid Apple account: you install it with SideStore or AltStore, which sign it with your own free
Apple ID.

GitHub Actions builds it on every change ([workflow](.github/workflows/ios.yml)) and publishes the latest build to the
[`ios-latest` release](../../releases/tag/ios-latest), together with a SideStore / AltStore source.

**Install:**
1. Install **SideStore** (or **AltStore**) on the iPhone, following its own setup guide (it needs a computer once, for
   the first install).
2. In SideStore, open **Sources**, tap **+** and add this source:
   `https://github.com/borissiivanov1-crypto/-board/releases/download/ios-latest/apps.json`
3. Open the source and install **-board**. On iOS 16 and newer, turn on **Developer Mode** when iOS asks
   (Settings > Privacy & Security > Developer Mode) and restart.
4. Open -board: Settings opens by itself on first run, as in the script. To bring your setup over from Scriptable,
   use *Settings > Data > Export settings* there and *Import settings* in the app.
5. Add the widget: hold the home screen > **Edit** > **Add Widget** > **-board**. Hold it > **Edit Widget** to pick the
   server (name or number), as with the Scriptable widget's Parameter.

**Keep it working:** with a free Apple ID an app signed this way stops opening after 7 days unless it's refreshed;
SideStore refreshes it from the phone (open SideStore and tap **Refresh** at least once a week). New builds of -board
show up as updates in SideStore. A free Apple ID allows only a few sideloaded apps at a time.

The app needs iOS 17 or newer.
