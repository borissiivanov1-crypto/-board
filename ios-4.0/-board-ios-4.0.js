// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-green; icon-glyph: magic;
// -board: a live server dashboard and home screen widget for Scriptable (iOS)
//
// WHAT YOU NEED
// - The free Scriptable app on your iPhone.
// - A home server running ZimaOS, Proxmox VE, TrueNAS, Unraid, Synology DSM, OpenMediaVault,
//   or any mainstream Linux (Debian, Ubuntu Server, Fedora, ...).
// - Optional, for the Monitoring panel and the widget's gauges (Settings > This server > Monitoring; on by default):
//   Glances running on your server with its web server / API turned on (default port 61208).
//   Docker (any OS):  docker run -d --name glances --restart unless-stopped -p 61208:61208 --pid host \
//                       -e GLANCES_OPT="-w" -v /var/run/docker.sock:/var/run/docker.sock:ro nicolargo/glances
//   (TrueNAS and Unraid: as a custom app / from Community Apps; Synology: Container Manager)
//   Debian / Ubuntu / Proxmox host without Docker:  sudo apt install glances, then run "glances -w"
//   (older distro packages are Glances 3.x: pick API version 3 in Settings).
//   A Glances container only sees the drives you give it, so mount each drive you want to watch.
// - Optional: the Reboot / Shut down menu. Pick the system your server runs in Settings > This server > Server type;
//   Settings then shows only that system's options.
//   ZimaOS   - your ZimaOS login. Nothing to install.
//   Proxmox  - the Proxmox VE API (port 8006) with your Proxmox login, e.g. root@pam. Nothing to install.
//   TrueNAS  - your TrueNAS login, over its WebSocket API (25.04+) or REST API (older, CORE). Nothing to install.
//   Unraid   - your Unraid login (root); sends what Unraid's own Reboot button sends. Nothing to install.
//   Synology - the DSM Web API (port 5000 / 5001) with an administrator account. Nothing to install.
//   OpenMediaVault - its own API with an administrator account (admin). Nothing to install.
//   Linux    - Debian, Ubuntu and other systemd distros have no web API for this, so Settings gives you a
//              one-time setup command for a tiny helper service (Python 3, one file, protected by a secret key).
//   Logins without two-factor are needed; they are stored in the iOS Keychain.
//
// SET UP
// 1. In Scriptable, tap +, paste this whole script and give it a name.
// 2. Run it. Settings opens: give the server a name, pick its type, type its address (http / https + IP or name,
//    with a port only if it isn't the usual one, e.g. 192.168.1.10:90) and its login if asked; turn Monitoring off
//    if you don't run Glances, tap "Test connection", then Save.
//    Optional: switch on "Failover address" and type a second address for the same server (e.g. VPN address as the
//    main server address, home network IP as the failover server address).
// 3. Add your services with the + button (name, address, port; "Auto" finds a logo). Leave the address empty to
//    use the server's address (with Failover on: its main and failover addresses).
// 4. Add a Scriptable widget to your home screen (large size shows the buttons), long-press it,
//    choose Edit Widget and pick this script. Lock Screen widgets work too (iOS 16+): round gauge, rectangle, one line.
//    Parameter: the server's name or number, optionally ";cpu", ";ram", ";disk" or ";up" (e.g. "NAS;ram"), or "all".
//
// HOW TO USE
// - Tap the widget to open the live dashboard. LIVE / OFFLINE shows whether anything on the server answers.
//   The CPU / RAM / storage cards and network speed sit in the fold-away "Monitoring" panel; tap a card for
//   details, temperatures and a history graph. Monitoring off: no panel, no gauges, no requests to Glances.
// - Press and hold a button and drag to rearrange it; hold and release to edit, delete or add it to a stack,
//   and to Start / Stop / Restart its app, container or VM and read its logs (ZimaOS, Proxmox, TrueNAS, Unraid,
//   Synology, OpenMediaVault and Linux). The + popup's "Pick from ..." adds them as buttons in one go.
// - Pull the dashboard down to refresh it.
// - Stacks group related services into one collapsible card with a combined status dot.
// - "Widget layout" arranges the large widget separately and lets you hide buttons from it.
// - Failover address (optional, per server): when the main server address doesn't answer (e.g. the VPN is down),
//   -board connects over the failover server address: LIVE shows FAILOVER, and the buttons, Glances and
//   Reboot / Shut down use that address. The main address is used again as soon as it answers.
// - Hold the server name to rename it. Tap it for Reboot / Shut down (asks to confirm).
// - Several servers: swipe the server name left / right to switch (the dots under it show how many and which
//   one is on screen); swipe left past the last one, or tap +, to add a server. Each server has its own
//   settings window (gear icon): address, type, logins, Monitoring, buttons and layout. Theme, widget and
//   button options are shared. A widget shows the server named or numbered in its Parameter (Edit Widget).
// - Settings > Appearance > Style: "Classic" (default) or "Liquid Glass" (iOS 26 style glass, springy
//   animation on every press, menu and sheet, glass rings on the widget). "Startup animation" adds a short
//   animated logo when the dashboard opens. Both are off by default.
// - The gear icon opens Settings, in pages: This server (with Test connection at the bottom), Widget, Buttons,
//   Appearance, Backup (export / import) and About.
//   The values in CONFIG below are only the starting defaults; Settings saves your choices on the phone.
// - Live polling only runs while the dashboard is open, so the widget stays light on battery.
// - "All servers" (next to the server dots) lists every server with its status, figures and last 24 hours.
// - Settings > Alerts: a notification when a watched server goes offline / comes back, fills up, runs hot or a
//   service stops answering. Checked by widget refreshes and by a Shortcuts automation that runs this script with
//   "check". Siri / Shortcuts ("Run Script"): one line of status per server, nothing shown on screen.
// - The dashboard follows the iPhone's text size and Reduce Motion, and works with VoiceOver.

// ---------- Default settings (change them here or in the dashboard's Settings) ----------
const CONFIG = {
  title: "MY SERVER",
  serverHost: "",                       // your server's IP or name, e.g. "192.168.1.10" (empty = asked on first run)
  failover: false,                      // true = also try failoverHost when serverHost doesn't answer
  failoverHost: "",                     // failover server address: IP or name of the same server, e.g. its home network IP
  monitoring: true,                     // Monitoring panel and widget gauges from Glances; false = no Glances requests at all
  baseUrl: "",                          // Glances address; empty = the server address on port 61208
  apiVersion: 4,                        // Glances 4.x = 4, Glances 3.x = 3
  username: "",                         // only if you enabled Glances auth
  password: "",
  diskMounts: [],                       // drives to add up, as Glances sees them (e.g. "/", "/DATA"); empty = auto-detect
  maxDisks: 3,
  networkInterface: "",                 // e.g. "eth0"; empty = busiest interface
  refreshMinutes: 5,
  widgetStatusDots: true,               // up/down dots on the large widget buttons (adds ~2s of checking per widget refresh)
  linkUrl: "",                          // corner button on the widget (e.g. your ZimaOS / Proxmox page); empty = no button
  platform: "none",                     // server type for Reboot / Shut down, picked in Settings: "none" (not picked yet), "zimaos",
                                        // "proxmox", "truenas", "unraid", "synology", "omv" (OpenMediaVault) or "linux"
  // Addresses used by Reboot / Shut down; empty = the server address with the usual port for that system
  zimaUrl: "",                          // ZimaOS: http, port 80
  proxmoxUrl: "",                       // Proxmox VE: https, port 8006
  proxmoxNode: "",                      // Proxmox node name; empty = found automatically
  truenasUrl: "",                       // TrueNAS: http, port 80
  unraidUrl: "",                        // Unraid: http, port 80
  synologyUrl: "",                      // Synology DSM: http, port 5000
  omvUrl: "",                           // OpenMediaVault: http, port 80
  helperUrl: "",                        // Linux power helper: http, port 61209
};

// Server types (Settings > This server). Monitoring works the same on all of them (Glances);
// they only change how Reboot / Shut down reaches the server.
// The server address in Settings (http / https, IP or name, optional port) is what Reboot / Shut down uses.
// scheme / ports: what's used when the address doesn't say (e.g. Proxmox: https, port 8006).
// url: an older setting with a separate address for the server system (still honoured if it names another host).
// login: name in the login popup (null = no login: the Linux helper uses its secret key)
const PLATFORMS = {
  zimaos: { name: "ZimaOS", login: "ZimaOS", url: "zimaUrl", scheme: "http", ports: {} },
  proxmox: { name: "Proxmox VE", short: "Proxmox", login: "Proxmox", url: "proxmoxUrl", scheme: "https", ports: { http: 8006, https: 8006 }, userPh: "root@pam" },
  truenas: { name: "TrueNAS", login: "TrueNAS", url: "truenasUrl", scheme: "http", ports: {}, userPh: "truenas_admin" },
  unraid: { name: "Unraid", login: "Unraid", url: "unraidUrl", scheme: "http", ports: {}, userPh: "root" },
  synology: { name: "Synology DSM", short: "Synology", login: "Synology", url: "synologyUrl", scheme: "http", ports: { http: 5000, https: 5001 } },
  omv: { name: "OpenMediaVault", short: "OMV", login: "OpenMediaVault", url: "omvUrl", scheme: "http", ports: {}, userPh: "admin" },
  linux: { name: "Linux", login: null, url: "helperUrl", scheme: "http", ports: { http: 61209, https: 61209 } },
};
const PLATFORM_KEYS = Object.keys(PLATFORMS);

// Temperatures (C) where the number turns orange (warm) and red (hot) in the enlarged cards.
// Typical limits: most desktop CPUs throttle around 95-100C, NVMe drives around 70-85C,
// and hard drives are usually rated to about 55-60C. Adjust them in Settings for your hardware.
const TEMP_DEFAULTS = {
  cpu: { warm: 70, hot: 85 },
  nvme: { warm: 60, hot: 70 },
  hdd: { warm: 45, hot: 55 },
};

// In-memory copy of the data file, and the server shown (declared before anything reads the settings)
let dataRaw = null;
let CUR = null;
// Set while the data file is read (declared here, before the first read below: a restored or damaged file sets them)
let LOAD_NOTE = null;
let DATA_READONLY = false;
// the languages the page and the widget can show (LANG_NAMES has their names)
const LANG_CODES = ["en", "de", "es", "fr", "it", "pt", "nl", "pl"];
// the feature level of this script
const BOARD_VERSION = "4.0";
// Settings that belong to one server (everything else in Settings is shared by all servers), and the parts
// of the data file each server has for itself (see "Servers" below)
const SERVER_SETTING_KEYS = [
  "serverHost", "serverScheme", "serverPort", "failover", "failoverHost", "monitoring", "baseUrl", "apiVersion", "username", "platform", "zimaUrl", "proxmoxUrl", "proxmoxNode",
  "truenasUrl", "unraidUrl", "synologyUrl", "omvUrl", "helperUrl", "showPower", "diskMounts", "maxDisks",
  "networkInterface", "monitoringOpen", "monitoringFixed", "tempLimits", "liveSeconds", "portainerUrl", "portainerEnv",
];
const SERVER_PARTS = ["custom", "edits", "hidden", "order", "widgetOrder", "widgetHidden", "groups"];
function isObj(x) {
  return !!x && typeof x === "object" && !Array.isArray(x);
}

// ---------- Problems log (Settings > About > Diagnostics) ----------
// What "Copy diagnostics" puts on the clipboard: no addresses, passwords or keys
function diagText() {
  const st = readStore();
  const dev = (() => { try { return `${Device.model()}, iOS ${Device.systemVersion()}`; } catch (e) { return "unknown"; } })();
  const lines = [`-board ${BOARD_VERSION} for Scriptable`, `Device: ${dev}`, `Servers: ${st.servers.length}`];
  st.servers.forEach((x, i) => {
    const s = serverSettingsOf(x.id, st) || {};
    lines.push(`  ${i + 1}. type ${s.platform || "?"}, monitoring ${s.monitoring ? "on (Glances API " + s.apiVersion + ")" : "off"}, failover ${failoverReady(s) ? "on" : "off"}, address ${serverHostOf(s) ? "set" : "not set"}, buttons ${(x.custom || []).length}`);
  });
  const sh = cleanSettings(st.settings);
  lines.push(`Alerts: ${sh.alerts ? "on, watching " + sh.alertWatch.length : "off"}. Style: ${sh.style}. Text size: ${sh.textSize}.`);
  const l = readLogs().slice(-15);
  lines.push(l.length ? "Recent problems:" : "Recent problems: none");
  for (const x of l) lines.push(`  ${new Date(x.t).toISOString()} [${x.v}] ${x.w}: ${x.m}`);
  return lines.join("\n");
}
// The last 40 problems, kept in board-log.json: where it happened and the error text (never a password or key)
const LOG_MAX = 40;
let LOGS = null;
function logPath() {
  const fm = FileManager.local();
  return fm.joinPath(fm.documentsDirectory(), "board-log.json");
}
function readLogs() {
  if (LOGS) return LOGS;
  try {
    const fm = FileManager.local();
    LOGS = fm.fileExists(logPath()) ? JSON.parse(fm.readString(logPath())) : [];
  } catch (e) {
    LOGS = [];
  }
  if (!Array.isArray(LOGS)) LOGS = [];
  return LOGS;
}
function logError(where, e) {
  try {
    const l = readLogs();
    l.push({ t: Date.now(), w: String(where).slice(0, 60), m: String((e && e.message) || e || "").slice(0, 300), v: BOARD_VERSION });
    while (l.length > LOG_MAX) l.shift();
    FileManager.local().writeString(logPath(), JSON.stringify(l));
  } catch (x) {}
}

// ---------- Themes (Settings > Appearance) ----------
// g1 / g2: the two background glows (r,g,b). panel / panel2: popup and dropdown backgrounds.
const THEMES = {
  aurora: { name: "Aurora", bg: "#0b1220", g1: "18,194,165", g2: "106,92,255", acc: "#34e0a1", ink: "#06281d", panel: "rgba(30,38,64,.94)", panel2: "#1e2640" },
  ocean: { name: "Ocean", bg: "#07111f", g1: "0,132,255", g2: "0,206,209", acc: "#4fc3ff", ink: "#04203a", panel: "rgba(20,40,68,.94)", panel2: "#142844" },
  sunset: { name: "Sunset", bg: "#150d12", g1: "255,122,69", g2: "214,51,132", acc: "#ff9f6b", ink: "#3a1606", panel: "rgba(54,30,40,.94)", panel2: "#361e28" },
  forest: { name: "Forest", bg: "#09140f", g1: "46,160,67", g2: "18,120,140", acc: "#7ddc6f", ink: "#0d2a0a", panel: "rgba(24,44,36,.94)", panel2: "#182c24" },
  rose: { name: "Rose", bg: "#140b18", g1: "255,92,160", g2: "124,77,255", acc: "#ff7eb6", ink: "#3a0b22", panel: "rgba(48,28,58,.94)", panel2: "#301c3a" },
  graphite: { name: "Graphite", bg: "#111317", g1: "120,130,150", g2: "70,80,100", acc: "#d6dbe4", ink: "#15181e", panel: "rgba(36,38,44,.95)", panel2: "#24262c" },
  oled: { name: "OLED black", bg: "#000000", g1: "0,0,0", g2: "0,0,0", acc: "#34e0a1", ink: "#06281d", panel: "rgba(22,22,26,.97)", panel2: "#16161a", noGlow: true },
};
// "" = the theme's own accent
const ACCENTS = {
  "": { name: "Theme", c: null },
  green: { name: "Green", c: "#34e0a1", ink: "#06281d" },
  blue: { name: "Blue", c: "#4fc3ff", ink: "#04203a" },
  purple: { name: "Purple", c: "#a78bfa", ink: "#1e1240" },
  orange: { name: "Orange", c: "#ff9f6b", ink: "#3a1606" },
  pink: { name: "Pink", c: "#ff7eb6", ink: "#3a0b22" },
  white: { name: "White", c: "#e8ecf3", ink: "#15181e" },
};
const GLOW_LEVELS = { off: 0, soft: 0.3, normal: 0.5, strong: 0.75 };

// ---------- Settings (gear icon in the live dashboard) ----------
const DEFAULTS = {
  serverHost: CONFIG.serverHost,
  serverScheme: "",                // "" = the usual one for the server type, or "http" / "https"
  serverPort: "",                  // "" = the usual one for the server type
  failover: CONFIG.failover,       // Failover address on: a second address for this server
  failoverHost: CONFIG.failoverHost, // the failover server address (uses the main address's http / https and port)
  monitoring: CONFIG.monitoring,
  baseUrl: CONFIG.baseUrl,
  apiVersion: CONFIG.apiVersion,
  username: CONFIG.username,
  platform: CONFIG.platform,
  zimaUrl: CONFIG.zimaUrl,
  proxmoxUrl: CONFIG.proxmoxUrl,
  proxmoxNode: CONFIG.proxmoxNode,
  truenasUrl: CONFIG.truenasUrl,
  unraidUrl: CONFIG.unraidUrl,
  synologyUrl: CONFIG.synologyUrl,
  omvUrl: CONFIG.omvUrl,
  helperUrl: CONFIG.helperUrl,
  showPower: true,                 // Reboot / Shut down under the server name
  diskMounts: CONFIG.diskMounts,
  maxDisks: CONFIG.maxDisks,       // used when no drives are picked (auto-detect)
  networkInterface: CONFIG.networkInterface,
  monitoringOpen: false,           // Monitoring panel open when the dashboard starts
  monitoringFixed: false,          // Monitoring panel always open (no button to fold it away)
  tempLimits: TEMP_DEFAULTS,
  liveSeconds: 3,                  // dashboard update interval
  refreshMinutes: CONFIG.refreshMinutes,
  linkUrl: CONFIG.linkUrl,
  widgetStatusDots: CONFIG.widgetStatusDots,
  widgetTitle: "",                 // empty = same as the dashboard name
  widgetRows: 6,                   // rows of 4 buttons on the large widget
  useLogos: true,
  columns: 2,                      // dashboard button columns
  statusSeconds: 30,               // how often the up/down dots are checked in the dashboard
  pingTimeout: 3,                  // seconds without an answer before a service counts as down
  theme: "aurora",
  accent: "",                      // "" = the theme's accent
  glow: "normal",                  // background glow: off / soft / normal / strong
  movingBg: true,                  // drifting background glow in the dashboard
  cardStyle: "normal",             // card glass: subtle / normal / strong
  corners: "round",                // round / sharp
  font: "system",                  // system / rounded / serif
  buttonSize: "normal",            // normal / compact
  style: "plate",                  // plate (Graphite, the 4.0 look) / classic (the plain -board look) / glass (Liquid Glass)
  v4look: false,                   // 4.0 switched an older install to Graphite once (Settings > Appearance switches back)
  language: "auto",                // "auto" (the iPhone's language when -board has it) or one of LANG_CODES
  portainerUrl: "",                // Portainer for this server (Control tab: containers and stacks); its token is in the Keychain
  portainerEnv: "",                // Portainer environment id; "" = found automatically
  splash: false,                   // short animated startup screen when the dashboard opens
  tipsSeen: false,                 // the one-time tips on the dashboard were closed
  textSize: "auto",                // dashboard text: "auto" (follows the iPhone's text size), "100", "115", "130" (%)
  // Settings > Alerts (shared by all servers)
  alerts: false,                   // notifications on
  alertWatch: [],                  // the servers watched (ids)
  alertDown: true,                 // a server goes offline / comes back
  alertDisk: true,                 // storage fuller than alertDiskPct
  alertDiskPct: 90,
  alertTemp: false,                // CPU temperature in the red (the server's own temperature colours)
  alertSvc: false,                 // a service button stops answering
};

function clampNum(v, lo, hi, def) {
  const n = Number(v);
  return v !== "" && v != null && isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : def;
}

function cleanSettings(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const out = {};
  const str = (k, max) => (out[k] = typeof r[k] === "string" ? r[k].trim().slice(0, max || 300) : DEFAULTS[k]);
  const bool = (k) => (out[k] = typeof r[k] === "boolean" ? r[k] : DEFAULTS[k]);
  const num = (k, lo, hi) => (out[k] = clampNum(r[k], lo, hi, DEFAULTS[k]));
  str("baseUrl");
  if (!/^https?:\/\/[^\/:]+/i.test(out.baseUrl)) out.baseUrl = "";
  out.baseUrl = out.baseUrl.replace(/\/+$/, "");
  // the server's IP or name only (a pasted address is trimmed to its host); settings from before it
  // existed take it from their Glances address
  // the server address: IP or name, plus http / https and a port when they aren't the usual ones
  str("serverHost", 200);
  out.serverScheme = ["http", "https"].includes(r.serverScheme) ? r.serverScheme : "";
  out.serverPort = /^\d{1,5}$/.test(String(r.serverPort || "")) ? String(r.serverPort) : "";
  const typed = out.serverHost.match(/^(https?):\/\//i);
  if (typed && !out.serverScheme) out.serverScheme = typed[1].toLowerCase();
  out.serverHost = out.serverHost.replace(/^[a-z]+:\/\//i, "").replace(/[\/?#].*$/, "");
  const hp = out.serverHost.match(/^([^\[\]:]+):(\d+)$/);
  if (hp) {
    out.serverHost = hp[1];
    if (!out.serverPort) out.serverPort = hp[2];
  }
  if (!out.serverHost && out.baseUrl) out.serverHost = hostOf(out.baseUrl);
  // the failover address is only an IP or name: it uses the main address's http / https and port
  bool("failover");
  str("failoverHost", 200);
  out.failoverHost = out.failoverHost.replace(/^[a-z]+:\/\//i, "").replace(/[\/?#].*$/, "").replace(/^([^\[\]:]+):\d+$/, "$1");
  bool("monitoring");
  num("apiVersion", 3, 4);
  str("username", 100);
  // "none" = not picked yet. Settings saved by the older ZimaOS-only -board
  // (they have showPower but no platform) stay on ZimaOS, so their Reboot menu keeps working.
  out.platform = PLATFORMS[r.platform]
    ? r.platform
    : r.platform === "none" || r.platform === "auto" ? "none" : typeof r.showPower === "boolean" ? "zimaos" : PLATFORMS[DEFAULTS.platform] ? DEFAULTS.platform : "none";
  for (const k of PLATFORM_KEYS.map((x) => PLATFORMS[x].url)) {
    str(k);
    if (out[k] && !/^https?:\/\//i.test(out[k])) out[k] = "";
    out[k] = out[k].replace(/\/+$/, "");
  }
  // An older separate address for the server system on the same host becomes part of the server address
  // (http / https and port), so there's only one address to keep up to date
  const PLo = PLATFORMS[out.platform];
  if (PLo && out[PLo.url] && out.serverHost && hostOf(out[PLo.url]).toLowerCase() === out.serverHost.toLowerCase()) {
    const m = out[PLo.url].match(/^(https?):\/\/[^\/:]+(?::(\d+))?/i);
    if (m && !out.serverScheme && !out.serverPort) {
      const sc = m[1].toLowerCase();
      out.serverScheme = sc === PLo.scheme ? "" : sc;
      out.serverPort = m[2] && Number(m[2]) !== (PLo.ports[sc] || 0) ? m[2] : "";
    }
    out[PLo.url] = "";
  }
  str("proxmoxNode", 64);
  out.proxmoxNode = out.proxmoxNode.replace(/[^A-Za-z0-9._-]/g, "");
  bool("showPower");
  out.diskMounts = Array.isArray(r.diskMounts)
    ? r.diskMounts.filter((x) => typeof x === "string" && x).slice(0, 12)
    : DEFAULTS.diskMounts;
  num("maxDisks", 1, 12);
  str("networkInterface", 60);
  bool("monitoringOpen");
  bool("monitoringFixed");
  const t = r.tempLimits && typeof r.tempLimits === "object" ? r.tempLimits : {};
  out.tempLimits = {};
  for (const k of ["cpu", "nvme", "hdd"]) {
    const d = TEMP_DEFAULTS[k];
    const x = t[k] || {};
    const warm = clampNum(x.warm, 20, 120, d.warm);
    out.tempLimits[k] = { warm, hot: Math.max(clampNum(x.hot, 21, 130, d.hot), warm + 1) };
  }
  num("liveSeconds", 1, 30);
  num("refreshMinutes", 1, 120);
  str("linkUrl");
  if (out.linkUrl && !/^https?:\/\/\S+$/i.test(out.linkUrl)) out.linkUrl = "";
  bool("widgetStatusDots");
  str("widgetTitle", 20);
  num("widgetRows", 1, 6);
  bool("useLogos");
  num("columns", 2, 3);
  num("statusSeconds", 10, 600);
  num("pingTimeout", 1, 15);
  const pick = (k, allowed) => (out[k] = allowed.includes(r[k]) ? r[k] : DEFAULTS[k]);
  pick("theme", Object.keys(THEMES));
  pick("accent", Object.keys(ACCENTS));
  pick("glow", Object.keys(GLOW_LEVELS));
  bool("movingBg");
  pick("cardStyle", ["subtle", "normal", "strong"]);
  pick("corners", ["round", "sharp"]);
  pick("font", ["system", "rounded", "serif"]);
  pick("buttonSize", ["normal", "compact"]);
  pick("style", ["plate", "classic", "glass"]);
  bool("v4look");
  pick("language", ["auto"].concat(LANG_CODES));
  str("portainerUrl", 200);
  if (out.portainerUrl && !/^https?:\/\/[^\/\s]+/i.test(out.portainerUrl)) out.portainerUrl = "";
  out.portainerUrl = out.portainerUrl.replace(/\/+$/, "");
  out.portainerEnv = /^\d{1,6}$/.test(String(r.portainerEnv || "")) ? String(r.portainerEnv) : "";
  bool("splash");
  bool("tipsSeen");
  pick("textSize", ["auto", "100", "115", "130"]);
  bool("alerts");
  out.alertWatch = Array.isArray(r.alertWatch) ? [...new Set(r.alertWatch.filter((x) => typeof x === "string" && x))].slice(0, 50) : [];
  bool("alertDown");
  bool("alertDisk");
  num("alertDiskPct", 50, 99);
  bool("alertTemp");
  bool("alertSvc");
  return out;
}

function loadSettings() {
  return cleanSettings(loadData().settings);
}

function lookSettings(s) {
  const o = {};
  for (const k of ["theme", "accent", "glow", "movingBg", "cardStyle", "corners", "font", "buttonSize", "style", "textSize"]) o[k] = s[k];
  return o;
}

function hostOf(url) {
  const m = String(url).match(/^https?:\/\/([^:\/]+)/i);
  return m ? m[1] : "localhost";
}

// The server's IP or name ("" = not set up yet)
function serverHostOf(s) {
  return s.serverHost || (s.baseUrl ? hostOf(s.baseUrl) : "");
}

// Where Glances answers: the address in Settings, or the server on Glances' usual port 61208
function glancesUrl(s) {
  const h = serverHostOf(s);
  return s.baseUrl || (h ? `http://${h}:61208` : "");
}

// ---------- Failover (main server address + failover server address) ----------
// Failover is in use only when it's switched on and a failover address (other than the main one) is entered
function failoverReady(s) {
  return !!(s.failover && s.failoverHost && s.failoverHost.toLowerCase() !== serverHostOf(s).toLowerCase());
}

// An address with its host swapped (only when it is on the host `from`)
function swapHost(url, from, to) {
  if (!url || !from || !to) return url;
  const m = String(url).match(/^(https?:\/\/)([^\/:]+)(.*)$/i);
  return m && m[2].toLowerCase() === from.toLowerCase() ? m[1] + to + m[3] : url;
}

// The same settings, reached over the failover address: the server address, and the Glances and
// Reboot / Shut down addresses that point at the main address, use the failover address instead
function viaFailover(s) {
  if (!failoverReady(s)) return s;
  const main = serverHostOf(s);
  const to = s.failoverHost;
  const o = { ...s, serverHost: to, baseUrl: swapHost(s.baseUrl, main, to) };
  for (const k of PLATFORM_KEYS.map((x) => PLATFORMS[x].url)) o[k] = swapHost(s[k], main, to);
  return o;
}

// Which address each server is reached over right now (true = the failover address). Worked out again
// by every LIVE / OFFLINE check, in the dashboard and in the widget.
const ROUTE = {};
function onFailover(s = SAVED, id = CUR) {
  return failoverReady(s) && ROUTE[id] === true;
}

CUR = initialServer();
// SAVED: the settings as saved (main server address). SET: as used right now (over the failover address
// while only that one answers). Everything that talks to the server uses SET; Settings shows and saves SAVED.
let SAVED = loadSettings();
let SET = onFailover(SAVED) ? viaFailover(SAVED) : SAVED;

// Services shown as buttons in the live dashboard.
// Ports are defaults; edit any that differ on your server.
// Optional fields: path ("/admin"), https (true)
// logo: image URL for the button (emoji "icon" is the fallback). Logos come from
// the free dashboard-icons set: https://github.com/homarr-labs/dashboard-icons
let HOST = serverHostOf(SAVED) || "localhost"; // built-in buttons use the (main) server address
const LOGO_CDN = "https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/png/";
// Built-in buttons. Empty on purpose: add your own with the + button in the dashboard.
// You can also list them here, e.g. { name: "Jellyfin", port: 8096, icon: "\u{1F3AC}", logo: LOGO_CDN + "jellyfin.png" }
// (optional: path: "/admin", https: true). They use the server address from Settings.
const BUILTIN = [];
function buildServices() {
  return BUILTIN.map((s) => ({
    ...s,
    id: "b:" + s.name,
    url: `${s.https ? "https" : "http"}://${HOST}:${s.port}${s.path || ""}`,
  }));
}
let SERVICES = buildServices();

// After Settings are saved (or imported): use the new values right away
function applySettings() {
  SAVED = loadSettings();
  langReset();
  SET = onFailover(SAVED) ? viaFailover(SAVED) : SAVED;
  HOST = serverHostOf(SAVED) || "localhost";
  SERVICES = buildServices();
}


// ---------- Saved button changes (made in the live dashboard, stored on the phone) ----------
// custom: buttons you added; edits: changes to built-in buttons; hidden: deleted built-in buttons
function dataPath() {
  const fm = FileManager.local();
  return fm.joinPath(fm.documentsDirectory(), "board-data.json");
}

// The data file is read from storage once per run and kept in memory (saveData updates the copy).
// loadData still returns a fresh object every time, so callers can change it freely.
// A file that can't be read is never treated as a fresh install, and never saved over:
//  - damaged (e.g. the phone switched off mid-save): the last good copy (board-data.json.bak) is used,
//    and the damaged file is kept as board-data.damaged-<time>.json;
//  - missing, with a complete copy left from a save that was cut short: that copy is used;
//  - a storage error while reading: nothing is saved this run, so the file stays as it is.

function validData(raw) {
  if (!raw || !String(raw).trim()) return false;
  try {
    const v = JSON.parse(raw);
    return typeof v === "object" && v !== null;
  } catch (e) {
    return false;
  }
}

function readValidFile(fm, p) {
  if (!fm.fileExists(p)) return null;
  const raw = fm.readString(p);
  return validData(raw) ? raw : null;
}

function readDataFile() {
  if (dataRaw !== null) return dataRaw;
  const fm = FileManager.local();
  const p = dataPath();
  let raw = "";
  let restore = null;
  try {
    if (!fm.fileExists(p)) {
      restore = readValidFile(fm, p + ".tmp") || readValidFile(fm, p + ".bak");
      if (restore) LOAD_NOTE = "Your settings were restored from the backup copy.";
    } else {
      const main = readValidFile(fm, p);
      if (main) raw = main;
      else {
        let bak = null;
        try { bak = readValidFile(fm, p + ".bak"); } catch (e) {}
        const keep = fm.joinPath(fm.documentsDirectory(), "board-data.damaged-" + Date.now() + ".json");
        try {
          fm.move(p, keep);
        } catch (e) {
          // it can't be moved aside: leave it alone and save nothing over it
          DATA_READONLY = true;
          raw = bak || "";
          LOAD_NOTE = "The settings file is damaged and couldn't be moved aside, so changes won't be saved this time.";
        }
        if (!DATA_READONLY) {
          if (bak) {
            restore = bak;
            LOAD_NOTE = "The settings file was damaged, so the last good copy was restored. The damaged file was kept as " + fm.fileName(keep, true) + ".";
          } else {
            LOAD_NOTE = "The settings file was damaged and there was no backup copy. It was kept as " + fm.fileName(keep, true) + ", and -board starts empty.";
          }
        }
      }
    }
  } catch (e) {
    DATA_READONLY = true;
    LOAD_NOTE = "Your settings couldn't be read (" + (e && e.message ? e.message : "storage error") + "). Changes won't be saved this run, so nothing is lost.";
  }
  if (restore) {
    raw = restore;
    try { safeWrite(fm, p, restore); } catch (e) { DATA_READONLY = true; }
  }
  try { if (fm.fileExists(p + ".tmp")) fm.remove(p + ".tmp"); } catch (e) {}
  dataRaw = raw;
  return raw;
}

// Saves without ever overwriting the file in place: the new text goes to .tmp (and is read back to check it's
// complete), the current file is copied to .bak, then .tmp replaces the file. If the script dies at any point,
// either the file, the .tmp or the .bak copy is complete.
function safeWrite(fm, p, raw) {
  const tmp = p + ".tmp";
  const bak = p + ".bak";
  if (fm.fileExists(tmp)) fm.remove(tmp);
  fm.writeString(tmp, raw);
  if (fm.readString(tmp) !== raw) throw new Error("The settings couldn't be written completely");
  if (fm.fileExists(p)) {
    if (fm.fileExists(bak)) fm.remove(bak);
    fm.copy(p, bak);
    fm.remove(p);
  }
  fm.move(tmp, p);
}

// ---------- Servers ----------
// The data file holds every server:
//   { v: 2, current (the server shown last), settings (shared by all servers),
//     servers: [ { id, title, settings (this server's own), custom, edits, hidden, order, widgetOrder, widgetHidden, groups } ] }
// loadData() / saveData() work on one server at a time (CUR) in the same shape as before:
// the shared and the server's own settings come merged in .settings.
// A file from before there were several servers becomes server 1 ("s1").

// Text that was read with the wrong encoding ("\u00C2\u00B7" for a middle dot, "\u00F0\u009F\u0093\u00A6" for an emoji),
// e.g. button icons saved by a copy of the script that was opened as Latin-1: put back as it was meant.
const CP1252 = { 0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x02C6: 0x88, 0x2030: 0x89, 0x0160: 0x8A,
  0x2039: 0x8B, 0x0152: 0x8C, 0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92, 0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x02DC: 0x98,
  0x2122: 0x99, 0x0161: 0x9A, 0x203A: 0x9B, 0x0153: 0x9C, 0x017E: 0x9E, 0x0178: 0x9F };
function unGarble(t) {
  if (typeof t !== "string" || !/[\u00C2-\u00F4]/.test(t)) return t;
  let hex = "";
  for (const ch of t) {
    let c = ch.codePointAt(0);
    if (c > 0xff) c = CP1252[c];
    if (c == null) return t;
    hex += "%" + (c < 16 ? "0" : "") + c.toString(16);
  }
  try {
    const u = decodeURIComponent(hex);
    return u !== t && /[^\u0000-\u007F]/.test(u) ? u : t;
  } catch (e) {
    return t;
  }
}
function unGarbleAll(x) {
  if (typeof x === "string") return unGarble(x);
  if (Array.isArray(x)) return x.map(unGarbleAll);
  if (isObj(x)) {
    const o = {};
    for (const k of Object.keys(x)) o[k] = unGarbleAll(x[k]);
    return o;
  }
  return x;
}

function readStore() {
  let d = {};
  try {
    const raw = readDataFile();
    d = raw ? unGarbleAll(JSON.parse(raw)) : {};
  } catch (e) {
    d = {};
  }
  if (Array.isArray(d)) d = { custom: d };
  if (!Array.isArray(d.servers)) {
    const st = isObj(d.settings) ? d.settings : {};
    const own = {};
    const shared = {};
    for (const k of Object.keys(st)) (SERVER_SETTING_KEYS.includes(k) ? own : shared)[k] = st[k];
    const s1 = { id: "s1", title: typeof d.title === "string" ? d.title : "", settings: own };
    for (const k of SERVER_PARTS) if (d[k] !== undefined) s1[k] = d[k];
    d = { v: 2, current: "s1", settings: shared, servers: [s1] };
  }
  d.settings = isObj(d.settings) ? d.settings : {};
  d.servers = d.servers.filter((x) => isObj(x) && typeof x.id === "string");
  if (!d.servers.length) d.servers = [{ id: "s1", title: "", settings: {} }];
  for (const x of d.servers) x.settings = isObj(x.settings) ? x.settings : {};
  if (!d.servers.some((x) => x.id === d.current)) d.current = d.servers[0].id;
  return d;
}

function writeStore(st) {
  const raw = JSON.stringify(st);
  if (!DATA_READONLY) safeWrite(FileManager.local(), dataPath(), raw);
  dataRaw = raw;
}

function curServer(st) {
  return st.servers.find((x) => x.id === CUR) || st.servers.find((x) => x.id === st.current) || st.servers[0];
}

// [{ id, title }] in order, with the name each one shows
function listServers() {
  return readStore().servers.map((x, i) => ({ id: x.id, title: x.title || (i === 0 ? CONFIG.title : "SERVER " + (i + 1)) }));
}

// Which server this run starts on. The widget: its Parameter (Edit Widget) as the server's name or number
// (1, 2, ...), else the first server. The dashboard: ?server= from the widget, else the one shown last.
function initialServer() {
  const st = readStore();
  const inWidget = typeof config !== "undefined" && config.runsInWidget;
  const hit = serverFromText(inWidget ? widgetParamParts().srv : (args.queryParameters || {}).server, st);
  if (hit) return hit;
  return inWidget ? st.servers[0].id : st.current;
}

// Show another server (remembered for the next time the dashboard opens)
function setCurrentServer(id) {
  const st = readStore();
  if (!st.servers.some((x) => x.id === id)) return false;
  CUR = id;
  st.current = id;
  writeStore(st);
  applySettings();
  return true;
}

// own: the new server's settings (address, type ...)
function addServer(name, own) {
  const st = readStore();
  const id = "s" + Date.now().toString(36);
  const n = st.servers.length + 1;
  st.servers.push({ id, title: String(name || "").trim().slice(0, 20) || "SERVER " + n, settings: { platform: "none", ...(isObj(own) ? own : {}) } });
  writeStore(st);
  setCurrentServer(id);
  return id;
}

// Removes a server, its buttons and layout, and the logins saved for it
function removeServer(id) {
  const st = readStore();
  if (st.servers.length < 2) return false;
  const i = st.servers.findIndex((x) => x.id === id);
  if (i < 0) return false;
  forgetServerKeys(id);
  st.servers.splice(i, 1);
  const next = st.servers[Math.min(i, st.servers.length - 1)].id;
  st.current = next;
  writeStore(st);
  CUR = next;
  applySettings();
  return true;
}

function loadData(id = CUR) {
  const st = readStore();
  const sv = st.servers.find((x) => x.id === id) || curServer(st);
  const d = { title: typeof sv.title === "string" ? sv.title : "", settings: { ...st.settings, ...sv.settings } };
  for (const k of SERVER_PARTS) d[k] = sv[k];
  d.custom = (Array.isArray(d.custom) ? d.custom : []).map((c, i) => (c.id ? c : { ...c, id: "c:legacy" + i }));
  d.edits = isObj(d.edits) ? d.edits : {};
  d.hidden = Array.isArray(d.hidden) ? d.hidden : [];
  d.order = Array.isArray(d.order) ? d.order : [];
  d.widgetOrder = Array.isArray(d.widgetOrder) ? d.widgetOrder : [];
  d.widgetHidden = Array.isArray(d.widgetHidden) ? d.widgetHidden : [];
  // stacks: { id: "g:...", name, logo, expand (show members on the widget), members: [button ids] }
  d.groups = (Array.isArray(d.groups) ? d.groups : [])
    .filter((g) => g && typeof g.id === "string")
    .map((g) => ({
      id: g.id,
      name: String(g.name || "Stack").slice(0, 24),
      logo: String(g.logo || ""),
      expand: !!g.expand,
      members: Array.isArray(g.members) ? g.members.filter((x) => typeof x === "string") : [],
    }));
  return d;
}

// Dashboard / widget name of the current server (renamed by holding the header in the live dashboard)
function getTitle() {
  const st = readStore();
  const sv = curServer(st);
  return sv.title || (st.servers.indexOf(sv) === 0 ? CONFIG.title : "SERVER " + (st.servers.indexOf(sv) + 1));
}

// Saves the current server's part (and the shared settings) back into the file
function saveData(d) {
  const st = readStore();
  const sv = curServer(st);
  if (typeof d.title === "string") sv.title = d.title;
  for (const k of SERVER_PARTS) if (d[k] !== undefined) sv[k] = d[k];
  if (isObj(d.settings)) {
    const own = {};
    const shared = { ...st.settings };
    for (const k of Object.keys(d.settings)) {
      if (SERVER_SETTING_KEYS.includes(k)) own[k] = d.settings[k];
      else shared[k] = d.settings[k];
    }
    sv.settings = own;
    st.settings = shared;
  }
  writeStore(st);
}

function splitUrl(url) {
  const m = String(url).match(/^(https?):\/\/([^\/:]+)(?::(\d+))?(.*)$/i);
  return m
    ? { scheme: m[1].toLowerCase(), host: m[2], port: m[3] || "", path: m[4] || "" }
    : { scheme: "http", host: String(url), port: "", path: "" };
}

function sortByOrder(list, order) {
  if (!order.length) return list;
  const idx = (s) => {
    const i = order.indexOf(s.id);
    return i < 0 ? 1e9 : i;
  };
  return list
    .map((s, i) => ({ s, i }))
    .sort((a, b) => idx(a.s) - idx(b.s) || a.i - b.i)
    .map((x) => x.s);
}

// All buttons: built-in (minus deleted, with edits applied), then custom.
// forDashboard = true applies your dashboard drag-and-drop order.
// via: which address to use (true = failover, false = main, undefined = the one the server is reached over now).
// A button whose address was left empty (auto) follows the server's address. With Failover on, a button on the
// server's main address opens the same port on the failover address while the server is reached over it.
function getServices(forDashboard, via, id = CUR) {
  const d = loadData(id);
  const st = cleanSettings(d.settings);
  const host = serverHostOf(st) || "localhost";
  const fo = failoverReady(st);
  const useFo = fo && (via === undefined ? ROUTE[id] === true : !!via);
  const base = SERVICES.filter((s) => !d.hidden.includes(s.id)).map((s) =>
    d.edits[s.id] ? { ...s, ...d.edits[s.id] } : s
  );
  const list = base.concat(d.custom).map((s) => {
    const main = s.auto ? swapHost(s.url, splitUrl(s.url).host, host) : s.url;
    const url2 = typeof s.url2 === "string" ? s.url2 : "";
    const foUrl = !fo ? null : url2 || (hostOf(main).toLowerCase() === host.toLowerCase() ? swapHost(main, host, st.failoverHost) : null);
    const url = useFo && foUrl ? foUrl : main;
    const u = splitUrl(url);
    const m = splitUrl(main);
    const u2 = url2 ? splitUrl(url2) : null;
    return {
      ...s,
      url,
      mainUrl: main,
      failoverUrl: foUrl,
      // what the edit form shows: an empty box for an address that follows the server's
      addr1: s.auto ? "" : m.host + m.path,
      scheme1: m.scheme,
      addr2: u2 ? u2.host + u2.path : "",
      scheme: u.scheme,
      addr: u.host + u.path,
      label: s.port ? ":" + s.port : u.host,
      onWidget: !d.widgetHidden.includes(s.id),
    };
  });
  return forDashboard ? sortByOrder(list, d.order) : list;
}

// ---------- Stacks (groups of connected services) ----------
const STACK_ICON = "\uD83D\uDDC2\uFE0F";

// Top level = buttons not in a stack, plus stacks (each stack carries its member buttons).
// dash: dashboard order. widget / hidden: large widget order and the entries hidden from it.
function getLayout() {
  const d = loadData();
  const all = getServices(false);
  const byId = {};
  for (const s of all) byId[s.id] = s;
  const inStack = new Set();
  const groups = d.groups.map((g) => {
    const members = g.members.map((id) => byId[id]).filter((s) => s && !inStack.has(s.id));
    for (const s of members) {
      inStack.add(s.id);
      s.group = g.id;
    }
    return {
      id: g.id,
      kind: "group",
      name: g.name,
      logo: g.logo,
      icon: STACK_ICON,
      expand: g.expand,
      members,
      onWidget: !d.widgetHidden.includes(g.id),
    };
  });
  const top = all.filter((s) => !inStack.has(s.id)).concat(groups);
  return {
    all,
    groups,
    dash: sortByOrder(top, d.order),
    widget: sortByOrder(top.filter((x) => x.onWidget), d.widgetOrder),
    hidden: top.filter((x) => !x.onWidget),
  };
}

// What the large widget actually draws: stacks become one pill, or their members if "show members" is on
function widgetCells(layout) {
  const cells = [];
  for (const x of layout.widget) {
    if (x.kind !== "group") cells.push(x);
    else if (x.expand) cells.push(...x.members);
    else if (x.members.length) cells.push(x);
  }
  return cells.slice(0, SET.widgetRows * 4);
}

// Create / edit / ungroup stacks and move buttons in or out of them
function stackAction(a) {
  const L = getLayout();
  const data = loadData();
  // freeze the current order so a new stack lands where its first button was
  data.order = L.dash.map((x) => x.id);
  data.widgetOrder = L.widget.map((x) => x.id);
  const strip = (id) => data.groups.forEach((g) => (g.members = g.members.filter((x) => x !== id)));
  const holder = (id) => data.groups.find((g) => g.members.includes(id));
  const insertAt = (list, anchor, ids, after) => {
    const out = list.filter((x) => !ids.includes(x));
    let i = anchor ? out.indexOf(anchor) : -1;
    if (i < 0) return out.concat(ids);
    if (after) i++;
    out.splice(i, 0, ...ids);
    return out;
  };
  const replaceIn = (list, oldId, ids) => insertAt(list, oldId, ids, false).filter((x) => x !== oldId);

  if (a.act === "save") {
    const name = String(a.name || "").trim().slice(0, 24) || "Stack";
    const logo = String(a.logo || "").trim();
    let g = data.groups.find((x) => x.id === a.gid);
    if (g) {
      g.name = name;
      g.logo = logo;
      g.expand = !!a.expand;
    } else {
      g = { id: "g:" + Date.now(), name, logo, expand: !!a.expand, members: [] };
      if (a.member) {
        const old = holder(a.member);
        strip(a.member);
        if (old) {
          data.order = insertAt(data.order, old.id, [g.id], true);
          data.widgetOrder = insertAt(data.widgetOrder, old.id, [g.id], true);
        } else {
          data.order = replaceIn(data.order, a.member, [g.id]);
          data.widgetOrder = replaceIn(data.widgetOrder, a.member, [g.id]);
        }
        g.members.push(a.member);
      } else {
        data.order.push(g.id);
        data.widgetOrder.push(g.id);
      }
      data.groups.push(g);
    }
    clearLogoFail(logo);
  } else if (a.act === "move") {
    const old = holder(a.id);
    strip(a.id);
    const to = a.to ? data.groups.find((x) => x.id === a.to) : null;
    if (to) {
      to.members.push(a.id);
      data.order = data.order.filter((x) => x !== a.id);
      data.widgetOrder = data.widgetOrder.filter((x) => x !== a.id);
    } else {
      // out of the stack: placed right after it
      data.order = insertAt(data.order, old ? old.id : null, [a.id], true);
      data.widgetOrder = insertAt(data.widgetOrder, old ? old.id : null, [a.id], true);
    }
  } else if (a.act === "del") {
    // ungroup: the buttons go back where the stack was
    const g = data.groups.find((x) => x.id === a.gid);
    if (g) {
      data.order = replaceIn(data.order, g.id, g.members);
      data.widgetOrder = replaceIn(data.widgetOrder, g.id, g.members);
      if (data.widgetHidden.includes(g.id)) {
        data.widgetHidden = data.widgetHidden.filter((x) => x !== g.id).concat(g.members);
      }
      data.groups = data.groups.filter((x) => x.id !== g.id);
    }
  }
  saveData(data);
}

function getPayload() {
  const L = getLayout();
  // cached logos as base64, sent once per button / stack id (only ones already downloaded)
  const logos = {};
  for (const s of SET.useLogos ? L.all.concat(L.groups) : []) {
    const b = logoBase64(s.logo);
    if (b) logos[s.id] = b;
  }
  return {
    dash: L.dash,
    widget: L.widget,
    hidden: L.hidden,
    limits: SET.tempLimits,
    logos,
    cdn: LOGO_CDN,
    hasLogin: PLATFORMS[SET.platform] ? hasLogin() : false,
    title: getTitle(),
    host: serverHostOf(SAVED),
    // Failover: on (and set up), the failover server address, and whether it's in use right now
    failover: { on: failoverReady(SAVED), host: SAVED.failoverHost, active: onFailover() },
    servers: listServers(),
    cur: CUR,
    platforms: PLATFORMS,
    // 4.0: the plate's facts when they're known already, and the dashboard's last figures (shown dimmed until fresh ones)
    plate: plateCached(),
    snap: dashSnap(),
    ui: {
      cols: SET.columns,
      // the Reboot / Shut down menu needs a known server type
      power: SET.showPower && !!PLATFORMS[SET.platform],
      platform: SET.platform,
      // hold menu Start / Stop / Logs and + > Pick from (ZimaOS apps, or containers on the other types)
      ctr: ctrSupported(),
      liveSeconds: SET.liveSeconds,
      login: PLATFORMS[SET.platform] ? PLATFORMS[SET.platform].login : null,  // name in the login popup; null = no login
      userPh: PLATFORMS[SET.platform] ? PLATFORMS[SET.platform].userPh || "" : "",
      widgetMax: SET.widgetRows * 4,
      monitoring: SET.monitoring,
      monOpen: SET.monitoringOpen,
      monFixed: SET.monitoringFixed,
      look: lookSettings(SET),
      textSize: SET.textSize,
      splash: SET.splash,
      // the one-time tips (hold, swipe, pull to refresh) until they're closed
      tips: !SET.tipsSeen && !!serverHostOf(SAVED),
      themes: THEMES,
      accents: ACCENTS,
      glows: GLOW_LEVELS,
    },
  };
}

// ---------- Reboot / shut down ----------
// Every server type has a driver: run(action, user, pass, base, s). action "restart" / "off" sends the command;
// action null only checks the login (for Test connection). It returns { ok, msg } or { ok: false, auth, net, msg }.
// ZimaOS:   log in (POST /v1/users/login), then PUT /v1/sys/state/restart or /off
// Proxmox:  log in (POST /api2/json/access/ticket), then POST /api2/json/nodes/<node>/status command=reboot|shutdown
// TrueNAS:  JSON-RPC over WebSocket (/api/current: auth.login, then system.reboot / system.shutdown);
//           older versions without it: the REST API (/api/v2.0/system/reboot or /shutdown)
// Unraid:   log in (POST /login), read the page's csrf_token, then POST /webGui/include/Boot.php cmd=reboot|shutdown
//           (what Unraid's own Reboot button does)
// Synology: DSM Web API: SYNO.API.Auth login, then SYNO.Core.System reboot / shutdown
// OpenMediaVault: rpc.php: Session.login, then System.reboot / System.shutdown
// Linux:    the small "board-power" helper (set up from Settings), POST /reboot or /shutdown with its secret key
const LOGIN_KEYS = {
  zimaos: { user: "board-zima-user", pass: "board-zima-pass" },
  proxmox: { user: "board-pve-user", pass: "board-pve-pass" },
  truenas: { user: "board-truenas-user", pass: "board-truenas-pass" },
  unraid: { user: "board-unraid-user", pass: "board-unraid-pass" },
  synology: { user: "board-syno-user", pass: "board-syno-pass" },
  omv: { user: "board-omv-user", pass: "board-omv-pass" },
};
const HELPER_KEY_NAME = "board-helper-key";
const GLANCES_PASS_NAME = "board-glances-pass";

// Every server keeps its own logins. Server 1 ("s1") uses the names from before there were several servers.
function kname(base, id = CUR) {
  return !id || id === "s1" ? base : `${base}@${id}`;
}
function loginKeys(platform, id = CUR) {
  const k = LOGIN_KEYS[platform];
  return k ? { user: kname(k.user, id), pass: kname(k.pass, id) } : null;
}
const helperKey = (id = CUR) => kname(HELPER_KEY_NAME, id);
const gpassKey = (id = CUR) => kname(GLANCES_PASS_NAME, id);

// Everything saved in the Keychain for one server (when it's removed)
function forgetServerKeys(id) {
  dropSessions(id);
  const names = [helperKey(id), gpassKey(id)];
  for (const p of Object.keys(LOGIN_KEYS)) names.push(loginKeys(p, id).user, loginKeys(p, id).pass);
  for (const n of names) kcRemove(n);
}
const HELPER_PORT = 61209;

function kcHas(k) {
  try {
    return Keychain.contains(k);
  } catch (e) {
    return false;
  }
}

function kcRemove(k) {
  try {
    if (Keychain.contains(k)) Keychain.remove(k);
  } catch (e) {}
}

// Linux: "logged in" = the helper's secret key is saved
function hasLogin(platform = SET.platform) {
  if (platform === "linux") return kcHas(helperKey());
  const k = loginKeys(platform);
  return !!k && kcHas(k.user) && kcHas(k.pass);
}

// Drops what's kept in memory for a server's logins (ZimaOS token, Proxmox ticket, Synology / Unraid sessions) and its
// app list, so a forgotten or changed login isn't used any more
function dropSessions(id = CUR) {
  for (const c of [ZTOK, PVET, SYNOSID, UNRAIDS]) for (const k of Object.keys(c)) if (k.startsWith(id + "|")) delete c[k];
  CTRS = null;
}

function forgetLogin(platform = SET.platform) {
  dropSessions();
  if (platform === "linux") return kcRemove(helperKey());
  const k = loginKeys(platform);
  if (k) for (const x of Object.values(k)) kcRemove(x);
}

function savedLogin(platform) {
  const k = loginKeys(platform);
  return { user: Keychain.get(k.user), pass: Keychain.get(k.pass) };
}

// The address Reboot / Shut down uses for a server type: the one in Settings, or the usual one on the server address
function platformBase(P, s = SET) {
  const pl = PLATFORMS[P];
  // an older separate address on another host still wins
  if (s[pl.url]) return s[pl.url].replace(/\/+$/, "");
  return serverUrlOf(s, P);
}

// The server address as a full address: its http / https and port, or the usual ones for the server type
function serverUrlOf(s = SET, P = s.platform) {
  const pl = PLATFORMS[P];
  const scheme = s.serverScheme || (pl ? pl.scheme : "http");
  const port = s.serverPort || (pl && pl.ports[scheme]) || "";
  return `${scheme}://${serverHostOf(s) || "localhost"}${port ? ":" + port : ""}`;
}

const powerSent = (action) =>
  action === "off"
    ? "Shutdown sent. Switch the server on by hand to bring it back."
    : "Reboot sent. The server should be back in a minute or two.";

const formBody = (o) => Object.keys(o).map((k) => encodeURIComponent(k) + "=" + encodeURIComponent(o[k])).join("&");

// "name=value; ..." from the cookies a response set
function cookiesOf(req) {
  const list = (req.response && req.response.cookies) || [];
  return list.map((c) => `${c.name}=${c.value}`).join("; ");
}

// A request that accepts self-signed certificates (most NAS systems use one out of the box)
function nasRequest(url, method, timeout) {
  const req = new Request(url);
  req.allowInsecureRequest = true;
  req.timeoutInterval = timeout || 8;
  if (method) req.method = method;
  return req;
}

// After the command: a dropped connection is normal (the server is going down)
async function sendCommand(req, action, name) {
  try {
    await req.loadString();
  } catch (e) {
    return { ok: true, msg: powerSent(action) };
  }
  const code = req.response && req.response.statusCode;
  if (code === 401) return { ok: false, auth: true, msg: `${name} refused the login. Enter it again.` };
  if (code && code >= 300) return { ok: false, msg: `${name} didn't accept the command (HTTP ${code}).` };
  return { ok: true, msg: powerSent(action) };
}

// --- ZimaOS ---
async function zimaLogin(user, pass, base) {
  const login = new Request(base + "/v1/users/login");
  login.method = "POST";
  login.headers = { "Content-Type": "application/json" };
  login.body = JSON.stringify({ username: user, password: pass });
  login.timeoutInterval = 8;
  let r;
  try {
    r = await login.loadJSON();
  } catch (e) {
    return { net: true, error: "Can't reach ZimaOS at " + base };
  }
  const token = r && r.data && r.data.token && r.data.token.access_token;
  if (!token) return { auth: true, error: "Login failed: " + ((r && r.message) || "wrong username or password") };
  return { token };
}

async function zimaRun(action, user, pass, base) {
  const lg = await zimaLogin(user, pass, base);
  if (!lg.token) return { ok: false, auth: !!lg.auth, net: !!lg.net, msg: lg.error };
  if (!action) return { ok: true, msg: "saved login works" };
  const req = new Request(`${base}/v1/sys/state/${action === "off" ? "off" : "restart"}`);
  req.method = "PUT";
  req.headers = { Authorization: lg.token };
  req.timeoutInterval = 8;
  const r = await sendCommand(req, action, "ZimaOS");
  if (r.auth || /HTTP 403/.test(r.msg)) return { ok: false, auth: true, msg: "ZimaOS refused the login. Enter it again." };
  return r;
}

// --- Proxmox VE ---
// "root" -> "root@pam" (the Linux login realm Proxmox uses by default)
function pveUser(u) {
  u = String(u || "").trim();
  return u && !u.includes("@") ? u + "@pam" : u;
}

function pveRequest(url, auth) {
  const req = nasRequest(url);
  if (auth) req.headers = { Cookie: "PVEAuthCookie=" + auth.ticket, CSRFPreventionToken: auth.csrf };
  return req;
}

async function pveLogin(user, pass, base) {
  const req = pveRequest(base + "/api2/json/access/ticket");
  req.method = "POST";
  req.headers = { "Content-Type": "application/x-www-form-urlencoded" };
  req.body = formBody({ username: pveUser(user), password: pass });
  let r;
  try {
    r = await req.loadJSON();
  } catch (e) {
    return { net: true, error: "Can't reach Proxmox at " + base };
  }
  const d = r && r.data;
  if (d && d.NeedTFA) return { auth: true, error: "This account uses two-factor login. Use an account without it (e.g. a separate user with the Sys.PowerMgmt permission)." };
  if (!d || !d.ticket) return { auth: true, error: "Login failed: wrong username or password (e.g. root@pam)" };
  return { ticket: d.ticket, csrf: d.CSRFPreventionToken };
}

// The node to reboot: the one named in Settings, the only one, or the one at the Glances address
async function pveNode(base, auth, s = SET) {
  if (s.proxmoxNode) return { node: s.proxmoxNode };
  let nodes = [];
  try {
    const r = await pveRequest(base + "/api2/json/nodes", auth).loadJSON();
    nodes = ((r && r.data) || []).map((n) => n.node).filter(Boolean);
  } catch (e) {
    return { error: "Couldn't list the Proxmox nodes" };
  }
  if (nodes.length === 1) return { node: nodes[0] };
  if (!nodes.length) return { error: "Proxmox didn't list any nodes. Enter the node name in Settings." };
  const host = serverHostOf(s).toLowerCase();
  let hit = nodes.find((n) => n.toLowerCase() === host || host.startsWith(n.toLowerCase() + "."));
  if (!hit) {
    try {
      const r = await pveRequest(base + "/api2/json/cluster/status", auth).loadJSON();
      const m = ((r && r.data) || []).find((x) => x.type === "node" && x.ip === host);
      if (m) hit = m.name;
    } catch (e) {}
  }
  return hit ? { node: hit } : { error: `Several Proxmox nodes found (${nodes.join(", ")}). Enter the node name in Settings.` };
}

async function pveRun(action, user, pass, base, s) {
  const lg = await pveLogin(user, pass, base);
  if (!lg.ticket) return { ok: false, auth: !!lg.auth, net: !!lg.net, msg: lg.error };
  const nd = await pveNode(base, lg, s);
  if (!nd.node) return { ok: false, msg: nd.error };
  if (!action) return { ok: true, msg: `saved login works (node ${nd.node})` };
  const req = pveRequest(`${base}/api2/json/nodes/${encodeURIComponent(nd.node)}/status`, lg);
  req.method = "POST";
  req.headers = { ...req.headers, "Content-Type": "application/x-www-form-urlencoded" };
  req.body = "command=" + (action === "off" ? "shutdown" : "reboot");
  const r = await sendCommand(req, action, "Proxmox");
  if (/HTTP 403/.test(r.msg || "")) return { ok: false, msg: `This Proxmox user isn't allowed to power off node "${nd.node}" (needs Sys.PowerMgmt).` };
  return r;
}

// --- TrueNAS (SCALE / Community Edition, and CORE) ---
// TrueNAS 25.04 and newer: JSON-RPC 2.0 over a WebSocket (its REST API is deprecated and being removed).
// Scriptable has no WebSocket of its own, so a hidden web view makes the connection.
// calls: [[method, params, fallbackParams]], run one after another after logging in.
async function truenasWs(base, user, pass, calls) {
  const url = base.replace(/^http/i, "ws") + "/api/current";
  const wv = new WebView();
  await wv.loadHTML("<html><body></body></html>");
  const js = `(function(){
    var url = ${JSON.stringify(url)}, user = ${JSON.stringify(user)}, pass = ${JSON.stringify(pass)}, calls = ${JSON.stringify(calls)};
    var done = false, id = 0, stage = "connect", pending = {}, ws, results = [];
    function finish(r){ if (done) return; done = true; r.stage = stage; try { ws.close(); } catch (e) {} completion(r); }
    setTimeout(function(){ finish({ timeout: true }); }, 12000);
    try { ws = new WebSocket(url); } catch (e) { finish({ error: String(e) }); return; }
    function call(method, params, cb){ var i = ++id; pending[i] = cb; ws.send(JSON.stringify({ jsonrpc: "2.0", id: i, method: method, params: params })); }
    function msg(e){ return (e && (e.message || (e.data && e.data.reason))) || "error"; }
    ws.onerror = function(){ finish({ error: "connection" }); };
    ws.onclose = function(){ finish({ closed: true }); };
    ws.onmessage = function(e){ var m; try { m = JSON.parse(e.data); } catch (x) { return; } var cb = pending[m.id]; if (cb) { delete pending[m.id]; cb(m); } };
    ws.onopen = function(){
      stage = "login";
      call("auth.login", [user, pass], function(m){
        if (m.error) { finish({ error: msg(m.error) }); return; }
        if (m.result !== true) { finish({ auth: true }); return; }
        stage = "call";
        var k = 0;
        (function next(){
          if (k >= calls.length) { finish({ ok: true, results: results }); return; }
          var c = calls[k];
          call(c[0], c[1], function(r){
            if (r.error && c[2]) {
              call(c[0], c[2], function(r2){
                if (r2.error) { finish({ error: msg(r2.error) }); return; }
                results.push(r2.result); k++; next();
              });
              return;
            }
            if (r.error) { finish({ error: msg(r.error) }); return; }
            results.push(r.result); k++; next();
          });
        })();
      });
    };
  })();`;
  try {
    return await wv.evaluateJavaScript(js, true);
  } catch (e) {
    return { error: String((e && e.message) || e), stage: "connect" };
  }
}

async function truenasRun(action, user, pass, base) {
  const method = action === "off" ? "system.shutdown" : "system.reboot";
  // 25.10+ needs a reason; earlier JSON-RPC versions take only options, hence the fallback
  const calls = action ? [[method, ["Requested from the -board app"], []]] : [["system.info", []]];
  const w = await truenasWs(base, user, pass, calls);
  if (w.ok) {
    if (action) return { ok: true, msg: powerSent(action) };
    const info = w.results && w.results[0];
    return { ok: true, msg: "saved login works" + (info && info.version ? ` (${info.version})` : "") };
  }
  if (w.auth) return { ok: false, auth: true, msg: "TrueNAS refused the login (wrong username or password, or the account uses two-factor login)." };
  if (action && w.stage === "call" && (w.closed || w.timeout)) return { ok: true, msg: powerSent(action) };
  if (w.stage !== "connect") return { ok: false, msg: "TrueNAS: " + (w.error || "no answer") };

  // No JSON-RPC WebSocket: an older TrueNAS (24.10 and earlier, or CORE) with the REST API
  const auth = { Authorization: "Basic " + Data.fromString(`${user}:${pass}`).toBase64String() };
  if (!action) {
    const req = nasRequest(base + "/api/v2.0/system/info");
    req.headers = auth;
    let info;
    try {
      info = await req.loadJSON();
    } catch (e) {
      return { ok: false, net: true, msg: "Can't reach TrueNAS at " + base + (/^https:/i.test(base) ? " (for https it needs a certificate the iPhone trusts)" : "") };
    }
    const code = req.response && req.response.statusCode;
    if (code === 401) return { ok: false, auth: true, msg: "TrueNAS refused the login" };
    if (code !== 200) return { ok: false, msg: `TrueNAS answered HTTP ${code}` };
    return { ok: true, msg: "saved login works" + (info && info.version ? ` (${info.version})` : "") };
  }
  const req = nasRequest(`${base}/api/v2.0/system/${action === "off" ? "shutdown" : "reboot"}`, "POST");
  req.headers = { ...auth, "Content-Type": "application/json" };
  req.body = "{}";
  return sendCommand(req, action, "TrueNAS");
}

// --- Unraid ---
async function unraidRun(action, user, pass, base) {
  // 1. log in; the answer is a redirect that sets the session cookie, so don't follow it
  const lg = nasRequest(base + "/login", "POST");
  lg.headers = { "Content-Type": "application/x-www-form-urlencoded" };
  lg.body = formBody({ username: user || "root", password: pass });
  lg.onRedirect = () => null;
  let page;
  try {
    page = await lg.loadString();
  } catch (e) {
    return { ok: false, net: true, msg: "Can't reach Unraid at " + base };
  }
  const code = (lg.response && lg.response.statusCode) || 0;
  const hdr = (lg.response && lg.response.headers) || {};
  const loc = String(hdr.Location || hdr.location || "");
  if (code >= 300 && code < 400 && /^https?:\/\//i.test(loc) && hostOf(loc) !== hostOf(base)) {
    return { ok: false, msg: `Unraid sends you on to ${loc.replace(/\/login.*$/i, "")}. Enter that as the Unraid address in Settings.` };
  }
  if (code < 300 || code >= 400) {
    return /password/i.test(page || "") ? { ok: false, auth: true, msg: "Unraid refused the login (wrong username or password)." } : { ok: false, msg: `Unraid answered HTTP ${code}` };
  }
  const cookie = cookiesOf(lg) || String(hdr["Set-Cookie"] || hdr["set-cookie"] || "").split(";")[0];
  // 2. the csrf_token every Unraid page carries
  const pg = nasRequest(base + "/Main");
  pg.headers = { Cookie: cookie };
  let html = "";
  try {
    html = await pg.loadString();
  } catch (e) {}
  const m = html.match(/csrf_token["'\s]*[:=]\s*["']([0-9A-Za-z]{8,})["']/);
  if (!m) return /name=["']?password/i.test(html) ? { ok: false, auth: true, msg: "Unraid refused the login." } : { ok: false, msg: "Logged in to Unraid, but couldn't read its security token." };
  if (!action) return { ok: true, msg: "saved login works" };
  // 3. what Unraid's own Reboot / Shut down buttons send
  const req = nasRequest(base + "/webGui/include/Boot.php", "POST");
  req.headers = { Cookie: cookie, "Content-Type": "application/x-www-form-urlencoded" };
  req.body = formBody({ cmd: action === "off" ? "shutdown" : "reboot", csrf_token: m[1] });
  return sendCommand(req, action, "Unraid");
}

// --- Synology DSM ---
const SYNO_ERRORS = {
  400: "wrong username or password",
  401: "this account is disabled",
  402: "this account isn't allowed to log in",
  403: "this account uses two-factor login. Use an administrator account without it",
  404: "the two-factor code failed",
  406: "two-factor login is enforced for this account",
  407: "too many failed logins: this address is blocked for a while",
};

async function synoApi(base, cgi, params) {
  const req = nasRequest(`${base}/webapi/${cgi}`, "POST");
  req.headers = { "Content-Type": "application/x-www-form-urlencoded" };
  req.body = formBody(params);
  return req;
}

async function synologyRun(action, user, pass, base) {
  let r;
  try {
    const login = { api: "SYNO.API.Auth", method: "login", account: user, passwd: pass, session: "board", format: "sid" };
    r = await (await synoApi(base, "entry.cgi", { ...login, version: 6 })).loadJSON();
    // DSM 6: the login API lives in auth.cgi
    if (r && !r.success && r.error && [102, 103, 104].includes(r.error.code)) {
      r = await (await synoApi(base, "auth.cgi", { ...login, version: 3 })).loadJSON();
    }
  } catch (e) {
    return { ok: false, net: true, msg: "Can't reach Synology DSM at " + base };
  }
  if (!r || !r.success || !r.data || !r.data.sid) {
    const c = r && r.error && r.error.code;
    return { ok: false, auth: [400, 401, 402, 403, 404, 406].includes(c), msg: "Synology: " + (SYNO_ERRORS[c] || `login failed (error ${c})`) };
  }
  if (!action) return { ok: true, msg: "saved login works" };
  const req = await synoApi(base, "entry.cgi", { api: "SYNO.Core.System", version: 1, method: action === "off" ? "shutdown" : "reboot", _sid: r.data.sid });
  let j;
  try {
    j = JSON.parse((await req.loadString()) || "{}");
  } catch (e) {
    return { ok: true, msg: powerSent(action) };
  }
  if (j && j.success === false) {
    const c = j.error && j.error.code;
    return { ok: false, msg: c === 105 ? "This Synology account isn't an administrator." : `Synology didn't accept the command (error ${c}).` };
  }
  return { ok: true, msg: powerSent(action) };
}

// --- OpenMediaVault ---
async function omvRpc(base, body, cookie) {
  const req = nasRequest(base + "/rpc.php", "POST");
  req.headers = { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) };
  req.body = JSON.stringify(body);
  return req;
}

async function omvRun(action, user, pass, base) {
  const lg = await omvRpc(base, { service: "Session", method: "login", params: { username: user, password: pass }, options: null });
  let r;
  try {
    r = JSON.parse((await lg.loadString()) || "{}");
  } catch (e) {
    return { ok: false, net: true, msg: "Can't reach OpenMediaVault at " + base };
  }
  const resp = (r && r.response) || {};
  if (resp.status === "challengeRequired") return { ok: false, auth: true, msg: "This OpenMediaVault account uses two-factor login. Use an administrator account without it." };
  if (!(resp.authenticated === true || resp.status === "authenticated")) {
    return { ok: false, auth: true, msg: "OpenMediaVault: " + ((r && r.error && r.error.message) || "wrong username or password") };
  }
  const cookie = cookiesOf(lg) || (resp.sessionid ? "X-OPENMEDIAVAULT-SESSIONID=" + resp.sessionid : "");
  if (!action) return { ok: true, msg: "saved login works" };
  // a 1 second delay lets OpenMediaVault answer before it goes down
  const req = await omvRpc(base, { service: "System", method: action === "off" ? "shutdown" : "reboot", params: { delay: 1 }, options: null }, cookie);
  let j;
  try {
    j = JSON.parse((await req.loadString()) || "{}");
  } catch (e) {
    return { ok: true, msg: powerSent(action) };
  }
  if (j && j.error) {
    const m = j.error.message || "error";
    return { ok: false, auth: /session|authenticat/i.test(m), msg: "OpenMediaVault didn't accept the command: " + m };
  }
  return { ok: true, msg: powerSent(action) };
}

const DRIVERS = { zimaos: zimaRun, proxmox: pveRun, truenas: truenasRun, unraid: unraidRun, synology: synologyRun, omv: omvRun };

// --- Linux (Debian, Ubuntu, Fedora, ... any systemd distro) via the board-power helper ---
function helperBase(s = SET) {
  return platformBase("linux", s);
}

function helperPort(s = SET) {
  const m = helperBase(s).match(/^https?:\/\/[^\/:]+:(\d+)/i);
  return m ? Number(m[1]) : /^https:/i.test(helperBase(s)) ? 443 : 80;
}

// returns the HTTP status code, or 0 when the helper can't be reached
async function helperCall(base, key, path, method) {
  const req = new Request(base + path);
  req.method = method;
  req.headers = { Authorization: "Bearer " + key };
  req.timeoutInterval = 8;
  try {
    await req.loadString();
  } catch (e) {
    return 0;
  }
  return (req.response && req.response.statusCode) || 0;
}

async function helperPower(action) {
  if (!hasLogin("linux")) {
    return { ok: false, msg: "Set up the power helper first: Settings > This server > Copy setup command." };
  }
  const base = helperBase();
  const code = await helperCall(base, Keychain.get(helperKey()), action === "off" ? "/shutdown" : "/reboot", "POST");
  if (!code) return { ok: false, msg: "Can't reach the power helper at " + base + ". Is it set up on the server?" };
  if (code === 401) return { ok: false, msg: "The helper refused the key. Copy the setup command from Settings and run it again." };
  if (code >= 300) return { ok: false, msg: `The helper didn't accept the command (HTTP ${code}).` };
  return { ok: true, msg: powerSent(action) };
}

// The helper: one Python 3 file (standard library only) run by systemd as root.
// It only answers requests that carry the secret key: /health, /reboot, /shutdown and the /containers endpoints
// (list, logs, start / stop / restart Docker or Podman containers). The same helper as the Android app's (v3).
const HELPER_PY = String.raw`#!/usr/bin/env python3
# board-power: lets the -board app reboot or shut down this server, control its Docker or Podman containers
# (start, stop, restart, pause, logs, details) and its Docker Compose stacks (list, edit the compose file, up, down,
# pull, new stacks), and read a few facts about the system. Every request must carry the secret key.
# Remove it with: systemctl disable --now board-power; rm /usr/local/bin/board-power /etc/board-power.key /etc/systemd/system/board-power.service
import hmac, json, os, re, shutil, socket, subprocess, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlsplit

VERSION = 4
KEY = open("/etc/board-power.key").read().strip()
if not KEY:
    raise SystemExit("board-power: /etc/board-power.key is empty. Run the setup command from -board again.")
PORT = int(os.environ.get("BOARD_POWER_PORT", "61209"))
CMDS = {"/reboot": ["systemctl", "reboot"], "/shutdown": ["systemctl", "poweroff"]}
NAME = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$")
PROJECT = re.compile(r"^[a-z0-9][a-z0-9_-]{0,62}$")
ACTIONS = ("start", "stop", "restart", "pause", "unpause", "kill", "rm")
STACK_ACTIONS = ("up", "down", "stop", "restart", "pull")
STACKS = "/opt/board-stacks"
MAX_BODY = 512 * 1024


class Err(Exception):
    pass


def engine():
    for e in ("docker", "podman"):
        p = shutil.which(e)
        if p:
            return p
    return None


def need_engine():
    e = engine()
    if not e:
        raise Err("Docker (or Podman) isn't installed on this server")
    return e


def run(args, timeout, cwd=None):
    return subprocess.run(args, capture_output=True, text=True, timeout=timeout, cwd=cwd)


def compose():
    e = engine()
    if e:
        try:
            if run([e, "compose", "version"], 15).returncode == 0:
                return [e, "compose"]
        except Exception:
            pass
    p = shutil.which("docker-compose")
    return [p] if p else None


def need_compose():
    c = compose()
    if not c:
        raise Err("Docker Compose isn't installed on this server")
    return c


def tail(text, n=12):
    lines = [l for l in (text or "").strip().splitlines() if l.strip()]
    return "\n".join(lines[-n:]) or "it failed"


def containers():
    e = need_engine()
    r = run([e, "ps", "-a", "--no-trunc", "--format", "{{json .}}"], 30)
    if r.returncode:
        raise Err(r.stderr.strip() or "docker ps failed")
    out = []
    for line in r.stdout.splitlines():
        try:
            j = json.loads(line)
        except ValueError:
            continue
        name = j.get("Names") or ""
        if isinstance(name, list):
            name = name[0] if name else ""
        name = name.split(",")[0].lstrip("/")
        ports = j.get("Ports")
        if isinstance(ports, list):  # podman
            pl = [str(p.get("host_port")) for p in ports if isinstance(p, dict) and p.get("host_port")]
        else:
            # "0.0.0.0:8080->80/tcp" and ranges "0.0.0.0:6881-6889->6881-6889/tcp" (the range's first port)
            pl = re.findall(r":(\d+)(?:-\d+)?->", ports or "")
        labels = j.get("Labels") or ""
        if isinstance(labels, dict):
            project = labels.get("com.docker.compose.project", "")
        else:
            m = re.search(r"(?:^|,)com\.docker\.compose\.project=([^,]*)", labels)
            project = m.group(1) if m else ""
        out.append({
            "id": name, "name": name, "state": str(j.get("State") or "").lower(),
            "status": j.get("Status") or "", "image": j.get("Image") or "", "ports": sorted(set(pl)), "project": project,
        })
    return out


def name_of(part):
    n = unquote(part)
    if not NAME.match(n):
        raise Err("not a container name")
    return n


def project_of(part):
    n = unquote(part)
    if not PROJECT.match(n):
        raise Err("not a stack name")
    return n


def compose_file_in(d):
    for f in ("compose.yaml", "compose.yml", "docker-compose.yml", "docker-compose.yaml"):
        p = os.path.join(d, f)
        if os.path.isfile(p):
            return p
    return None


def projects():
    c = need_compose()
    out, seen = [], set()
    r = run(c + ["ls", "-a", "--format", "json"], 30)
    if r.returncode == 0:
        try:
            arr = json.loads(r.stdout or "[]")
        except ValueError:
            arr = []
        for p in arr or []:
            name = str(p.get("Name") or "")
            files = [f for f in str(p.get("ConfigFiles") or "").split(",") if f]
            status = str(p.get("Status") or "")
            m = re.findall(r"(\w+)\((\d+)\)", status)
            run_n = sum(int(n) for s, n in m if s == "running")
            total = sum(int(n) for s, n in m)
            out.append({"name": name, "status": status, "files": files, "running": run_n, "total": total})
            seen.add(name)
    # stacks made by -board that are down (compose ls doesn't list them)
    if os.path.isdir(STACKS):
        for d in sorted(os.listdir(STACKS)):
            f = compose_file_in(os.path.join(STACKS, d))
            if f and d not in seen and PROJECT.match(d):
                out.append({"name": d, "status": "stopped", "files": [f], "running": 0, "total": 0})
    ctrs = {}
    try:
        for x in containers():
            if x["project"]:
                ctrs.setdefault(x["project"], []).append({"name": x["name"], "state": x["state"], "image": x["image"]})
    except Err:
        pass
    for p in out:
        p["services"] = ctrs.get(p["name"], [])
    return out


def project(name):
    for p in projects():
        if p["name"] == name:
            if not p["files"] or not all(os.path.isfile(f) for f in p["files"]):
                raise Err("the stack's compose file isn't on this server")
            return p
    raise Err("no stack called " + name)


def compose_args(p):
    a = []
    for f in p["files"]:
        a += ["-f", f]
    return ["-p", p["name"]] + a


def check_file(c, name, path, cwd):
    r = run(c + ["-p", name, "-f", path, "config", "-q"], 60, cwd=cwd)
    if r.returncode:
        raise Err("The compose file has a problem:\n" + tail(r.stderr or r.stdout, 8))


def save_file(name, text, deploy):
    c = need_compose()
    p = project(name)
    f = p["files"][0]
    d = os.path.dirname(f)
    tmp = os.path.join(d, ".board-new-" + os.path.basename(f))
    with open(tmp, "w") as fh:
        fh.write(text)
    try:
        check_file(c, name, tmp, d)
    except Exception:
        os.unlink(tmp)
        raise
    shutil.copy2(f, f + ".bak")
    st = os.stat(f)
    os.replace(tmp, f)
    try:
        os.chown(f, st.st_uid, st.st_gid)
        os.chmod(f, st.st_mode & 0o777)
    except OSError:
        pass
    if deploy:
        r = run(c + compose_args(p) + ["up", "-d", "--remove-orphans"], 900, cwd=d)
        if r.returncode:
            raise Err("Saved (the old file is kept as " + os.path.basename(f) + ".bak), but starting it failed:\n" + tail(r.stderr or r.stdout))


def new_stack(name, text):
    c = need_compose()
    d = os.path.join(STACKS, name)
    if os.path.exists(d):
        raise Err("a stack called " + name + " is there already")
    os.makedirs(d, 0o755)
    f = os.path.join(d, "compose.yaml")
    with open(f, "w") as fh:
        fh.write(text)
    try:
        check_file(c, name, f, d)
    except Exception:
        shutil.rmtree(d, ignore_errors=True)
        raise
    r = run(c + ["-p", name, "-f", f, "up", "-d"], 900, cwd=d)
    if r.returncode:
        raise Err("The stack was saved in " + d + ", but starting it failed:\n" + tail(r.stderr or r.stdout))


def stack_action(name, action):
    c = need_compose()
    p = project(name)
    d = os.path.dirname(p["files"][0])
    if action == "pull":
        r = run(c + compose_args(p) + ["pull"], 900, cwd=d)
        if r.returncode:
            raise Err(tail(r.stderr or r.stdout))
        action = "up"
    args = {"up": ["up", "-d", "--remove-orphans"], "down": ["down"], "stop": ["stop"], "restart": ["restart"]}[action]
    r = run(c + compose_args(p) + args, 900, cwd=d)
    if r.returncode:
        raise Err(tail(r.stderr or r.stdout))


def inspect(name):
    r = run([need_engine(), "inspect", name], 30)
    if r.returncode:
        raise Err(r.stderr.strip() or "docker inspect failed")
    arr = json.loads(r.stdout or "[]")
    if not arr:
        raise Err("no container called " + name)
    j = arr[0]
    keep = {k: j.get(k) for k in ("Id", "Created", "State", "Mounts", "Name")}
    cfg = j.get("Config") or {}
    keep["Config"] = {k: cfg.get(k) for k in ("Image", "Env", "Cmd", "Labels")}
    hc = j.get("HostConfig") or {}
    keep["HostConfig"] = {"RestartPolicy": hc.get("RestartPolicy")}
    ns = j.get("NetworkSettings") or {}
    keep["NetworkSettings"] = {"Ports": ns.get("Ports"), "Networks": {k: {} for k in (ns.get("Networks") or {})}}
    return keep


def read_first(path, default=""):
    try:
        with open(path) as fh:
            return fh.read().strip()
    except OSError:
        return default


def system():
    out = {"ok": True, "version": VERSION, "host": socket.gethostname(), "kernel": os.uname().release, "cores": os.cpu_count()}
    for line in read_first("/etc/os-release").splitlines():
        if line.startswith("PRETTY_NAME="):
            out["os"] = line.split("=", 1)[1].strip().strip('"')
    try:
        out["uptime"] = float(read_first("/proc/uptime", "0").split()[0])
    except ValueError:
        pass
    try:
        out["load"] = [round(x, 2) for x in os.getloadavg()]
    except OSError:
        pass
    for line in read_first("/proc/cpuinfo").splitlines():
        if line.lower().startswith(("model name", "hardware")):
            out["cpu"] = line.split(":", 1)[1].strip()
            break
    mem = {}
    for line in read_first("/proc/meminfo").splitlines():
        k, _, v = line.partition(":")
        if k in ("MemTotal", "MemAvailable"):
            mem[k] = int(v.split()[0]) * 1024
    out["mem"] = mem.get("MemTotal")
    out["memAvail"] = mem.get("MemAvailable")
    model = read_first("/sys/devices/virtual/dmi/id/product_name") or read_first("/proc/device-tree/model").strip("\x00")
    if model and not re.match(r"(?i)^(to be filled|default string|system product name|none)", model):
        out["model"] = model
    e = engine()
    out["engine"] = os.path.basename(e) if e else None
    out["compose"] = bool(compose())
    return out


class Handler(BaseHTTPRequestHandler):
    def reply(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def authed(self):
        given = self.headers.get("Authorization", "").encode()
        if hmac.compare_digest(given, ("Bearer " + KEY).encode()):
            return True
        time.sleep(1)  # slows down guessing
        self.reply(401, {"ok": False, "error": "wrong key"})
        return False

    def body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n > MAX_BODY:
            raise Err("too big")
        raw = self.rfile.read(n) if n else b""
        try:
            return json.loads(raw.decode("utf-8") or "{}")
        except ValueError:
            raise Err("not JSON")

    def lines(self, u):
        try:
            return max(1, min(2000, int(parse_qs(u.query).get("lines", ["300"])[0])))
        except ValueError:
            return 300

    def guard(self, fn):
        try:
            fn()
        except Err as e:
            self.reply(200, {"ok": False, "error": str(e)})
        except subprocess.TimeoutExpired:
            self.reply(200, {"ok": False, "error": "the server took too long to answer"})
        except OSError as e:
            self.reply(200, {"ok": False, "error": str(e)})

    def do_GET(self):
        u = urlsplit(self.path)
        parts = [p for p in u.path.split("/") if p]
        if u.path == "/health":
            if self.authed():
                e = engine()
                self.reply(200, {"ok": True, "host": socket.gethostname(), "version": VERSION, "containers": os.path.basename(e) if e else None, "compose": bool(compose())})
            return
        known = (parts == ["containers"] or (len(parts) == 3 and parts[0] == "containers" and parts[2] in ("logs", "inspect"))
                 or parts == ["compose"] or (len(parts) == 3 and parts[0] == "compose" and parts[2] in ("file", "logs")) or parts == ["system"])
        if not known:
            return self.reply(404, {"ok": False})
        if not self.authed():
            return

        def go():
            if parts == ["containers"]:
                return self.reply(200, {"ok": True, "containers": containers()})
            if parts == ["system"]:
                return self.reply(200, system())
            if parts == ["compose"]:
                return self.reply(200, {"ok": True, "projects": projects()})
            if parts[0] == "containers":
                name = name_of(parts[1])
                if parts[2] == "inspect":
                    return self.reply(200, {"ok": True, "inspect": inspect(name)})
                r = subprocess.run([need_engine(), "logs", "--tail", str(self.lines(u)), name], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=30)
                text = r.stdout.decode("utf-8", "replace")
                if r.returncode:
                    raise Err(text.strip() or "docker logs failed")
                return self.reply(200, {"ok": True, "text": text})
            p = project(project_of(parts[1]))
            if parts[2] == "file":
                f = p["files"][0]
                if os.path.getsize(f) > MAX_BODY:
                    raise Err("the compose file is too big")
                with open(f) as fh:
                    return self.reply(200, {"ok": True, "path": f, "text": fh.read()})
            r = subprocess.run(need_compose() + compose_args(p) + ["logs", "--no-color", "--tail", str(self.lines(u))], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=60, cwd=os.path.dirname(p["files"][0]))
            return self.reply(200, {"ok": True, "text": r.stdout.decode("utf-8", "replace")})
        self.guard(go)

    def do_POST(self):
        u = urlsplit(self.path)
        cmd = CMDS.get(u.path)
        if cmd:
            if self.authed():
                self.reply(200, {"ok": True})
                threading.Timer(1.0, subprocess.run, [cmd]).start()
            return
        parts = [p for p in u.path.split("/") if p]
        ctr = len(parts) == 3 and parts[0] == "containers" and parts[2] in ACTIONS
        stk = len(parts) == 3 and parts[0] == "compose" and parts[2] in STACK_ACTIONS
        new = parts == ["compose"]
        if not (ctr or stk or new):
            return self.reply(404, {"ok": False})
        if not self.authed():
            return

        def go():
            if ctr:
                r = run([need_engine(), parts[2], name_of(parts[1])], 110)
                if r.returncode:
                    raise Err(r.stderr.strip() or "docker %s failed" % parts[2])
            elif stk:
                stack_action(project_of(parts[1]), parts[2])
            else:
                b = self.body()
                name = str(b.get("name") or "")
                if not PROJECT.match(name):
                    raise Err("Use lowercase letters, digits, - and _ for the name")
                new_stack(name, str(b.get("text") or ""))
            self.reply(200, {"ok": True})
        self.guard(go)

    def do_PUT(self):
        u = urlsplit(self.path)
        parts = [p for p in u.path.split("/") if p]
        if not (len(parts) == 3 and parts[0] == "compose" and parts[2] == "file"):
            return self.reply(404, {"ok": False})
        if not self.authed():
            return

        def go():
            b = self.body()
            text = str(b.get("text") or "")
            if not text.strip():
                raise Err("the file is empty")
            save_file(project_of(parts[1]), text, b.get("deploy") is not False)
            self.reply(200, {"ok": True})
        self.guard(go)

    def log_message(self, *args):
        pass


ThreadingHTTPServer(("", PORT), Handler).serve_forever()
`;

// What "Copy setup command" puts on the clipboard: paste it into an SSH session on the server.
// It asks for sudo once (or runs straight away when you're root, e.g. on Proxmox).
function helperSetupScript(key, port) {
  return `$(command -v sudo) bash -c "$(cat <<'BOARD_SETUP'
# -board helper setup (Debian, Ubuntu, Fedora, OpenMediaVault and other systemd Linux)
set -e
if ! command -v python3 >/dev/null; then
  if command -v apt-get >/dev/null; then apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq python3 </dev/null
  elif command -v dnf >/dev/null; then dnf install -y -q python3 </dev/null
  else echo "Please install python3 first, then paste this again."; exit 1; fi
fi
(umask 077; printf '%s\\n' '${key}' > /etc/board-power.key)
cat > /usr/local/bin/board-power <<'BOARD_PY'
${HELPER_PY}BOARD_PY
chmod 755 /usr/local/bin/board-power
cat > /etc/systemd/system/board-power.service <<'BOARD_UNIT'
[Unit]
Description=-board helper (reboot, shut down and containers from the -board app)
After=network-online.target
Wants=network-online.target

[Service]
Environment=BOARD_POWER_PORT=${port}
ExecStart=/usr/bin/env python3 /usr/local/bin/board-power
Restart=on-failure

[Install]
WantedBy=multi-user.target
BOARD_UNIT
systemctl daemon-reload
systemctl enable board-power >/dev/null 2>&1
systemctl restart board-power
if command -v ufw >/dev/null && ufw status 2>/dev/null | grep -q "Status: active"; then ufw allow ${port}/tcp >/dev/null; fi
if command -v firewall-cmd >/dev/null && firewall-cmd --state >/dev/null 2>&1; then firewall-cmd -q --permanent --add-port=${port}/tcp && firewall-cmd -q --reload; fi
echo "-board helper is running on port ${port}. Go back to -board and tap Test connection."
BOARD_SETUP
)"
`;
}

// d: { a: "restart" | "off", u, p } (u/p only when typed in the popup; otherwise the saved login is used)
async function handlePower(d) {
  const a = d.a === "off" ? "off" : "restart";
  const P = SET.platform;
  let r;
  if (!PLATFORMS[P]) {
    r = { ok: false, msg: "Pick your server type first: Settings > This server > Server type." };
  } else if (P === "linux") {
    r = await helperPower(a);
  } else {
    let user = d.u;
    let pass = d.p;
    let saved = false;
    if ((!user || !pass) && hasLogin(P)) {
      ({ user, pass } = savedLogin(P));
      saved = true;
    }
    if (!user || !pass) r = { ok: false, auth: true, msg: "" };
    else r = await DRIVERS[P](a, user, pass, platformBase(P), SET);
    if (r.auth && saved) forgetLogin(P);
    if (r.ok && !saved && user && pass) {
      Keychain.set(loginKeys(P).user, user);
      Keychain.set(loginKeys(P).pass, pass);
      dropSessions();
    }
  }
  r.a = a;
  r.hasLogin = hasLogin(P);
  return r;
}

// One line for "Test connection" about the Reboot / Shut down side of the chosen server type
async function testPower(s) {
  const P = s.platform;
  if (!PLATFORMS[P]) return { ok: false, t: "Server type: not picked yet, so Reboot / Shut down is off. Pick it under SERVER TYPE.", fix: [["type", "Pick server type"]] };
  const name = PLATFORMS[P].name;
  const base = platformBase(P, s);
  if (P === "linux") {
    if (!hasLogin("linux")) return { ok: false, t: "Helper: not set up yet (tap Copy setup command)", fix: [["helper", "Copy setup command"]] };
    const code = await helperCall(base, Keychain.get(helperKey()), "/health", "GET");
    if (code === 200) return { ok: true, t: "Helper: OK at " + base };
    if (code === 401) return { ok: false, t: "Helper: answers, but refused the key. Run the setup command again.", fix: [["helper", "Copy setup command"]] };
    return { ok: false, t: "Helper: no answer at " + base + (code ? ` (HTTP ${code})` : ""), fix: [["helper", "Copy setup command"]] };
  }
  if (hasLogin(P)) {
    const { user, pass } = savedLogin(P);
    const r = await DRIVERS[P](null, user, pass, base, s);
    if (r.ok) return { ok: true, t: `${name}: OK, ${r.msg}` };
    return { ok: false, t: `${name}: ` + (r.auth ? "the saved login was refused. " : "") + (r.msg || "no answer at " + base), fix: r.auth ? [["login", "Enter login again"]] : [["address", "Edit address"]] };
  }
  try {
    const req = nasRequest(base, "GET", 6);
    await req.load();
    return { ok: true, t: `${name}: reachable at ${base} (no login saved yet)` };
  } catch (e) {
    return { ok: false, t: `${name}: no answer at ${base}` };
  }
}

// ---------- Apps and containers (hold a button: Start / Stop / Restart / Logs; + > Pick from ...) ----------
// The same features as the Android app (2.4), with the same saved fields on buttons ("zima", "ctr"), so exports
// move between the two:
// ZimaOS:  its App Management API with the ZimaOS login (apps, logs, updates), plus CPU power draw and drive health
// Proxmox: LXC containers and VMs (Proxmox API, saved login); Force stop pulls the plug
// TrueNAS: apps (JSON-RPC over a WebSocket on 25.04+, the REST API on 24.10; saved login)
// Synology: Container Manager / Docker (DSM Web API, saved login)
// Unraid:  Docker; the list comes from Glances, the commands are what Unraid's Docker page sends (saved login)
// OpenMediaVault and Linux: Docker or Podman through the -board helper (Settings > This server > Copy setup command)

// One HTTP request. Self-signed certificates are accepted, as for Reboot / Shut down.
async function http(url, o = {}) {
  const r = new Request(url);
  r.allowInsecureRequest = true;
  r.timeoutInterval = o.timeout || 10;
  r.method = o.method || "GET";
  if (o.headers) r.headers = o.headers;
  if (o.body != null) r.body = o.body;
  if (o.follow === false) r.onRedirect = () => null;
  const body = (await r.loadString()) || "";
  const res = r.response || {};
  return { code: res.statusCode || 0, body, headers: res.headers || {}, cookie: cookiesOf(r) };
}
function headerOf(h, name) {
  for (const k of Object.keys(h || {})) if (k.toLowerCase() === name.toLowerCase()) return String(h[k]);
  return "";
}
function jparse(t) {
  try { return JSON.parse(t); } catch (e) { return null; }
}
const enc = (x) => encodeURIComponent(String(x));
const ANSI = /\u001B\[[0-9;?]*[ -/]*[@-~]|\u001B[()][A-Za-z0-9]|\u001B[=>]/g;
const cleanLog = (t) => String(t || "").replace(ANSI, "").replace(/\r/g, "");
const lastLines = (t, n) => cleanLog(t).replace(/\s+$/, "").split("\n").slice(-n).join("\n");
const sleepMs = (ms) => new Promise((res) => Timer.schedule(ms, false, res));

// An error the hold menu shows. fix: what Settings > This server can do about it
// ("login", "loginAgain", "helper", "helperAgain", "helperOld", "monitoring"; null = nothing to set up)
function CtrErr(msg, fix) {
  const e = new Error(msg);
  e.fix = fix || null;
  return e;
}

// ---------- ZimaOS ----------
const ZTOK = {}; // login token per server, renewed after 15 minutes or when refused
const ZPOW = {}; // CPU energy readings per server, for watts
const zBase = (s = SET) => platformBase("zimaos", s);
function zForget(id = CUR) {
  for (const k of Object.keys(ZTOK)) if (k.startsWith(id + "|")) delete ZTOK[k];
}
async function zToken(s = SET) {
  const key = CUR + "|" + zBase(s);
  const t0 = ZTOK[key];
  if (t0 && Date.now() - t0.at < 15 * 60 * 1000) return t0.t;
  if (!hasLogin("zimaos")) throw CtrErr("Enter your ZimaOS login first: Settings > This server > Enter login.", "login");
  const { user, pass } = savedLogin("zimaos");
  let r;
  try {
    r = await http(zBase(s) + "/v1/users/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: user, password: pass }), timeout: 8 });
  } catch (e) {
    throw CtrErr("Can't reach ZimaOS at " + zBase(s));
  }
  const j = jparse(r.body);
  const t = j && j.data && j.data.token && j.data.token.access_token;
  if (!t) throw CtrErr("ZimaOS refused the saved login. Enter it again in Settings > This server.", "loginAgain");
  ZTOK[key] = { t, at: Date.now() };
  return t;
}
// One call with the saved login; an expired token is renewed once.
// dropOk: a dropped connection counts as done (an update recreates the app and can cut the answer off)
// headers: added to (or replacing) the usual ones
async function zCall(path, method = "GET", body = null, timeout = 10, dropOk = false, headers = null) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const t = await zToken();
    let r;
    try {
      r = await http(zBase() + path, { method, headers: { Authorization: t, "Content-Type": "application/json", ...(headers || {}) }, body, timeout });
    } catch (e) {
      if (dropOk) return null;
      throw CtrErr("Can't reach ZimaOS at " + zBase());
    }
    if (r.code === 401 || r.code === 403) {
      zForget();
      if (attempt === 0) continue;
      throw CtrErr("ZimaOS refused the saved login. Enter it again in Settings > This server.", "loginAgain");
    }
    return r;
  }
}
// the "data" part of ZimaOS's { message, data } answers
function zData(r) {
  if (!r) return null;
  const j = jparse(r.body);
  if (j && typeof j === "object" && !Array.isArray(j)) {
    if (r.code >= 400) throw CtrErr(j.message || "ZimaOS answered HTTP " + r.code);
    return "data" in j ? j.data : j;
  }
  if (r.code >= 400) throw CtrErr("ZimaOS answered HTTP " + r.code);
  return j != null ? j : r.body;
}
function zText(x) {
  if (typeof x === "string") return x;
  if (x && typeof x === "object") return x.en_us || x.en_US || Object.values(x).find((v) => typeof v === "string" && v) || "";
  return "";
}
function zParse(o) {
  const id = o.name || o.store_app_id || "";
  if (!id) return null;
  let path = String(o.index || "").trim();
  if (path && !path.startsWith("/")) path = "/" + path;
  if (path === "/") path = "";
  return {
    id, title: zText(o.title) || id.charAt(0).toUpperCase() + id.slice(1), icon: o.icon || "",
    port: String(o.port == null ? "" : o.port).replace(/\D/g, "").slice(0, 5),
    scheme: String(o.scheme).toLowerCase() === "https" ? "https" : "http", host: String(o.hostname || "").trim(),
    status: String(o.status || "").toLowerCase(), path, storeId: o.store_app_id || "",
    controllable: o.app_type === "v2app" && !o.is_uncontrolled,
  };
}
const zRunning = (a) => /running|healthy/i.test(a.status);
async function zApps() {
  const d = zData(await zCall("/v2/app_management/web/appgrid"));
  const arr = Array.isArray(d) ? d : (d && d.list) || [];
  const seen = {};
  return arr.map(zParse).filter((a) => a && !seen[a.id] && (seen[a.id] = true));
}
async function zUpdates() {
  const d = zData(await zCall("/v2/app_management/apps/upgradable"));
  return (Array.isArray(d) ? d : []).filter((o) => o.status !== "updating").map((o) => String(o.store_app_id || "").toLowerCase()).filter(Boolean);
}

// ---------- ZimaOS App Store (+ > App Store; Uninstall in the hold menu) ----------
// GET /v2/app_management/apps: { list: { "<store id>": { title, tagline, icon, category, ... } }, installed: [ids] }
// (some versions send list as an array with store_app_id in each item)
function zStoreParse(d) {
  if (!d || typeof d !== "object" || Array.isArray(d)) return [];
  const inst = new Set((Array.isArray(d.installed) ? d.installed : []).map((x) => String(x).toLowerCase()));
  const l = d.list;
  const items = Array.isArray(l)
    ? l.filter((v) => v && typeof v === "object").map((v) => [v.store_app_id || v.name || "", v])
    : l && typeof l === "object" ? Object.keys(l).filter((k) => l[k] && typeof l[k] === "object").map((k) => [k, l[k]]) : [];
  const seen = {};
  const out = [];
  for (const [k, v] of items) {
    const id = String(k || v.store_app_id || "");
    if (!id || seen[id.toLowerCase()]) continue;
    seen[id.toLowerCase()] = true;
    out.push({
      id, title: zText(v.title) || id.charAt(0).toUpperCase() + id.slice(1),
      tagline: zText(v.tagline).trim(), description: zText(v.description).trim(), icon: typeof v.icon === "string" ? v.icon : "",
      category: String(v.category || "").trim(), author: String(v.author || v.developer || "").trim(),
      port: String(v.port_map == null ? "" : v.port_map).replace(/\D/g, "").slice(0, 5), installed: inst.has(id.toLowerCase()),
    });
  }
  return out.sort((a, b) => a.title.toLowerCase().localeCompare(b.title.toLowerCase()));
}
async function zStore() {
  return zStoreParse(zData(await zCall("/v2/app_management/apps", "GET", null, 20)));
}
// Installs a store app: its compose file from the store, sent back to ZimaOS (as ZimaOS's own App Store does).
// ZimaOS installs in the background; the app then shows in the app list.
async function zInstall(storeId) {
  const r = await zCall(`/v2/app_management/apps/${enc(storeId)}/compose`, "GET", null, 20, false, { Accept: "application/yaml" });
  if (r.code >= 400) zData(r);
  let yaml = r.body || "";
  let json = null;
  // an answer in JSON: { data: { compose: "..." } } or the compose app as JSON
  if (yaml.trim().startsWith("{")) {
    const j = jparse(yaml);
    const d = j && j.data;
    if (typeof d === "string") yaml = d;
    else if (d && typeof d.compose === "string") yaml = d.compose;
    else if (d && d.compose && typeof d.compose === "object") yaml = json = JSON.stringify(d.compose);
  }
  if (!yaml.trim()) throw CtrErr("ZimaOS didn't send the app's setup");
  // ZimaOS only takes the type exactly "application/yaml" (no charset), else it answers 415
  const p = await zCall("/v2/app_management/compose", "POST", yaml, 60, false, { "Content-Type": "application/yaml" });
  if (p && p.code === 415 && json != null) {
    zData(await zCall("/v2/app_management/compose", "POST", json, 60));
    return;
  }
  zData(p);
}
// Removes an installed app; deleteData also removes its folder in /DATA/AppData
async function zUninstall(app, deleteData) {
  zData(await zCall(`/v2/app_management/compose/${enc(app)}?delete_config_folder=${!!deleteData}`, "DELETE", null, 120, true));
}

function zAppUrl(a, host) {
  const h = a.host || host || "localhost";
  const usual = a.scheme === "https" ? "443" : "80";
  return `${a.scheme}://${h}${a.port && a.port !== usual ? ":" + a.port : ""}${a.path}`;
}
// the app a button points at: the one it was added from, else the only app on that port of the server
function zAppFor(sv, apps, host) {
  if (sv.zima) return apps.find((a) => a.id === sv.zima) || null;
  const u = splitUrl(sv.url);
  if (u.host.toLowerCase() !== String(host).toLowerCase()) return null;
  const port = u.port || (u.scheme === "https" ? "443" : "80");
  const m = apps.filter((a) => a.port === port);
  return m.length === 1 ? m[0] : null;
}
// CPU power: two readings of the CPU's energy counter (Intel RAPL, microjoules) make watts; also ZimaOS's CPU temperature
async function zSys() {
  const key = CUR + "|" + zBase();
  const p = ZPOW[key] || (ZPOW[key] = {});
  const d = zData(await zCall("/v1/sys/utilization", "GET", null, 6));
  const cpu = d && d.cpu;
  if (cpu) {
    const t = Number(cpu.temperature);
    if (t > 0 && t < 150) p.temp = t;
    const v = Number(cpu.power && typeof cpu.power === "object" ? cpu.power.value : cpu.power);
    const now = Date.now();
    if (v > 0) {
      if (p.at && v >= p.e && now - p.at > 500) {
        const w = (v - p.e) / 1e6 / ((now - p.at) / 1000);
        if (w < 2000) p.watts = w;
      }
      p.at = now;
      p.e = v;
    }
  }
  return { watts: p.watts == null ? null : p.watts, temp: p.temp == null ? null : p.temp };
}
// drives with ZimaOS's health check and temperature
async function zDrives() {
  const d = zData(await zCall("/v1/disks"));
  const arr = Array.isArray(d) ? d : (d && (d.disks || d.list)) || [];
  return arr.map((o) => {
    const h = o.health;
    const bad = h === false || (typeof h === "string" && ["false", "failed", "failing", "bad"].includes(h.toLowerCase()));
    const t = Number(o.temperature);
    return { name: o.name || String(o.path || "").split("/").pop(), model: String(o.model || "").trim(), path: o.path || "", ok: !bad, temp: t > 0 && t < 150 ? t : null,
      type: String(o.disk_type || ""), size: Number(o.size) || 0 };
  }).filter((x) => x.name || x.path);
}
// a mounted drive (/dev/sda1, /dev/nvme0n1p2) to the ZimaOS drive it's on
function zDriveFor(device, drives) {
  const dev = String(device || "").split("/").pop();
  if (!dev) return null;
  let best = null;
  for (const z of drives) {
    const n = z.path.split("/").pop();
    if (n && dev.startsWith(n) && (!best || z.path.length > best.path.length)) best = z;
  }
  return best;
}

// ---------- Containers on the other server types ----------
const CTR_TYPES = ["proxmox", "truenas", "unraid", "synology", "omv", "linux"];
const ctrRunning = (c) => /running|healthy|^up/i.test(c.status || "");
const ctrLabel = (c) => ({ lxc: "LXC container", qemu: "Virtual machine", app: "App" })[c.kind] || "Container";
function needLogin(P) {
  throw CtrErr(`Enter your ${(PLATFORMS[P] && PLATFORMS[P].login) || P} login first: Settings > This server > Enter login.`, "login");
}
function ctrLogin(P) {
  if (!hasLogin(P)) needLogin(P);
  return savedLogin(P);
}

// Ports that aren't web pages (DNS, discovery, torrents, databases, VPN ...)
const NOT_WEB = new Set([21, 22, 23, 25, 53, 67, 68, 69, 110, 123, 137, 138, 139, 143, 161, 389, 445, 514, 636, 993, 995,
  1194, 1883, 1900, 3306, 3478, 3479, 5353, 5432, 6379, 6881, 6882, 7359, 8883, 10001, 27017, 51413, 51820]);
function webPort(c) {
  const p = (c.ports || []).map(Number).filter((n) => n > 0 && !NOT_WEB.has(n));
  return p.length ? String(Math.min(...p)) : "";
}
const webScheme = (port) => ([443, 5001, 8443, 9443].includes(Number(port)) ? "https" : "http");
const ownAddr = (c) => (c.ips || []).find((x) => /^\d+\.\d+\.\d+\.\d+$/.test(x)) || "";
function ctrTitle(c) {
  const n = String(c.name || "").trim();
  const t = /[A-Z]/.test(n) ? n : n.split(/[-_. ]+/).filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  return (t || n).slice(0, 24);
}
const ctrNorm = (x) => String(x || "").toLowerCase().replace(/[^a-z0-9]/g, "");
// The one picked by hand; else the guest at the button's address (Proxmox); else the only one published on the
// button's port of the server; else the only one with the button's name (or a name that contains it)
function ctrMatch(sv, list, host) {
  if (sv.ctr) return list.find((c) => c.id === sv.ctr) || list.find((c) => c.name.toLowerCase() === String(sv.ctr).toLowerCase()) || null;
  const u = splitUrl(sv.url);
  let m = list.filter((c) => (c.ips || []).some((x) => x.toLowerCase() === u.host.toLowerCase()));
  if (m.length === 1) return m[0];
  if (u.host.toLowerCase() === String(host).toLowerCase()) {
    const port = u.port || (u.scheme === "https" ? "443" : "80");
    m = list.filter((c) => (c.ports || []).includes(port));
    if (m.length === 1) return m[0];
  }
  const n = ctrNorm(sv.name);
  if (n.length < 2) return null;
  m = list.filter((c) => ctrNorm(c.name) === n);
  if (m.length === 1) return m[0];
  if (n.length >= 3) {
    m = list.filter((c) => { const k = ctrNorm(c.name); return k.length >= 3 && (k.includes(n) || n.includes(k)); });
    if (m.length === 1) return m[0];
  }
  return null;
}

// --- the -board helper (Linux, OpenMediaVault) ---
async function helperApi(path, method = "GET", timeout = 20) {
  if (!kcHas(helperKey())) throw CtrErr("Set up the -board helper on the server first: Settings > This server > " + (SET.platform === "omv" ? "Containers helper" : "Copy setup command") + ".", "helper");
  const base = helperBase();
  let r;
  try {
    r = await http(base + path, { method, headers: { Authorization: "Bearer " + (Keychain.get(helperKey()) || "") }, body: method === "POST" ? "" : null, timeout });
  } catch (e) {
    throw CtrErr(`Can't reach the -board helper at ${base}. Is it set up on the server?`, "helperAgain");
  }
  if (r.code === 401) throw CtrErr("The helper refused the key. Copy the setup command from Settings and run it on the server again.", "helperAgain");
  if (r.code === 404) throw CtrErr("The helper on the server is from an older -board and can't control containers. Copy the setup command from Settings (This server) and run it on the server again.", "helperOld");
  const j = jparse(r.body);
  if (!j) throw CtrErr("The helper answered HTTP " + r.code);
  if (r.code >= 300 || j.ok === false) throw CtrErr(j.error || "The helper answered HTTP " + r.code);
  return j;
}
async function helperList() {
  const j = await helperApi("/containers");
  return (j.containers || []).map((o) => ({ id: o.id || o.name, name: o.name || "", status: o.state || o.status || "", ports: (o.ports || []).map(String), image: o.image || "", kind: "container" })).filter((c) => c.name);
}

// --- Proxmox VE ---
const PVET = {};
async function pveAuthC(base) {
  const { user, pass } = ctrLogin("proxmox");
  const key = CUR + "|" + base + "|" + user;
  const t = PVET[key];
  if (t && Date.now() - t.at < 60 * 60 * 1000) return t.h;
  const lg = await pveLogin(user, pass, base);
  if (lg.net) throw CtrErr("Can't reach Proxmox at " + base);
  if (!lg.ticket) throw CtrErr("Proxmox refused the saved login. Enter it again in Settings > This server.", "loginAgain");
  const h = { Cookie: "PVEAuthCookie=" + lg.ticket, CSRFPreventionToken: lg.csrf };
  PVET[key] = { h, at: Date.now() };
  return h;
}
async function pveApi(path, method = "GET", timeout = 10, what = "do that") {
  const base = platformBase("proxmox");
  for (let attempt = 0; attempt < 2; attempt++) {
    const h = await pveAuthC(base);
    let r;
    try {
      r = await http(base + "/api2/json" + path, { method, headers: method === "POST" ? { ...h, "Content-Type": "application/x-www-form-urlencoded" } : h, body: method === "POST" ? "" : null, timeout });
    } catch (e) {
      throw CtrErr("Can't reach Proxmox at " + base);
    }
    if (r.code === 401) {
      for (const k of Object.keys(PVET)) delete PVET[k];
      if (attempt === 0) continue;
      throw CtrErr("Proxmox refused the saved login. Enter it again in Settings > This server.", "loginAgain");
    }
    if (r.code === 403) throw CtrErr(`This Proxmox user isn't allowed to ${what}.`);
    if (r.code >= 300) throw CtrErr("Proxmox answered HTTP " + r.code);
    const j = jparse(r.body);
    return j ? j.data : null;
  }
}
async function pveList() {
  const arr = (await pveApi("/cluster/resources?type=vm", "GET", 10, "list the guests (needs VM.Audit)")) || [];
  const guests = arr.filter((o) => o.template !== 1 && (o.type === "lxc" || o.type === "qemu"));
  const out = await Promise.all(guests.map(async (o) => {
    let ips = [];
    if (o.status === "running") {
      try {
        if (o.type === "lxc") {
          ips = ((await pveApi(`/nodes/${enc(o.node)}/lxc/${o.vmid}/interfaces`, "GET", 4)) || []).flatMap((i) => [i.inet, i.inet6]);
        } else {
          const r = await pveApi(`/nodes/${enc(o.node)}/qemu/${o.vmid}/agent/network-get-interfaces`, "GET", 4);
          ips = ((r && r.result) || []).flatMap((i) => (i["ip-addresses"] || []).map((a) => a["ip-address"]));
        }
      } catch (e) {}
      ips = ips.filter(Boolean).map((x) => String(x).split("/")[0]).filter((x) => x && x !== "127.0.0.1" && x !== "::1");
    }
    return { id: `${o.node}/${o.type}/${o.vmid}`, name: o.name || `${o.type} ${o.vmid}`, status: o.status || "", ports: [], ips, kind: o.type };
  }));
  return out.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
}
async function pveAction(c, action) {
  const [node, type, vmid] = c.id.split("/");
  // Stop shuts the guest down cleanly; Force stop ("kill") is Proxmox's Stop, which pulls the plug
  const cmd = { start: "start", stop: "shutdown", kill: "stop" }[action] || "reboot";
  await pveApi(`/nodes/${enc(node)}/${type}/${vmid}/status/${cmd}`, "POST", 30, "start or stop guests (needs VM.PowerMgmt)");
}
// Proxmox keeps no console log of a guest: its recent Proxmox tasks and the log of the last one
async function pveLogs(c) {
  const [node, , vmid] = c.id.split("/");
  const tasks = (await pveApi(`/nodes/${enc(node)}/tasks?vmid=${vmid}&limit=20&source=all`, "GET", 10, "read tasks (needs Sys.Audit)")) || [];
  if (!tasks.length) return "No Proxmox tasks for this guest yet.\n(Proxmox keeps no console log of the guest itself.)";
  const d2 = (n) => String(n).padStart(2, "0");
  const f = (t) => { const d = new Date(t * 1000); return `${d.getFullYear()}-${d2(d.getMonth() + 1)}-${d2(d.getDate())} ${d2(d.getHours())}:${d2(d.getMinutes())}:${d2(d.getSeconds())}`; };
  let s = `Recent Proxmox tasks for ${c.name}:\n`;
  for (const t of tasks.slice().reverse()) s += `${f(t.starttime)}  ${String(t.type || "").padEnd(10)}  ${t.status || "running"}  ${t.user || ""}\n`;
  const lastT = tasks[0];
  const log = ((await pveApi(`/nodes/${enc(node)}/tasks/${enc(lastT.upid)}/log?limit=500`)) || []).map((x) => x.t).join("\n");
  return s + `\nLog of the last task (${lastT.type}):\n` + (log || "(empty)") + "\n\n(Proxmox keeps no console log of the guest itself.)";
}

// --- TrueNAS (apps, 24.10 and newer) ---
// Like truenasWs, plus: with collectMs, gathers the lines the last call (core.subscribe) sends for up to that long
async function tnRpc(base, user, pass, calls, collectMs = 0) {
  const url = base.replace(/^http/i, "ws") + "/api/current";
  const wv = new WebView();
  await wv.loadHTML("<html><body></body></html>");
  const js = `(function(){
    var url = ${JSON.stringify(url)}, user = ${JSON.stringify(user)}, pass = ${JSON.stringify(pass)}, calls = ${JSON.stringify(calls)}, collectMs = ${Number(collectMs) || 0};
    var done = false, id = 0, pending = {}, ws, results = [], events = [], connected = false, collecting = false, lastEv = 0;
    function finish(r){ if (done) return; done = true; r.connected = connected; r.results = results; r.events = events; try { ws.close(); } catch (e) {} completion(r); }
    setTimeout(function(){ finish(collecting ? { ok: true } : { error: "timeout" }); }, 15000 + collectMs);
    try { ws = new WebSocket(url); } catch (e) { finish({ error: String(e) }); return; }
    function call(method, params, cb){ var i = ++id; pending[i] = cb; ws.send(JSON.stringify({ jsonrpc: "2.0", id: i, method: method, params: params })); }
    function msg(e){ return (e && ((e.data && e.data.reason) || e.message)) || "error"; }
    ws.onerror = function(){ finish(collecting ? { ok: true } : { error: "connection" }); };
    ws.onclose = function(){ finish(collecting ? { ok: true } : { error: "closed" }); };
    ws.onmessage = function(e){
      var m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.id != null && pending[m.id]) { var cb = pending[m.id]; delete pending[m.id]; cb(m); return; }
      if (m.method === "collection_update" && m.params && m.params.fields) { events.push(String(m.params.fields.data || "")); lastEv = Date.now(); }
    };
    ws.onopen = function(){
      connected = true;
      call("auth.login", [user, pass], function(m){
        if (m.error || m.result !== true) { finish({ auth: true }); return; }
        var k = 0;
        (function next(){
          if (k >= calls.length) {
            if (!collectMs) { finish({ ok: true }); return; }
            collecting = true; lastEv = Date.now();
            var until = Date.now() + collectMs;
            var iv = setInterval(function(){ if (Date.now() > until || Date.now() - lastEv > 1200) { clearInterval(iv); finish({ ok: true }); } }, 100);
            return;
          }
          var c = calls[k];
          call(c[0], c[1], function(r){
            if (r.error) { finish({ error: msg(r.error) }); return; }
            results.push(r.result); k++; next();
          });
        })();
      });
    };
  })();`;
  try {
    return await wv.evaluateJavaScript(js, true);
  } catch (e) {
    return { error: String((e && e.message) || e) };
  }
}
function tnApp(o) {
  const w = o.active_workloads || {};
  const ports = [];
  for (const p of w.used_ports || []) for (const h of p.host_ports || []) if (h.host_port != null && !ports.includes(String(h.host_port))) ports.push(String(h.host_port));
  const meta = o.metadata || {};
  return { id: o.name, name: o.name, status: String(o.state || "").toLowerCase(), ports, kind: "app",
    sub: (w.container_details || []).map((c) => c.id).filter(Boolean), image: meta.name || "", icon: /^https?:/i.test(meta.icon || "") ? meta.icon : "" };
}
function tnErr(r, what) {
  if (r.auth) throw CtrErr("TrueNAS refused the saved login. Enter it again in Settings > This server.", "loginAgain");
  throw CtrErr(`TrueNAS couldn't ${what}: ${r.error || "no answer"}`);
}
const tnBasic = (u, p) => ({ Authorization: "Basic " + Data.fromString(`${u}:${p}`).toBase64String() });
async function tnList() {
  const { user, pass } = ctrLogin("truenas");
  const base = platformBase("truenas");
  const r = await tnRpc(base, user, pass, [["app.query", []]]);
  if (r.ok) return (r.results[0] || []).map(tnApp);
  if (r.connected) tnErr(r, "list its apps");
  // older TrueNAS (24.10): the REST API
  let rr;
  try {
    rr = await http(base + "/api/v2.0/app", { headers: tnBasic(user, pass) });
  } catch (e) {
    throw CtrErr("Can't reach TrueNAS at " + base);
  }
  if (rr.code === 401) throw CtrErr("TrueNAS refused the saved login. Enter it again in Settings > This server.", "loginAgain");
  if (rr.code === 404) throw CtrErr("This TrueNAS has no apps API. App controls need TrueNAS SCALE 24.10 or newer.");
  if (rr.code >= 300) throw CtrErr("TrueNAS answered HTTP " + rr.code);
  return (jparse(rr.body) || []).map(tnApp);
}
async function tnAction(c, action) {
  const { user, pass } = ctrLogin("truenas");
  const base = platformBase("truenas");
  // Restart redeploys the app, as TrueNAS's own Restart button does
  const m = { start: "app.start", stop: "app.stop" }[action] || "app.redeploy";
  const r = await tnRpc(base, user, pass, [[m, [c.id]]]);
  if (r.ok) return;
  if (r.connected) tnErr(r, `${action} ${c.name}`);
  let rr;
  try {
    rr = await http(`${base}/api/v2.0/app/${m.replace("app.", "")}`, { method: "POST", headers: { ...tnBasic(user, pass), "Content-Type": "application/json" }, body: JSON.stringify(c.id) });
  } catch (e) {
    throw CtrErr("Can't reach TrueNAS at " + base);
  }
  if (rr.code === 401) throw CtrErr("TrueNAS refused the saved login. Enter it again in Settings > This server.", "loginAgain");
  if (rr.code >= 300) throw CtrErr(`TrueNAS didn't accept the command (HTTP ${rr.code}).`);
}
async function tnLogs(c, lines) {
  const { user, pass } = ctrLogin("truenas");
  const base = platformBase("truenas");
  const sub = c.sub || [];
  if (!sub.length) return ctrRunning(c) ? `TrueNAS didn't list a container for ${c.name}.` : `${c.name} isn't running, so it has no containers to show logs for.`;
  let s = "";
  for (const cid of sub.slice(0, 4)) {
    const ev = "app.container_log_follow:" + JSON.stringify({ app_name: c.id, container_id: cid, tail_lines: lines });
    const r = await tnRpc(base, user, pass, [["core.subscribe", [ev]]], 6000);
    if (!r.ok) {
      if (!r.connected) throw CtrErr("Logs need TrueNAS 25.04 or newer (its WebSocket API).");
      tnErr(r, "show the logs");
    }
    if (sub.length > 1) s += `\u2500\u2500 container ${cid.slice(0, 12)} \u2500\u2500\n`;
    s += r.events.map((x) => (x.endsWith("\n") ? x : x + "\n")).join("");
  }
  return s;
}

// --- Synology DSM (Container Manager / Docker package) ---
const SYNOSID = {}; // one DSM session per server, kept 10 minutes (DSM keeps every login as a session)
const SESSION_MS = 10 * 60 * 1000;
async function synoSid(base) {
  const { user, pass } = ctrLogin("synology");
  const key = CUR + "|" + base + "|" + user;
  const c = SYNOSID[key];
  if (c && Date.now() - c.at < SESSION_MS) return c.sid;
  let j;
  try {
    const login = { api: "SYNO.API.Auth", method: "login", account: user, passwd: pass, session: "board", format: "sid" };
    j = await (await synoApi(base, "entry.cgi", { ...login, version: 6 })).loadJSON();
    if (j && !j.success && j.error && [102, 103, 104].includes(j.error.code)) j = await (await synoApi(base, "auth.cgi", { ...login, version: 3 })).loadJSON();
  } catch (e) {
    throw CtrErr("Can't reach Synology DSM at " + base);
  }
  const sid = j && j.data && j.data.sid;
  if (!sid) throw CtrErr("Synology refused the saved login. Enter it again in Settings > This server.", "loginAgain");
  SYNOSID[key] = { sid, at: Date.now() };
  return sid;
}
async function synoCall(api, method, params) {
  const base = platformBase("synology");
  let j = {};
  for (let attempt = 0; attempt < 2; attempt++) {
    const sid = await synoSid(base);
    try {
      const req = await synoApi(base, "entry.cgi", { api, version: 1, method, ...params, _sid: sid });
      req.timeoutInterval = 30;
      j = jparse((await req.loadString()) || "{}") || {};
    } catch (e) {
      throw CtrErr("Synology didn't answer");
    }
    // 106 / 107 / 119: the session ran out or was closed: log in again once
    if (attempt === 0 && !j.success && j.error && [106, 107, 119].includes(j.error.code)) {
      for (const k of Object.keys(SYNOSID)) delete SYNOSID[k];
      continue;
    }
    break;
  }
  if (!j.success) {
    const code = j.error && j.error.code;
    if (code === 105) throw CtrErr("This Synology account isn't an administrator.", "loginAgain");
    throw CtrErr(code === 102 ? "Container Manager (or the Docker package) isn't installed on this Synology." : `Synology didn't accept the command (error ${code}).`);
  }
  return j.data || {};
}
async function synoList() {
  const d = await synoCall("SYNO.Docker.Container", "list", { limit: -1, offset: 0, type: '"all"' });
  return (d.containers || []).map((o) => {
    const st = o.status || (o.State && o.State.Running ? "running" : "stopped");
    const ports = [];
    for (const p of o.port_bindings || o.Ports || []) {
      const h = String(p.host_port != null ? p.host_port : p.PublicPort != null ? p.PublicPort : "");
      if (h && h !== "0" && !ports.includes(h)) ports.push(h);
    }
    const n = String(o.name || "").replace(/^\//, "");
    return { id: n, name: n, status: String(st).toLowerCase(), ports, image: o.image || "", kind: "container" };
  }).filter((c) => c.name);
}
async function synoAction(c, action) {
  const name = { name: JSON.stringify(c.id) };
  if (action !== "restart") return synoCall("SYNO.Docker.Container", action, name);
  try {
    await synoCall("SYNO.Docker.Container", "restart", name);
  } catch (e) {
    await synoCall("SYNO.Docker.Container", "stop", name);
    await synoCall("SYNO.Docker.Container", "start", name);
  }
}
async function synoLogs(c, lines) {
  const d = await synoCall("SYNO.Docker.Container.Log", "get", { name: JSON.stringify(c.id), from: '""', to: '""', level: '""', keyword: '""', sort_dir: '"DESC"', offset: 0, limit: lines });
  return (d.logs || []).slice().reverse().map((x) => String(x.text || "").replace(/\s+$/, "")).join("\n");
}

// --- Unraid (Docker) ---
const UNRAIDS = {}; // one Unraid login per server, kept 10 minutes
const unraidRefused = (r) => r.code === 401 || r.code === 403 || (r.code >= 300 && r.code < 400 && /login/i.test(headerOf(r.headers, "Location")));
async function unraidSession(base) {
  const { user, pass } = ctrLogin("unraid");
  const key = CUR + "|" + base + "|" + user;
  const c = UNRAIDS[key];
  if (c && Date.now() - c.at < SESSION_MS) return c;
  let lg;
  try {
    lg = await http(base + "/login", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: formBody({ username: user || "root", password: pass }), follow: false });
  } catch (e) {
    throw CtrErr("Can't reach Unraid at " + base);
  }
  if (lg.code < 300 || lg.code >= 400) throw CtrErr("Unraid refused the saved login. Enter it again in Settings > This server.", "loginAgain");
  const cookie = lg.cookie || headerOf(lg.headers, "Set-Cookie").split(";")[0];
  let html = "";
  try {
    html = (await http(base + "/Docker", { headers: { Cookie: cookie } })).body;
  } catch (e) {}
  const m = html.match(/csrf_token["'\s]*[:=]\s*["']([0-9A-Za-z]{8,})["']/);
  if (!m) throw CtrErr("Logged in to Unraid, but couldn't read its security token.");
  return (UNRAIDS[key] = { cookie, csrf: m[1], at: Date.now() });
}
const unraidForget = () => { for (const k of Object.keys(UNRAIDS)) delete UNRAIDS[k]; };
// the list comes from Glances (its Containers plugin), which runs with access to Docker on most Unraid setups
async function unraidList() {
  if (!SET.monitoring) throw CtrErr("On Unraid the container list comes from Glances: turn on Monitoring in Settings > This server.", "monitoring");
  let raw;
  const pass = glancesPass();
  try {
    raw = await glancesRequest(SET, "containers", pass);
  } catch (e) {
    try {
      raw = await glancesRequest(SET, "docker", pass);
    } catch (e2) {
      throw CtrErr("Glances didn't list the containers. Glances needs access to Docker (map /var/run/docker.sock into the Glances container).");
    }
  }
  const arr = Array.isArray(raw) ? raw : (raw && raw.containers) || [];
  const list = arr.map((o) => {
    const name = String(o.name || o.Names || "").replace(/^\//, "");
    const img = Array.isArray(o.image) ? o.image[0] : o.image || "";
    return { id: name, name, status: String(o.status || o.Status || "").toLowerCase(), ports: [], image: String(img || ""), kind: "container" };
  }).filter((c) => c.name);
  if (!list.length) throw CtrErr("Glances lists no containers. Glances needs access to Docker (map /var/run/docker.sock into the Glances container).");
  return list;
}
// what Unraid's Docker page sends for Start / Stop / Restart
async function unraidAction(c, action) {
  const base = platformBase("unraid");
  let r;
  for (let attempt = 0; attempt < 2; attempt++) {
    const s = await unraidSession(base);
    try {
      r = await http(base + "/plugins/dynamix.docker.manager/include/Events.php", { method: "POST", headers: { Cookie: s.cookie, "Content-Type": "application/x-www-form-urlencoded" },
        body: formBody({ action, container: c.id, csrf_token: s.csrf }), timeout: 120, follow: false });
    } catch (e) {
      throw CtrErr("Can't reach Unraid at " + base);
    }
    if (attempt === 0 && unraidRefused(r)) { unraidForget(); continue; }
    break;
  }
  if (unraidRefused(r)) { unraidForget(); throw CtrErr("Unraid refused the saved login. Enter it again in Settings > This server.", "loginAgain"); }
  if (r.code >= 300) throw CtrErr(`Unraid didn't accept the command (HTTP ${r.code}).`);
  const b = r.body.trim();
  if (b && !/success/i.test(b) && /error|no such|not found/i.test(b)) throw CtrErr("Unraid: " + b.slice(0, 200));
}
// what Unraid's Docker page shows for Logs: a log window (ttyd) running "docker logs". A browser can't send a cookie
// with a WebSocket, so a hidden web view opens Unraid's own page, logs in there and opens the log window.
async function unraidLogs(c, lines) {
  const base = platformBase("unraid");
  const { user, pass } = ctrLogin("unraid");
  const wv = new WebView();
  try {
    await wv.loadURL(base + "/login");
  } catch (e) {
    throw CtrErr("Can't reach Unraid at " + base + (/^https/i.test(base) ? " (the log window needs a certificate the iPhone trusts, or plain http)" : ""));
  }
  const js = `(function(){
    var user = ${JSON.stringify(user || "root")}, pass = ${JSON.stringify(pass)}, name = ${JSON.stringify(c.id)}, lines = ${Number(lines) || 300};
    var out = "", done = false, last = Date.now();
    function finish(r){ if (done) return; done = true; r.text = out; completion(r); }
    setTimeout(function(){ finish(out ? {} : { error: "timeout" }); }, 14000);
    function form(o){ return Object.keys(o).map(function(k){ return encodeURIComponent(k) + "=" + encodeURIComponent(o[k]); }).join("&"); }
    fetch("/login", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: form({ username: user, password: pass }), credentials: "include" })
      .then(function(){ return fetch("/Docker", { credentials: "include" }); })
      .then(function(r){ return r.text(); })
      .then(function(html){
        var m = /csrf_token["'\\s]*[:=]\\s*["']([0-9A-Za-z]{8,})["']/.exec(html);
        if (!m) { finish({ auth: true }); return; }
        return fetch("/webGui/include/OpenTerminal.php?tag=docker&name=" + encodeURIComponent(name) + "&more=.log&csrf_token=" + m[1], { credentials: "include" })
          .then(function(){ return new Promise(function(res){ setTimeout(res, 700); }); })
          .then(function(){
            var ws = new WebSocket(location.origin.replace(/^http/, "ws") + "/logterminal/" + encodeURIComponent(name) + ".log/ws", ["tty"]);
            ws.binaryType = "arraybuffer";
            ws.onopen = function(){ ws.send(JSON.stringify({ AuthToken: "", columns: 160, rows: 60 })); };
            ws.onmessage = function(e){
              var t = typeof e.data === "string" ? e.data : new TextDecoder().decode(e.data);
              if (t.charAt(0) === "0") out += t.slice(1);
              last = Date.now();
            };
            ws.onerror = function(){ finish(out ? {} : { error: "connection" }); };
            ws.onclose = function(){ finish({}); };
            var until = Date.now() + 7000;
            var iv = setInterval(function(){ if (Date.now() > until || (out && Date.now() - last > 1200)) { clearInterval(iv); try { ws.close(); } catch (x) {} finish({}); } }, 100);
          });
      })
      .catch(function(e){ finish({ error: String(e) }); });
  })();`;
  let r;
  try {
    r = await wv.evaluateJavaScript(js, true);
  } catch (e) {
    r = { error: String((e && e.message) || e) };
  }
  if (r && r.auth) throw CtrErr("Unraid refused the saved login. Enter it again in Settings > This server.", "loginAgain");
  if (!(r && r.text) && r && r.error) throw CtrErr(`Unraid didn't open the log (${r.error}).`);
  return String((r && r.text) || "").split("\n").slice(-lines).join("\n");
}

// --- one entry point per action ---
async function ctrList() {
  switch (SET.platform) {
    case "proxmox": return pveList();
    case "truenas": return tnList();
    case "synology": return synoList();
    case "unraid": return unraidList();
    case "omv": case "linux": return helperList();
    default: throw CtrErr("Pick your server type first: Settings > This server > Server type.");
  }
}
async function ctrAction(c, action) {
  if (action === "kill" && SET.platform !== "proxmox") throw CtrErr("Force stop is only for Proxmox guests.");
  switch (SET.platform) {
    case "proxmox": return pveAction(c, action);
    case "truenas": return tnAction(c, action);
    case "synology": return synoAction(c, action);
    case "unraid": return unraidAction(c, action);
    default: return helperApi(`/containers/${enc(c.id)}/${action}`, "POST", 120);
  }
}
async function ctrLogs(c, lines = 300) {
  let t;
  switch (SET.platform) {
    case "proxmox": t = await pveLogs(c); break;
    case "truenas": t = await tnLogs(c, lines); break;
    case "synology": t = await synoLogs(c, lines); break;
    case "unraid": t = await unraidLogs(c, lines); break;
    default: t = (await helperApi(`/containers/${enc(c.id)}/logs?lines=${lines}`)).text || "";
  }
  return lastLines(t, lines);
}

// ---------- Auto logo: the dashboard-icons logo for a name ----------
// Used by "Auto" in the add / edit form and by every "Pick from ...", so both find the same logo.
// dashboard-icons logos have no background, so they're preferred to the icon the server gives (TrueNAS and ZimaOS
// store icons often have a square background, and some are SVG files); that one is only used when there's none.
// The collection's file list (tree.json, plus the aliases in metadata.json) is downloaded once a week, so names
// match loosely ("AdGuardHome" finds adguard-home.png). Without the list, the likeliest names are checked one by one.
const LOGO_REPO = "https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/";
let LOGO_INDEX = null;
let LOGO_TRIED = 0;
const logoSlug = (x) => String(x || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const logoNorm = (x) => String(x || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const LOGO_SUFFIX = /-(server|media-server|ce|ee|oss|app|docker|web|webui|ui|official|community|stable|latest|nightly|beta|lts|aio|ls\d*)$/;
function logoCandidates(names) {
  const out = [];
  const firsts = [];
  const add = (x) => { if (!out.includes(x)) out.push(x); };
  for (const n of names) {
    const s = logoSlug(n);
    if (s.length < 2) continue;
    add(s);
    let t = s;
    for (;;) { const u = t.replace(LOGO_SUFFIX, ""); if (u === t || u.length < 2) break; t = u; add(t); }
    const w = s.split("-")[0];
    if (w.length >= 4 && w !== s) firsts.push(w);
  }
  firsts.forEach(add);
  return out;
}
// every *.png name in tree.json (light / dark variants only when there's no plain one), plus metadata.json's aliases
function buildLogoIndex(tree, meta) {
  const pngs = [];
  (function walk(x) {
    if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === "object") Object.values(x).forEach(walk);
    else if (typeof x === "string" && /\.png$/i.test(x)) { const b = x.split("/").pop().slice(0, -4); if (!pngs.includes(b)) pngs.push(b); }
  })(tree);
  const m = {};
  const variant = /-(light|dark)$/;
  const put = (k, v) => { if (!(k in m)) m[k] = v; };
  pngs.filter((b) => !variant.test(b)).forEach((b) => put(logoNorm(b), b));
  pngs.filter((b) => variant.test(b)).forEach((b) => { put(logoNorm(b), b); put(logoNorm(b.replace(variant, "")), b); });
  if (meta && typeof meta === "object") {
    for (const k of Object.keys(meta)) {
      if (!pngs.includes(k)) continue;
      for (const a of (meta[k] && meta[k].aliases) || []) if (String(a).trim()) put(logoNorm(a), k);
    }
  }
  return m;
}
function logoIndexPath() {
  const fm = FileManager.local();
  return fm.joinPath(fm.documentsDirectory(), "board-logo-index.json");
}
async function logoIndex() {
  if (LOGO_INDEX) return LOGO_INDEX;
  const fm = FileManager.local();
  const p = logoIndexPath();
  const fromFile = (maxAge) => {
    try {
      if (!fm.fileExists(p) || Date.now() - fm.modificationDate(p).getTime() > maxAge) return null;
      const o = JSON.parse(fm.readString(p));
      const m = buildLogoIndex(o.tree, o.meta);
      return Object.keys(m).length >= 50 ? (LOGO_INDEX = m) : null;
    } catch (e) {
      return null;
    }
  };
  const fresh = fromFile(7 * 24 * 3600 * 1000);
  if (fresh) return fresh;
  if (Date.now() - LOGO_TRIED < 10 * 60 * 1000) return fromFile(Infinity);
  LOGO_TRIED = Date.now();
  try {
    const t = await http(LOGO_REPO + "tree.json", { timeout: 15 });
    const tree = t.code < 300 ? jparse(t.body) : null;
    if (!tree) return fromFile(Infinity);
    let meta = null;
    try { const r = await http(LOGO_REPO + "metadata.json", { timeout: 15 }); if (r.code < 300) meta = jparse(r.body); } catch (e) {}
    const m = buildLogoIndex(tree, meta);
    if (Object.keys(m).length < 50) return fromFile(Infinity);
    try { fm.writeString(p, JSON.stringify({ tree, meta })); } catch (e) {}
    return (LOGO_INDEX = m);
  } catch (e) {
    return fromFile(Infinity);
  }
}
function pickLogo(names, idx) {
  for (const c of logoCandidates(names)) if (idx[logoNorm(c)]) return idx[logoNorm(c)];
  return null;
}
// a working image at this URL?
async function logoExists(url) {
  try {
    const r = new Request(url);
    r.timeoutInterval = 8;
    const img = await r.loadImage();
    return !!(img && img.size && img.size.width > 0) && !((r.response && r.response.statusCode) >= 400);
  } catch (e) {
    return false;
  }
}
// at most 4 lookups at once (Pick from adds many buttons together)
let LOGO_BUSY = 0;
async function autoLogo(names, serverIcon = "") {
  while (LOGO_BUSY >= 4) await sleepMs(50);
  LOGO_BUSY++;
  try {
    const idx = await logoIndex();
    if (idx) {
      const b = pickLogo(names, idx);
      if (b) return LOGO_CDN + b + ".png";
    } else {
      for (const c of logoCandidates(names).slice(0, 6)) if (await logoExists(LOGO_CDN + c + ".png")) return LOGO_CDN + c + ".png";
    }
    return /^https?:/i.test(serverIcon) && (await logoExists(serverIcon)) ? serverIcon : "";
  } finally {
    LOGO_BUSY--;
  }
}

// "Sonarr" -> "Sonarr 2", "Sonarr 3" ... when the name is taken (names are 24 characters at most)
function uniqueName(name0, used) {
  const name = String(name0).trim().slice(0, 24);
  if (!used.has(name.toLowerCase())) return name;
  for (let k = 2; ; k++) {
    const tail = " " + k;
    const c = name.slice(0, 24 - tail.length).replace(/\s+$/, "") + tail;
    if (!used.has(c.toLowerCase())) return c;
  }
}

// ---------- The page asks, Scriptable answers (rpc://) ----------
// Apps / containers cached for 20 s per server and settings, like the Android app
let CTRS = null;
async function loadCtrs(force) {
  const key = CUR + "|" + JSON.stringify(SET);
  if (!force && CTRS && CTRS.key === key && Date.now() - CTRS.at < 20000) return CTRS;
  const zima = SET.platform === "zimaos";
  try {
    const list = zima ? await zApps() : await ctrList();
    const updates = zima ? await zUpdates().catch(() => []) : [];
    CTRS = { key, at: Date.now(), list, updates };
  } catch (e) {
    CTRS = { key, at: Date.now(), err: { msg: e.message || String(e), fix: e.fix || null } };
  }
  return CTRS;
}
const ctrSupported = () => SET.platform === "zimaos" || CTR_TYPES.includes(SET.platform);
// The app / container each button was last linked to, kept in board-ctr-links.json. A stopped one can drop out of the
// server's list (Glances on Unraid lists only running containers) or lose the published port it was matched by, and
// without this its menu would have no Start.
let CTR_SEEN = null;
function ctrSeenPath() {
  const fm = FileManager.local();
  return fm.joinPath(fm.documentsDirectory(), "board-ctr-links.json");
}
function ctrSeen() {
  if (CTR_SEEN) return CTR_SEEN;
  try {
    const fm = FileManager.local();
    CTR_SEEN = fm.fileExists(ctrSeenPath()) ? JSON.parse(fm.readString(ctrSeenPath())) || {} : {};
  } catch (e) {
    CTR_SEEN = {};
  }
  return CTR_SEEN;
}
function ctrSeenSave() {
  try { FileManager.local().writeString(ctrSeenPath(), JSON.stringify(CTR_SEEN || {})); } catch (e) {}
}
const ctrSeenKey = (svId) => CUR + "|" + SET.platform + "|" + svId;
// the button's app / container: matched in the list, else the one it was linked to last (shown as stopped)
function ctrForButton(sv, cache) {
  if (!sv) return null;
  const seen = ctrSeen();
  const key = ctrSeenKey(sv.id);
  const c = ctrForService(sv, cache);
  if (c) {
    if (JSON.stringify(seen[key]) !== JSON.stringify(c)) { seen[key] = c; ctrSeenSave(); }
    return c;
  }
  const old = seen[key];
  if (!old || (sv.ctr && sv.ctr !== old.id && sv.ctr !== old.name) || (sv.zima && sv.zima !== old.id)) return null;
  return { ...old, status: "stopped", gone: true };
}
// an app / container by id: in the list, else one a button was linked to (it may be stopped and not listed)
function ctrById(cache, cid) {
  const c = (cache.list || []).find((x) => x.id === cid);
  if (c) return c;
  const pre = CUR + "|" + SET.platform + "|";
  const seen = ctrSeen();
  for (const k of Object.keys(seen)) if (k.startsWith(pre) && seen[k] && seen[k].id === cid) return { ...seen[k], status: "stopped", gone: true };
  return null;
}
function ctrForget(cid) {
  const seen = ctrSeen();
  const pre = CUR + "|" + SET.platform + "|";
  let changed = false;
  for (const k of Object.keys(seen)) if (k.startsWith(pre) && seen[k] && seen[k].id === cid) { delete seen[k]; changed = true; }
  if (changed) ctrSeenSave();
}
function serviceById(id) {
  return getServices(true).find((s) => s.id === id) || null;
}
function ctrForService(sv, cache) {
  if (!sv || !cache.list) return null;
  return SET.platform === "zimaos" ? zAppFor(sv, cache.list, serverHostOf(SET)) : ctrMatch(sv, cache.list, serverHostOf(SET));
}
// what the page gets for an app / container
function ctrOut(c, updates) {
  if (!c) return null;
  if (SET.platform === "zimaos") {
    return { id: c.id, name: c.title, label: "ZimaOS app", running: zRunning(c), known: true, status: c.status || "stopped", controllable: c.controllable,
      update: c.controllable && (updates || []).includes(String(c.storeId || c.id).toLowerCase()), zima: true, icon: c.icon, port: c.port };
  }
  return { id: c.id, name: c.name, title: ctrTitle(c), label: ctrLabel(c), running: ctrRunning(c), known: !!c.status, status: c.status, controllable: true,
    kind: c.kind, where: SET.platform === "proxmox" ? (c.kind === "qemu" ? "VM" : "LXC") + " \u00B7 " + (ownAddr(c) || "address not known") : webPort(c) ? "port " + webPort(c) : "no port known" };
}

async function addPicked(ids) {
  const cache = await loadCtrs(false);
  if (!cache.list) throw new Error(cache.err ? cache.err.msg : "Couldn't list them");
  const host = serverHostOf(SAVED) || "localhost";
  const zima = SET.platform === "zimaos";
  const items = cache.list.filter((c) => ids.includes(c.id));
  const logos = await Promise.all(items.map((c) => (zima ? autoLogo([c.title, c.id], c.icon) : autoLogo([ctrTitle(c), c.name, String(c.image || "").split("/").pop().split(":")[0].split("@")[0]], c.icon))));
  const data = loadData();
  const used = new Set(getServices(true).map((s) => s.name.trim().toLowerCase()));
  const t = Date.now();
  items.forEach((c, n) => {
    const logo = logos[n] || "";
    let item;
    if (zima) {
      item = { name: uniqueName(c.title, used), port: c.port, icon: "\uD83D\uDCE6", logo, custom: true, zima: c.id, app: c.id, url: zAppUrl(c, host), auto: !c.host };
    } else {
      const guest = c.kind === "lxc" || c.kind === "qemu";
      const port = guest ? "" : webPort(c);
      item = { ...makeCustom({ name: uniqueName(ctrTitle(c), used), scheme: webScheme(port), addr: guest ? ownAddr(c) || c.name : "", port, logo }), icon: "\uD83D\uDCE6", ctr: c.id };
    }
    used.add(item.name.toLowerCase());
    item.id = `c:${t}-${n}`;
    data.custom.push(item);
    clearLogoFail(logo);
  });
  saveData(data);
  return items.length;
}

// the last deleted button and where it was, so Undo can put it back (for a minute)
let TRASH = null;
function deleteButton(id) {
  const data = loadData();
  const t = {
    server: CUR, id, at: Date.now(), order: data.order.indexOf(id), worder: data.widgetOrder.indexOf(id), whidden: data.widgetHidden.includes(id),
    groups: data.groups.filter((g) => g.members.includes(id)).map((g) => [g.id, g.members.indexOf(id)]),
  };
  if (id.startsWith("b:")) {
    t.builtin = true;
    t.edit = data.edits[id] || null;
    delete data.edits[id];
    if (!data.hidden.includes(id)) data.hidden.push(id);
  } else {
    t.index = data.custom.findIndex((c) => c.id === id);
    t.item = t.index >= 0 ? data.custom[t.index] : null;
    data.custom = data.custom.filter((c) => c.id !== id);
  }
  data.groups.forEach((g) => (g.members = g.members.filter((x) => x !== id)));
  saveData(data);
  TRASH = t;
  statusDirty = true;
}
function undoDelete(id) {
  const t = TRASH;
  if (!t || t.id !== id || t.server !== CUR || Date.now() - t.at > 60 * 1000) return false;
  TRASH = null;
  const data = loadData();
  const putAt = (arr, i, x) => {
    const a = arr.slice();
    a.splice(i < 0 ? a.length : Math.min(i, a.length), 0, x);
    return a;
  };
  if (t.builtin) {
    data.hidden = data.hidden.filter((x) => x !== id);
    if (t.edit) data.edits[id] = t.edit;
  } else if (t.item && !data.custom.some((c) => c.id === id)) data.custom = putAt(data.custom, t.index, t.item);
  if (t.order >= 0 && !data.order.includes(id)) data.order = putAt(data.order, t.order, id);
  if (t.worder >= 0 && !data.widgetOrder.includes(id)) data.widgetOrder = putAt(data.widgetOrder, t.worder, id);
  if (t.whidden && !data.widgetHidden.includes(id)) data.widgetHidden.push(id);
  for (const [gid, k] of t.groups) {
    const g = data.groups.find((x) => x.id === gid);
    if (g && !g.members.includes(id)) g.members.splice(Math.min(k, g.members.length), 0, id);
  }
  saveData(data);
  statusDirty = true;
  return true;
}

// ZimaOS App Store: the installed app for a store id
const zFromStore = (list, sid) => (list || []).find((a) => String(a.storeId).toLowerCase() === String(sid).toLowerCase() || String(a.id).toLowerCase() === String(sid).toLowerCase()) || null;

function linkCtr(id, ctr) {
  const data = loadData();
  if (String(id).startsWith("b:")) data.edits[id] = { ...(data.edits[id] || {}), ctr };
  else {
    const i = data.custom.findIndex((c) => c.id === id);
    if (i >= 0) data.custom[i] = { ...data.custom[i], ctr };
  }
  saveData(data);
}

async function rpcOp(d) {
  switch (d.op) {
    // the hold menu: the app / container behind a button
    case "ctrFor": {
      if (!ctrSupported()) return { ok: true, none: true };
      // always the current state: the list may be from before a Stop or Start
      const cache = await loadCtrs(true);
      if (cache.err) return { ok: false, err: cache.err };
      return { ok: true, c: ctrOut(ctrForButton(serviceById(d.id), cache), cache.updates) };
    }
    // + > Pick from ..., and Pick its container: everything on the server
    case "ctrList": {
      const cache = await loadCtrs(true);
      if (cache.err) return { ok: false, err: cache.err };
      const taken = new Set(getServices(true).map((s) => ctrForService(s, cache)).filter(Boolean).map((c) => c.id));
      const list = cache.list.map((c) => ({ ...ctrOut(c, cache.updates), has: taken.has(c.id) }))
        .sort((a, b) => (a.running === b.running ? (a.title || a.name).toLowerCase().localeCompare((b.title || b.name).toLowerCase()) : a.running ? -1 : 1));
      return { ok: true, list };
    }
    case "ctrAction": {
      if (!["start", "stop", "restart", "kill", "update"].includes(d.action)) return { ok: false, msg: "Unknown command" };
      const cache = await loadCtrs(false);
      const c = ctrById(cache, d.cid);
      if (!c) return { ok: false, msg: "It's no longer on the server. Try again." };
      const name = SET.platform === "zimaos" ? c.title : c.name;
      try {
        if (SET.platform === "zimaos") {
          if (d.action === "update") zData(await zCall(`/v2/app_management/compose/${enc(c.id)}`, "PATCH", "", 300, true));
          else zData(await zCall(`/v2/app_management/compose/${enc(c.id)}/status`, "PUT", JSON.stringify(d.action), 60));
        } else await ctrAction(c, d.action);
      } catch (e) {
        return { ok: false, msg: e.message || String(e) };
      }
      statusDirty = true;
      // wait (up to 20 s) until the server shows the new state, so the menu shows the right buttons next time
      const zima = SET.platform === "zimaos";
      const isOn = (x) => !!x && !x.gone && (zima ? zRunning(x) : ctrRunning(x));
      for (let i = 0; i < (d.action === "update" ? 1 : 10); i++) {
        await sleepMs(i === 0 ? 1500 : 2000);
        const now = await loadCtrs(true);
        if (d.action === "update" || now.err) break;
        const x = (now.list || []).find((y) => y.id === c.id);
        if (d.action === "stop" || d.action === "kill" ? !isOn(x) : isOn(x)) break;
      }
      return { ok: true, msg: name + " " + ({ start: "started", stop: "stopped", kill: "force stopped", update: "is updating" }[d.action] || "restarted") };
    }
    case "ctrLogs": {
      const cache = await loadCtrs(false);
      const c = ctrById(cache, d.cid);
      if (!c) return { ok: false, text: "It's no longer on the server." };
      try {
        const text = SET.platform === "zimaos"
          ? lastLines(String(zData(await zCall(`/v2/app_management/compose/${enc(c.id)}/logs?lines=300`, "GET", null, 20)) || ""), 300)
          : await ctrLogs(c, 300);
        return { ok: true, text: text || "(no log lines)" };
      } catch (e) {
        return { ok: false, text: e.message || String(e) };
      }
    }
    case "ctrAdd": {
      const n = await addPicked(d.ids || []);
      statusDirty = true;
      return { ok: true, n, reload: true };
    }
    case "ctrLink": {
      linkCtr(d.id, d.cid || "");
      return { ok: true, reload: true };
    }
    // ZimaOS: the apps the App Store has a newer version of
    case "zUpdates": {
      const cache = await loadCtrs(!!d.force);
      if (cache.err || SET.platform !== "zimaos") return { ok: true, list: [] };
      const list = cache.list.filter((a) => a.controllable && cache.updates.includes(String(a.storeId || a.id).toLowerCase())).map((a) => ctrOut(a, cache.updates));
      return { ok: true, list };
    }
    // ZimaOS App Store: the list, Install (then wait for it and add a button), Uninstall
    case "zStore": {
      if (SET.platform !== "zimaos") return { ok: false, err: { msg: "The App Store needs the server type ZimaOS (Settings > This server)." } };
      try {
        const list = await zStore();
        const cache = await loadCtrs(false);
        for (const a of list) if (zFromStore(cache.list, a.id)) a.installed = true;
        return { ok: true, list };
      } catch (e) {
        return { ok: false, err: { msg: e.message || "ZimaOS didn't list its App Store.", fix: e.fix || null } };
      }
    }
    case "zInstall": {
      try {
        await zInstall(d.sid);
        return { ok: true };
      } catch (e) {
        return { ok: false, msg: e.message || String(e) };
      }
    }
    // checks the app list every 5 s (up to 10 minutes) until the app runs
    case "zWait": {
      const until = Date.now() + 10 * 60 * 1000;
      const srv = CUR;
      let app = null;
      while (Date.now() < until) {
        await sleepMs(5000);
        // another server is on screen now: its app list isn't this one, so stop here
        if (CUR !== srv) return { ok: true, msg: d.title + " is still installing on the other server. Add its button there with + > Pick from ZimaOS apps." };
        const cache = await loadCtrs(true);
        app = zFromStore(cache.list, d.sid);
        if (app && zRunning(app)) break;
      }
      if (!app) return { ok: false, msg: d.title + " isn't installed yet. Check the ZimaOS App Store." };
      const cache = await loadCtrs(false);
      const taken = new Set(getServices(true).map((s) => ctrForService(s, cache)).filter(Boolean).map((c) => c.id));
      if (d.add && !taken.has(app.id)) {
        await addPicked([app.id]);
        statusDirty = true;
        return { ok: true, msg: d.title + " installed and added as a button", reload: true };
      }
      return { ok: true, msg: d.title + " installed" };
    }
    case "zUninstall": {
      const cache = await loadCtrs(false);
      const c = (cache.list || []).find((x) => x.id === d.cid);
      if (!c) return { ok: false, msg: "It's no longer on the server." };
      try {
        await zUninstall(c.id, !!d.data);
        ctrForget(c.id);
      } catch (e) {
        return { ok: false, msg: e.message || "ZimaOS didn't uninstall " + c.title };
      }
      if (d.id) deleteButton(d.id);
      statusDirty = true;
      await sleepMs(1500);
      await loadCtrs(true);
      return { ok: true, msg: c.title + " uninstalled", reload: !!d.id };
    }
    case "logo": {
      return { ok: true, url: await autoLogo(d.names || [d.name], d.icon || "") };
    }
    case "undoDelete": {
      return undoDelete(String(d.id || "")) ? { ok: true, reload: true, msg: "Button is back" } : { ok: false, msg: "It can't be brought back any more." };
    }
    case "overview": {
      const st = readStore();
      const res = d.live
        ? await allServersNow()
        : st.servers.map((x) => ({ id: x.id, title: serverTitleOf(x.id, st), host: serverHostOf(serverSettingsOf(x.id, st) || {}), cached: true }));
      return {
        ok: true,
        cur: CUR,
        list: res.map((r) => ({
          id: r.id, title: r.title, host: r.host, reach: r.cached || !r.host ? null : !!r.reach, failover: !!r.failover, monitoring: !!r.monitoring,
          stats: r.stats ? { cpu: r.stats.cpu, ram: r.stats.ram, disk: r.stats.storage ? r.stats.storage.percent : null } : null,
          hist: historyOf(r.id), seen: r.cached || r.reach || !r.host ? "" : offlineLine(r.id),
        })),
      };
    }
    case "refresh": {
      statusDirty = true;
      REFRESH = true;
      return { ok: true };
    }
    case "p.ptUrl":
      return { ok: true, url: SET.portainerUrl || "" };
  }
  // 4.0: the Control tab, logs, languages, the setup guide
  if (typeof d.op === "string" && d.op.startsWith("p.")) return proOp(d);
  return { ok: false, msg: "Unknown request" };
}

// ---------- Import (Settings > Backup) ----------
let PENDING_IMPORT = null; // what importPeek read, until the page confirms
function parseExport(text) {
  try {
    const obj = JSON.parse(String(text || ""));
    return obj && obj.board && isObj(obj.data) ? obj.data : null;
  } catch (e) {
    return null;
  }
}
// a file from the Files picker (on the phone, or in iCloud Drive and maybe not downloaded yet)
async function readPicked(path) {
  try {
    const t = FileManager.local().readString(path);
    if (t != null) return t;
  } catch (e) {}
  const ic = FileManager.iCloud();
  if (!ic.isFileDownloaded(path)) await ic.downloadFileFromiCloud(path);
  return ic.readString(path);
}
// Where a server's saved logins can be sent: its type and every address that gets a login or password
function credTargets(st, sv) {
  const s = cleanSettings({ ...st.settings, ...(sv && sv.settings) });
  const out = [s.platform, serverHostOf(s), s.failover ? s.failoverHost : "", s.baseUrl ? hostOf(s.baseUrl) : ""];
  for (const k of PLATFORM_KEYS) if (s[PLATFORMS[k].url]) out.push(hostOf(s[PLATFORMS[k].url]));
  return out.map((x) => String(x).toLowerCase()).join("|");
}

// ---------- Settings sheet (gear icon): load / save / test / maintenance ----------
// d: { op, s (settings from the form), gpass (new Glances password), clearGpass, id }
async function settingsOp(d) {
  const data = loadData();
  // the drive and network lists from Glances, asked after Settings is open (Glances may take a while to answer)
  if (d.op === "lists") {
    const [fs, net] = SET.monitoring && serverHostOf(SET)
      ? await Promise.all([api("fs").catch(() => null), api("network").catch(() => null)])
      : [null, null];
    const mounts = Array.isArray(fs)
      ? fs
          .filter((x) => x && x.mnt_point && isRealDrive(x))
          .map((x) => ({ mnt: x.mnt_point, size: x.size || 0, used: x.used || 0, dev: String(x.device_name || "").split("/").pop() }))
      : null;
    const ifaces = Array.isArray(net)
      ? net.map((n) => n.interface_name).filter((n) => n && !SKIP_IFACE.test(n))
      : null;
    return { ok: true, mounts, ifaces };
  }
  if (d.op === "load") {
    let hasGpass = false;
    try {
      hasGpass = Keychain.contains(gpassKey());
    } catch (e) {}
    return {
      ok: true,
      s: SAVED,
      defaults: DEFAULTS,
      host: serverHostOf(SAVED),
      hasBuiltin: BUILTIN.length > 0,
      firstRun: !serverHostOf(SAVED),
      version: BOARD_VERSION,
      loadNote: LOAD_NOTE,
      readOnly: DATA_READONLY,
      mounts: null,
      ifaces: null,
      lists: !!(SET.monitoring && serverHostOf(SET)),
      hidden: data.hidden.map((id) => ({ id, name: id.replace(/^b:/, "") })),
      logins: Object.fromEntries(PLATFORM_KEYS.map((k) => [k, hasLogin(k)])),
      platforms: PLATFORMS,
      helperPort: HELPER_PORT,
      hasGpass,
      servers: readStore().servers.map((x, i) => ({ id: x.id, title: x.title || (i === 0 ? CONFIG.title : "SERVER " + (i + 1)), host: serverHostOf(serverSettingsOf(x.id) || {}) })),
      diag: {
        model: (() => { try { return Device.model(); } catch (e) { return ""; } })(),
        ios: (() => { try { return Device.systemVersion(); } catch (e) { return ""; } })(),
        samples: Object.values(readHistory()).reduce((n, l) => n + (Array.isArray(l) ? l.length : 0), 0),
        logs: readLogs().slice(-8).reverse().map((l) => ({ when: fmtWhen(l.t), w: l.w, m: l.m })),
      },
      alertLast: (() => {
        const l = readAlerts()._last;
        return l && l.t ? { when: fmtWhen(l.t), by: l.by } : null;
      })(),
    };
  }
  if (d.op === "diagCopy") {
    Pasteboard.copy(diagText());
    return { ok: true, msg: "Diagnostics copied (no addresses, passwords or keys)." };
  }
  if (d.op === "logClear") {
    LOGS = [];
    try { FileManager.local().writeString(logPath(), "[]"); } catch (e) {}
    return { ok: true, msg: "Problems list cleared." };
  }
  if (d.op === "alertTest") {
    const ok = await sendNote(CUR, { key: "test", title: "-board test notification", body: "Alerts work. You'll get one like this when a server you watch goes offline." });
    return ok
      ? { ok: true, msg: "Test notification sent. Nothing showed up? Allow notifications for Scriptable in the iPhone's Settings." }
      : { ok: false, error: "Couldn't send it. Allow notifications for Scriptable in the iPhone's Settings > Notifications." };
  }
  if (d.op === "save") {
    data.settings = cleanSettings(d.s);
    if (typeof d.title === "string" && d.title.trim()) data.title = d.title.trim().slice(0, 20);
    saveData(data);
    try {
      if (d.clearGpass && Keychain.contains(gpassKey())) Keychain.remove(gpassKey());
      if (d.gpass) Keychain.set(gpassKey(), d.gpass);
    } catch (e) {}
    applySettings();
    statusDirty = true;
    return { ok: true, msg: DATA_READONLY ? "Changed for now, but not kept: the settings file can't be saved (see About)" : "Settings saved" };
  }
  if (d.op === "test") {
    // tests the values in the form, saved or not
    let s = cleanSettings(d.s);
    const lines = [];
    if (!serverHostOf(s)) return { ok: true, lines: [{ ok: false, t: "Enter your server's IP or name first, e.g. 192.168.1.10" }] };
    const reach = await serverReachable(s, 4, getServices(false, false));
    lines.push(reach
      ? { ok: true, t: `Main server address: reachable (${reach} answered)` }
      : { ok: false, t: `Main server address: nothing answered at ${serverHostOf(s)} (check the address, and your VPN if you're away from home)`, fix: [["address", "Edit address"]] });
    // Failover: the failover address is tested too; with the main address down, the other tests use it
    if (s.failover && !s.failoverHost) lines.push({ ok: false, t: "Failover: enter the failover server address, or switch Failover off", fix: [["failoverOff", "Switch Failover off"]] });
    else if (failoverReady(s)) {
      const fo = viaFailover(s);
      const foR = await serverReachable(fo, 4, getServices(false, true));
      lines.push(foR
        ? { ok: true, t: `Failover server address: reachable (${foR} answered)` }
        : { ok: false, t: `Failover server address: nothing answered at ${s.failoverHost} (fine if you're away from that network)`, fix: [["failoverOff", "Switch Failover off"]] });
      if (!reach && foR) s = fo;
    }
    if (s.monitoring) {
      const t0 = Date.now();
      try {
        const q = await glancesRequest(s, "quicklook", d.gpass || null);
        lines.push({ ok: true, t: `Glances: OK (${Date.now() - t0} ms${q && q.cpu_name ? ", " + q.cpu_name : ""})` });
      } catch (e) {
        // maybe it's the other Glances API version (distro packages are often Glances 3.x)
        const other = s.apiVersion === 4 ? 3 : 4;
        let otherOk = false;
        try {
          await glancesRequest({ ...s, apiVersion: other }, "quicklook", d.gpass || null);
          otherOk = true;
        } catch (e2) {}
        lines.push(
          otherOk
            ? { ok: false, t: `Glances: answers with API version ${other}, not ${s.apiVersion}.`, fix: [["api" + other, `Use API version ${other}`]] }
            : { ok: false, t: "Glances: no answer at " + glancesUrl(s) + " (check the address and that Glances runs with -w, or turn Monitoring off)" + (/HTTP 401/.test(String(e && e.message)) ? ". It asks for a password." : ""), fix: [["glances", "Edit Glances address"], ["monitoringOff", "Turn Monitoring off"]] }
        );
      }
    }
    lines.push(await testPower(s));
    return { ok: true, lines };
  }
  if (d.op === "login") {
    // Settings > This server > Enter login: check the login against the server (address from the form), then save it
    const P = d.platform;
    if (!DRIVERS[P]) return { ok: false, error: "This server type doesn't use a login." };
    const user = String(d.u || "").trim();
    const pass = String(d.p || "");
    if (!user || !pass) return { ok: false, error: "Enter a username and a password." };
    const s0 = cleanSettings(d.s);
    // checked over the address the server is reached over right now (main or failover)
    const s = onFailover() && failoverReady(s0) && serverHostOf(s0).toLowerCase() === serverHostOf(SAVED).toLowerCase() ? viaFailover(s0) : s0;
    const base = platformBase(P, s);
    const r = await DRIVERS[P](null, user, pass, base, s);
    if (!r.ok) {
      const why = r.msg || "no answer at " + base;
      return { ok: false, error: (r.net ? why + ". The login wasn't saved: try again when the server can be reached." : why) };
    }
    Keychain.set(loginKeys(P).user, user);
    Keychain.set(loginKeys(P).pass, pass);
    dropSessions();
    const extra = (String(r.msg || "").match(/\(([^)]*)\)\s*$/) || [])[1];
    return { ok: true, msg: `${PLATFORMS[P].login} login checked and saved` + (extra ? ` (${extra})` : "") };
  }
  if (d.op === "forget") {
    const P = PLATFORMS[d.platform] ? d.platform : SET.platform;
    forgetLogin(P);
    return { ok: true, msg: P === "linux" ? "Helper key forgotten" : PLATFORMS[P].login + " login forgotten" };
  }
  if (d.op === "helper") {
    // Linux power helper: keep the saved key (or save the new one made in the dashboard) and copy the setup command
    const s = cleanSettings(d.s);
    if (!hasLogin("linux")) {
      if (!/^[a-f0-9]{32,128}$/.test(String(d.key || ""))) return { ok: false, error: "Couldn't make a key. Try again." };
      Keychain.set(helperKey(), d.key);
    }
    Pasteboard.copy(helperSetupScript(Keychain.get(helperKey()), helperPort(s)));
    return { ok: true, msg: "Setup command copied. Paste it into an SSH session on the server.", hasKey: true };
  }
  if (d.op === "restore") {
    data.hidden = d.id ? data.hidden.filter((x) => x !== d.id) : [];
    saveData(data);
    statusDirty = true;
    return { ok: true, msg: d.id ? "Button restored" : "All buttons restored" };
  }
  if (d.op === "clearlogos") {
    const fm = FileManager.local();
    const dir = logoDir();
    for (const f of fm.listContents(dir)) fm.remove(fm.joinPath(dir, f));
    for (const k of Object.keys(logoB64)) delete logoB64[k];
    return { ok: true, msg: "Logo cache cleared. Logos download again now." };
  }
  if (d.op === "export" || d.op === "exportFile") {
    // every server, its buttons and layout, and the shared settings
    const text = JSON.stringify({ board: 2, exported: new Date().toISOString(), data: readStore() }, null, 2);
    if (d.op === "export") {
      Pasteboard.copy(text);
      return { ok: true, msg: "All servers' settings copied to the clipboard. Passwords are not included." };
    }
    let saved;
    try {
      saved = await DocumentPicker.exportString(text, "board-settings-" + new Date().toISOString().slice(0, 10) + ".json");
    } catch (e) {
      return { ok: false, error: "Not saved" + (e && e.message ? ": " + e.message : ".") };
    }
    if (Array.isArray(saved) && !saved.length) return { ok: false, error: "Not saved." };
    return { ok: true, msg: "All servers' settings saved to Files. Passwords are not included." };
  }
  // Import, step 1: read the clipboard or a file and say what it would replace
  if (d.op === "importPeek") {
    let text = "";
    if (d.src === "file") {
      let path = null;
      try {
        const paths = await DocumentPicker.open(["public.json", "public.plain-text", "public.text"]);
        path = Array.isArray(paths) ? paths[0] : paths;
      } catch (e) {}
      if (!path) return { ok: false, error: "No file picked." };
      try {
        text = await readPicked(path);
      } catch (e) {
        return { ok: false, error: "Couldn't read that file." };
      }
    } else text = Pasteboard.paste() || "";
    const imp = parseExport(text);
    PENDING_IMPORT = imp;
    if (!imp) return { ok: false, error: d.src === "file" ? "That file doesn't contain exported -board settings." : "The clipboard doesn't contain exported -board settings." };
    const mine = listServers().map((x) => x.title);
    if (Array.isArray(imp.servers)) {
      const names = imp.servers.filter((x) => isObj(x) && typeof x.id === "string").map((x, i) => x.title || (i === 0 ? CONFIG.title : "SERVER " + (i + 1)));
      const n = (k) => k + (k === 1 ? " server" : " servers");
      return { ok: true, title: "REPLACE EVERYTHING?",
        note: `It has ${n(names.length)}: ${names.join(", ") || "none"}. They replace your ${n(mine.length)} (${mine.join(", ")}) with all their buttons, stacks and layout. Saved logins are kept only for servers at the same address.` };
    }
    return { ok: true, title: "IMPORT SETTINGS?",
      note: `It's from an older -board with one server. It replaces the settings, buttons and layout of ${getTitle()}. Your other servers stay.` };
  }
  // Import, step 2: replace (after the page asked to confirm)
  if (d.op === "import") {
    const imp = PENDING_IMPORT;
    PENDING_IMPORT = null;
    if (!imp) return { ok: false, error: "Pick the settings to import again." };
    const old = readStore();
    if (Array.isArray(imp.servers)) {
      // every server (an export from this version): replaces all of them
      dataRaw = JSON.stringify(imp);
      const st = readStore();
      // a saved login stays only with a server at the same address (else it could be sent to another machine)
      for (const o of old.servers) {
        const n = st.servers.find((x) => x.id === o.id);
        if (!n || credTargets(st, n) !== credTargets(old, o)) forgetServerKeys(o.id);
      }
      writeStore(st);
      CUR = st.current;
    } else {
      // an export from before there were several servers: goes into the server shown now
      const before = credTargets(old, curServer(old));
      saveData({ ...imp, settings: { ...loadData().settings, ...(isObj(imp.settings) ? imp.settings : {}) } });
      const now = readStore();
      if (credTargets(now, curServer(now)) !== before) forgetServerKeys(CUR);
    }
    applySettings();
    statusDirty = true;
    return { ok: true, msg: "Settings imported", reload: true };
  }
  if (d.op === "reset") {
    data.order = [];
    data.widgetOrder = [];
    data.widgetHidden = [];
    data.groups = [];
    saveData(data);
    return { ok: true, msg: "Layout reset. Your own buttons are kept." };
  }
  return { ok: false, error: "Unknown request" };
}

// ---------- Service logos (downloaded once, shrunk, stored on the phone) ----------
const LOGO_SIZE = 96;          // stored size in pixels (small = light on memory and fast)
const LOGO_RETRY_HOURS = 12;   // a logo that failed to download is retried after this long

function logoDir() {
  const fm = FileManager.local();
  const dir = fm.joinPath(fm.documentsDirectory(), "board-logos");
  if (!fm.fileExists(dir)) fm.createDirectory(dir, true);
  return dir;
}

function logoKey(url) {
  let h = 5381;
  for (let i = 0; i < url.length; i++) h = ((h * 33) ^ url.charCodeAt(i)) >>> 0;
  return h.toString(36) + "-" + url.length.toString(36);
}

function logoPath(url) {
  return FileManager.local().joinPath(logoDir(), logoKey(url) + ".png");
}

function cachedLogo(url) {
  if (!url) return null;
  try {
    const fm = FileManager.local();
    const p = logoPath(url);
    return fm.fileExists(p) ? Image.fromFile(p) : null;
  } catch (e) {
    return null;
  }
}

// base64 of saved logos, kept in memory once read (every button update sends them to the dashboard)
const logoB64 = {};
function logoBase64(url) {
  if (!url) return null;
  if (logoB64[url]) return logoB64[url];
  try {
    const fm = FileManager.local();
    const p = logoPath(url);
    if (!fm.fileExists(p)) return null;
    return (logoB64[url] = fm.read(p).toBase64String());
  } catch (e) {
    return null;
  }
}

function clearLogoFail(url) {
  if (!url) return;
  try {
    const fm = FileManager.local();
    const f = logoPath(url) + ".fail";
    if (fm.fileExists(f)) fm.remove(f);
  } catch (e) {}
}

// Fit the logo inside a LOGO_SIZE square, keeping its shape and transparency
function shrinkLogo(img) {
  const w0 = img.size.width;
  const h0 = img.size.height;
  const scale = Math.min(1, LOGO_SIZE / Math.max(w0, h0));
  const w = Math.max(1, Math.round(w0 * scale));
  const h = Math.max(1, Math.round(h0 * scale));
  const side = Math.max(w, h);
  const dc = new DrawContext();
  dc.size = new Size(side, side);
  dc.opaque = false;
  dc.respectScreenScale = false;
  dc.drawImageInRect(img, new Rect((side - w) / 2, (side - h) / 2, w, h));
  return dc.getImage();
}

// Downloads a logo if it isn't saved yet. Returns true only when something new was saved.
async function fetchLogo(url, timeout) {
  if (!/^https?:\/\//i.test(url || "")) return false;
  const fm = FileManager.local();
  const p = logoPath(url);
  const fail = p + ".fail";
  if (fm.fileExists(p)) return false;
  if (fm.fileExists(fail)) {
    const age = Date.now() - fm.modificationDate(fail).getTime();
    if (age < LOGO_RETRY_HOURS * 3600 * 1000) return false;
  }
  try {
    const req = new Request(url);
    req.timeoutInterval = timeout;
    const img = await req.loadImage();
    fm.write(p, Data.fromPNG(shrinkLogo(img)));
    if (fm.fileExists(fail)) fm.remove(fail);
    return true;
  } catch (e) {
    try {
      fm.writeString(fail, String(Date.now()));
    } catch (err) {}
    return false;
  }
}

async function ensureLogos(list, timeout) {
  const urls = [...new Set(list.map((s) => s.logo).filter(Boolean))];
  const got = await Promise.all(urls.map((u) => fetchLogo(u, timeout)));
  return got.some(Boolean);
}

// Every logo any server uses (its buttons, edits of built-in buttons and stacks)
function allLogoUrls() {
  const out = BUILTIN.map((s) => s.logo);
  for (const sv of readStore().servers) {
    for (const c of Array.isArray(sv.custom) ? sv.custom : []) if (c) out.push(c.logo);
    for (const e of Object.values(isObj(sv.edits) ? sv.edits : {})) if (e) out.push(e.logo);
    for (const g of Array.isArray(sv.groups) ? sv.groups : []) if (g) out.push(g.logo);
  }
  return out.filter((u) => typeof u === "string" && u);
}

// Removes saved logos that no button of any server uses any more (after a logo URL was changed)
function pruneLogos() {
  try {
    const fm = FileManager.local();
    const dir = logoDir();
    const keep = new Set(allLogoUrls().map(logoKey));
    for (const f of fm.listContents(dir)) {
      if (!keep.has(f.split(".")[0])) fm.remove(fm.joinPath(dir, f));
    }
  } catch (e) {}
}

let logoBusy = false;
async function refreshLogos(wv) {
  if (logoBusy || !SET.useLogos) return;
  logoBusy = true;
  try {
    if (await ensureLogos(getServices(false).concat(loadData().groups), 8)) await pushServices(wv);
    pruneLogos();
  } catch (e) {}
  logoBusy = false;
}

// A button from the add / edit form. An empty address follows the server's (main) address (auto);
// addr2 is the failover address (only with Failover on; empty = the server's failover address).
function makeCustom(d) {
  const auto = !String(d.addr || "").trim();
  const item = { ...buildCustom({ ...d, addr: auto ? serverHostOf(SAVED) || "localhost" : d.addr }), auto };
  item.url2 = failoverReady(SAVED) && String(d.addr2 || "").trim() ? buildCustom({ ...d, addr: d.addr2 }).url : "";
  return item;
}

function buildCustom(d) {
  let addr = String(d.addr).trim();
  const m = addr.match(/^(https?):\/\//i);
  const scheme = m ? m[1].toLowerCase() : d.scheme === "https" ? "https" : "http";
  addr = addr.replace(/^https?:\/\//i, "");
  let path = "";
  const slash = addr.indexOf("/");
  if (slash >= 0) {
    path = addr.slice(slash);
    addr = addr.slice(0, slash);
  }
  const port = String(d.port || "").replace(/[^0-9]/g, "");
  return {
    name: String(d.name).trim().slice(0, 24),
    port,
    icon: "\uD83D\uDD17",
    logo: String(d.logo || "").trim(),
    custom: true,
    url: `${scheme}://${addr}${port ? ":" + port : ""}${path}`,
  };
}

function pushServices(wv) {
  return wv.evaluateJavaScript(`renderServices(${JSON.stringify(getPayload())})`, false);
}

// Set to true to see the home screen widget when running inside Scriptable
// (instead of the live dashboard).
const PREVIEW_WIDGET_IN_APP = false;

// ---------- API ----------
async function api(path) {
  return glancesRequest(SET, path);
}

function glancesPass() {
  try {
    if (Keychain.contains(gpassKey())) return Keychain.get(gpassKey());
  } catch (e) {}
  return CONFIG.password;
}

async function glancesRequest(set, path, pass, timeout) {
  const req = new Request(`${glancesUrl(set)}/api/${set.apiVersion}/${path}`);
  req.timeoutInterval = timeout || 5;
  if (set.username) {
    const token = Data.fromString(`${set.username}:${pass != null ? pass : glancesPass()}`).toBase64String();
    req.headers = { Authorization: `Basic ${token}` };
  }
  const j = await req.loadJSON();
  const code = req.response && req.response.statusCode;
  if (code && code >= 400) throw new Error(`Glances answered HTTP ${code}`);
  return j;
}

// opts.disks / opts.net = false skip what a view doesn't show (the small widget only has CPU and RAM).
// opts.fsMaxAge (ms) reuses the last drive list for that long (drive usage changes slowly).
let fsCache = null;
let fsTime = 0;
async function getStats(opts = {}) {
  const wantDisks = opts.disks !== false;
  const wantNet = opts.net !== false;
  const fsFresh = wantDisks && opts.fsMaxAge && fsCache && Date.now() - fsTime < opts.fsMaxAge;
  // quicklook returns CPU and RAM together (3 requests instead of 4)
  const [quick, fs, net] = await Promise.all([
    api("quicklook").catch(() => null),
    !wantDisks ? null : fsFresh ? fsCache : api("fs"),
    wantNet ? api("network") : null,
  ]);
  if (wantDisks && !fsFresh) {
    fsCache = fs;
    fsTime = Date.now();
  }
  let cpu, ram;
  if (quick && typeof quick.cpu === "number" && typeof quick.mem === "number") {
    cpu = quick.cpu;
    ram = quick.mem;
  } else {
    // fallback if quicklook is unavailable on your Glances
    const [c, m] = await Promise.all([api("cpu"), api("mem")]);
    cpu = c.total;
    ram = m.percent;
  }
  const disks = wantDisks ? pickDisks(fs) : [];
  return { cpu, ram, disks, storage: sumStorage(disks), net: wantNet ? pickNetwork(net) : { down: 0, up: 0 } };
}

// Total across all drives (drives that are the same filesystem are only counted once)
function sumStorage(disks) {
  if (!disks.length) return null;
  const seen = new Set();
  let used = 0;
  let size = 0;
  let free = 0;
  for (const d of disks) {
    const k = d.fstype === "zfs" ? driveKey({ device_name: d.device, fs_type: "zfs" }) : `${d.device}|${d.size}|${d.used}`;
    if (seen.has(k)) continue;
    seen.add(k);
    used += d.used || 0;
    size += d.size || 0;
    free += d.free ?? (d.size || 0) - (d.used || 0);
  }
  return { percent: size ? (used / size) * 100 : 0, used, size, free, count: seen.size };
}

// Mounts that aren't real drives: system folders, container layers, Proxmox's config and LXC file systems
const SKIP_MNT = /^\/(etc|run|dev|sys|proc|boot|snap|var\/lib\/(docker|lxcfs|containers)|var\/snap)(\/|$)/;
const SKIP_FSTYPE = /^(overlay|tmpfs|squashfs|devtmpfs|ramfs|nsfs|autofs|efivarfs|fuse|fuse\.lxcfs|fuse\.gvfsd-fuse|fuse\.portal|fusectl)$/;
// Virtual network interfaces (Docker, Proxmox VM / container taps and firewall bridges, Kubernetes, LXD)
const SKIP_IFACE = /^(lo|docker|veth|br-|virbr|tap|fwbr|fwpr|fwln|vnet|cali|flannel|cni|kube|lxcbr|lxdbr)/;

function isRealDrive(d) {
  return !SKIP_MNT.test(d.mnt_point || "") && !SKIP_FSTYPE.test(d.fs_type || "");
}

// The same storage seen at several mount points counts once. ZFS datasets (rpool/data, rpool/ROOT/pve-1, ...)
// all share their pool's space, so they count once per pool.
function driveKey(d) {
  const dev = String(d.device_name || "");
  return d.fs_type === "zfs" ? "zfs:" + dev.split("/")[0] : dev;
}

function pickDisks(fs, s = SET) {
  if (!Array.isArray(fs)) return [];
  let list = fs;
  if (s.diskMounts.length) {
    list = s.diskMounts
      .map((m) => fs.find((d) => d.mnt_point === m))
      .filter(Boolean);
  } else {
    const seen = new Set();
    // biggest first, so a ZFS pool is shown by its largest dataset
    list = fs
      .filter(isRealDrive)
      .sort((a, b) => b.size - a.size)
      .filter((d) => (seen.has(driveKey(d)) ? false : seen.add(driveKey(d))));
  }
  return list.slice(0, s.diskMounts.length ? 12 : s.maxDisks).map((d) => ({
    name: d.mnt_point === "/" ? "Root" : d.mnt_point.split("/").filter(Boolean).pop(),
    percent: d.percent,
    used: d.used,
    size: d.size,
    free: d.free,
    mnt: d.mnt_point,
    device: d.device_name,
    fstype: d.fs_type,
  }));
}

function pickNetwork(net, s = SET) {
  if (!Array.isArray(net)) return { down: 0, up: 0 };
  const skip = SKIP_IFACE;
  const total = (n) => (n.bytes_recv || n.rx || 0) + (n.bytes_sent || n.tx || 0);
  let iface = s.networkInterface
    ? net.find((n) => n.interface_name === s.networkInterface)
    : net.filter((n) => !skip.test(n.interface_name)).sort((a, b) => total(b) - total(a))[0];
  if (!iface) return { down: 0, up: 0 };
  const dt = iface.time_since_update || 1;
  return {
    down: iface.bytes_recv_rate_per_sec ?? (iface.rx || 0) / dt,
    up: iface.bytes_sent_rate_per_sec ?? (iface.tx || 0) / dt,
  };
}

// ---------- Details for the expanded CPU / RAM / storage cards (fetched only while a card is open) ----------
let expanded = null;
let lastStats = null;

// ZimaOS: CPU power draw (watts) and its CPU temperature when Glances has none
async function zimaCpu(glancesTemp) {
  if (SET.platform !== "zimaos" || !hasLogin("zimaos")) return {};
  try {
    const z = await zSys();
    const o = {};
    if (z.watts != null) o.watts = z.watts;
    if (glancesTemp == null && z.temp != null) o.temp = z.temp;
    return o;
  } catch (e) {
    return {};
  }
}

// Containers as Glances sees them (Glances 4: containers, Glances 3: docker), kept for 10 s
let GL_CTRS = null;
async function glancesContainers() {
  const key = CUR + "|" + glancesUrl(SET);
  if (GL_CTRS && GL_CTRS.key === key && Date.now() - GL_CTRS.at < 10000) return GL_CTRS.list;
  const names = SET.apiVersion >= 4 ? ["containers", "docker"] : ["docker", "containers"];
  let raw = null;
  for (const n of names) {
    try {
      raw = await api(n);
      if (raw) break;
    } catch (e) {}
  }
  const arr = Array.isArray(raw) ? raw : raw && Array.isArray(raw.containers) ? raw.containers : [];
  const num = (v) => (typeof v === "number" && isFinite(v) ? v : isObj(v) ? Number(v.total != null ? v.total : v.usage) || 0 : Number(v) || 0);
  const list = arr
    .map((o) => ({
      name: String(o.name || o.Names || "").replace(/^\//, ""),
      running: /running|healthy|^up/i.test(String(o.status || o.Status || "")),
      cpu: num(o.cpu_percent != null ? o.cpu_percent : o.cpu),
      mem: num(o.memory_usage != null ? o.memory_usage : o.memory),
    }))
    .filter((c) => c.name);
  GL_CTRS = { key, at: Date.now(), list };
  return list;
}
function ctrTop(list, k) {
  const run = list.filter((c) => c.running);
  return { n: run.length, stopped: list.length - run.length, top: run.slice().sort((a, b) => b[k] - a[k]).slice(0, 5).map((c) => ({ name: c.name, v: c[k] })) };
}
// [time, value] for the last 24 hours of a figure (ix 2 = CPU, 3 = RAM, 4 = storage) from the history
function daySeries(id, ix) {
  const now = Date.now();
  return (readHistory()[id] || []).filter((r) => Array.isArray(r) && now - r[0] <= 24 * 3600000 && r[ix] != null).map((r) => [r[0], r[ix]]);
}
let DAY_SENT = { k: "", at: 0 };

async function getDetail(key, stats) {
  const list = (x) => (Array.isArray(x) ? x : []);
  if (key === "cpu") {
    const [cpu, per, load, procs, sens, ctrs] = await Promise.all([
      api("cpu").catch(() => ({})),
      api("percpu").catch(() => []),
      api("load").catch(() => null),
      api("processlist").catch(() => []),
      api("sensors").catch(() => []),
      glancesContainers().catch(() => []),
    ]);
    const cores = (load && load.cpucore) || list(per).length || 1;
    const agg = {};
    for (const p of list(procs)) {
      const n = p.name || "?";
      agg[n] = (agg[n] || 0) + (p.cpu_percent || 0);
    }
    const top = Object.keys(agg)
      .map((n) => ({ name: n, pct: agg[n] / cores }))
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 5);
    const ct = cpuTemp(parseTemps(sens));
    return {
      kind: "cpu",
      user: cpu.user,
      system: cpu.system,
      iowait: cpu.iowait,
      load: load ? [load.min1, load.min5, load.min15] : null,
      cores: list(per).map((c) => c.total),
      nCores: cores,
      temp: ct.pkg,
      hot: ct.hot,
      nCoreTemps: ct.cores.length,
      top,
      ctr: ctrs.length ? ctrTop(ctrs, "cpu") : null,
      ...(await zimaCpu(ct.pkg)),
    };
  }
  if (key === "ram") {
    const [mem, swap, procs, ctrs] = await Promise.all([
      api("mem"),
      api("memswap").catch(() => null),
      api("processlist").catch(() => []),
      glancesContainers().catch(() => []),
    ]);
    const rssOf = (p) => {
      const mi = p.memory_info;
      let r = 0;
      if (Array.isArray(mi)) r = mi[0] || 0;
      else if (mi && typeof mi === "object") r = mi.rss || 0;
      if (!r && p.memory_percent) r = (p.memory_percent / 100) * mem.total;
      return r;
    };
    const agg = {};
    for (const p of list(procs)) {
      const n = p.name || "?";
      agg[n] = (agg[n] || 0) + rssOf(p);
    }
    const top = Object.keys(agg)
      .map((n) => ({ name: n, bytes: agg[n], pct: (agg[n] / mem.total) * 100 }))
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 5);
    return {
      kind: "ram",
      total: mem.total,
      used: mem.used,
      available: mem.available,
      cached: mem.cached,
      swapUsed: swap ? swap.used : null,
      swapTotal: swap ? swap.total : null,
      top,
      ctr: ctrs.length ? ctrTop(ctrs, "mem") : null,
    };
  }
  if (key === "disk") {
    let rows = [];
    try {
      rows = list(await api("diskio"));
    } catch (err) {}
    const io = stats.disks.map((disk) => {
      const base = String(disk.device || "").split("/").pop();
      const row = rows.find((x) => x.disk_name === base);
      if (!row) return null;
      const dt = row.time_since_update || 1;
      return {
        read: row.read_bytes_rate_per_sec ?? (row.read_bytes || 0) / dt,
        write: row.write_bytes_rate_per_sec ?? (row.write_bytes || 0) / dt,
      };
    });
    let t = null;
    try {
      t = parseTemps(await api("sensors"));
    } catch (err) {}
    const temps = stats.disks.map((disk) => (t ? driveTemp(disk, t) : null));
    // ZimaOS: each drive's health check, and its temperature where Glances has none
    let zd = null;
    if (SET.platform === "zimaos" && hasLogin("zimaos")) {
      try {
        zd = await zDrives();
        stats.disks.forEach((disk, i) => {
          const z = zDriveFor(disk.device, zd);
          if (z && !temps[i] && z.temp != null) temps[i] = { kind: /nvme/i.test(z.path) ? "nvme" : "hdd", values: [z.temp] };
        });
        zd = zd.map((x) => ({ ...x, kind: /nvme/i.test(x.path + x.name) ? "nvme" : /ssd/i.test(x.type) ? "ssd" : "hdd" }));
      } catch (e) {
        zd = null;
      }
    }
    return { kind: "disk", io, temps, zd, nvme: t ? t.nvme : [], hdd: t ? t.hdd : [] };
  }
  return null;
}

async function pushDetail(wv) {
  if (!expanded || !lastStats) return;
  const key = expanded;
  const det = await getDetail(key, lastStats);
  if (!det) return;
  // the last 24 hours: sent when the card opens, then once a minute
  const dk = CUR + "|" + key;
  if (DAY_SENT.k !== dk || Date.now() - DAY_SENT.at > 60000) {
    det.day = daySeries(CUR, { cpu: 2, ram: 3, disk: 4 }[key]);
    DAY_SENT = { k: dk, at: Date.now() };
  }
  await wv.evaluateJavaScript(`detail(${JSON.stringify(key)}, ${JSON.stringify(det)})`, false);
}

// ---------- Service status (up/down dots) ----------
// Any HTTP answer (even an error page) counts as up. Refused or timed-out connections count as down.
async function pingUrl(url, timeout) {
  try {
    const req = new Request(url);
    req.method = "HEAD";
    req.timeoutInterval = timeout;
    await req.load();
    return true;
  } catch (e) {
    // self-signed https or a non-web port (like SSH) still means something is listening
    return /certificate|secure connection|ssl|tls|bad response|bad server|malformed|could not be parsed/i.test(
      String((e && e.message) || e)
    );
  }
}

// Runs fn on every item, at most n at a time; the answers come back in the same order
async function inPool(items, n, fn) {
  const out = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const k = next++;
      try {
        out[k] = await fn(items[k], k);
      } catch (e) {
        out[k] = undefined;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, worker));
  return out;
}

async function checkServices(list, timeout) {
  // buttons with the same address are only checked once, and at most 8 at a time
  const urls = [...new Set(list.map((s) => s.url))];
  const got = await inPool(urls, 8, (u) => pingUrl(u, timeout));
  const byUrl = {};
  urls.forEach((u, i) => (byUrl[u] = !!got[i]));
  const out = {};
  for (const s of list) out[s.id] = byUrl[s.url];
  return out;
}

let statusBusy = false;
let statusDirty = false;
let lastStatus = 0;

// One place on the server: a quick HEAD request; some servers turn HEAD away, so a refusal that isn't a
// timeout gets one ordinary GET before the place counts as not answering
async function reachProbe(url, timeout) {
  const t0 = Date.now();
  if (await pingUrl(url, timeout)) return true;
  if (Date.now() - t0 >= timeout * 1000 - 200) return false; // timed out: nothing there
  try {
    const req = new Request(url);
    req.allowInsecureRequest = true;
    req.timeoutInterval = timeout;
    await req.load();
    return true;
  } catch (e) {
    return /certificate|secure connection|ssl|tls|bad response|bad server|malformed|could not be parsed/i.test(String((e && e.message) || e));
  }
}

// ---------- Is the server reachable? (the LIVE / OFFLINE status) ----------
// There is no ping on iOS, so this asks the usual places on the server at once: its web ports (80 / 443),
// the server system's own address (Reboot / Shut down), Glances when Monitoring is on, and your service
// buttons on that host. Any answer, even an error page, counts. Returns what answered first, or "" for none.
const REACH_SECONDS = 10; // how often the dashboard checks
async function serverReachable(s = SET, timeout = 4, services) {
  const host = serverHostOf(s);
  if (!host) return "";
  // the server address from Settings first (with its port), then the usual web ports
  const urls = new Set([serverUrlOf(s) + "/", `http://${host}/`, `https://${host}/`]);
  if (PLATFORMS[s.platform]) urls.add(platformBase(s.platform, s) + "/");
  if (s.monitoring) urls.add(glancesUrl(s) + "/");
  try {
    for (const sv of services || getServices(false)) if (hostOf(sv.url) === host && urls.size < 12) urls.add(sv.url);
  } catch (e) {}
  const label = (u) => (u.match(/^https?:\/\/[^\/]+/i) || [u])[0].replace(/^https?:\/\//i, "");
  return new Promise((resolve) => {
    let left = urls.size;
    for (const u of urls) {
      reachProbe(u, timeout).then((ok) => {
        if (ok) resolve(label(u));
        else if (--left === 0) resolve("");
      });
    }
  });
}

// ---------- Main / failover address ----------
// Asks the main address and (with Failover on) the failover address at the same time. The main address wins
// whenever it answers; the failover address is used only when the main one doesn't. The answer is kept in
// ROUTE and SET is switched to match, so the buttons, Glances and Reboot / Shut down use the address that
// answered. Returns { failover, answered, changed }.
async function resolveRoute(s = SAVED, timeout = 4) {
  const id = CUR;
  const before = onFailover(s, id);
  if (!failoverReady(s)) {
    ROUTE[id] = false;
    const answered = await serverReachable(s, timeout, getServices(false, false));
    return { failover: false, answered, changed: before };
  }
  const foP = serverReachable(viaFailover(s), timeout, getServices(false, true)).catch(() => "");
  const main = await serverReachable(s, timeout, getServices(false, false)).catch(() => "");
  let r;
  if (main) {
    ROUTE[id] = false;
    r = { failover: false, answered: main };
  } else {
    const fo = await foP;
    // nothing answers: stay on the address used last, so the buttons don't jump back and forth
    if (fo) ROUTE[id] = true;
    r = { failover: !!fo, answered: fo };
  }
  r.changed = onFailover(s, id) !== before;
  if (id === CUR) SET = onFailover(SAVED) ? viaFailover(SAVED) : SAVED;
  return r;
}

// ---------- Any server, without switching the one on screen ----------
// Its settings (shared + its own) and name
function serverSettingsOf(id, st = readStore()) {
  const sv = st.servers.find((x) => x.id === id);
  return sv ? cleanSettings({ ...st.settings, ...sv.settings }) : null;
}
function serverTitleOf(id, st = readStore()) {
  const i = st.servers.findIndex((x) => x.id === id);
  if (i < 0) return "";
  return st.servers[i].title || (i === 0 ? CONFIG.title : "SERVER " + (i + 1));
}
function glancesPassOf(id) {
  try {
    if (Keychain.contains(kname(GLANCES_PASS_NAME, id))) return Keychain.get(kname(GLANCES_PASS_NAME, id));
  } catch (e) {}
  return CONFIG.password;
}
// CPU and RAM (quicklook), drives and, when asked, the CPU temperature of a server's Glances
async function glancesQuick(s, pass, timeout, o = {}) {
  const q = await glancesRequest(s, "quicklook", pass, timeout);
  let cpu = q && q.cpu;
  let ram = q && q.mem;
  if (typeof cpu !== "number" || typeof ram !== "number") {
    const [c, m] = await Promise.all([glancesRequest(s, "cpu", pass, timeout), glancesRequest(s, "mem", pass, timeout)]);
    cpu = c && c.total;
    ram = m && m.percent;
  }
  const [fs, sens] = await Promise.all([
    o.disks === false ? null : glancesRequest(s, "fs", pass, timeout).catch(() => null),
    o.temps ? glancesRequest(s, "sensors", pass, timeout).catch(() => null) : null,
  ]);
  const disks = pickDisks(fs, s);
  const out = { cpu: Number(cpu) || 0, ram: Number(ram) || 0, disks, storage: sumStorage(disks) };
  if (sens) out.temp = cpuTemp(parseTemps(sens)).pkg;
  return out;
}
// Is a server up, over which address, and (with Monitoring) its figures. The main address is asked first;
// the failover address only when the main one doesn't answer. Doesn't change ROUTE or the server on screen.
async function probeServer(id, o = {}) {
  const st = readStore();
  const s0 = serverSettingsOf(id, st);
  const out = { id, title: serverTitleOf(id, st), host: s0 ? serverHostOf(s0) : "", monitoring: !!(s0 && s0.monitoring), reach: false, failover: false, stats: null, at: Date.now() };
  if (!s0 || !out.host) return out;
  const t = o.timeout || 4;
  const pass = s0.username ? glancesPassOf(id) : null;
  const ask = (s) => Promise.all([
    s.monitoring ? glancesQuick(s, pass, t, o).catch(() => null) : null,
    serverReachable(s, t, []).catch(() => ""),
  ]);
  let [stats, ans] = await ask(s0);
  if (!stats && !ans && failoverReady(s0)) {
    [stats, ans] = await ask(viaFailover(s0));
    out.failover = !!(stats || ans);
  }
  out.reach = !!(stats || ans);
  out.stats = stats;
  out.at = Date.now();
  return out;
}

// ---------- History: whether each server answered, and its figures, over the last 7 days ----------
// board-history.json: { serverId: [[time, up (1 / 0), cpu, ram, disk], ...] }. At most one sample every 5 minutes
// (an outage replaces a sample from the same 5 minutes, so it's never hidden); figures are null without Monitoring.
// Samples come from widget refreshes, the dashboard, the All servers list and alert checks.
const HIST_KEEP_MS = 7 * 24 * 3600 * 1000;
const HIST_GAP_MS = 5 * 60 * 1000;
let HIST = null;
function histPath() {
  const fm = FileManager.local();
  return fm.joinPath(fm.documentsDirectory(), "board-history.json");
}
function readHistory() {
  if (HIST) return HIST;
  try {
    const fm = FileManager.local();
    HIST = fm.fileExists(histPath()) ? JSON.parse(fm.readString(histPath())) : {};
  } catch (e) {
    HIST = {};
  }
  if (!isObj(HIST)) HIST = {};
  return HIST;
}
const r1 = (v) => (typeof v === "number" && isFinite(v) ? Math.round(v * 10) / 10 : null);
function addHistory(id, up, stats, t = Date.now()) {
  try {
    const all = readHistory();
    const l = Array.isArray(all[id]) ? all[id] : [];
    const row = [t, up ? 1 : 0, r1(stats && stats.cpu), r1(stats && stats.ram), r1(stats && stats.storage && stats.storage.percent)];
    const last = l[l.length - 1];
    if (last && t - last[0] < HIST_GAP_MS) {
      if (last[1] === 1 && !up) l[l.length - 1] = row;
      else return;
    } else l.push(row);
    while (l.length && t - l[0][0] > HIST_KEEP_MS) l.shift();
    all[id] = l;
    // servers that no longer exist are dropped
    const ids = new Set(readStore().servers.map((x) => x.id));
    for (const k of Object.keys(all)) if (!ids.has(k)) delete all[k];
    FileManager.local().writeString(histPath(), JSON.stringify(all));
  } catch (e) {}
}
// Uptime and outages of one server: up % over the last day and week, the last time it answered,
// since when it's down, and 24 hourly blocks (1 = all up, 0 = down at some point, null = no sample)
function historyOf(id, now = Date.now()) {
  const l = (readHistory()[id] || []).filter((r) => Array.isArray(r) && now - r[0] <= HIST_KEEP_MS);
  const pct = (ms) => {
    const w = l.filter((r) => now - r[0] <= ms);
    return w.length ? Math.round((w.filter((r) => r[1]).length / w.length) * 1000) / 10 : null;
  };
  let lastUp = null;
  let downSince = null;
  for (const r of l) {
    if (r[1]) { lastUp = r[0]; downSince = null; }
    else if (downSince == null) downSince = r[0];
  }
  const hours = [];
  for (let k = 23; k >= 0; k--) {
    const a = now - (k + 1) * 3600000;
    const b = now - k * 3600000;
    const w = l.filter((r) => r[0] > a && r[0] <= b);
    hours.push(w.length ? (w.every((r) => r[1]) ? 1 : 0) : null);
  }
  const daySamples = l.filter((r) => now - r[0] <= 24 * 3600000).length;
  // uptime percentages only once there are a few checks (one failed check isn't "0% uptime")
  return { day: daySamples >= 6 ? pct(24 * 3600000) : null, week: l.length >= 6 ? pct(7 * 24 * 3600000) : null, lastUp, downSince, hours, samples: l.length, daySamples };
}

// ---------- Alerts: a notification when a watched server goes offline, comes back, fills up or runs hot ----------
// Settings > Alerts (shared): which servers to watch and when to notify. Checked when a -board widget refreshes,
// when a Shortcuts automation runs -board with "check", and (state only, no notification) while the dashboard is open.
// board-alerts.json keeps what was already said, so each change is notified once:
//   { serverId: { down: { n, first, sent }, disk: { sent }, temp: { sent }, svc: { buttonId: { n, first, sent } }, checked, by },
//     _last: { t, by } }
// Offline needs 2 failed checks at least 2 minutes apart, so one dropped request isn't an alert.
const ALERT_RECHECK_MS = 15 * 60 * 1000; // a widget also checks the other watched servers when they're older than this
let ALERTS = null;
function alertsPath() {
  const fm = FileManager.local();
  return fm.joinPath(fm.documentsDirectory(), "board-alerts.json");
}
function readAlerts() {
  if (ALERTS) return ALERTS;
  try {
    const fm = FileManager.local();
    ALERTS = fm.fileExists(alertsPath()) ? JSON.parse(fm.readString(alertsPath())) : {};
  } catch (e) {
    ALERTS = {};
  }
  if (!isObj(ALERTS)) ALERTS = {};
  return ALERTS;
}
function writeAlerts() {
  try { FileManager.local().writeString(alertsPath(), JSON.stringify(ALERTS || {})); } catch (e) {}
}
// the shared alert settings (Settings > Alerts)
function alertSettings() {
  return cleanSettings(readStore().settings);
}
function watched(id, A = alertSettings()) {
  return !!(A.alerts && A.alertWatch.includes(id));
}
async function sendNote(id, n) {
  try {
    const x = new Notification();
    x.identifier = "board-" + id + "-" + n.key;
    x.threadIdentifier = "board-" + id;
    x.title = n.title;
    x.body = n.body;
    x.sound = "default";
    x.openURL = dashUrl(id, n.card ? { card: n.card } : {});
    await x.schedule();
    return true;
  } catch (e) {
    logError("notification", e);
    return false;
  }
}
// r: { reach, stats ({ cpu, ram, storage, temp }), svc: { map: { buttonId: up }, names: { buttonId: name } } }
// by: "widget", "shortcut" or "dashboard"; notify = false only updates the state.
// Returns the notifications it sent (or would have sent).
async function alertsCheck(id, r, by, notify = true) {
  const A = alertSettings();
  if (!watched(id, A) || !r) return [];
  const s = serverSettingsOf(id);
  if (!s || !serverHostOf(s)) return [];
  const all = readAlerts();
  const a = isObj(all[id]) ? all[id] : (all[id] = {});
  const title = serverTitleOf(id);
  const now = Date.now();
  const out = [];
  if (A.alertDown) {
    const d = isObj(a.down) ? a.down : (a.down = { n: 0, first: 0, sent: false });
    if (!r.reach) {
      if (!d.n) d.first = now;
      d.n++;
      if (!d.sent && d.n >= 2 && now - d.first >= 2 * 60 * 1000) {
        d.sent = notify;
        out.push({ key: "down", title: `${title} is offline`, body: `Nothing on ${serverHostOf(s)} has answered since ${fmtWhen(d.first)}. Tap to open -board.` });
      }
    } else {
      if (d.sent) out.push({ key: "down", title: `${title} is back online`, body: `It was offline for about ${fmtDur(now - d.first)}.` });
      a.down = { n: 0, first: 0, sent: false };
    }
  }
  const st = r.reach && r.stats;
  if (A.alertDisk && st && st.storage) {
    const p = st.storage.percent;
    const x = isObj(a.disk) ? a.disk : (a.disk = { sent: false });
    if (!x.sent && p >= A.alertDiskPct) {
      x.sent = notify;
      out.push({ key: "disk", card: "disk", title: `${title}: storage ${Math.round(p)}% full`, body: `${formatBytes(st.storage.free || 0)} free of ${formatBytes(st.storage.size || 0)}. You're told again if it drops below ${A.alertDiskPct}% and fills up again.` });
    } else if (x.sent && p < A.alertDiskPct - 3) x.sent = false;
  }
  if (A.alertTemp && st && st.temp != null) {
    const hot = s.tempLimits.cpu.hot;
    const x = isObj(a.temp) ? a.temp : (a.temp = { sent: false });
    if (!x.sent && st.temp >= hot) {
      x.sent = notify;
      out.push({ key: "temp", card: "cpu", title: `${title}: CPU at ${Math.round(st.temp)} \u00B0C`, body: `That's in the red (from ${hot} \u00B0C, Settings > This server > Monitoring).` });
    } else if (x.sent && st.temp < hot - 5) x.sent = false;
  }
  // a button that stops answering (only while the server itself answers: an offline server is one alert)
  if (A.alertSvc && r.reach && r.svc && isObj(r.svc.map)) {
    const sv = isObj(a.svc) ? a.svc : (a.svc = {});
    for (const bid of Object.keys(r.svc.map)) {
      const name = (r.svc.names && r.svc.names[bid]) || "A service";
      const x = isObj(sv[bid]) ? sv[bid] : (sv[bid] = { n: 0, first: 0, sent: false });
      if (r.svc.map[bid] === false) {
        if (!x.n) x.first = now;
        x.n++;
        if (!x.sent && x.n >= 2 && now - x.first >= 2 * 60 * 1000) {
          x.sent = notify;
          out.push({ key: "svc-" + bid, title: `${name} on ${title} is down`, body: `It hasn't answered since ${fmtWhen(x.first)}.` });
        }
      } else if (r.svc.map[bid] === true) {
        if (x.sent) out.push({ key: "svc-" + bid, title: `${name} on ${title} is back`, body: `It was down for about ${fmtDur(now - x.first)}.` });
        sv[bid] = { n: 0, first: 0, sent: false };
      }
    }
    for (const bid of Object.keys(sv)) if (!(bid in r.svc.map)) delete sv[bid];
  }
  a.checked = now;
  a.by = by;
  all._last = { t: now, by };
  writeAlerts();
  if (notify) for (const n of out) await sendNote(id, n);
  return out;
}
// The up / down state of a server's buttons, for service alerts
async function svcStateOf(id, viaFailover) {
  const list = getServices(false, !!viaFailover, id);
  if (!list.length) return { map: {}, names: {} };
  const map = await checkServices(list, Math.min(SET.pingTimeout, 4));
  const names = {};
  for (const s of list) names[s.id] = s.name;
  return { map, names };
}
// One check of a watched server for the alerts (Shortcuts, or a widget for the servers it doesn't show)
async function checkForAlerts(id, by, A = alertSettings()) {
  const r = await probeServer(id, { timeout: 5, temps: A.alertTemp });
  if (r.host) addHistory(id, r.reach, r.stats);
  if (A.alertSvc && r.reach) r.svc = await svcStateOf(id, r.failover).catch(() => null);
  const sent = await alertsCheck(id, r, by, true);
  return { r, sent };
}
// After a widget refresh: its own server with what it just saw, then the other watched servers that are due
async function widgetAlerts() {
  try {
    const A = alertSettings();
    if (!A.alerts || !A.alertWatch.length) return;
    const seen = WIDGET_SEEN || {};
    const done = new Set();
    if (seen.all) {
      for (const r of seen.all) {
        if (!watched(r.id, A) || !r.host) continue;
        done.add(r.id);
        if (A.alertTemp && r.reach && r.stats && r.stats.temp == null) {
          const s = serverSettingsOf(r.id);
          try { r.stats.temp = cpuTemp(parseTemps(await glancesRequest(r.failover ? viaFailover(s) : s, "sensors", s.username ? glancesPassOf(r.id) : null, 4))).pkg; } catch (e) {}
        }
        if (A.alertSvc && r.reach) r.svc = await svcStateOf(r.id, r.failover).catch(() => null);
        await alertsCheck(r.id, r, "widget");
      }
    } else if ("reach" in seen && watched(CUR, A)) {
      done.add(CUR);
      const stats = seen.stats ? { ...seen.stats } : null;
      if (A.alertTemp && stats && SET.monitoring) {
        try { stats.temp = cpuTemp(parseTemps(await api("sensors"))).pkg; } catch (e) {}
      }
      const svc = A.alertSvc && seen.reach ? await svcStateOf(CUR, onFailover()).catch(() => null) : null;
      await alertsCheck(CUR, { reach: seen.reach, stats, svc }, "widget");
    }
    const all = readAlerts();
    const due = A.alertWatch.filter((id) => !done.has(id) && serverSettingsOf(id) && !(isObj(all[id]) && Date.now() - (all[id].checked || 0) < ALERT_RECHECK_MS));
    await inPool(due, 3, (id) => checkForAlerts(id, "widget", A));
  } catch (e) {
    logError("alerts", e);
  }
}

// ---------- Siri and Shortcuts ----------
// A Shortcuts "Run Script" action (or Siri) gets a short status as text, e.g. "NAS: online, CPU 12%, RAM 40%, storage 61%".
// Its input (Text): a server's name or number for that server (default: all servers), and/or "check" to run the alert
// checks too (for a Shortcuts automation). Nothing is shown on screen.
function shortcutText(r) {
  if (!r.host) return `${r.title}: not set up`;
  if (!r.reach) {
    const h = historyOf(r.id);
    return `${r.title}: offline` + (h.lastUp ? `, last seen ${fmtWhen(h.lastUp)}` : "");
  }
  const s = r.stats;
  const fig = s ? `, CPU ${Math.round(s.cpu)}%, RAM ${Math.round(s.ram)}%` + (s.storage ? `, storage ${Math.round(s.storage.percent)}%` : "") : "";
  return `${r.title}: online` + (r.failover ? " (failover address)" : "") + fig;
}
async function runShortcut() {
  const p = args.shortcutParameter;
  const text = typeof p === "string" ? p : Array.isArray(p) ? p.join(" ") : isObj(p) ? String(p.server || p.command || "") : p != null ? String(p) : "";
  const check = /\b(check|alerts?)\b/i.test(text);
  const rest = text.replace(/\b(check|alerts?|status|all)\b/gi, " ").trim();
  const st = readStore();
  const one = serverFromText(rest, st);
  const ids = one ? [one] : st.servers.map((x) => x.id);
  const A = alertSettings();
  const res = await inPool(ids, 4, async (id) => {
    if (check && watched(id, A)) return (await checkForAlerts(id, "shortcut", A)).r;
    const r = await probeServer(id, { timeout: 5 });
    if (r.host) addHistory(id, r.reach, r.stats);
    return r;
  });
  const lines = res.filter(Boolean).map(shortcutText);
  const out = lines.length ? lines.join("\n") : "No server is set up in -board yet.";
  Script.setShortcutOutput(out);
  return out;
}

// ---------- Temperatures (from the Glances sensors plugin) ----------
function parseTemps(sens) {
  const all = (Array.isArray(sens) ? sens : []).filter(
    (x) => x && typeof x.value === "number" && (x.unit === "C" || /temp/i.test(x.type || ""))
  );
  const lb = (x) => String(x.label || "");
  const isHdd = (x) => x.type === "temperature_hdd" || /^(drivetemp|hddtemp)|^\/dev\/sd|^sd[a-z]/i.test(lb(x));
  const isNvme = (x) => /composite/i.test(lb(x)) || /^nvme/i.test(lb(x));
  const hdd = all.filter(isHdd);
  const nvme = all.filter((x) => !isHdd(x) && isNvme(x));
  const rest = all.filter((x) => !isHdd(x) && !isNvme(x));
  const pkg = rest.find((x) => /package|tdie|tctl|^cpu/i.test(lb(x)));
  return {
    pkg: pkg ? pkg.value : null,
    cores: rest.filter((x) => /^core/i.test(lb(x))).map((x) => x.value),
    nvme: nvme.map((x) => ({ label: lb(x), value: x.value })),
    hdd: hdd.map((x) => ({ label: lb(x), value: x.value })),
    other: rest.filter((x) => !/^sensor/i.test(lb(x))).map((x) => x.value),
  };
}

function cpuTemp(t) {
  const hottest = t.cores.length ? Math.max(...t.cores) : null;
  const pkg =
    t.pkg != null ? t.pkg : hottest != null ? hottest : t.other.length ? Math.max(...t.other) : null;
  return { pkg, hot: hottest, cores: t.cores };
}

// Match a mounted drive to its temperature sensor(s) by device name (nvme0n1 = first NVMe sensor, md0 = all HDD sensors)
function driveTemp(disk, t) {
  const dev = String(disk.device || "").split("/").pop();
  let m = dev.match(/^nvme(\d+)n/);
  if (m) {
    const x = t.nvme[Number(m[1])];
    return x ? { kind: "nvme", values: [x.value] } : null;
  }
  m = dev.match(/^sd([a-z])/);
  if (m) {
    const x = t.hdd[m[1].charCodeAt(0) - 97];
    return x ? { kind: "hdd", values: [x.value] } : null;
  }
  if (/^md/.test(dev) && t.hdd.length) return { kind: "hdd", values: t.hdd.map((x) => x.value) };
  return null;
}

// ---------- Helpers ----------
function formatBytes(b) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  while (b >= 1024 && i < units.length - 1) {
    b /= 1024;
    i++;
  }
  return `${b >= 100 || i === 0 ? Math.round(b) : b.toFixed(1)} ${units[i]}`;
}

function colorFor(pct) {
  if (pct >= 85) return new Color("#ff5d73");
  if (pct >= 60) return new Color("#ffb454");
  return new Color("#34e0a1");
}

// ---------- Drawing ----------
function glow(dc, x, y, r, hex, strength = 1) {
  const steps = 28;
  for (let i = 0; i < steps; i++) {
    const rr = r * (1 - i / steps);
    dc.setFillColor(new Color(hex, 0.014 * strength));
    dc.fillEllipse(new Rect(x - rr, y - rr, rr * 2, rr * 2));
  }
}

// "18,194,165" -> "#12c2a5"
function rgbHex(rgb) {
  return "#" + String(rgb).split(",").map((n) => Math.max(0, Math.min(255, Number(n) || 0)).toString(16).padStart(2, "0")).join("");
}

function widgetLook() {
  const t = THEMES[SET.theme] || THEMES.aurora;
  const strength = t.noGlow ? 0 : GLOW_LEVELS[SET.glow] / GLOW_LEVELS.normal;
  return { bg: t.bg, g1: rgbHex(t.g1), g2: rgbHex(t.g2), strength };
}

function backgroundImage() {
  const fm = FileManager.local();
  const L = widgetLook();
  // one cached picture per theme / glow combination
  const key = [L.bg, L.g1, L.g2, L.strength].join("-").replace(/[^a-z0-9.-]/gi, "");
  const path = fm.joinPath(fm.cacheDirectory(), `board-bg-${key}.png`);
  try {
    if (fm.fileExists(path)) return Image.fromFile(path);
  } catch (e) {}
  const img = drawBackground();
  try {
    fm.writeImage(path, img);
  } catch (e) {}
  return img;
}

function drawBackground() {
  const W = 660;
  const H = 310;
  const dc = new DrawContext();
  dc.size = new Size(W, H);
  dc.opaque = true;
  dc.respectScreenScale = false;
  const L = widgetLook();
  dc.setFillColor(new Color(L.bg));
  dc.fillRect(new Rect(0, 0, W, H));
  if (L.strength > 0) {
    glow(dc, 90, 20, 280, L.g1, L.strength);
    glow(dc, W - 40, H + 20, 320, L.g2, L.strength);
  }
  return dc.getImage();
}

function ringImage(pct, color, size = 140) {
  const dc = new DrawContext();
  dc.size = new Size(size, size);
  dc.opaque = false;
  dc.respectScreenScale = true;

  const cx = size / 2;
  const cy = size / 2;
  const lw = size * 0.115;
  const r = size / 2 - lw * 1.1;

  // track
  dc.setStrokeColor(new Color("#ffffff", 0.12));
  dc.setLineWidth(lw);
  dc.strokeEllipse(new Rect(cx - r, cy - r, r * 2, r * 2));

  // arc as a polyline, starting at 12 o'clock
  const p = Math.max(0.01, Math.min(pct, 100) / 100);
  const steps = Math.max(2, Math.ceil(90 * p));
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = -Math.PI / 2 + 2 * Math.PI * p * (i / steps);
    pts.push(new Point(cx + r * Math.cos(a), cy + r * Math.sin(a)));
  }
  const path = new Path();
  path.addLines(pts);

  // soft glow layers, then the solid arc
  const layers = [
    [lw * 1.9, 0.1],
    [lw * 1.45, 0.16],
    [lw, 1],
  ];
  for (const [width, alpha] of layers) {
    dc.addPath(path);
    dc.setStrokeColor(new Color(color.hex, alpha));
    dc.setLineWidth(width);
    dc.strokePath();
  }

  // rounded caps
  dc.setFillColor(color);
  for (const pt of [pts[0], pts[pts.length - 1]]) {
    dc.fillEllipse(new Rect(pt.x - lw / 2, pt.y - lw / 2, lw, lw));
  }

  // Liquid Glass look: glass lens in the middle
  if (SET.style === "glass") {
    const lr = r - lw * 0.95;
    dc.setFillColor(new Color("#ffffff", 0.07));
    dc.fillEllipse(new Rect(cx - lr, cy - lr, lr * 2, lr * 2));
    dc.setStrokeColor(new Color("#ffffff", 0.16));
    dc.setLineWidth(1);
    dc.strokeEllipse(new Rect(cx - lr, cy - lr, lr * 2, lr * 2));
  }

  // value in the middle
  dc.setFont(Font.boldRoundedSystemFont(size * 0.25));
  dc.setTextColor(Color.white());
  dc.setTextAlignedCenter();
  dc.drawTextInRect(`${Math.round(pct)}%`, new Rect(0, cy - size * 0.16, size, size * 0.32));

  return dc.getImage();
}

// Widget pill / button background. Classic: flat see-through fill.
// Liquid Glass: top-lit gradient fill + a thin bright rim (k = strength).
function glassStack(st, radius, k, flatAlpha) {
  if (SET.style !== "glass") {
    st.backgroundColor = new Color("#ffffff", flatAlpha);
    st.cornerRadius = radius.classic;
    return;
  }
  const g = new LinearGradient();
  g.colors = [new Color("#ffffff", 0.2 * k), new Color("#ffffff", 0.06 * k), new Color("#ffffff", 0.1 * k)];
  g.locations = [0, 0.55, 1];
  g.startPoint = new Point(0, 0);
  g.endPoint = new Point(0.4, 1);
  st.backgroundGradient = g;
  st.borderColor = new Color("#ffffff", 0.22 * k);
  st.borderWidth = 1;
  st.cornerRadius = radius.glass;
}

function addSymbolText(parent, symbol, text, color) {
  const sf = SFSymbol.named(symbol);
  sf.applyFont(Font.boldSystemFont(10));
  const img = parent.addImage(sf.image);
  img.imageSize = new Size(10, 10);
  img.tintColor = color;
  parent.addSpacer(4);
  const t = parent.addText(text);
  t.font = Font.mediumMonospacedSystemFont(11);
  t.textColor = Color.white();
}

// The slow part of the button grid (status checks, logo downloads). The widget starts it at the same
// time as the stats request, so the two run side by side.
async function prepareGrid(maxCells, knownUp) {
  // Uses your widget layout (set in the live dashboard: Widget layout)
  const list = widgetCells(getLayout()).slice(0, maxCells || 99);
  // a stack pill needs the status of every button inside it
  const toCheck = [];
  for (const c of list) toCheck.push(...(c.kind === "group" ? c.members : [c]));
  // status checks and any missing logo downloads run together (logos are only downloaded once)
  const [status] = await Promise.all([
    SET.widgetStatusDots ? (knownUp ? Promise.resolve(knownUp) : checkServices(toCheck, Math.min(SET.pingTimeout, 3))) : {},
    SET.useLogos ? ensureLogos(list, 4).catch(() => false) : false,
  ]);
  // stack dot: green = all up, orange = some down, red = all down
  const dotColor = (s) => {
    if (s.kind !== "group") return status[s.id] ? "#34e0a1" : "#ff5d73";
    const up = s.members.filter((m) => status[m.id]).length;
    return up === s.members.length ? "#34e0a1" : up === 0 ? "#ff5d73" : "#ffb454";
  };
  const upCount = toCheck.filter((x) => status[x.id]).length;
  return { list, dotColor, upCount, total: toCheck.length, checked: SET.widgetStatusDots };
}

// Service buttons grid for the large widget (tap = open in Safari)
// cols: buttons per row; inner: the widget's width without its padding
function addServiceGrid(w, prep, cols = 4, inner = widgetInner("large")) {
  const { list, dotColor } = prep;
  const gap = 5;
  const pw = Math.floor((inner - gap * (cols - 1)) / cols);
  for (let i = 0; i < list.length; i += cols) {
    if (i > 0) w.addSpacer(gap);
    const row = w.addStack();
    row.layoutHorizontally();
    for (let j = 0; j < cols; j++) {
      if (j > 0) row.addSpacer();
      const s = list[i + j];
      const pill = row.addStack();
      pill.size = new Size(pw, 26);
      if (!s) continue;
      pill.centerAlignContent();
      glassStack(pill, { classic: 8, glass: 9 }, 1, 0.1);
      pill.setPadding(0, 5, 0, 6);
      // a stack pill opens the live dashboard with that stack open; a button that isn't a web address opens the dashboard
      pill.url = s.kind === "group" ? dashUrl(CUR, { stack: s.id }) : /^https?:\/\//i.test(s.url || "") ? s.url : dashUrl(CUR);
      // logo / emoji in a fixed-size box, so every name starts at the same spot
      const icBox = pill.addStack();
      icBox.size = new Size(13, 13);
      icBox.centerAlignContent();
      const logo = SET.useLogos ? cachedLogo(s.logo) : null;
      if (logo) {
        const li = icBox.addImage(logo);
        li.imageSize = new Size(12, 12);
      } else {
        const ic = icBox.addText(s.icon);
        ic.font = Font.systemFont(10);
      }
      pill.addSpacer(3);
      const t = pill.addText(s.name);
      t.font = Font.semiboldSystemFont(10);
      t.textColor = Color.white();
      t.lineLimit = 1;
      t.minimumScaleFactor = 0.6;
      // the status dot sits at the right edge of every button, so the dots line up in a column
      pill.addSpacer();
      if (SET.widgetStatusDots) {
        pill.addSpacer(3);
        const dot = pill.addStack();
        dot.size = new Size(6, 6);
        dot.cornerRadius = 3;
        dot.backgroundColor = new Color(dotColor(s));
      }
    }
  }
}

// ---------- Widget ----------
// Width of a Home Screen widget without its padding (points). iPhone: by screen size (a little under the real
// width, never over, so nothing is cut off); iPad: typical sizes (they don't follow the screen size).
function widgetInner(family) {
  const s = Device.screenSize();
  const short = Math.min(s.width, s.height);
  const long = Math.max(s.width, s.height);
  let wd;
  if (Device.isPad()) wd = family === "extraLarge" ? Math.min(790, Math.max(600, short * 0.86)) : family === "small" ? 155 : Math.min(375, Math.max(300, short * 0.41));
  else if (family === "small") wd = short <= 320 ? 141 : short < 390 ? 148 : short < 414 ? 158 : 169;
  else wd = short <= 320 ? 292 : short < 390 ? 321 : short < 414 ? 338 : long < 800 ? 348 : 360;
  return wd - 28;
}
// The dashboard on a server (optionally with a card, stack or page open): what a widget or notification tap opens
function dashUrl(id = CUR, extra = {}) {
  let u = URLScheme.forRunningScript() + "?server=" + encodeURIComponent(id);
  for (const k of Object.keys(extra)) if (extra[k] != null && extra[k] !== "") u += "&" + k + "=" + encodeURIComponent(extra[k]);
  return u;
}
// Edit Widget > Parameter: the server's name or number, then optionally ";" and what a Lock Screen widget shows
// (cpu, ram, disk, or up = services up), e.g. "NAS;ram". "all" shows every server.
const METRICS = ["cpu", "ram", "disk", "up"];
function widgetParamParts() {
  const raw = String((typeof args !== "undefined" && args && args.widgetParameter) || "").trim();
  const i = raw.indexOf(";");
  return { srv: (i < 0 ? raw : raw.slice(0, i)).trim(), opt: (i < 0 ? "" : raw.slice(i + 1)).trim().toLowerCase() };
}
// a server by id, name or number (1 = the first); null when none matches
function serverFromText(want, st = readStore()) {
  want = String(want || "").trim();
  if (!want) return null;
  const n = Number(want);
  const hit =
    st.servers.find((x) => x.id === want) ||
    (Number.isInteger(n) && n >= 1 ? st.servers[n - 1] : null) ||
    st.servers.find((x, i) => (x.title || (i === 0 ? CONFIG.title : "SERVER " + (i + 1))).toLowerCase() === want.toLowerCase());
  return hit ? hit.id : null;
}
function widgetMode() {
  const { srv, opt } = widgetParamParts();
  const named = !!serverFromText(srv);
  const lo = srv.toLowerCase();
  return {
    all: opt === "all" || (!named && (lo === "all" || lo === "*")),
    metric: METRICS.includes(opt) ? opt : !named && METRICS.includes(lo) ? lo : "",
  };
}
const fmtTime = (t) => {
  const f = new DateFormatter();
  f.dateFormat = "HH:mm";
  return f.string(new Date(t));
};
// "13:20", or "Mon 13:20" when it isn't today
const fmtWhen = (t) => {
  const d = new Date(t);
  if (new Date().toDateString() === d.toDateString()) return fmtTime(t);
  const f = new DateFormatter();
  f.dateFormat = "EEE HH:mm";
  return f.string(d);
};
// "Last seen 13:20" (the last check it answered) / "Offline since 13:20" / "No answer", for a server that doesn't answer now
function offlineLine(id) {
  const h = historyOf(id);
  return h.lastUp ? "Last seen " + fmtWhen(h.lastUp) : h.downSince ? "Offline since " + fmtWhen(h.downSince) : "No answer";
}

async function buildWidget() {
  const family = config.widgetFamily || "medium";
  try {
    const mode = widgetMode();
    if (mode.all) return await buildAllWidget(family);
    if (/^accessory/.test(family)) return await buildLockWidget(family, mode);
    return await buildHomeWidget(family);
  } catch (e) {
    logError("widget (" + family + ")", e);
    return errorWidget(family, e);
  }
}

// Instead of Scriptable's own error: what went wrong, and a tap opens -board
function errorWidget(family, e) {
  const w = new ListWidget();
  w.url = dashUrl();
  w.refreshAfterDate = new Date(Date.now() + 5 * 60 * 1000);
  const msg = String((e && e.message) || e || "unknown error").slice(0, 120);
  if (/^accessory/.test(family)) {
    if (family === "accessoryCircular") {
      try { w.addAccessoryWidgetBackground = true; } catch (x) {}
    }
    const t = w.addText(family === "accessoryInline" ? "-board: error" : "-board\nerror");
    t.font = Font.semiboldSystemFont(12);
    t.centerAlignText();
    return w;
  }
  w.backgroundColor = new Color("#0b1220");
  const t = w.addText("-board");
  t.font = Font.heavyRoundedSystemFont(12);
  t.textColor = Color.white();
  w.addSpacer(6);
  const m = w.addText("Couldn't draw this widget: " + msg);
  m.font = Font.systemFont(11);
  m.textColor = new Color("#ffffff", 0.8);
  m.lineLimit = 4;
  w.addSpacer();
  const h = w.addText("Tap to open -board. Details: Settings > About.");
  h.font = Font.systemFont(10);
  h.textColor = new Color("#ffffff", 0.55);
  return w;
}

// The last 24 hours of CPU and RAM from the history, as a small chart (large widget); null with too few samples
function historyChart(id, width, height) {
  const now = Date.now();
  const l = (readHistory()[id] || []).filter((r) => Array.isArray(r) && now - r[0] <= 24 * 3600000 && r[2] != null);
  if (l.length < 4) return null;
  const k = 2;
  const W = width * k;
  const H = height * k;
  const dc = new DrawContext();
  dc.size = new Size(W, H);
  dc.opaque = false;
  dc.respectScreenScale = false;
  dc.setStrokeColor(new Color("#ffffff", 0.1));
  dc.setLineWidth(1);
  for (const f of [0.25, 0.5, 0.75]) {
    const p = new Path();
    p.addLines([new Point(0, H * f), new Point(W, H * f)]);
    dc.addPath(p);
    dc.strokePath();
  }
  const x = (t) => ((t - (now - 24 * 3600000)) / (24 * 3600000)) * W;
  const y = (v) => H - 2 * k - (Math.min(100, Math.max(0, v)) / 100) * (H - 4 * k);
  const line = (ix, hex) => {
    let pts = [];
    const flush = () => {
      if (pts.length > 1) {
        const p = new Path();
        p.addLines(pts);
        dc.addPath(p);
        dc.setStrokeColor(new Color(hex, 0.95));
        dc.setLineWidth(1.6 * k);
        dc.strokePath();
      }
      pts = [];
    };
    let prev = null;
    for (const r of l) {
      if (r[ix] == null) continue;
      // a gap of more than 40 minutes without samples breaks the line
      if (prev && r[0] - prev > 40 * 60000) flush();
      pts.push(new Point(x(r[0]), y(r[ix])));
      prev = r[0];
    }
    flush();
  };
  line(3, "#c4a7ff");
  line(2, "#5ac8fa");
  return dc.getImage();
}

// ---------- Home Screen widget (small / medium / large, and extra large on iPad) ----------
async function buildHomeWidget(family) {
  const small = family === "small";
  const xl = family === "extraLarge";
  const large = family === "large" || xl;

  const w = new ListWidget();
  w.backgroundImage = backgroundImage();
  w.setPadding(12, 14, 12, 14);
  w.refreshAfterDate = new Date(Date.now() + SET.refreshMinutes * 60 * 1000);
  w.url = dashUrl(); // tap = live dashboard on this server

  // not set up yet: ask to open the app
  if (!serverHostOf(SET)) {
    const t = w.addText(getTitle());
    t.font = Font.heavyRoundedSystemFont(12);
    t.textColor = Color.white();
    w.addSpacer();
    const m = w.addText("Tap to set up -board:\nenter your server's address in Settings.");
    m.font = Font.systemFont(12);
    m.textColor = new Color("#ffffff", 0.75);
    w.addSpacer();
    return w;
  }

  // header
  const header = w.addStack();
  header.centerAlignContent();
  const title = header.addText(SET.widgetTitle || getTitle());
  title.font = Font.heavyRoundedSystemFont(12);
  title.textColor = Color.white();
  title.lineLimit = 1;
  header.addSpacer();

  // everything runs side by side: is the server reachable, the buttons' checks and (with Monitoring) the stats.
  // Without Monitoring the widget shows buttons instead of gauges (medium: 2 rows; small: a summary).
  const mon = SET.monitoring;
  // Failover on: find out first which address answers (main or failover); the buttons and Glances then use it
  // the dashboard's figures from the last few minutes (same settings): no requests needed
  const snap = readSnapshot();
  const routeR = !snap && failoverReady(SAVED) ? await resolveRoute(SAVED).catch(() => null) : null;
  const reachP = snap ? Promise.resolve(snap.reach) : routeR ? Promise.resolve(routeR.answered) : serverReachable(SET).catch(() => "");
  const cols = xl ? 6 : 4;
  const gridPrep = large || !mon ? prepareGrid(large ? 0 : small ? 0 : 8, snap && snap.up).catch(() => null) : null;
  let stats = snap && mon ? snap.stats : null;
  if (mon && !stats) {
    try {
      // the small widget only shows CPU and RAM
      stats = await getStats(small ? { disks: false, net: false } : {});
    } catch (e) {
      stats = null;
    }
  }
  // Glances answering means the server is up, so there's no need to wait for the other checks then
  const reach = stats ? true : !!(await reachP);
  if (!snap) addHistory(CUR, reach, stats);
  WIDGET_SEEN = { reach, stats, prep: gridPrep };

  // status pill
  const pill = header.addStack();
  pill.centerAlignContent();
  glassStack(pill, { classic: 9, glass: 10 }, 1, 0.1);
  pill.setPadding(3, 8, 3, 8);
  const dot = pill.addText("\u25CF");
  dot.font = Font.systemFont(8);
  dot.textColor = reach ? new Color("#34e0a1") : new Color("#ff5d73");
  pill.addSpacer(4);
  const pillText = pill.addText(reach ? "UP " + fmtTime(snap ? snap.at : Date.now()) : "OFFLINE");
  pillText.font = Font.boldMonospacedSystemFont(10);
  pillText.textColor = Color.white();

  // corner button (only works in medium and large widgets; only when a link is set)
  if (!small && SET.linkUrl) {
    header.addSpacer(6);
    const btn = header.addStack();
    btn.size = new Size(24, 24);
    btn.centerAlignContent();
    glassStack(btn, { classic: 12, glass: 12 }, 1.3, 0.14);
    btn.url = SET.linkUrl;
    btn.addSpacer();
    const sf = SFSymbol.named("arrow.up.right");
    sf.applyFont(Font.boldSystemFont(11));
    const icon = btn.addImage(sf.image);
    icon.imageSize = new Size(11, 11);
    icon.tintColor = Color.white();
    btn.addSpacer();
  }

  const inner = widgetInner(family);
  // Monitoring off: service buttons (medium / large) or a summary (small)
  if (!mon) {
    const prep = await gridPrep;
    if (small) {
      w.addSpacer();
      const big = w.addText(reach ? "ONLINE" : "OFFLINE");
      big.font = Font.heavyRoundedSystemFont(20);
      big.textColor = reach ? new Color("#34e0a1") : new Color("#ff5d73");
      w.addSpacer(2);
      const sub = w.addText(!reach ? offlineLine(CUR) : prep && prep.checked && prep.total ? `${prep.upCount} of ${prep.total} services up` : "");
      sub.font = Font.mediumSystemFont(11);
      sub.textColor = new Color("#ffffff", 0.75);
      sub.lineLimit = 2;
      w.addSpacer();
    } else {
      w.addSpacer(10);
      if (prep && prep.list.length) addServiceGrid(w, prep, cols, inner);
      else {
        const m = w.addText(reach ? "Add service buttons in the dashboard with +." : offlineLine(CUR) + ".\nCheck the address in Settings, and your VPN if you're away from home.");
        m.font = Font.systemFont(11);
        m.textColor = new Color("#ffffff", 0.7);
      }
      w.addSpacer();
    }
    return w;
  }

  if (!stats) {
    w.addSpacer();
    const msg = w.addText(reach
      ? "The server is up, but Glances isn't answering.\nCheck the Glances address in Settings > This server > Monitoring."
      : offlineLine(CUR) + ".\nCheck the address in Settings, and your VPN if you're away from home.");
    msg.font = Font.systemFont(11);
    msg.textColor = new Color("#ffffff", 0.7);
    w.addSpacer();
    if (large) {
      const prep = await gridPrep;
      if (prep && prep.list.length) addServiceGrid(w, prep, cols, inner);
      w.addSpacer();
    }
    return w;
  }

  w.addSpacer(6);

  // ring gauges; a tap opens that card in the dashboard
  const items = [
    { label: "CPU", pct: stats.cpu, card: "cpu" },
    { label: "RAM", pct: stats.ram, card: "ram" },
    ...(stats.storage ? [{ label: "STORAGE", pct: stats.storage.percent, card: "disk" }] : []),
  ];
  const shown = small ? items.slice(0, 2) : items;

  const row = w.addStack();
  row.centerAlignContent();
  shown.forEach((it, i) => {
    if (i > 0) row.addSpacer();
    const colS = row.addStack();
    colS.layoutVertically();
    colS.centerAlignContent();
    if (!small) colS.url = dashUrl(CUR, { card: it.card });
    const img = colS.addImage(ringImage(it.pct, colorFor(it.pct)));
    img.imageSize = new Size(54, 54);
    colS.addSpacer(2);
    const lbl = colS.addText(it.label);
    lbl.font = Font.boldRoundedSystemFont(9);
    lbl.textColor = new Color("#ffffff", 0.7);
    lbl.centerAlignText();
  });

  // network
  if (!small) {
    let prep = null;
    if (large) {
      w.addSpacer(10);
      prep = await gridPrep;
      if (prep) addServiceGrid(w, prep, cols, inner);
      // the last 24 hours of CPU and RAM, when there's room under the buttons
      const rows = prep ? Math.ceil(prep.list.length / cols) : 0;
      const ch = Math.min(64, (xl ? 318 : 330) - 159 - rows * 31);
      const chart = ch >= 30 ? historyChart(CUR, inner, ch) : null;
      if (chart) {
        w.addSpacer(rows ? 12 : 4);
        const cap = w.addStack();
        cap.centerAlignContent();
        const c1 = cap.addText("\u25CF CPU");
        c1.font = Font.boldRoundedSystemFont(8);
        c1.textColor = new Color("#5ac8fa");
        cap.addSpacer(8);
        const c2 = cap.addText("\u25CF RAM");
        c2.font = Font.boldRoundedSystemFont(8);
        c2.textColor = new Color("#c4a7ff");
        cap.addSpacer();
        const c3 = cap.addText("LAST 24 H");
        c3.font = Font.boldRoundedSystemFont(8);
        c3.textColor = new Color("#ffffff", 0.5);
        w.addSpacer(3);
        const ci = w.addImage(chart);
        ci.imageSize = new Size(inner, ch);
      }
    }
    w.addSpacer();
    const net = w.addStack();
    net.centerAlignContent();
    glassStack(net, { classic: 9, glass: 11 }, 0.85, 0.08);
    net.setPadding(4, 10, 4, 10);
    addSymbolText(net, "arrow.down", `${formatBytes(stats.net.down)}/s`, new Color("#5ac8fa"));
    net.addSpacer();
    addSymbolText(net, "arrow.up", `${formatBytes(stats.net.up)}/s`, new Color("#ff9f6b"));
  }

  return w;
}
// what the last Home Screen / Lock Screen widget saw (the alert check after it uses the same answers)
let WIDGET_SEEN = null;

// ---------- Lock Screen widgets (iOS 16 and newer) ----------
// iOS draws them in one colour, so everything is white with different strengths.
// Circular: one gauge (cpu, ram, disk or up from the Parameter; CPU by default, services up without Monitoring).
// Rectangular: name and time, then CPU / RAM / storage bars (or services up). Inline: one line above the clock.
const LOCK_LABEL = { cpu: "CPU", ram: "RAM", disk: "DISK", up: "UP" };
function lockRing(pct, value, label) {
  const S = 192;
  const dc = new DrawContext();
  dc.size = new Size(S, S);
  dc.opaque = false;
  dc.respectScreenScale = false;
  const lw = S * 0.085;
  const r = S / 2 - lw * 0.8;
  const c = S / 2;
  dc.setStrokeColor(new Color("#ffffff", 0.28));
  dc.setLineWidth(lw);
  dc.strokeEllipse(new Rect(c - r, c - r, r * 2, r * 2));
  const p = Math.max(0, Math.min(pct || 0, 100)) / 100;
  if (p > 0) {
    const steps = Math.max(2, Math.ceil(90 * p));
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const a = -Math.PI / 2 + 2 * Math.PI * p * (i / steps);
      pts.push(new Point(c + r * Math.cos(a), c + r * Math.sin(a)));
    }
    const path = new Path();
    path.addLines(pts);
    dc.addPath(path);
    dc.setStrokeColor(Color.white());
    dc.strokePath();
    dc.setFillColor(Color.white());
    for (const pt of [pts[0], pts[pts.length - 1]]) dc.fillEllipse(new Rect(pt.x - lw / 2, pt.y - lw / 2, lw, lw));
  }
  dc.setTextAlignedCenter();
  dc.setTextColor(Color.white());
  const big = String(value).length > 4 ? 0.2 : 0.27;
  dc.setFont(Font.boldRoundedSystemFont(S * big));
  dc.drawTextInRect(String(value), new Rect(0, c - S * 0.2, S, S * 0.32));
  dc.setTextColor(new Color("#ffffff", 0.8));
  dc.setFont(Font.boldRoundedSystemFont(S * 0.12));
  dc.drawTextInRect(String(label).slice(0, 6), new Rect(0, c + S * 0.12, S, S * 0.16));
  return dc.getImage();
}
// a bar for the rectangular widget: label, bar, value
function lockBar(parent, label, pct, width) {
  const row = parent.addStack();
  row.centerAlignContent();
  const ls = row.addStack();
  ls.size = new Size(32, 13);
  const l = ls.addText(label);
  l.font = Font.semiboldSystemFont(11);
  ls.addSpacer();
  const bar = row.addStack();
  bar.size = new Size(width, 6);
  bar.cornerRadius = 3;
  bar.backgroundColor = new Color("#ffffff", 0.28);
  bar.layoutHorizontally();
  const fill = bar.addStack();
  fill.size = new Size(Math.max(4, Math.round((width * Math.min(100, Math.max(0, pct))) / 100)), 6);
  fill.cornerRadius = 3;
  fill.backgroundColor = Color.white();
  bar.addSpacer();
  row.addSpacer(6);
  const v = row.addText(Math.round(pct) + "%");
  v.font = Font.semiboldMonospacedSystemFont(11);
  v.lineLimit = 1;
  row.addSpacer();
}
// services up (all buttons of the server): { total, up, down: [names] }
async function servicesUp(knownUp) {
  const list = getServices(false);
  const m = knownUp || (list.length ? await checkServices(list, Math.min(SET.pingTimeout, 3)) : {});
  const down = list.filter((s) => m[s.id] === false);
  return { total: list.length, up: list.length - down.length, down: down.map((s) => s.name) };
}
// The server on screen, for the Lock Screen: the dashboard's figures from the last 3 minutes, or one round of checks
async function lockState(wantSvc) {
  const snap = readSnapshot();
  const routeR = !snap && failoverReady(SAVED) ? await resolveRoute(SAVED).catch(() => null) : null;
  const reachP = snap ? Promise.resolve(snap.reach) : routeR ? Promise.resolve(routeR.answered) : serverReachable(SET).catch(() => "");
  const svcP = wantSvc ? servicesUp(snap && snap.up).catch(() => null) : Promise.resolve(null);
  let stats = snap && SET.monitoring ? snap.stats : null;
  if (SET.monitoring && !stats) stats = await getStats({ net: false }).catch(() => null);
  const reach = stats ? true : !!(await reachP);
  const svc = await svcP;
  if (!snap) addHistory(CUR, reach, stats);
  WIDGET_SEEN = { reach, stats, svc };
  return { reach, stats, svc, at: snap ? snap.at : Date.now() };
}
async function buildLockWidget(family, mode) {
  const w = new ListWidget();
  w.url = dashUrl();
  w.refreshAfterDate = new Date(Date.now() + SET.refreshMinutes * 60 * 1000);
  const name = SET.widgetTitle || getTitle();
  if (family === "accessoryCircular") {
    try { w.addAccessoryWidgetBackground = true; } catch (e) {}
  }
  if (!serverHostOf(SET)) {
    const t = w.addText(family === "accessoryInline" ? "-board: set up" : "-board\nSet up");
    t.font = Font.semiboldSystemFont(12);
    t.centerAlignText();
    return w;
  }
  const metric = mode.metric || (SET.monitoring ? "cpu" : "up");
  const wantSvc = metric === "up" || (!SET.monitoring && family === "accessoryRectangular");
  const s = await lockState(wantSvc);
  const pctOf = (m) => (!s.stats ? null : m === "ram" ? s.stats.ram : m === "disk" ? (s.stats.storage ? s.stats.storage.percent : null) : s.stats.cpu);

  if (family === "accessoryCircular") {
    let pct = 0;
    let val = "--";
    let lbl = LOCK_LABEL[metric];
    if (!s.reach) {
      val = "OFF";
      lbl = name;
    } else if (metric === "up") {
      const v = s.svc;
      pct = v && v.total ? (v.up / v.total) * 100 : 100;
      val = v && v.total ? v.up + "/" + v.total : "UP";
    } else if (pctOf(metric) != null) {
      pct = pctOf(metric);
      val = Math.round(pct) + "%";
    }
    if (metric !== "up") w.url = dashUrl(CUR, { card: metric });
    w.setPadding(0, 0, 0, 0);
    w.addSpacer();
    const row = w.addStack();
    row.addSpacer();
    const img = row.addImage(lockRing(pct, val, lbl));
    img.imageSize = new Size(60, 60);
    row.addSpacer();
    w.addSpacer();
    return w;
  }

  if (family === "accessoryInline") {
    let t;
    if (!s.reach) t = name + " offline";
    else if (metric === "up" || !SET.monitoring) t = s.svc && s.svc.total ? `${name} ${s.svc.up}/${s.svc.total} up` : name + " online";
    else if (mode.metric && pctOf(metric) != null) t = `${name} ${LOCK_LABEL[metric]} ${Math.round(pctOf(metric))}%`;
    else if (s.stats) t = `${name} ${Math.round(s.stats.cpu)}% \u00B7 ${Math.round(s.stats.ram)}%`;
    else t = name + " up";
    const sf = SFSymbol.named(s.reach ? "server.rack" : "exclamationmark.triangle");
    w.addImage(sf.image);
    w.addText(t);
    return w;
  }

  // rectangular
  w.setPadding(2, 2, 2, 2);
  const head = w.addStack();
  head.centerAlignContent();
  const nt = head.addText(name);
  nt.font = Font.boldSystemFont(13);
  nt.lineLimit = 1;
  head.addSpacer(4);
  head.addSpacer();
  const tt = head.addText(s.reach ? fmtTime(s.at) : "OFFLINE");
  tt.font = Font.semiboldSystemFont(11);
  tt.textOpacity = s.reach ? 0.75 : 1;
  w.addSpacer(3);
  if (!s.reach) {
    const a = w.addText(offlineLine(CUR));
    a.font = Font.systemFont(12);
    a.lineLimit = 2;
    w.addSpacer();
    return w;
  }
  if (SET.monitoring && s.stats) {
    const bw = 66;
    lockBar(w, "CPU", s.stats.cpu, bw);
    w.addSpacer(2);
    lockBar(w, "RAM", s.stats.ram, bw);
    if (s.stats.storage) {
      w.addSpacer(2);
      lockBar(w, "DISK", s.stats.storage.percent, bw);
    }
    w.addSpacer();
    return w;
  }
  const a = w.addText(SET.monitoring ? "Online \u00B7 Glances not answering" : "Online");
  a.font = Font.semiboldSystemFont(12);
  a.lineLimit = 1;
  if (s.svc && s.svc.total) {
    const b = w.addText(`${s.svc.up} of ${s.svc.total} services up`);
    b.font = Font.systemFont(12);
    b.lineLimit = 1;
    if (s.svc.down.length) {
      const c = w.addText("Down: " + s.svc.down.join(", "));
      c.font = Font.systemFont(11);
      c.lineLimit = 1;
    }
  }
  w.addSpacer();
  return w;
}

// ---------- All servers (Parameter "all"): every server's status in one widget ----------
async function allServersNow() {
  const st = readStore();
  const ids = st.servers.map((x) => x.id);
  const res = (await inPool(ids, 4, (id) => probeServer(id, { timeout: 3 }))).filter(Boolean);
  for (const r of res) if (r.host) addHistory(r.id, r.reach, r.stats);
  return res;
}
async function buildAllWidget(family) {
  const w = new ListWidget();
  w.url = dashUrl();
  w.refreshAfterDate = new Date(Date.now() + SET.refreshMinutes * 60 * 1000);
  const lock = /^accessory/.test(family);
  if (family === "accessoryCircular") {
    try { w.addAccessoryWidgetBackground = true; } catch (e) {}
  }
  const all = await allServersNow();
  const res = all.filter((r) => r.host);
  WIDGET_SEEN = { all };
  const up = res.filter((r) => r.reach).length;
  const down = res.filter((r) => !r.reach);
  const n = res.length;
  if (!n) {
    if (!lock) w.backgroundImage = backgroundImage();
    const t = w.addText(lock ? "-board: set up" : "Set up a server in -board first.");
    t.font = Font.semiboldSystemFont(12);
    if (!lock) t.textColor = Color.white();
    return w;
  }
  const short = (r) => (r.stats ? `${Math.round(r.stats.cpu)}% \u00B7 ${Math.round(r.stats.ram)}%` : r.reach ? "online" : "offline");
  if (family === "accessoryCircular") {
    w.setPadding(0, 0, 0, 0);
    w.addSpacer();
    const row = w.addStack();
    row.addSpacer();
    const img = row.addImage(lockRing((up / n) * 100, up + "/" + n, "UP"));
    img.imageSize = new Size(60, 60);
    row.addSpacer();
    w.addSpacer();
    return w;
  }
  if (family === "accessoryInline") {
    w.addImage(SFSymbol.named(down.length ? "exclamationmark.triangle" : "server.rack").image);
    w.addText(down.length ? `${down.map((r) => r.title).join(", ")} offline` : `All ${n} servers up`);
    return w;
  }
  if (family === "accessoryRectangular") {
    w.setPadding(2, 2, 2, 2);
    const head = w.addStack();
    const t = head.addText("SERVERS");
    t.font = Font.boldSystemFont(12);
    head.addSpacer();
    const c = head.addText(`${up}/${n} up`);
    c.font = Font.semiboldSystemFont(11);
    w.addSpacer(2);
    for (const r of res.slice(0, 3)) {
      const row = w.addStack();
      row.url = dashUrl(r.id);
      const a = row.addText((r.reach ? "\u25CF " : "\u25CB ") + r.title);
      a.font = Font.semiboldSystemFont(11);
      a.lineLimit = 1;
      row.addSpacer(4);
      row.addSpacer();
      const b = row.addText(short(r));
      b.font = Font.systemFont(11);
      b.lineLimit = 1;
    }
    w.addSpacer();
    return w;
  }

  // Home Screen
  const small = family === "small";
  const large = family === "large" || family === "extraLarge";
  w.backgroundImage = backgroundImage();
  w.setPadding(12, 14, 12, 14);
  const header = w.addStack();
  header.centerAlignContent();
  const t = header.addText(small ? "SERVERS" : "ALL SERVERS");
  t.font = Font.heavyRoundedSystemFont(12);
  t.textColor = Color.white();
  header.addSpacer();
  const pill = header.addStack();
  pill.centerAlignContent();
  glassStack(pill, { classic: 9, glass: 10 }, 1, 0.1);
  pill.setPadding(3, 8, 3, 8);
  const pt = pill.addText(`${up}/${n} UP`);
  pt.font = Font.boldMonospacedSystemFont(10);
  pt.textColor = up === n ? new Color("#34e0a1") : up ? new Color("#ffb454") : new Color("#ff5d73");
  if (small) {
    w.addSpacer();
    const big = w.addText(down.length ? `${down.length} OFFLINE` : "ALL UP");
    big.font = Font.heavyRoundedSystemFont(20);
    big.textColor = down.length ? new Color("#ff5d73") : new Color("#34e0a1");
    big.minimumScaleFactor = 0.6;
    big.lineLimit = 1;
    w.addSpacer(2);
    const sub = w.addText(down.length ? down.map((r) => r.title).join(", ") : `${n} ${n === 1 ? "server" : "servers"} answering`);
    sub.font = Font.mediumSystemFont(11);
    sub.textColor = new Color("#ffffff", 0.75);
    sub.lineLimit = 2;
    w.addSpacer();
    return w;
  }
  w.addSpacer(8);
  const max = large ? 8 : 4;
  for (const [i, r] of res.slice(0, max).entries()) {
    if (i > 0) w.addSpacer(large ? 7 : 5);
    const row = w.addStack();
    row.centerAlignContent();
    row.url = dashUrl(r.id);
    const d = row.addText("\u25CF");
    d.font = Font.systemFont(9);
    d.textColor = r.reach ? new Color("#34e0a1") : new Color("#ff5d73");
    row.addSpacer(6);
    const nm = row.addText(r.title);
    nm.font = Font.semiboldSystemFont(12);
    nm.textColor = Color.white();
    nm.lineLimit = 1;
    row.addSpacer(6);
    row.addSpacer();
    const fig = r.stats
      ? `CPU ${Math.round(r.stats.cpu)}%  RAM ${Math.round(r.stats.ram)}%` + (r.stats.storage ? `  DISK ${Math.round(r.stats.storage.percent)}%` : "")
      : r.reach ? (r.monitoring ? "online \u00B7 no Glances" : "online") : offlineLine(r.id);
    const f = row.addText(fig);
    f.font = Font.mediumMonospacedSystemFont(10);
    f.textColor = new Color("#ffffff", r.reach ? 0.8 : 0.6);
    f.lineLimit = 1;
    f.minimumScaleFactor = 0.7;
    if (large) {
      // the last 24 hours: one block per hour (green = always answered, red = an outage, grey = no checks)
      const h = historyOf(r.id);
      w.addSpacer(3);
      const strip = w.addStack();
      strip.centerAlignContent();
      strip.url = dashUrl(r.id);
      strip.addSpacer(15);
      const bw = Math.max(3, Math.floor((widgetInner(family) - 15 - 60 - 23) / 24));
      h.hours.forEach((x, k) => {
        if (k) strip.addSpacer(1);
        const b = strip.addStack();
        b.size = new Size(bw, 4);
        b.cornerRadius = 1;
        b.backgroundColor = x === 1 ? new Color("#34e0a1", 0.85) : x === 0 ? new Color("#ff5d73", 0.9) : new Color("#ffffff", 0.14);
      });
      strip.addSpacer();
      const u = strip.addText(h.day != null ? h.day + "%" : "");
      u.font = Font.mediumMonospacedSystemFont(9);
      u.textColor = new Color("#ffffff", 0.55);
    }
  }
  if (res.length > max) {
    w.addSpacer(4);
    const more = w.addText(`+${res.length - max} more in the dashboard`);
    more.font = Font.systemFont(10);
    more.textColor = new Color("#ffffff", 0.55);
  }
  w.addSpacer();
  return w;
}

// ---------- Live animated dashboard (shown when you tap the widget) ----------
const LIVE_HTML = `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="connect-src 'none'; frame-src 'none'; object-src 'none'; worker-src 'none'; base-uri 'none'; form-action 'none'">
<style>
*{box-sizing:border-box;margin:0;-webkit-tap-highlight-color:transparent}
html,body{min-height:100%;background:#0b1220;color:#fff;font-family:-apple-system,"SF Pro Rounded",system-ui,sans-serif}
body{overflow-y:auto;-webkit-overflow-scrolling:touch}
.bg{position:fixed;inset:0;overflow:hidden;pointer-events:none}
.blob{position:absolute;width:95vmax;height:95vmax;border-radius:50%;opacity:.5;will-change:transform;animation:drift 14s ease-in-out infinite alternate}
.b1{background:radial-gradient(circle,rgba(18,194,165,.75) 0%,rgba(18,194,165,0) 68%);top:-40vmax;left:-35vmax}
.b2{background:radial-gradient(circle,rgba(106,92,255,.75) 0%,rgba(106,92,255,0) 68%);bottom:-45vmax;right:-40vmax;animation-delay:-7s}
@keyframes drift{to{transform:translate(14vmax,10vmax) scale(1.2)}}
main{position:relative;min-height:100vh;padding:calc(env(safe-area-inset-top,0px) + 56px) 18px calc(env(safe-area-inset-bottom,0px) + 40px);display:flex;flex-direction:column;gap:16px}
header{display:flex;align-items:center;justify-content:space-between}
h1{font-size:22px;font-weight:800;letter-spacing:.12em}
.live{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;letter-spacing:.1em;padding:6px 12px;border-radius:99px;background:rgba(255,255,255,.1)}
.live .fo{font-size:9px;letter-spacing:.08em;color:#ffb454}
.dot{width:8px;height:8px;border-radius:50%;background:#34e0a1;box-shadow:0 0 6px rgba(52,224,161,.7)}
.dot.off{background:#ff5d73;box-shadow:0 0 6px rgba(255,93,115,.7)}
.dot.wait{background:rgba(255,255,255,.35);box-shadow:none}
#monst{flex:1;text-align:right;margin-right:10px;font-size:10px;letter-spacing:.1em;color:#ffb454;opacity:.9}
body.nomon .monwrap{display:none}
html body #dv{z-index:14} /* above the Settings sheet (#sv is 12) */
.sbtns button.del{background:rgba(255,93,115,.16);color:#ff5d73}
.sbtns button:disabled{opacity:.4}
/* server dots under the name (swipe the name to change server; the + adds one) */
.sdots{display:flex;align-items:center;gap:7px;margin:-8px 2px 0;min-height:16px}
.sdots i{display:block;width:7px;height:7px;border-radius:4px;background:rgba(255,255,255,.28);transition:width .3s,background .3s;cursor:pointer}
.sdots i.on{width:20px;background:var(--acc)}
.sdots b{font-size:15px;font-weight:600;line-height:1;opacity:.45;padding:0 4px;cursor:pointer}
@keyframes tslide{from{opacity:0;transform:translateX(var(--sx,0))}}
.tslide{animation:tslide .35s cubic-bezier(.22,1,.36,1)}
.shd h2 small{display:block;font-size:10px;font-weight:700;letter-spacing:.14em;opacity:.55;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sdiv{font-size:11px;font-weight:800;letter-spacing:.16em;opacity:.5;text-align:center;margin:6px 0 -6px}
@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(52,224,161,.7)}70%{box-shadow:0 0 0 9px rgba(52,224,161,0)}100%{box-shadow:0 0 0 0 rgba(52,224,161,0)}}
#grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.card{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);border-radius:24px;padding:18px 12px 14px;display:flex;flex-direction:column;align-items:center;gap:10px}
.ringwrap{position:relative;width:min(34vw,150px);aspect-ratio:1}
svg{width:100%;height:100%;overflow:visible}
circle{fill:none;stroke-width:10;stroke-linecap:round}
.track{stroke:rgba(255,255,255,.12)}
.arc{stroke-dasharray:326.7;stroke-dashoffset:326.7;transform:rotate(-90deg);transform-origin:60px 60px;transition:stroke-dashoffset 1.1s cubic-bezier(.22,1,.36,1),stroke .6s;filter:drop-shadow(0 0 7px var(--c,#34e0a1))}
.num{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:800;font-variant-numeric:tabular-nums}
.num small{font-size:15px;font-weight:700;opacity:.7;margin-left:1px}
.lbl{font-size:12px;font-weight:700;letter-spacing:.14em;opacity:.7}
.netcard{display:flex;justify-content:space-around;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);border-radius:24px;padding:18px 10px}
.net{display:flex;flex-direction:column;align-items:center;gap:6px}
.net b{font-size:20px;font-variant-numeric:tabular-nums}
.net span{font-size:11px;letter-spacing:.14em;opacity:.65;font-weight:700}
.arrow{font-size:20px;display:inline-block}
.dn{color:#5ac8fa}
.up{color:#ff9f6b}
.sec{font-size:12px;font-weight:700;letter-spacing:.14em;opacity:.6;margin:6px 4px -4px}
#svc{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.svc{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;min-width:0;display:flex;flex-direction:column;gap:4px;padding:14px;border-radius:20px;text-decoration:none;color:#fff;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1)}
.svc:active{background:rgba(255,255,255,.18)}
.ic{font-size:22px}
span.ic{max-width:100%;overflow:hidden;white-space:nowrap}
img.ic{width:26px;height:26px;object-fit:contain;display:block;pointer-events:none;-webkit-user-drag:none;-webkit-touch-callout:none}
.wide img.ic{width:14px;height:14px;flex:none}
.in img.lp{width:26px;height:26px;object-fit:contain;margin-left:8px;display:none;flex:none}
.in img.lp.ok{display:block}
.chip{flex:none;margin-left:8px;font-size:12px;font-weight:700;color:#fff;background:rgba(255,255,255,.14);border:0;border-radius:99px;padding:5px 10px;font-family:inherit}
.chip:active{background:rgba(255,255,255,.26)}
.fh{font-size:12px;opacity:.62;margin:0 4px}
.grp{grid-column:1/-1;min-width:0;scroll-margin-top:70px}
.grp.lifted{opacity:.25}
.grph{text-decoration:none;gap:10px;cursor:pointer;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
.grph .gt{display:flex;align-items:center;gap:10px;min-width:0}
.grph .gt b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.grph .gc{font-size:11px;opacity:.5;font-weight:700}
.grph .gr{display:flex;align-items:center;gap:10px;flex:none}
.grph .ic{font-size:18px;letter-spacing:0}
.grph img.ic{width:22px;height:22px}
.grph .sd{position:static}
.grph.ghost{position:fixed;z-index:20;margin:0;pointer-events:none;transform:scale(1.03);background:rgba(70,84,128,.96);box-shadow:0 14px 34px rgba(0,0,0,.5)}
.gbody{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding-top:12px}
.gbody:empty{display:flex;align-items:center;justify-content:center;min-height:58px;font-size:12px;opacity:.5}
.gbody:empty::before{content:"Drag buttons here"}
.sd.part{background:#ffb454;box-shadow:0 0 6px rgba(255,180,84,.8)}
#pl:empty{display:none}
#mv .btns button{flex:none}
#mv .btns button.gtxt{color:#34e0a1}
#mv .btns button.rtxt{color:#ff5d73}
#pv .btns button,#gdw button{flex:none}
.nm{font-size:15px;font-weight:700}
.pt{font-size:11px;opacity:.65;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.svc.lifted{opacity:.25}
.svc.ghost{position:fixed;z-index:20;margin:0;pointer-events:none;transform:scale(1.07);background:rgba(70,84,128,.96);box-shadow:0 14px 34px rgba(0,0,0,.5);-webkit-backdrop-filter:none;backdrop-filter:none}
.card{cursor:pointer}
.card{scroll-margin-top:70px}
.card.big{grid-column:1/-1;order:-1}
.card.big .ringwrap{width:min(40vw,160px)}
.detail{display:none;width:100%;flex-direction:column;gap:16px;padding:6px 4px 2px}
.card.big .detail{display:flex;animation:fade .3s ease}
@keyframes fade{from{opacity:0;transform:translateY(-6px)}}
.bigval{font-size:24px;font-weight:800;text-align:center;font-variant-numeric:tabular-nums}
.bigval small{font-size:14px;opacity:.6;font-weight:700}
.dgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:8px}
.ds{background:rgba(255,255,255,.06);border-radius:14px;padding:10px 6px;text-align:center;display:flex;flex-direction:column;gap:4px;min-width:0}
.ds b{font-size:14px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ds span{font-size:10px;letter-spacing:.12em;opacity:.55;font-weight:700}
.dh{font-size:11px;font-weight:700;letter-spacing:.14em;opacity:.6;margin:0 2px 8px}
.gbox{background:rgba(255,255,255,.05);border-radius:16px;padding:10px}
.gbox svg{width:100%;height:80px;display:block}
.gcap{display:flex;justify-content:space-between;font-size:10px;opacity:.5;margin-top:6px;letter-spacing:.06em}
.gwait{height:80px;display:flex;align-items:center;justify-content:center;font-size:12px;opacity:.5}
.prow{display:flex;align-items:center;gap:8px;font-size:13px;padding:5px 2px}
.pn{flex:0 0 36%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600}
.pb{flex:1;height:6px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden}
.pb i{display:block;height:100%;border-radius:3px}
.pv{flex:0 0 auto;min-width:84px;text-align:right;font-variant-numeric:tabular-nums;opacity:.85;font-size:12px}
.cores{display:flex;gap:6px;height:46px}
.cores div{flex:1;background:rgba(255,255,255,.08);border-radius:6px;position:relative;overflow:hidden}
.cores i{position:absolute;left:0;right:0;bottom:0;border-radius:6px;transition:height .6s}
.drv{background:rgba(255,255,255,.05);border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:10px;margin-bottom:10px}
.drvh{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.drvh b{font-size:15px}
.drvh span{font-size:12px;opacity:.7;font-variant-numeric:tabular-nums;white-space:nowrap}
.drv .pb{flex:none;width:100%;height:8px;border-radius:4px}
.svc{position:relative}
.sd{position:absolute;top:14px;right:14px;width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.25)}
.sd.up{background:#34e0a1;box-shadow:0 0 6px rgba(52,224,161,.8)}
.sd.dn{background:#ff5d73;box-shadow:0 0 6px rgba(255,93,115,.8)}
#svc.wide .svc,#hid.wide .svc{padding-right:15px}
.wide .sd{top:50%;right:6px;width:6px;height:6px;margin-top:-3px;box-shadow:none}
.hint{text-align:center;font-size:11px;letter-spacing:.14em;opacity:.55;font-weight:700}
.monbtn{display:flex;align-items:center;justify-content:space-between;width:100%;padding:14px 18px;border-radius:20px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.07);color:#fff;font-family:inherit;font-size:13px;font-weight:800;letter-spacing:.14em}
.monbtn:active{background:rgba(255,255,255,.14)}
.monbtn svg{width:18px;height:18px;opacity:.8;transition:transform .35s}
.monbtn.open svg{transform:rotate(180deg)}
.mon{display:grid;grid-template-rows:0fr;transition:grid-template-rows .4s cubic-bezier(.22,1,.36,1)}
.mon.open{grid-template-rows:1fr}
.moninner{min-height:0;overflow:hidden}
.monpad{display:flex;flex-direction:column;gap:16px;padding-top:16px}
.sechead{display:flex;align-items:center;justify-content:space-between;margin:6px 4px -4px}
.sechead .sec{margin:0}
.lay{font-size:12px;font-weight:700;color:#fff;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.14);border-radius:99px;padding:6px 12px;font-family:inherit}
.lay.on{background:#34e0a1;color:#06281d;border-color:transparent}
#svc.wide,#hid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.wide .svc{flex-direction:row;align-items:center;gap:4px;padding:0 6px;height:34px;border-radius:10px}
.wide .ic{font-size:13px}
.wide .nm{font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.wide .pt{display:none}
#hid{min-height:46px;padding:6px;border:1px dashed rgba(255,255,255,.16);border-radius:14px}
#hid:empty{display:flex;align-items:center;justify-content:center;font-size:12px;opacity:.5}
#hid:empty::before{content:"Drag buttons here to hide them from the widget"}
#svc:empty{display:flex;align-items:center;justify-content:center;min-height:90px;padding:16px;border:1px dashed rgba(255,255,255,.16);border-radius:20px;font-size:13px;opacity:.6;text-align:center}
#svc:not(.wide):empty::before{content:"No buttons yet. Tap + below to add your first service."}
#svc.wide:empty::before{content:"Nothing on the widget yet. Drag buttons up from the panel below."}
#hid .svc{opacity:.7}
.svc.over{opacity:.4;border-style:dashed}
#wextra{flex-direction:column;gap:14px}
.wnote{font-size:12px;opacity:.7;line-height:1.4;padding:0 4px}
.addwrap{display:flex;justify-content:center;margin-top:2px}
.addbtn{width:52px;height:52px;border-radius:16px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.1);color:#fff;font-size:28px;font-weight:300;display:flex;align-items:center;justify-content:center;font-family:inherit}
.addbtn:active{background:rgba(255,255,255,.22)}
#title{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.tw{position:relative;display:flex;align-items:center;gap:8px;min-width:0;cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.tchev{width:14px;height:14px;flex:none;opacity:.6;transition:transform .3s cubic-bezier(.22,1,.36,1)}
.tw.open .tchev{transform:rotate(180deg)}
.pmenu{position:absolute;top:calc(100% + 10px);left:0;z-index:9;min-width:190px;padding:6px;border-radius:18px;background:#1e2640;border:1px solid rgba(255,255,255,.14);box-shadow:0 20px 60px rgba(0,0,0,.5);display:none;flex-direction:column;gap:2px;transform-origin:top left}
.tw.open .pmenu{display:flex;animation:pop .2s cubic-bezier(.22,1,.36,1)}
.pmenu button{display:flex;align-items:center;gap:10px;height:42px;padding:0 12px;border:0;border-radius:12px;background:none;color:#fff;font-family:inherit;font-size:15px;font-weight:700;text-align:left}
.pmenu button:active{background:rgba(255,255,255,.12)}
.pmenu button.red{color:#ff5d73}
.pmenu svg{width:18px;height:18px;flex:none}
#cvl{display:none;flex-direction:column;gap:12px}
.cnote{font-size:13px;opacity:.65;line-height:1.4;text-align:center;padding:0 4px}
.toast{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 24px);z-index:30;max-width:86vw;padding:10px 16px;border-radius:18px;background:rgba(30,38,64,.96);border:1px solid rgba(255,255,255,.14);box-shadow:0 10px 30px rgba(0,0,0,.4);font-size:13px;font-weight:600;text-align:center;opacity:0;transform:translate(-50%,20px);transition:opacity .25s,transform .25s;pointer-events:none}
.toast.show{opacity:1;transform:translate(-50%,0)}
#ov,#mv,#rv,#gv,#pv,#cv,#av,#dv{position:fixed;inset:0;z-index:10;display:none;align-items:center;justify-content:center;background:rgba(5,10,20,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);padding:20px;overflow:auto}
#ov.show,#mv.show,#rv.show,#gv.show,#pv.show,#cv.show,#av.show,#dv.show{display:flex}
#xv{position:fixed;inset:0;z-index:11;display:none;align-items:center;justify-content:center;background:rgba(5,10,20,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);padding:20px;overflow:auto}
#xv.show{display:flex}
#xv .btns.col button,#mctr .btns button{flex:none}
#xv .btns button.gtxt,#mctr .btns button.gtxt{color:#34e0a1}
#xv .btns button.rtxt,#mctr .btns button.rtxt{color:#ff5d73}
#mctr{display:flex;flex-direction:column;gap:10px}
#mctr:empty{display:none}
.cctr{display:flex;justify-content:center}
.cctr .chip{margin:0}
pre.logs{max-height:52vh;overflow:auto;-webkit-overflow-scrolling:touch;margin:0;padding:10px;border-radius:12px;background:rgba(0,0,0,.35);font:11px/1.35 ui-monospace,Menlo,monospace;white-space:pre-wrap;word-break:break-word}
pre.logs.bad{color:#ff5d73}
.pfl{display:flex;flex-direction:column;gap:12px;max-height:52vh;overflow:auto;-webkit-overflow-scrolling:touch}
.pfr{display:flex;align-items:center;gap:10px}
.pfr.has{opacity:.4}
.pft{flex:1;min-width:0;display:flex;flex-direction:column}
.pft b{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pft span{font-size:11px;opacity:.55;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lay.upd{margin-right:6px;color:#34e0a1}
body:not(.glass) .prs{transform:scale(.96);opacity:.72;transition:transform .08s,opacity .08s}
body.stale #grid,body.stale .netcard{opacity:.45;transition:opacity .4s}
.monbtn.line span:first-child{display:none}
.monbtn.line #monst{color:#fff;opacity:.85;font-weight:700;letter-spacing:.02em;margin-left:0;flex:1;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ptr{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 6px);z-index:9;transform:translate(-50%,calc(var(--pd,0px) - 60px));padding:7px 14px;border-radius:99px;background:rgba(30,38,64,.9);border:1px solid rgba(255,255,255,.14);font-size:12px;font-weight:700;opacity:0;pointer-events:none;transition:opacity .2s}
#ptr.show{opacity:1}
#ptr.busy{transform:translate(-50%,10px);transition:transform .25s,opacity .2s}
.modal{width:min(86vw,340px);padding:22px 18px 18px;border-radius:30px;background:rgba(30,38,64,.94);border:1px solid rgba(255,255,255,.14);box-shadow:0 20px 60px rgba(0,0,0,.5);display:flex;flex-direction:column;gap:12px;animation:pop .22s cubic-bezier(.22,1,.36,1)}
@keyframes pop{from{transform:scale(.9);opacity:0}}
.modal h2{font-size:17px;font-weight:800;letter-spacing:.06em;text-align:center}
.f{display:flex;flex-direction:column;gap:5px}
.f label{font-size:11px;font-weight:700;letter-spacing:.12em;opacity:.6;margin-left:4px}
.in{display:flex;align-items:center;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:0 12px;height:44px}
.in span{opacity:.55;font-size:16px;margin-right:2px}
.in input{flex:1;min-width:0;background:none;border:0;outline:0;color:#fff;font-size:16px;font-family:inherit;height:100%}
.in input::placeholder{color:rgba(255,255,255,.3)}
.in select{background:none;border:0;outline:0;color:#fff;font-size:16px;font-family:inherit;opacity:.85;-webkit-appearance:none;appearance:none;padding:0;margin:0}
.in .chev{font-size:11px;opacity:.5;margin:0 8px 0 3px}
.tg{display:flex;align-items:center;justify-content:space-between;padding:0 4px}
.tg label{font-size:11px;font-weight:700;letter-spacing:.12em;opacity:.6}
.sw{position:relative;width:46px;height:28px;border-radius:14px;background:rgba(255,255,255,.18);transition:background .2s}
.sw i{position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .2s;box-shadow:0 1px 4px rgba(0,0,0,.35)}
.sw.on{background:#34e0a1}
.sw.on i{transform:translateX(18px)}
.err{font-size:12px;color:#ff5d73;text-align:center;min-height:14px}
.btns{display:flex;gap:10px}
.btns button{flex:1;height:44px;border:0;border-radius:14px;font-size:15px;font-weight:700;font-family:inherit;color:#fff;background:rgba(255,255,255,.12)}
.btns button.ok{background:#34e0a1;color:#06281d}
.btns button.del{background:#ff5d73;color:#fff}
.btns.col{flex-direction:column}
.hr{display:flex;align-items:center;gap:8px;flex:none}
.gear{width:40px;height:40px;border-radius:50%;border:0;padding:0;background:rgba(255,255,255,.1);color:#fff;display:flex;align-items:center;justify-content:center}
.gear:active{background:rgba(255,255,255,.2)}
.gear svg{width:19px;height:19px;opacity:.85}
body.monfixed #monb{display:none}
body.monfixed .monpad{padding-top:0}
.tw.nop{cursor:default}
.tw.nop .tchev{display:none}
body.c3 #svc:not(.wide),body.c3 .gbody{grid-template-columns:repeat(3,1fr);gap:10px}
body.c3 #svc:not(.wide) .svc,body.c3 .gbody .svc{padding:12px}
body.c3 #svc:not(.wide) .nm,body.c3 .gbody .nm{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
body.c3 #svc:not(.wide) .sd,body.c3 .gbody .sd{top:12px;right:12px}
#sv{position:fixed;inset:0;z-index:12;display:none;align-items:flex-start;justify-content:center;background:rgba(5,10,20,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);padding:calc(env(safe-area-inset-top,0px) + 16px) 12px calc(env(safe-area-inset-bottom,0px) + 24px);overflow:auto;-webkit-overflow-scrolling:touch}
#sv.show{display:flex}
.smod{width:min(94vw,460px);gap:18px;padding-top:14px}
.shd{display:flex;align-items:center;justify-content:space-between;gap:10px}
.shd h2{flex:1}
.shd button{height:36px;padding:0 14px;border:0;border-radius:12px;font-size:15px;font-weight:700;font-family:inherit;color:#fff;background:rgba(255,255,255,.12)}
.shd button.ok{background:#34e0a1;color:#06281d}
#sbody{display:flex;flex-direction:column;gap:20px}
.ssec{display:flex;flex-direction:column;gap:10px}
.ssec>.sec{margin:0 4px}
.scard{display:flex;flex-direction:column;gap:14px;padding:14px;border-radius:18px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08)}
.shint{font-size:12px;opacity:.62;margin:-6px 4px 0;line-height:1.4}
.srow{display:flex;align-items:center;gap:10px;min-width:0}
.srow .st{flex:1;min-width:0}
.srow .st b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.srow .st span{display:block;font-size:11px;opacity:.5;margin-top:2px}
.srow .chip{margin-left:0}
.trow{display:grid;grid-template-columns:60px 1fr 1fr;gap:8px;align-items:center}
.trow b{font-size:13px;opacity:.8;margin-left:4px}
.trow .in{height:40px;min-width:0}
.trow>*{min-width:0}
.trow.th span{font-size:10px;font-weight:700;letter-spacing:.12em;opacity:.5;text-align:center}
.sres{display:flex;flex-direction:column;gap:6px;font-size:12px}
.sfix{display:flex;flex-wrap:wrap;gap:6px;padding-left:16px}
.sfix .chip{margin:0}
.sback{display:flex}
.sback .chip{margin:0}
.spage{display:flex;align-items:center;gap:10px;padding:4px 0;cursor:pointer}
.spage div{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.spage b{font-size:15px}
.spage span{font-size:11px;opacity:.5}
.spage i{font-style:normal;font-size:22px;opacity:.4}
.spage+.spage{border-top:1px solid rgba(255,255,255,.08);padding-top:12px}
.sres div{display:flex;gap:8px;align-items:flex-start;line-height:1.35}
.sres i{flex:none;width:8px;height:8px;border-radius:50%;margin-top:4px;background:#34e0a1}
.sres .bad i{background:#ff5d73}
.sbtns{display:flex;flex-direction:column;gap:8px}
.sbtns button{height:44px;border:0;border-radius:14px;font-size:15px;font-weight:700;font-family:inherit;color:#fff;background:rgba(255,255,255,.12)}
.sbtns button:active{background:rgba(255,255,255,.2)}
.sbtns button.rtxt{color:#ff5d73}
.swait{text-align:center;font-size:13px;opacity:.6;padding:18px 0}
.sbusy{opacity:.5;pointer-events:none}
.serr{font-size:12px;color:#ff5d73;text-align:center;min-height:14px}
/* ---- popups: one taller than the screen scrolls; they start below Scriptable's close / share buttons ---- */
#ov,#mv,#rv,#gv,#pv,#cv,#av,#dv,#xv,#qv{align-items:flex-start;padding:calc(env(safe-area-inset-top,0px) + 56px) 16px calc(env(safe-area-inset-bottom,0px) + 24px);-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
#qv{position:fixed;inset:0;z-index:16;display:none;justify-content:center;background:rgba(5,10,20,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);overflow:auto}
#qv.show{display:flex}
.modal{margin:auto;flex:none}
/* Settings: the header (Cancel / Save) and the error line stay at the top; the page scrolls under them */
#sv{padding-top:calc(env(safe-area-inset-top,0px) + 56px)}
#sv>.smod{margin:0 auto;overflow:hidden;padding-bottom:0;max-height:calc(100vh - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 84px);max-height:calc(100dvh - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 84px)}
#sbody{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;margin:0 -18px;padding:2px 18px 22px}
#serr:empty{display:none}
.sgrp{display:flex;flex-direction:column;gap:14px}
.btns button:disabled{opacity:.4}
.toast.show{pointer-events:auto}
.toast{width:max-content}
.toast .tact{margin-left:12px;padding:5px 10px;border:0;border-radius:10px;background:rgba(255,255,255,.14);color:var(--acc);font:inherit;font-weight:800}
.sdots .sall{margin-left:auto;font-size:11px;padding:5px 11px}
.live{cursor:pointer}
/* Reduce Motion (either look): no animation, no transition */
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:.01ms!important;transition-delay:0s!important;scroll-behavior:auto!important}.blob,.b3{animation:none!important}}
/* keyboard focus (iPad keyboard, Full Keyboard Access) */
:focus{outline:none}
:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.in input:focus-visible,.in select:focus-visible{outline:none}
/* bigger tap areas for the server dots and the + next to them */
.sdots i{position:relative}
.sdots i::after{content:"";position:absolute;inset:-14px -6px}
.sdots b{padding:8px 12px;margin:-8px -8px}
/* the setup and tips cards on the dashboard */
.infoc{display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:20px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1)}
.infoc b{font-size:15px}
.infoc .cnote{text-align:left;padding:0}
.infoc ul{margin:0;padding-left:18px;font-size:13px;line-height:1.45;opacity:.8;display:flex;flex-direction:column;gap:5px}
/* ---- Theme & look (Settings). Defaults match the original look. ---- */
:root{--bg:#0b1220;--g1:18,194,165;--g2:106,92,255;--acc:#34e0a1;--acc-ink:#06281d;--panel:rgba(30,38,64,.94);--panel2:#1e2640;--glass:.07;--glowop:.5}
html,body{background:var(--bg)}
.b1{background:radial-gradient(circle,rgba(var(--g1),.75) 0%,rgba(var(--g1),0) 68%)}
.b2{background:radial-gradient(circle,rgba(var(--g2),.75) 0%,rgba(var(--g2),0) 68%)}
.blob{opacity:var(--glowop);transition:opacity .4s}
body.noanim .blob{animation:none;will-change:auto}
.sw.on{background:var(--acc)}
.seg{display:flex;gap:3px;padding:3px;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.12);border-radius:14px}
.seg button{flex:1;min-width:0;height:38px;border:0;border-radius:11px;background:none;color:#fff;font-size:14px;font-weight:700;font-family:inherit;opacity:.75;display:flex;align-items:center;justify-content:center;gap:7px}
.seg button i{flex:none;width:14px;height:14px;border-radius:50%;border:2px solid rgba(255,255,255,.5);box-sizing:border-box}
.seg button.on{background:var(--acc);color:var(--acc-ink);opacity:1}
.seg button.on i{border:4px solid var(--acc-ink);background:var(--acc)}
.segw{flex-wrap:wrap}
.slogin{display:flex;flex-direction:column;gap:12px;padding:12px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1)}
.slogin .srow{gap:8px}
.segw button{flex:1 1 30%}
.btns button.ok,.shd button.ok,.lay.on{background:var(--acc);color:var(--acc-ink)}
.modal{background:var(--panel)}
.pmenu{background:var(--panel2)}
.card,.svc,.monbtn,.netcard{background:rgba(255,255,255,var(--glass))}
body.sharp .card,body.sharp .netcard{border-radius:12px}
body.sharp .svc,body.sharp .monbtn,body.sharp .scard{border-radius:10px}
body.sharp .wide .svc{border-radius:6px}
body.sharp .modal{border-radius:16px}
body.sharp .in,body.sharp .btns button,body.sharp .sbtns button,body.sharp .addbtn{border-radius:8px}
body.frnd{font-family:ui-rounded,"SF Pro Rounded",-apple-system,system-ui,sans-serif}
body.fserif{font-family:ui-serif,"New York",Georgia,serif}
body.compact #svc:not(.wide) .svc,body.compact .gbody .svc{padding:10px 12px;gap:2px}
body.compact #svc:not(.wide) .ic,body.compact .gbody .ic{font-size:18px}
body.compact #svc:not(.wide) img.ic,body.compact .gbody img.ic{width:22px;height:22px}
body.compact #svc:not(.wide) .nm,body.compact .gbody .nm{font-size:13px}
body.compact #svc:not(.wide) .sd,body.compact .gbody .sd{top:10px;right:10px}
body.compact #svc:not(.wide),body.compact .gbody{gap:8px}
/* swatches in Settings */
.swl{display:flex;flex-wrap:wrap;gap:10px}
.swt{width:44px;height:44px;border-radius:50%;border:2px solid rgba(255,255,255,.15);padding:0;position:relative}
.swt.on{border-color:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.18)}
.swn{font-size:12px;opacity:.6;margin:2px 4px 0}
/* ===================== LIQUID GLASS LOOK (Settings > Appearance > Style) =====================
   Every rule below only applies while body has the "glass" class. :where() adds no specificity,
   so these rules override the classic ones exactly as the Liquid Glass edition does. */
:root{--spring:cubic-bezier(.34,1.56,.64,1);--soft:cubic-bezier(.22,1,.36,1);--glassdark:rgba(14,18,34,.38)}
@keyframes drift2{0%{transform:translate(-12vmax,-8vmax) scale(.85)}100%{transform:translate(14vmax,16vmax) scale(1.15)}}
@keyframes liftup{from{transform:scale(.92)}}
@keyframes rise{from{opacity:0;transform:translateY(16px) scale(.92)}}
body:where(.glass){-webkit-font-smoothing:antialiased}
:where(body.glass) h1{font-size:24px;letter-spacing:.1em}
:where(body.glass) .blob{width:110vmax;height:110vmax;animation-duration:18s;filter:saturate(1.25)}
:where(body.glass) .b3{position:absolute;width:75vmax;height:75vmax;border-radius:50%;top:35%;left:15%;background:radial-gradient(circle,color-mix(in srgb,var(--acc) 45%,transparent) 0%,transparent 65%);opacity:calc(var(--glowop)*.6);animation:drift2 23s ease-in-out infinite alternate;will-change:transform}
body:where(.glass).noanim .b3{animation:none}
:where(body.glass) header{position:relative;z-index:8}
:where(body.glass) .topfade{position:fixed;top:0;left:0;right:0;height:calc(env(safe-area-inset-top,0px) + 44px);z-index:9;pointer-events:none;-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%);-webkit-mask-image:linear-gradient(#000 35%,transparent);mask-image:linear-gradient(#000 35%,transparent)}
:where(body.glass) .card,:where(body.glass) .netcard,:where(body.glass) .svc,:where(body.glass) .monbtn,:where(body.glass) .live,:where(body.glass) .gear,:where(body.glass) .addbtn,:where(body.glass) .lay,:where(body.glass) .chip,:where(body.glass) .btns button,:where(body.glass) .sbtns button,:where(body.glass) .shd button,:where(body.glass) .scard,:where(body.glass) .seg,:where(body.glass) .svc:active,:where(body.glass) .monbtn:active,:where(body.glass) .addbtn:active,:where(body.glass) .gear:active,:where(body.glass) .chip:active,:where(body.glass) .sbtns button:active{background:linear-gradient(165deg,rgba(255,255,255,calc(var(--glass)*2.3)) 0%,rgba(255,255,255,calc(var(--glass)*.6)) 52%,rgba(255,255,255,calc(var(--glass)*1.3)) 100%);
  border:0;
  -webkit-backdrop-filter:blur(22px) saturate(185%);backdrop-filter:blur(22px) saturate(185%);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.26),inset 0 -1px 0 rgba(255,255,255,.05),0 12px 30px -10px rgba(0,0,0,.5);}
:where(body.glass) .card,:where(body.glass) .netcard,:where(body.glass) .svc,:where(body.glass) .monbtn,:where(body.glass) .live,:where(body.glass) .gear,:where(body.glass) .addbtn,:where(body.glass) .lay,:where(body.glass) .chip,:where(body.glass) .btns button,:where(body.glass) .sbtns button,:where(body.glass) .shd button,:where(body.glass) .scard,:where(body.glass) .modal,:where(body.glass) .pmenu button,:where(body.glass) .seg{position:relative}
:where(body.glass) .modal,:where(body.glass) .pmenu,:where(body.glass) .toast{background:linear-gradient(165deg,rgba(255,255,255,.17),rgba(255,255,255,.04) 55%,rgba(255,255,255,.08)),var(--glassdark);
  border:0;-webkit-backdrop-filter:blur(40px) saturate(190%);backdrop-filter:blur(40px) saturate(190%);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 30px 70px -10px rgba(0,0,0,.6);}
:where(body.glass) .card::before,:where(body.glass) .netcard::before,:where(body.glass) .svc::before,:where(body.glass) .monbtn::before,:where(body.glass) .live::before,:where(body.glass) .gear::before,:where(body.glass) .addbtn::before,:where(body.glass) .lay::before,:where(body.glass) .chip::before,:where(body.glass) .btns button::before,:where(body.glass) .sbtns button::before,:where(body.glass) .shd button::before,:where(body.glass) .scard::before,:where(body.glass) .modal::before,:where(body.glass) .pmenu::before,:where(body.glass) .toast::before,:where(body.glass) .seg::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1px;pointer-events:none;
  background:linear-gradient(140deg,rgba(255,255,255,.62),rgba(255,255,255,.14) 28%,rgba(255,255,255,0) 48%,rgba(255,255,255,.06) 68%,rgba(255,255,255,.34));
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;}
:where(body.glass) .card::after,:where(body.glass) .netcard::after,:where(body.glass) .svc::after,:where(body.glass) .monbtn::after,:where(body.glass) .live::after,:where(body.glass) .gear::after,:where(body.glass) .addbtn::after,:where(body.glass) .lay::after,:where(body.glass) .chip::after,:where(body.glass) .btns button::after,:where(body.glass) .sbtns button::after,:where(body.glass) .shd button::after,:where(body.glass) .pmenu button::after,:where(body.glass) .seg button::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;
  background:radial-gradient(circle at var(--mx,50%) var(--my,50%),rgba(255,255,255,.34),rgba(255,255,255,.08) 35%,rgba(255,255,255,0) 65%);
  opacity:0;transition:opacity .6s var(--soft);}
:where(body.glass) .prs::after{opacity:1;transition:opacity .07s}
:where(body.glass) .card,:where(body.glass) .netcard,:where(body.glass) .svc,:where(body.glass) .monbtn,:where(body.glass) .live,:where(body.glass) .gear,:where(body.glass) .addbtn,:where(body.glass) .lay,:where(body.glass) .chip,:where(body.glass) .btns button,:where(body.glass) .sbtns button,:where(body.glass) .shd button,:where(body.glass) .pmenu button,:where(body.glass) .swt,:where(body.glass) .seg button{transition:transform .6s var(--spring),opacity .35s,background .3s,box-shadow .3s;}
:where(body.glass) .prs{transform:scale(.94)}
:where(body.glass) .svc.prs,:where(body.glass) .grph.prs{transform:scale(.92);transition:transform .5s cubic-bezier(.2,.8,.2,1),opacity .3s}
:where(body.glass) .card.prs{transform:scale(.965)}
:where(body.glass) .card.big.prs{transform:scale(.99)}
:where(body.glass) .addbtn.prs{transform:scale(.88) rotate(90deg)}
:where(body.glass) .gear svg{transition:transform .7s var(--spring)}
:where(body.glass) .gear.prs svg{transform:rotate(75deg)}
:where(body.glass) .swt.prs{transform:scale(.85)}
:where(body.glass) .card,:where(body.glass) .netcard{border-radius:30px}
:where(body.glass) .svc{border-radius:24px}
:where(body.glass) .monbtn{border-radius:24px}
:where(body.glass) .modal{border-radius:36px}
:where(body.glass) .live{padding:7px 13px}
:where(body.glass) .gear{width:40px;height:40px}
:where(body.glass) .addbtn{width:58px;height:58px;border-radius:50%;font-size:30px}
:where(body.glass) .lay{padding:7px 14px}
:where(body.glass) .seg{border-radius:16px}
:where(body.glass) .seg button{position:relative;border-radius:13px}
:where(body.glass) .lay.on,:where(body.glass) .btns button.ok,:where(body.glass) .shd button.ok,:where(body.glass) .lay.on:active,:where(body.glass) .seg button.on{background:linear-gradient(180deg,rgba(255,255,255,.42),rgba(255,255,255,0) 58%),var(--acc);color:var(--acc-ink);box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 8px 22px -8px var(--acc)}
:where(body.glass) .btns button.del{background:linear-gradient(180deg,rgba(255,255,255,.38),rgba(255,255,255,0) 58%),#ff5d73;box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 8px 22px -8px #ff5d73}
:where(body.glass) .btns button,:where(body.glass) .sbtns button{height:48px;border-radius:16px}
:where(body.glass) .nm{font-weight:650}
:where(body.glass) #hid .svc{opacity:.7}
:where(body.glass) .svc.over{opacity:.32;border-style:none}
:where(body.glass) .wide .svc{border-radius:12px}
:where(body.glass) .svc.lifted,:where(body.glass) .grp.lifted{opacity:.15;transform:scale(.88)}
:where(body.glass) .svc.ghost,:where(body.glass) .grph.ghost{background:linear-gradient(165deg,rgba(255,255,255,.3),rgba(255,255,255,.1)),rgba(30,36,60,.35);
  -webkit-backdrop-filter:blur(24px) saturate(190%);backdrop-filter:blur(24px) saturate(190%);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 28px 60px -8px rgba(0,0,0,.65);
  transform:scale(1.1);animation:liftup .45s var(--spring);transition:none;}
:where(body.glass) .ds,:where(body.glass) .gbox,:where(body.glass) .drv{background:rgba(255,255,255,.06);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),inset 0 0 0 .5px rgba(255,255,255,.06)}
:where(body.glass) .ds{border-radius:16px}
:where(body.glass) .pb,:where(body.glass) .cores div{background:rgba(255,255,255,.08);box-shadow:inset 0 1px 2px rgba(0,0,0,.25)}
:where(body.glass) .pb i,:where(body.glass) .cores i{box-shadow:inset 0 1px 0 rgba(255,255,255,.4)}
:where(body.glass) .track{stroke:rgba(255,255,255,.09)}
:where(body.glass) .arc{transition:stroke-dashoffset 1.4s var(--soft),stroke .6s}
:where(body.glass) .ringwrap::before{content:"";position:absolute;inset:17%;border-radius:50%;background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.16),rgba(255,255,255,.02) 70%);box-shadow:inset 0 1px 0 rgba(255,255,255,.28),inset 0 -10px 20px rgba(0,0,0,.18)}
:where(body.glass) .sd{transition:background .5s,box-shadow .5s}
:where(body.glass) .sd.up{box-shadow:0 0 0 3px rgba(52,224,161,.16),0 0 10px rgba(52,224,161,.9)}
:where(body.glass) .sd.dn{box-shadow:0 0 0 3px rgba(255,93,115,.16),0 0 10px rgba(255,93,115,.9)}
:where(body.glass) .sd.part{box-shadow:0 0 0 3px rgba(255,180,84,.16),0 0 10px rgba(255,180,84,.9)}
:where(body.glass) .in{background:rgba(255,255,255,.06);border:0;border-radius:16px;box-shadow:inset 0 1px 3px rgba(0,0,0,.3),inset 0 0 0 .5px rgba(255,255,255,.14);transition:box-shadow .35s var(--soft),background .35s}
:where(body.glass) .in:focus-within{background:rgba(255,255,255,.11);box-shadow:inset 0 1px 3px rgba(0,0,0,.25),0 0 0 1.5px var(--acc),0 0 22px -4px var(--acc)}
:where(body.glass) .sw{background:rgba(120,120,135,.32);box-shadow:inset 0 1px 3px rgba(0,0,0,.3),inset 0 0 0 .5px rgba(255,255,255,.12);transition:background .4s var(--soft)}
:where(body.glass) .sw.on{background:var(--acc)}
:where(body.glass) .sw i{transition:transform .5s var(--spring),width .35s var(--spring),left .35s var(--spring),background .3s,box-shadow .3s}
:where(body.glass) .sw:active i{width:30px;background:rgba(255,255,255,.6);box-shadow:inset 0 1px 1px rgba(255,255,255,.95),inset 0 -1px 2px rgba(0,0,0,.1),0 3px 10px rgba(0,0,0,.35)}
:where(body.glass) .sw.on:active i{transform:translateX(10px)}
:where(body.glass) .swt{transition:transform .5s var(--spring),box-shadow .3s,border-color .3s}
:where(body.glass) .swt.on{transform:scale(1.08)}
:where(body.glass) #ov,:where(body.glass) #mv,:where(body.glass) #rv,:where(body.glass) #gv,:where(body.glass) #pv,:where(body.glass) #cv,:where(body.glass) #av,:where(body.glass) #dv,:where(body.glass) #sv{display:flex!important;visibility:hidden;opacity:0;pointer-events:none;background:rgba(0,0,0,.28);
  -webkit-backdrop-filter:blur(0);backdrop-filter:blur(0);
  transition:opacity .3s var(--soft),visibility 0s linear .35s,-webkit-backdrop-filter .35s,backdrop-filter .35s;}
:where(body.glass) #ov.show,:where(body.glass) #mv.show,:where(body.glass) #rv.show,:where(body.glass) #gv.show,:where(body.glass) #pv.show,:where(body.glass) #cv.show,:where(body.glass) #av.show,:where(body.glass) #dv.show,:where(body.glass) #sv.show{visibility:visible;opacity:1;pointer-events:auto;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);
  transition:opacity .25s var(--soft),visibility 0s,-webkit-backdrop-filter .4s,backdrop-filter .4s;}
:where(body.glass) .modal{animation:none;transform:scale(.84) translateY(18px);opacity:0;transition:transform .3s var(--soft),opacity .22s}
:where(body.glass) .show>.modal{transform:none;opacity:1;transition:transform .6s var(--spring),opacity .25s}
:where(body.glass) #sv>.modal{transform:translateY(90px) scale(.96)}
:where(body.glass) #sv.show>.modal{transform:none}
:where(body.glass) .show>.modal>*{animation:rise .55s var(--spring) both}
:where(body.glass) .show>.modal>*:nth-child(2){animation-delay:.03s}
:where(body.glass) .show>.modal>*:nth-child(3){animation-delay:.06s}
:where(body.glass) .show>.modal>*:nth-child(4){animation-delay:.09s}
:where(body.glass) .show>.modal>*:nth-child(5){animation-delay:.12s}
:where(body.glass) .show>.modal>*:nth-child(6){animation-delay:.15s}
:where(body.glass) .show>.modal>*:nth-child(7){animation-delay:.18s}
:where(body.glass) .show>.modal>*:nth-child(n+8){animation-delay:.21s}
:where(body.glass) .show>.modal .btns.col button{animation:rise .55s var(--spring) both}
:where(body.glass) .show>.modal .btns.col button:nth-child(2){animation-delay:.05s}
:where(body.glass) .show>.modal .btns.col button:nth-child(3){animation-delay:.1s}
:where(body.glass) .show>.modal .btns.col button:nth-child(4){animation-delay:.15s}
:where(body.glass) .show>.modal .btns.col button:nth-child(n+5){animation-delay:.2s}
:where(body.glass) .pmenu{background:linear-gradient(165deg,rgba(255,255,255,.16),rgba(255,255,255,.03) 55%,rgba(255,255,255,.07)),rgba(16,20,36,.8)}
:where(body.glass) .pmenu{display:flex!important;visibility:hidden;opacity:0;transform:scale(.35) translate(-14px,-30px);transform-origin:14px 0;border-radius:22px;
  transition:transform .3s var(--soft),opacity .18s,visibility 0s linear .3s;animation:none!important}
:where(body.glass) .tw.open .pmenu{visibility:visible;opacity:1;transform:none;transition:transform .55s var(--spring),opacity .18s,visibility 0s;animation:none!important}
:where(body.glass) .tw.open .pmenu button{animation:rise .5s var(--spring) both}
:where(body.glass) .tw.open .pmenu button:nth-child(2){animation-delay:.06s}
:where(body.glass) .pmenu button{border-radius:14px}
:where(body.glass) .tchev{transition:transform .5s var(--spring)}
:where(body.glass) .mon{transition:grid-template-rows .6s var(--soft)}
:where(body.glass) .moninner{margin:0 -16px;padding:0 16px;opacity:0;transition:opacity .25s}
:where(body.glass) .mon.open>.moninner{opacity:1;transition:opacity .5s .06s}
:where(body.glass) .monpad{padding-bottom:16px}
:where(body.glass) .gbody{padding-bottom:14px}
:where(body.glass) .monbtn svg{transition:transform .6s var(--spring)}
:where(body.glass) .toast{border-radius:22px;padding:12px 18px;transform:translate(-50%,40px) scale(.85);transition:opacity .3s,transform .6s var(--spring)}
:where(body.glass) .toast.show{transform:translate(-50%,0) scale(1)}
:where(body.glass) .detail.fresh>*{animation:rise .6s var(--spring) both}
:where(body.glass) .detail.fresh>*:nth-child(2){animation-delay:.05s}
:where(body.glass) .detail.fresh>*:nth-child(3){animation-delay:.1s}
:where(body.glass) .detail.fresh>*:nth-child(4){animation-delay:.15s}
:where(body.glass) .detail.fresh>*:nth-child(5){animation-delay:.2s}
:where(body.glass) .detail.fresh>*:nth-child(n+6){animation-delay:.25s}
:where(body.glass) .card.big .detail{animation:none}
:where(body.glass) .enter{animation:rise .75s var(--spring) both;animation-delay:calc(var(--i,0) * 32ms)}
:where(body.glass) .intro{animation:rise .9s var(--spring) both}
body:where(.glass):not(.ready) .enter,body:where(.glass):not(.ready) .intro{animation-play-state:paused}
:where(body.glass) .ssec.enter{animation-delay:calc(var(--i,0) * 55ms)}
@media (prefers-reduced-motion:reduce){body:where(.glass) .blob,body:where(.glass) .b3{animation:none}body:where(.glass) .enter,body:where(.glass) .intro{animation-duration:.01s}}
/* ---------- startup screen (Settings > Appearance > Startup animation; works with either style) ---------- */
#splash{position:fixed;inset:0;z-index:100;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;background:var(--bg);overflow:hidden;
  transition:opacity .6s var(--soft),transform .8s var(--soft)}
#splash.out{opacity:0;transform:scale(1.15);pointer-events:none}
.sp-glow{position:absolute;width:120vmax;height:120vmax;border-radius:50%;opacity:calc(var(--glowop) * 1.3);animation:spglow 2.4s var(--soft) both}
.sp-g1{background:radial-gradient(circle,rgba(var(--g1),.7),rgba(var(--g1),0) 60%);top:-60vmax;left:-50vmax}
.sp-g2{background:radial-gradient(circle,rgba(var(--g2),.7),rgba(var(--g2),0) 60%);bottom:-60vmax;right:-50vmax}
@keyframes spglow{from{transform:scale(.4);opacity:0}}
.sp-orb{position:relative;width:138px;height:138px;border-radius:42px;display:flex;align-items:center;justify-content:center;
  background:linear-gradient(160deg,rgba(255,255,255,.22),rgba(255,255,255,.04) 55%,rgba(255,255,255,.1));
  box-shadow:inset 0 1px 0 rgba(255,255,255,.45),inset 0 -1px 0 rgba(255,255,255,.08),0 30px 60px -12px rgba(0,0,0,.6);
  animation:orbin .9s var(--spring) both;overflow:hidden;-webkit-mask-image:-webkit-radial-gradient(white,black);will-change:transform,opacity}
.sp-orb::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1.2px;background:linear-gradient(140deg,rgba(255,255,255,.8),rgba(255,255,255,.1) 35%,rgba(255,255,255,0) 55%,rgba(255,255,255,.45));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
.sp-orb::after{content:"";position:absolute;top:-50%;left:-80%;width:60%;height:200%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent);transform:rotate(20deg);animation:sweep 1.1s .55s var(--soft) both}
@keyframes sweep{from{left:-80%}to{left:150%}}
@keyframes orbin{0%{transform:scale(.3);opacity:0}100%{transform:scale(1);opacity:1}}
.sp-orb svg{position:absolute;left:13px;top:13px;width:112px;height:112px;overflow:visible}
.sp-tr{fill:none;stroke:rgba(255,255,255,.12);stroke-width:8}
.sp-arc{fill:none;stroke:var(--acc);stroke-width:8;stroke-linecap:round;stroke-dasharray:301.6;stroke-dashoffset:301.6;transform:rotate(-90deg);transform-origin:60px 60px;animation:spdraw 1s .2s var(--soft) forwards}
@keyframes spdraw{to{stroke-dashoffset:52}}
.sp-b{position:relative;font-size:40px;font-weight:900;letter-spacing:-.05em;animation:spb .7s .4s var(--spring) both}
@keyframes spb{from{opacity:0;transform:scale(.4)}}
.sp-name{font-size:14px;font-weight:800;letter-spacing:.34em;opacity:.85;animation:spname 1s .45s var(--soft) both;padding-left:.34em}
@keyframes spname{from{opacity:0;transform:scale(1.25)}}
body:not(.boot) #splash,body:not(.boot) #splash *{animation-play-state:paused!important}
body:not(.splashon) #splash{display:none}
</style></head><body>
<div id="splash" onclick="skipSplash()" aria-hidden="true"><div class="sp-glow sp-g1"></div><div class="sp-glow sp-g2"></div><div class="sp-orb"><svg viewBox="0 0 120 120"><circle class="sp-tr" cx="60" cy="60" r="48"/><circle class="sp-arc" cx="60" cy="60" r="48"/></svg><div class="sp-b">-b</div></div><div class="sp-name">-BOARD</div></div>
<div class="bg" aria-hidden="true"><div class="blob b1"></div><div class="blob b2"></div><div class="b3"></div></div>
<div class="topfade"></div>
<main>
<header class="intro"><div class="tw" id="tw" role="button" tabindex="0" aria-haspopup="menu" aria-label="Server name. Tap for Reboot or Shut down, hold to rename, swipe to switch servers."><h1 id="title"></h1><svg class="tchev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg><div class="pmenu"><button onclick="openPower('restart')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/></svg>Reboot</button><button class="red" onclick="openPower('off')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3v9"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0"/></svg>Shut down</button></div></div><div class="hr"><div class="live" id="livep" role="button" tabindex="0" aria-label="Status. Tap to check now." onclick="checkNow()"><div class="dot wait" id="dot"></div><span id="st">...</span><span class="fo" id="fot" style="display:none">FAILOVER</span></div><button class="gear" onclick="openSettings()" aria-label="Settings"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></button></div></header>
<div class="sdots intro" id="sdots" style="animation-delay:.04s"></div>
<div class="infoc" id="setupc" style="display:none"><b>No server set up yet</b><div class="cnote">Enter your server's address and type in Settings. Then -board shows whether it's online, and you can add buttons and use the widget.</div><div class="btns"><button class="ok" onclick="openSettings()">Set up your server</button></div></div>
<div class="infoc" id="offc" style="display:none" role="alert"><b id="offt">Can't reach the server</b><div class="cnote" id="offn"></div><div class="btns"><button class="ok" onclick="checkNow()">Try again</button><button onclick="openSettings()">Settings</button></div></div>
<div class="infoc" id="tipc" style="display:none"><b>Tips</b><ul><li>Hold a button and drag to move it. Hold and let go for its menu: edit, delete, stacks, Start / Stop, logs.</li><li>Tap the server name for Reboot / Shut down. Hold it to rename the server. Swipe it left or right to switch servers.</li><li>Pull the dashboard down to refresh it.</li><li>Tap a Monitoring card for details and a history graph.</li></ul><div class="btns"><button class="ok" onclick="closeTips()">Got it</button></div></div>
<div class="monwrap intro" style="animation-delay:.08s"><button class="monbtn" id="monb" onclick="toggleMon()"><span>MONITORING</span><span id="monst"></span><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="mon" id="mon"><div class="moninner"><div class="monpad">
<div id="grid"></div>
<div class="netcard">
<div class="net"><span class="arrow dn">&#8595;</span><b id="down">0 B/s</b><span>DOWNLOAD</span></div>
<div class="net"><span class="arrow up">&#8593;</span><b id="up">0 B/s</b><span>UPLOAD</span></div>
</div>
</div></div></div></div>
<div class="sechead intro" style="animation-delay:.14s"><div class="sec" id="sect">SERVICES</div><button class="lay" id="layb" onclick="toggleMode()">Widget layout</button></div>
<div id="svc"></div>
<div id="wextra" style="display:none"><div class="wnote" id="wnote">The large widget fits 24 buttons. Dimmed ones will not show. Press, hold and drag to reorder, or drag a button between the two panels to show or hide it.</div><div id="hidwrap" style="display:none"><div class="sec" style="margin:0 4px 8px">NOT ON WIDGET</div><div id="hid" class="wide"></div></div></div>
<div class="addwrap intro" style="animation-delay:.3s" id="addwrap"><button class="addbtn" onclick="openAdd()" aria-label="Add a service">+</button></div>
</main>
<div id="cv">
<div class="modal" role="dialog" aria-modal="true">
<h2 id="cvt">REBOOT SERVER?</h2>
<div class="cnote" id="cvn"></div>
<div id="cvl">
<div class="f"><label id="cul">USERNAME</label><div class="in"><input id="cu" type="text" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="username"></div></div>
<div class="f"><label id="cpl">PASSWORD</label><div class="in"><input id="cp" type="password" autocomplete="current-password"></div></div>
<div class="fh">Asked once, then saved in the iOS Keychain.</div>
</div>
<div class="err" id="cer"></div>
<div class="btns"><button onclick="closePower()">Cancel</button><button class="del" id="cok" onclick="confirmPower()">Reboot</button></div>
</div>
</div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<div id="sv">
<div class="modal smod" role="dialog" aria-modal="true" aria-labelledby="sttl">
<div class="shd"><button onclick="closeSettings()">Cancel</button><h2 id="sttl">SETTINGS</h2><button class="ok" id="ssave" onclick="saveSettings()">Save</button></div>
<div class="serr" id="serr"></div>
<div id="sbody"><div class="swait">Loading...</div></div>
</div>
</div>
<div id="ov">
<div class="modal" role="dialog" aria-modal="true">
<h2 id="at">ADD SERVICE</h2>
<div class="f"><label>SERVICE NAME</label><div class="in"><input id="fn" type="text" placeholder="e.g. Jellyfin" maxlength="24" autocomplete="off"></div></div>
<div class="f"><label id="fal">ADDRESS</label><div class="in"><select id="fs"><option value="http">http://</option><option value="https">https://</option></select><span class="chev">&#9662;</span><input id="fa" type="text" inputmode="url" placeholder="192.168.1.10" autocapitalize="none" autocorrect="off" spellcheck="false"></div></div>
<div class="f" id="ff2"><label>FAILOVER ADDRESS</label><div class="in"><input id="fa2" type="text" inputmode="url" placeholder="192.168.1.10" autocapitalize="none" autocorrect="off" spellcheck="false"></div></div>
<div class="fh" id="fah"></div>
<div class="tg"><label>USE PORT</label><div class="sw on" id="sw" role="switch" tabindex="0" aria-checked="true" aria-label="Use port" onclick="togglePort()"><i></i></div></div>
<div class="f" id="pf"><label>PORT</label><div class="in"><input id="fp" type="text" inputmode="numeric" placeholder="8080" maxlength="5"></div></div>
<div class="f"><label>LOGO URL (OPTIONAL)</label><div class="in"><input id="fl" type="text" inputmode="url" placeholder="https://.../logo.png" autocapitalize="none" autocorrect="off" spellcheck="false" oninput="previewLogo('fl','flp')"><img id="flp" class="lp" alt="" onload="this.className='lp ok'" onerror="this.className='lp'"><button class="chip" type="button" onclick="guessLogo('fn','fl','flp','flh')">Auto</button></div><div class="fh" id="flh">Empty = emoji. Auto guesses from the name.</div></div>
<div class="tg" id="wtg"><label>SHOW ON WIDGET</label><div class="sw on" id="sw2" role="switch" tabindex="0" aria-checked="true" aria-label="Show on widget" onclick="toggleWidget()"><i></i></div></div>
<div class="err" id="er"></div>
<div class="btns"><button onclick="closeAdd()">Cancel</button><button class="ok" id="okb" onclick="submitAdd()">Add</button></div>
</div>
</div>
<div id="av">
<div class="modal" id="avm"></div>
</div>
<div id="dv">
<div class="modal" role="dialog" aria-modal="true">
<h2 id="dvt">DELETE SERVER?</h2>
<div class="cnote" id="dvn"></div>
<div class="btns"><button onclick="closeDelServer()">Cancel</button><button class="del" onclick="confirmDelServer()">Delete</button></div>
</div>
</div>
<div id="rv">
<div class="modal" role="dialog" aria-modal="true">
<h2>RENAME SERVER</h2>
<div class="f"><label>SERVER NAME</label><div class="in"><input id="rn" type="text" maxlength="20" autocomplete="off"></div></div>
<div class="err" id="rer"></div>
<div class="btns"><button onclick="closeRename()">Cancel</button><button class="ok" onclick="saveRename()">Save</button></div>
</div>
</div>
<div id="qv">
<div class="modal" role="dialog" aria-modal="true">
<h2 id="qvt"></h2>
<div class="cnote" id="qvn"></div>
<div class="btns"><button id="qvc" onclick="closeAsk()">Cancel</button><button class="del" id="qvo" onclick="okAsk()">OK</button></div>
</div>
</div>
<div id="mv">
<div class="modal" role="dialog" aria-modal="true">
<h2 id="mt"></h2>
<div class="btns col"><button id="sbtn" onclick="menuStack()">Add to stack</button><button class="gtxt" onclick="menuEdit()">Edit</button><button class="rtxt" id="dbtn" onclick="menuDel()">Delete</button><button onclick="closeMenu()">Cancel</button></div>
</div>
</div>
<div id="pv">
<div class="modal" role="dialog" aria-modal="true">
<h2 id="pvt">ADD TO STACK</h2>
<div class="btns col" id="pl"></div>
<div class="btns col"><button class="ok" onclick="pickNew()">New stack</button><button class="del" id="prm" onclick="pickRemove()">Remove from stack</button><button onclick="closePick()">Cancel</button></div>
</div>
</div>
<div id="gv">
<div class="modal" role="dialog" aria-modal="true">
<h2 id="gvt">NEW STACK</h2>
<div class="f"><label>STACK NAME</label><div class="in"><input id="gnm" type="text" placeholder="e.g. Media" maxlength="24" autocomplete="off"></div></div>
<div class="f"><label>LOGO URL (OPTIONAL)</label><div class="in"><input id="gl" type="text" inputmode="url" placeholder="https://.../logo.png" autocapitalize="none" autocorrect="off" spellcheck="false" oninput="previewLogo('gl','glp')"><img id="glp" class="lp" alt="" onload="this.className='lp ok'" onerror="this.className='lp'"><button class="chip" type="button" onclick="guessLogo('gnm','gl','glp','glh')">Auto</button></div><div class="fh" id="glh"></div></div>
<div class="tg"><label>SHOW MEMBERS ON WIDGET</label><div class="sw" id="sw3" role="switch" tabindex="0" aria-checked="false" aria-label="Show members on widget" onclick="toggleExp()"><i></i></div></div>
<div class="err" id="ger"></div>
<div class="btns"><button onclick="closeStack()">Cancel</button><button class="ok" id="gok" onclick="saveStack()">Create</button></div>
<div class="btns col" id="gdw"><button class="del" id="gdel" onclick="ungroup()">Ungroup</button></div>
</div>
</div>
<script>
// ---- Page -> Scriptable ----
// A request (add://, set://, rpc:// ...) goes into a queue, and one q:// page load tells Scriptable to collect the
// queue (__drain). iOS passes on only the last of several page loads asked for close together, so a request sent as
// a page load of its own could be lost; queued, it can't be, and a signal that got lost is sent again.
var __q = [], __qn = 0, __qT = null;
function go(u){
  __q.push(String(u));
  __qSignal();
}
function __qSignal(){
  clearTimeout(__qT);
  location.href = "q://go?n=" + (++__qn);
  __qT = setTimeout(function(){ if (__q.length) __qSignal(); }, 900);
}
function __drain(){
  var q = __q;
  __q = [];
  clearTimeout(__qT);
  return JSON.stringify(q);
}
// links to Scriptable (a button's open://) go through the queue too
document.addEventListener("click", function(e){
  var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
  if (!a || e.defaultPrevented) return;
  var u = a.getAttribute("href") || "";
  if (/^[a-z]+:[/][/]/i.test(u) && !/^https?:/i.test(u)) { e.preventDefault(); go(u); }
});
// a page error is written to the problems log (Settings > About > Diagnostics)
window.addEventListener("error", function(e){
  try { go("log://go?m=" + encodeURIComponent(String(e.message || "error") + " (line " + (e.lineno || 0) + ")")); } catch (x) {}
});
var C = 326.7;
var cards = {};
function col(p){ return p >= 85 ? "#ff5d73" : p >= 60 ? "#ffb454" : "#34e0a1"; }
function fmt(b){
  var u = ["B","KB","MB","GB","TB"], i = 0;
  while (b >= 1024 && i < 4) { b /= 1024; i++; }
  return (b >= 100 || i === 0 ? Math.round(b) : b.toFixed(1)) + " " + u[i] + "/s";
}
function card(id, label){
  if (cards[id]) { cards[id].l.textContent = label; return cards[id]; }
  var el = document.createElement("div");
  el.className = "card enter";
  el.setAttribute("role", "button");
  el.tabIndex = 0;
  el.style.setProperty("--i", Object.keys(cards).length);
  el.innerHTML = '<div class="ringwrap"><svg viewBox="0 0 120 120"><circle class="track" cx="60" cy="60" r="52"/><circle class="arc" cx="60" cy="60" r="52"/></svg><div class="num">0<small>%</small></div></div><div class="lbl"></div><div class="detail"></div>';
  el.addEventListener("click", function(){ toggleCard(id); });
  document.getElementById("grid").appendChild(el);
  var o = { el: el, arc: el.querySelector(".arc"), num: el.querySelector(".num"), l: el.querySelector(".lbl"), det: el.querySelector(".detail"), cur: 0, target: 0 };
  o.l.textContent = label;
  cards[id] = o;
  return o;
}
function put(id, label, p){
  var o = card(id, label);
  var c = col(p);
  o.target = p;
  o.el.setAttribute("aria-label", label + " " + Math.round(p) + " percent. " + (expanded === id ? "Tap to close the details." : "Tap for details."));
  o.arc.style.stroke = c;
  o.el.style.setProperty("--c", c);
  // panel closed: nothing is visible, so skip the animation (opening the panel replays it from the latest value)
  if (!monOpen) { o.cur = p; o.num.firstChild.nodeValue = Math.round(p); return; }
  o.arc.style.strokeDashoffset = C * (1 - Math.min(p, 100) / 100);
  kick();
}
var running = false;
function kick(){
  if (!running) { running = true; requestAnimationFrame(tick); }
}
function tick(){
  var busy = false;
  for (var k in cards) {
    var o = cards[k];
    o.cur += (o.target - o.cur) * 0.12;
    if (Math.abs(o.target - o.cur) < 0.05) o.cur = o.target; else busy = true;
    o.num.firstChild.nodeValue = Math.round(o.cur);
  }
  if (busy) requestAnimationFrame(tick); else running = false;
}
// LIVE / OFFLINE: whether the server answers at all (not just Glances)
var reachKnown = false;
function setStatus(ok){
  reachKnown = true;
  if (typeof plateStatus === "function") plateStatus(ok);
  document.getElementById("dot").className = ok ? "dot" : "dot off";
  document.getElementById("st").textContent = ok ? "LIVE" : "OFFLINE";
}
// fo: reached over the failover server address (FAILOVER next to LIVE)
function setReach(ok, fo, info){
  setStatus(!!ok);
  document.getElementById("fot").style.display = ok && fo ? "" : "none";
  // offline: a card with when it was last seen, Try again and Settings
  var oc = document.getElementById("offc");
  if (ok || !st.host) oc.style.display = "none";
  else if (info) {
    document.getElementById("offt").textContent = "Can't reach " + (document.getElementById("title").textContent || "the server");
    document.getElementById("offn").textContent = (info.seen ? info.seen + ". " : "") + "Check that the server is on, and your VPN if you're away from home." + (info.day != null ? " Answered " + info.day + "% of the time in the last 24 hours." : "");
    oc.style.display = "";
  }
}
// Glances answering or not: shown on the Monitoring bar, separate from LIVE / OFFLINE
function glancesState(ok){
  plGl = !!ok;
  if (typeof plateNote === "function") plateNote();
  document.getElementById("monst").textContent = ok ? "" : "NO DATA";
  // a Glances answer also means the server is up
  if (ok && !reachKnown) setStatus(true);
}
var HMAX = 100, hist = { t: [] }, last = null, dets = {}, expanded = null;
function esc(t){ var d = document.createElement("div"); d.textContent = String(t); return d.innerHTML; }
function sz(b){
  var u = ["B","KB","MB","GB","TB"], i = 0;
  while (b >= 1024 && i < 4) { b /= 1024; i++; }
  return (b >= 100 || i === 0 ? Math.round(b) : b.toFixed(1)) + " " + u[i];
}
function pc(v){ return v == null ? "-" : (Math.round(v * 10) / 10) + "%"; }
function n2(v){ v = Number(v); return isFinite(v) ? v.toFixed(2) : "-"; }
// a value from data for a CSS selector (quotes in an id can't break it)
function cssq(s){ return CSS.escape(String(s)); }
function pushHist(key, v){
  if (!hist[key]) hist[key] = [];
  hist[key].push(v);
  if (hist[key].length > HMAX) hist[key].shift();
}
function stat(v, l){ return '<div class="ds"><b>' + v + '</b><span>' + l + '</span></div>'; }
function tcol(t, k){
  var l = (st.limits || {})[k];
  if (!l) return "";
  return t >= l.hot ? "#ff5d73" : t >= l.warm ? "#ffb454" : "";
}
function tstat(v, label, k){
  var c = tcol(v, k);
  return '<div class="ds"><b' + (c ? ' style="color:' + c + '"' : '') + '>' + Math.round(v) + ' &deg;C</b><span>' + label + '</span></div>';
}
function hlabel(l, j){ var m = /(sd[a-z]+)/i.exec(l); return m ? m[1].toUpperCase() : "HDD " + (j + 1); }
function graph(key){
  var v = hist[key] || [], n = v.length, tl = hist.t;
  if (n < 2) return '<div class="gbox"><div class="gwait">Collecting history...</div></div>';
  var w = 300, h = 80, mx = 0, i;
  for (i = 0; i < n; i++) if (v[i] > mx) mx = v[i];
  var top = Math.min(100, Math.max(20, Math.ceil(mx / 10) * 10 + 10));
  var pts = "";
  for (i = 0; i < n; i++) {
    var x = (i / (n - 1)) * w, y = h - Math.min(v[i], top) / top * (h - 4) - 2;
    pts += (i ? " L" : "M") + x.toFixed(1) + "," + y.toFixed(1);
  }
  var c = col(v[n - 1]);
  var span = Math.round((tl[tl.length - 1] - tl[0]) / 1000);
  var ago = span >= 90 ? Math.round(span / 60) + " min ago" : span + " s ago";
  return '<div class="gbox"><svg viewBox="0 0 300 80" preserveAspectRatio="none"><line x1="0" y1="40" x2="300" y2="40" stroke="rgba(255,255,255,.08)" stroke-dasharray="3 4"/><path d="' + pts + ' L300,80 L0,80 Z" fill="' + c + '" fill-opacity=".16"/><path d="' + pts + '" fill="none" stroke="' + c + '" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg><div class="gcap"><span>' + ago + '</span><span>scale 0-' + top + '%</span><span>now</span></div></div>';
}
function toplist(title, rows){
  if (!rows || !rows.length) return "";
  var mx = 0, h = '<div><div class="dh">' + title + '</div>', i;
  for (i = 0; i < rows.length; i++) if (rows[i].v > mx) mx = rows[i].v;
  for (i = 0; i < rows.length; i++) {
    var r = rows[i], wd = mx > 0 ? Math.max(3, r.v / mx * 100) : 0;
    h += '<div class="prow"><div class="pn">' + esc(r.name) + '</div><div class="pb"><i style="width:' + wd.toFixed(0) + '%;background:#34e0a1"></i></div><div class="pv">' + r.txt + '</div></div>';
  }
  return h + '</div>';
}
function renderDetail(id){
  var o = cards[id];
  if (!o || !last) return;
  var d = dets[id], h = "", i;
  var stats = [];
  if (id === "cpu") {
    if (d) {
      stats.push(stat(pc(d.user), "USER"), stat(pc(d.system), "SYSTEM"));
      if (d.iowait != null) stats.push(stat(pc(d.iowait), "IO WAIT"));
      if (d.load) stats.push(stat(n2(d.load[0]), "LOAD 1M"), stat(n2(d.load[1]), "LOAD 5M"), stat(n2(d.load[2]), "LOAD 15M"));
      stats.push(stat(esc(d.nCores), "CORES"));
      if (d.temp != null) stats.push(tstat(d.temp, "TEMP", "cpu"));
      if (d.hot != null && d.nCoreTemps > 1) stats.push(tstat(d.hot, "HOTTEST CORE", "cpu"));
      if (d.watts != null) stats.push(stat(d.watts.toFixed(1) + " W", "POWER"));
      h += '<div class="dgrid">' + stats.join("") + '</div>';
      if (d.cores && d.cores.length) {
        h += '<div><div class="dh">PER CORE</div><div class="cores">';
        for (i = 0; i < d.cores.length; i++) h += '<div><i style="height:' + Math.min(100, d.cores[i]) + '%;background:' + col(d.cores[i]) + '"></i></div>';
        h += '</div></div>';
      }
    }
    h += '<div><div class="dh">HISTORY</div>' + graph("cpu") + '</div>';
    if (dayHist.cpu && dayHist.cpu.length >= 4) h += '<div><div class="dh">LAST 24 HOURS</div>' + dayGraph(dayHist.cpu) + '</div>';
    if (d) h += toplist("TOP CPU USERS", d.top.map(function(t){ return { name: t.name, v: t.pct, txt: t.pct.toFixed(1) + "%" }; }));
    if (d && d.ctr && d.ctr.top.length) h += toplist("TOP CONTAINERS", d.ctr.top.map(function(t){ return { name: t.name, v: t.v, txt: t.v.toFixed(1) + "%" }; })) + '<div class="hint">' + d.ctr.n + ' CONTAINERS RUNNING' + (d.ctr.stopped ? ' &middot; ' + d.ctr.stopped + ' STOPPED' : '') + '</div>';
  } else if (id === "ram") {
    if (d) {
      h += '<div class="bigval">' + sz(d.used) + ' <small>/ ' + sz(d.total) + '</small></div>';
      stats.push(stat(sz(d.available), "AVAILABLE"));
      if (d.cached != null) stats.push(stat(sz(d.cached), "CACHED"));
      if (d.swapTotal) stats.push(stat(sz(d.swapUsed) + " / " + sz(d.swapTotal), "SWAP"));
      h += '<div class="dgrid">' + stats.join("") + '</div>';
    }
    h += '<div><div class="dh">HISTORY</div>' + graph("ram") + '</div>';
    if (dayHist.ram && dayHist.ram.length >= 4) h += '<div><div class="dh">LAST 24 HOURS</div>' + dayGraph(dayHist.ram) + '</div>';
    if (d) h += toplist("TOP MEMORY USERS", d.top.map(function(t){ return { name: t.name, v: t.bytes, txt: sz(t.bytes) + " \\u00B7 " + t.pct.toFixed(1) + "%" }; }));
    if (d && d.ctr && d.ctr.top.length) h += toplist("TOP CONTAINERS", d.ctr.top.map(function(t){ return { name: t.name, v: t.v, txt: sz(t.v) }; }));
  } else {
    var sm = last.storage, drv = last.disks || [];
    if (sm) {
      h += '<div class="bigval">' + sz(sm.used) + ' <small>/ ' + sz(sm.size) + ' &middot; ' + sm.count + (sm.count === 1 ? ' drive' : ' drives') + '</small></div>';
      stats.push(stat(sz(sm.free), "FREE"), stat(pc(sm.percent), "USED"));
      h += '<div class="dgrid">' + stats.join("") + '</div>';
    }
    h += '<div><div class="dh">HISTORY</div>' + graph("disk") + '</div>';
    if (dayHist.disk && dayHist.disk.length >= 4) h += '<div><div class="dh">LAST 24 HOURS</div>' + dayGraph(dayHist.disk) + '</div>';
    if (d && (d.nvme.length || d.hdd.length)) {
      var ts = [], j;
      for (j = 0; j < d.nvme.length; j++) ts.push(tstat(d.nvme[j].value, "NVME " + (j + 1), "nvme"));
      for (j = 0; j < d.hdd.length; j++) ts.push(tstat(d.hdd[j].value, hlabel(d.hdd[j].label, j), "hdd"));
      h += '<div><div class="dh">TEMPERATURES</div><div class="dgrid">' + ts.join("") + '</div></div>';
    } else if (d) {
      h += '<div class="hint">NO DRIVE TEMPERATURES REPORTED BY GLANCES</div>';
    }
    // ZimaOS: each drive's SMART health and temperature (no drivetemp module needed)
    if (d && d.zd && d.zd.length) {
      h += '<div><div class="dh">DRIVE HEALTH (ZIMAOS)</div>';
      for (i = 0; i < d.zd.length; i++) {
        var zx = d.zd[i], zs = [];
        zs.push('<div class="ds"><b style="color:' + (zx.ok ? "#34e0a1" : "#ff5d73") + '">' + (zx.ok ? "OK" : "FAILING") + '</b><span>SMART</span></div>');
        if (zx.temp != null) zs.push(tstat(zx.temp, "TEMP", zx.kind === "hdd" ? "hdd" : "nvme"));
        zs.push(stat(zx.kind.toUpperCase(), "TYPE"));
        h += '<div class="drv"><div class="drvh"><b>' + esc(zx.model || zx.name) + '</b><span>' + esc(zx.name) + (zx.size > 0 ? ' &middot; ' + sz(zx.size) : '') + '</span></div><div class="dgrid">' + zs.join("") + '</div></div>';
      }
      h += '</div>';
    }
    if (drv.length) {
      h += '<div><div class="dh">DRIVES</div>';
      for (i = 0; i < drv.length; i++) {
        var dk = drv[i], io = d && d.io ? d.io[i] : null, ds = [];
        ds.push(stat(sz(dk.free != null ? dk.free : dk.size - dk.used), "FREE"));
        ds.push(stat(esc(String(dk.device || "-").split("/").pop()), "DEVICE"));
        ds.push(stat(esc(dk.fstype || "-"), "TYPE"));
        if (io) ds.push(stat(sz(io.read) + "/s", "READ"), stat(sz(io.write) + "/s", "WRITE"));
        var tp = d && d.temps ? d.temps[i] : null;
        if (tp) ds.push(tstat(Math.max.apply(null, tp.values), tp.kind === "nvme" ? "NVME TEMP" : tp.values.length > 1 ? "HOTTEST HDD" : "HDD TEMP", tp.kind));
        h += '<div class="drv"><div class="drvh"><b>' + esc(dk.name) + '</b><span>' + sz(dk.used) + ' / ' + sz(dk.size) + ' &middot; ' + pc(dk.percent) + '</span></div>';
        h += '<div class="pb"><i style="width:' + Math.min(100, dk.percent) + '%;background:' + col(dk.percent) + '"></i></div>';
        h += '<div class="dgrid">' + ds.join("") + '</div></div>';
      }
      h += '</div>';
    }
  }
  o.det.innerHTML = h + '<div class="hint">TAP TO CLOSE</div>';
}
var dayHist = {};
function detail(key, d){
  if (d && d.day) dayHist[key] = d.day;
  dets[key] = d;
  if (expanded === key) renderDetail(key);
}
// the last 24 hours of a figure from the history (samples from widgets, alerts and the dashboard); gaps stay gaps
function dayGraph(pts){
  if (!pts || pts.length < 4) return "";
  var w = 300, hh = 60, now = Date.now(), t0 = now - 864e5, d = "", prev = 0, mx = 0, i;
  for (i = 0; i < pts.length; i++) if (pts[i][1] > mx) mx = pts[i][1];
  var top = Math.min(100, Math.max(20, Math.ceil(mx / 10) * 10 + 10));
  for (i = 0; i < pts.length; i++) {
    var x = Math.max(0, (pts[i][0] - t0) / 864e5 * w), y = hh - Math.min(pts[i][1], top) / top * (hh - 4) - 2;
    d += (!prev || pts[i][0] - prev > 2400000 ? " M" : " L") + x.toFixed(1) + "," + y.toFixed(1);
    prev = pts[i][0];
  }
  return '<div class="gbox"><svg viewBox="0 0 300 60" preserveAspectRatio="none" style="height:60px" aria-hidden="true"><path d="' + d + '" fill="none" stroke="#5ac8fa" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg><div class="gcap"><span>24 h ago</span><span>scale 0-' + top + '%</span><span>now</span></div></div>';
}
var monOpen = false;
function replay(){
  for (var k in cards) {
    var o = cards[k];
    o.cur = 0;
    o.arc.style.transition = "none";
    o.arc.style.strokeDashoffset = C;
    void o.arc.getBoundingClientRect();
    o.arc.style.transition = "";
    o.arc.style.strokeDashoffset = C * (1 - Math.min(o.target, 100) / 100);
  }
  kick();
}
function toggleMon(){
  if (monOpen && UI.monFixed) return; // can't be folded away while "always open" is on
  monOpen = !monOpen;
  document.getElementById("mon").className = monOpen ? "mon open" : "mon";
  document.getElementById("monb").className = monOpen ? "monbtn open" : "monbtn";
  document.getElementById("monb").setAttribute("aria-expanded", monOpen ? "true" : "false");
  if (monOpen) { replay(); restagger(document.querySelectorAll("#grid .card, .netcard")); }
  // an enlarged card's details are only fetched while the panel is open
  if (expanded) go("exp://go?k=" + (monOpen ? expanded : ""));
}
function openRename(){
  var i = document.getElementById("rn");
  i.value = document.getElementById("title").textContent;
  document.getElementById("rer").textContent = "";
  document.getElementById("rv").className = "show";
  setTimeout(function(){ i.focus(); i.select(); }, 80);
}
function closeRename(){
  document.getElementById("rv").className = "";
  document.activeElement.blur();
}
function saveRename(){
  if (Date.now() < ign) return;
  var v = document.getElementById("rn").value.trim();
  if (!v) { document.getElementById("rer").textContent = "Enter a name"; return; }
  document.getElementById("title").textContent = v;
  closeRename();
  go("ttl://go?t=" + encodeURIComponent(v));
}
(function(){
  var t = null, fired = false, el = document.getElementById("title");
  el.addEventListener("touchstart", function(){
    fired = false;
    clearTimeout(t);
    t = setTimeout(function(){ t = null; fired = true; openRename(); }, 600);
  }, { passive: true });
  ["touchmove", "touchcancel"].forEach(function(n){
    el.addEventListener(n, function(){ clearTimeout(t); }, { passive: true });
  });
  el.addEventListener("touchend", function(){
    clearTimeout(t);
    if (fired) ign = Date.now() + 450;
  });
  el.addEventListener("contextmenu", function(e){ e.preventDefault(); });
})();
function toggleCard(id){
  var els = [];
  for (var k in cards) els.push(cards[k].el);
  els.push(document.querySelector(".netcard"), document.querySelector(".sechead"), document.getElementById("svc"), document.getElementById("addwrap"));
  flipEls(els, function(){ toggleCardRaw(id); }, { clip: true });
  if (isGlass() && expanded && cards[expanded]) {
    var dt = cards[expanded].det;
    dt.classList.add("fresh");
    clearTimeout(dt._ft);
    dt._ft = setTimeout(function(){ dt.classList.remove("fresh"); }, 1100);
  }
}
function toggleCardRaw(id){
  var o = cards[id];
  if (!o) return;
  if (expanded === id) {
    expanded = null;
    o.el.classList.remove("big");
    o.det.innerHTML = "";
    go("exp://go?k=");
    return;
  }
  if (expanded && cards[expanded]) {
    cards[expanded].el.classList.remove("big");
    cards[expanded].det.innerHTML = "";
  }
  expanded = id;
  o.el.classList.add("big");
  renderDetail(id);
  setTimeout(function(){ o.el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
  go("exp://go?k=" + id);
}
function update(s){
  last = s;
  hist.t.push(Date.now());
  if (hist.t.length > HMAX) hist.t.shift();
  pushHist("cpu", s.cpu);
  pushHist("ram", s.ram);
  if (s.storage) pushHist("disk", s.storage.percent);
  glancesState(true);
  put("cpu", "CPU", s.cpu);
  put("ram", "RAM", s.ram);
  if (s.storage) put("disk", "STORAGE", s.storage.percent);
  document.getElementById("down").textContent = fmt(s.net.down);
  document.getElementById("up").textContent = fmt(s.net.up);
  if (expanded) renderDetail(expanded);
  showWantedCard();
  if (typeof plateStats === "function") plateStats(s);
}
// opened from a widget gauge or a notification: that card, as soon as its figures are in
var wantCard = null;
function openCard(id){
  wantCard = id;
  if (!monOpen && UI.monitoring !== false) toggleMon();
  showWantedCard();
}
function showWantedCard(){
  if (!wantCard || !cards[wantCard]) return;
  var k = wantCard;
  wantCard = null;
  if (expanded !== k) toggleCardRaw(k);
}
// setup: no server address yet; otherwise Glances didn't answer
function offline(setup){
  if (setup) {
    document.getElementById("dot").className = "dot wait";
    document.getElementById("st").textContent = "SETUP";
    return;
  }
  glancesState(false);
}
var ign = 0, editId = null, cur = null, delArmed = false;
var pTimer = null, sx = 0, sy = 0, lastX = 0, lastY = 0, pEl = null, pSv = null;
var pDrag = true, dragging = false, moved = false, fired = false, ghost = null, ox = 0, oy = 0, edge = null, startOrder = "";
function idsOf(el){
  var r = [], k = el.children;
  for (var i = 0; i < k.length; i++) r.push(k[i].dataset.id);
  return r;
}
function ids(b){ return idsOf(document.getElementById(b)); }
function order(){ return ids("svc"); }
// every stack's buttons, by stack id
function bodyMap(){
  var m = {}, k = document.querySelectorAll(".gbody");
  for (var i = 0; i < k.length; i++) m[k[i].dataset.gid] = idsOf(k[i]);
  return m;
}
function sig(){ return JSON.stringify([ids("svc"), ids("hid"), bodyMap()]); }
function commitWidget(){
  var all = st.widget.concat(st.hidden), byId = {}, i;
  for (i = 0; i < all.length; i++) byId[all[i].id] = all[i];
  var sh = ids("svc"), hi = ids("hid"), ns = [], nh = [];
  for (i = 0; i < sh.length; i++) if (byId[sh[i]]) { byId[sh[i]].onWidget = true; ns.push(byId[sh[i]]); }
  for (i = 0; i < hi.length; i++) if (byId[hi[i]]) { byId[hi[i]].onWidget = false; nh.push(byId[hi[i]]); }
  st.widget = ns;
  st.hidden = nh;
  for (i = 0; i < st.dash.length; i++) if (byId[st.dash[i].id]) st.dash[i].onWidget = byId[st.dash[i].id].onWidget;
}
// moveEl: the element that moves when dragged (a whole stack card when you hold its header)
var pH = null;
function bindPress(a, sv, drag, moveEl){
  a.addEventListener("touchstart", function(e){
    var t = e.touches[0];
    sx = lastX = t.clientX; sy = lastY = t.clientY;
    pEl = moveEl || a; pH = a; pSv = sv; pDrag = drag; fired = false; dragging = false; moved = false;
    clearTimeout(pTimer);
    pTimer = setTimeout(startDrag, 500);
  }, { passive: true });
  a.addEventListener("contextmenu", function(e){ e.preventDefault(); });
  a.addEventListener("click", function(e){
    if (fired) { e.preventDefault(); fired = false; }
  });
}
function startDrag(){
  pTimer = null;
  clearPress();
  fired = true;
  if (!pDrag) { ign = Date.now() + 450; showMenu(pSv); return; }
  dragging = true;
  moved = false;
  startOrder = sig();
  var r = pH.getBoundingClientRect(), rw = pH.offsetWidth, rh = pH.offsetHeight;
  // measured while squished by the press (glass look): use the real size, centred on the same spot
  r = { left: r.left + (r.width - rw) / 2, top: r.top + (r.height - rh) / 2, width: rw, height: rh };
  ox = sx - r.left; oy = sy - r.top;
  ghost = pH.cloneNode(true);
  ghost.className = pH === pEl ? "svc ghost" : "monbtn grph ghost";
  ghost.style.width = r.width + "px";
  ghost.style.height = r.height + "px";
  ghost.style.left = r.left + "px";
  ghost.style.top = r.top + "px";
  document.body.appendChild(ghost);
  pEl.classList.add("lifted");
  edge = setInterval(function(){
    var se = document.scrollingElement || document.body;
    if (lastY > window.innerHeight - 90) se.scrollTop += 10;
    else if (lastY < 90) se.scrollTop -= 10;
    reorder(lastX, lastY);
  }, 16);
}
function reorder(x, y){
  var isGrp = pEl.classList.contains("grp");
  var boxes = mode === "widget" ? [document.getElementById("svc"), document.getElementById("hid")] : [document.getElementById("svc")];
  // a button can also be dropped into any open stack (a stack can't go inside another stack)
  if (mode !== "widget" && !isGrp) boxes = openBodies().concat(boxes);
  var bi, i, j, c, r, k;
  for (bi = 0; bi < boxes.length; bi++) {
    k = boxes[bi].children;
    for (i = 0; i < k.length; i++) {
      c = k[i];
      if (c === pEl) continue;
      // over an open stack's button area: handled by that stack's own box
      if (!isGrp && c.classList.contains("grp")) {
        var gb = c.querySelector(".mon.open .gbody");
        if (gb) {
          var br = gb.getBoundingClientRect(), off = rectOf(c).top - c.getBoundingClientRect().top;
          if (x >= br.left && x <= br.right && y >= br.top + off - 8 && y <= br.bottom + off + 8) continue;
        }
      }
      r = rectOf(c);
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
        var par = c.parentNode, before = false;
        if (pEl.parentNode === par) {
          for (j = 0; j < par.children.length; j++) {
            if (par.children[j] === c) break;
            if (par.children[j] === pEl) { before = true; break; }
          }
        }
        // before === true: dragged item is currently ahead of c in the same panel, so move it after c
        moveFlip(function(){
          if (before) par.insertBefore(pEl, c.nextSibling);
          else par.insertBefore(pEl, c);
        });
        markOverflow();
        return;
      }
    }
  }
  // empty space at the end of a panel (or an empty panel): drop at the end
  for (bi = 0; bi < boxes.length; bi++) {
    var box = boxes[bi];
    r = box.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top - 8 || y > r.bottom + 8) continue;
    k = box.children;
    var lastC = null;
    for (i = 0; i < k.length; i++) if (k[i] !== pEl) lastC = k[i];
    if (!lastC) {
      if (pEl.parentNode !== box) { moveFlip(function(){ box.appendChild(pEl); }); markOverflow(); }
      return;
    }
    if (y > rectOf(lastC).bottom && box.lastElementChild !== pEl) {
      moveFlip(function(){ box.appendChild(pEl); });
      markOverflow();
      return;
    }
  }
}
document.addEventListener("touchmove", function(e){
  var t = e.touches[0];
  lastX = t.clientX; lastY = t.clientY;
  if (dragging) {
    e.preventDefault();
    if (Math.abs(lastX - sx) > 10 || Math.abs(lastY - sy) > 10) moved = true;
    ghost.style.left = (lastX - ox) + "px";
    ghost.style.top = (lastY - oy) + "px";
    reorder(lastX, lastY);
    return;
  }
  if (pTimer && (Math.abs(lastX - sx) > 8 || Math.abs(lastY - sy) > 8)) {
    clearTimeout(pTimer);
    pTimer = null;
  }
}, { passive: false });
function endTouch(){
  clearTimeout(pTimer);
  pTimer = null;
  if (!dragging) return;
  dragging = false;
  clearInterval(edge);
  ign = Date.now() + 450;
  if (ghost) { ghost.remove(); ghost = null; }
  pEl.classList.remove("lifted");
  var changed = false;
  if (!moved) {
    showMenu(pSv);
  } else {
    if (sig() !== startOrder) {
      changed = true;
      if (mode === "widget") {
        var payload = JSON.stringify({ s: ids("svc"), h: ids("hid") });
        commitWidget();
        go("wrd://go?o=" + encodeURIComponent(payload));
      } else {
        go("ord://go?o=" + encodeURIComponent(JSON.stringify({ o: order(), g: bodyMap() })));
      }
    }
  }
  // an update that arrived mid-drag is drawn now (after a change, a fresh one is on its way)
  if (pendingDraw && !changed) draw();
  pendingDraw = false;
}
function openBodies(){
  var r = [], k = document.querySelectorAll(".grp .mon.open .gbody");
  for (var i = 0; i < k.length; i++) r.push(k[i]);
  return r;
}
document.addEventListener("touchend", endTouch);
document.addEventListener("touchcancel", endTouch);
var st = { dash: [], widget: [], hidden: [] }, mode = "dash";
var svcUp = {}, gmap = {}, openG = {}, pendingDraw = false;
// stack status: up = all up, dn = all down, part = some down
function gstate(g){
  var up = 0, dn = 0, n = g.members.length;
  for (var i = 0; i < n; i++) { var v = svcUp[g.members[i].id]; if (v === true) up++; else if (v === false) dn++; }
  if (!n || up + dn === 0) return "";
  if (up === n) return " up";
  if (dn === n) return " dn";
  return dn ? " part" : "";
}
function applyDots(){
  var k = document.querySelectorAll(".svc[data-id],.grph[data-gid]");
  for (var i = 0; i < k.length; i++) {
    var d = k[i].querySelector(".sd");
    if (!d) continue;
    var id = k[i].dataset.gid || k[i].dataset.id;
    var nm = k[i].querySelector(".nm, b");
    var label = nm ? nm.textContent : "";
    if (gmap[id]) {
      var gs = gstate(gmap[id]);
      d.className = "sd" + gs;
      k[i].setAttribute("aria-label", label + ", stack of " + gmap[id].members.length + (gs === " up" ? ", all answering" : gs === " dn" ? ", none answering" : gs === " part" ? ", some not answering" : ""));
      continue;
    }
    var v = svcUp[id];
    d.className = "sd" + (v === true ? " up" : v === false ? " dn" : "");
    k[i].setAttribute("aria-label", label + (v === true ? ", answering" : v === false ? ", not answering" : ""));
  }
}
// Enter or Space on something that acts as a button or switch (keyboard, Full Keyboard Access)
document.addEventListener("keydown", function(e){
  var t = e.target;
  if (!t || !t.getAttribute || (e.key !== "Enter" && e.key !== " ")) return;
  var r = t.getAttribute("role");
  if ((r === "button" || r === "switch") && t.tagName !== "BUTTON" && t.tagName !== "A") { e.preventDefault(); t.click(); }
});
function iconHtml(sv){
  var lg = st.logos && st.logos[sv.id];
  return lg ? '<img class="ic" alt="" src="data:image/png;base64,' + lg + '">' : '<span class="ic">' + esc(sv.icon == null ? "" : sv.icon) + '</span>';
}
var CHEV = '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// Stack card in the dashboard: header (tap = open/close, hold = drag or menu) + its buttons
function makeGroup(g){
  var w = document.createElement("div");
  w.className = "grp";
  w.dataset.id = g.id;
  var open = !!openG[g.id];
  var h = document.createElement("a");
  h.className = open ? "monbtn grph open" : "monbtn grph";
  h.dataset.gid = g.id;
  h.innerHTML = '<span class="gt">' + iconHtml(g) + '<b></b><span class="gc"></span></span><span class="gr"><span class="sd"></span>' + CHEV + '</span>';
  h.querySelector("b").textContent = g.name;
  h.querySelector(".gc").textContent = g.members.length;
  var m = document.createElement("div");
  m.className = open ? "mon open" : "mon";
  m.innerHTML = '<div class="moninner"><div class="gbody"></div></div>';
  var body = m.querySelector(".gbody");
  body.dataset.gid = g.id;
  g.members.forEach(function(sv){ body.appendChild(makeBtn(sv, true)); });
  w.appendChild(h);
  w.appendChild(m);
  bindPress(h, g, true, w);
  h.addEventListener("click", function(e){ if (!e.defaultPrevented) toggleGroup(g.id); });
  return w;
}
// Stack in "Widget layout": one pill (counts as all its buttons when "show members" is on)
function makeGroupPill(g){
  var a = document.createElement("a");
  a.className = "svc";
  a.dataset.id = g.id;
  var n = g.members.length;
  a.dataset.slots = g.expand ? n : (n ? 1 : 0);
  a.innerHTML = iconHtml(g) + '<span class="nm"></span><span class="pt"></span><span class="sd"></span>';
  a.querySelector(".nm").textContent = g.name + (g.expand ? " \\u00d7" + n : "");
  bindPress(a, g, true);
  return a;
}
function toggleGroup(id){
  openG[id] = !openG[id];
  var w = document.querySelector('.grp[data-id="' + cssq(id) + '"]');
  if (!w) return;
  w.querySelector(".grph").className = openG[id] ? "monbtn grph open" : "monbtn grph";
  w.querySelector(".mon").className = openG[id] ? "mon open" : "mon";
  if (openG[id]) restagger(w.querySelectorAll(".gbody > .svc"));
}
function focusStack(id){
  if (!gmap[id]) return;
  if (mode !== "dash") { mode = "dash"; draw(); }
  if (!openG[id]) toggleGroup(id);
  var w = document.querySelector('.grp[data-id="' + cssq(id) + '"]');
  if (w) setTimeout(function(){ w.scrollIntoView({ behavior: "smooth", block: "start" }); }, 150);
}
function setUp(m){ svcUp = m; applyDots(); if (typeof refreshDone === "function") refreshDone(); }
function makeBtn(sv, drag){
  var a = document.createElement("a");
  a.className = "svc";
  a.dataset.id = sv.id;
  a.href = "open://go?u=" + encodeURIComponent(sv.url);
  a.innerHTML = iconHtml(sv) + '<span class="nm"></span><span class="pt"></span><span class="sd"></span>';
  a.querySelector(".nm").textContent = sv.name;
  a.querySelector(".pt").textContent = sv.label || "";
  bindPress(a, sv, drag);
  return a;
}
function markOverflow(){
  var k = document.getElementById("svc").children, h = document.getElementById("hid").children, i;
  var used = 0;
  for (i = 0; i < k.length; i++) {
    var sl = k[i].dataset.slots != null ? Number(k[i].dataset.slots) : 1;
    if (mode === "widget" && used >= UI.widgetMax && sl > 0) k[i].classList.add("over");
    else k[i].classList.remove("over");
    used += sl;
  }
  for (i = 0; i < h.length; i++) h[i].classList.remove("over");
}
function draw(){
  var wide = mode === "widget";
  var box = document.getElementById("svc"), hb = document.getElementById("hid");
  box.className = wide ? "wide" : "";
  document.body.classList.toggle("wide", wide);
  box.innerHTML = "";
  hb.innerHTML = "";
  (wide ? st.widget : st.dash).forEach(function(sv){
    box.appendChild(sv.kind === "group" ? (wide ? makeGroupPill(sv) : makeGroup(sv)) : makeBtn(sv, true));
  });
  if (wide) st.hidden.forEach(function(sv){ hb.appendChild(sv.kind === "group" ? makeGroupPill(sv) : makeBtn(sv, true)); });
  document.getElementById("sect").textContent = wide ? "WIDGET LAYOUT" : "SERVICES";
  var lb = document.getElementById("layb");
  lb.textContent = wide ? "Done" : "Widget layout";
  lb.className = wide ? "lay on" : "lay";
  document.getElementById("wextra").style.display = wide ? "flex" : "none";
  document.getElementById("hidwrap").style.display = wide ? "" : "none";
  document.getElementById("addwrap").style.display = wide ? "none" : "";
  markOverflow();
  applyDots();
  if (animDraw) {
    animDraw = false;
    if (isGlass()) {
      var all = [].slice.call(box.children).concat([].slice.call(hb.children));
      all.forEach(function(e, i){ e.style.setProperty("--i", Math.min(i, 18)); e.classList.add("enter"); });
    }
  }
}
var animDraw = false;
// ---- Servers: the dots under the name, swiping the name, adding a server ----
function idxOf(id){
  var l = st.servers || [];
  for (var i = 0; i < l.length; i++) if (l[i].id === id) return i;
  return -1;
}
function renderDots(){
  var box = document.getElementById("sdots");
  if (!box) return;
  box.innerHTML = "";
  (st.servers || []).forEach(function(sv){
    var i = document.createElement("i");
    if (sv.id === st.cur) i.className = "on";
    i.setAttribute("aria-label", sv.title + (sv.id === st.cur ? ", on screen" : ""));
    i.setAttribute("role", "button");
    i.onclick = function(){ if (sv.id !== st.cur) goServer(sv.id, idxOf(sv.id) > idxOf(st.cur) ? 1 : -1); };
    box.appendChild(i);
  });
  var plus = document.createElement("b");
  plus.textContent = "+";
  plus.setAttribute("aria-label", "Add server");
  plus.setAttribute("role", "button");
  plus.onclick = openAddServer;
  box.appendChild(plus);
  if ((st.servers || []).length > 1) {
    var all = document.createElement("button");
    all.type = "button";
    all.className = "chip sall";
    all.textContent = "All servers";
    all.onclick = function(){ if (Date.now() >= ign) openOverview(); };
    box.appendChild(all);
  }
}
function goServer(id, dir){
  togglePmenu(false);
  go("srv://go?d=" + encodeURIComponent(JSON.stringify({ act: "switch", id: id, dir: dir })));
}
// swipe the name: left = next server (past the last one: add a server), right = previous
(function(){
  var tw = document.getElementById("tw"), x0 = 0, y0 = 0, t0 = 0;
  tw.addEventListener("touchstart", function(e){ var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); }, { passive: true });
  tw.addEventListener("touchend", function(e){
    var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.5 || Date.now() - t0 > 800) return;
    ign = Date.now() + 450; // a swipe isn't a tap (Reboot menu) or a hold (rename)
    var l = st.servers || [], i = idxOf(st.cur);
    if (dx < 0) { if (i >= 0 && i < l.length - 1) goServer(l[i + 1].id, 1); else openAddServer(); }
    else if (i > 0) goServer(l[i - 1].id, -1);
  }, { passive: true });
})();
// another server is on screen: drop what was shown for the last one and draw this one
function switchServer(t, p, dir){
  if (typeof proServer === "function") proServer();
  hist = { t: [] };
  dets = {};
  dayHist = {};
  wantCard = null;
  document.getElementById("offc").style.display = "none";
  last = null;
  if (expanded && cards[expanded]) { cards[expanded].el.classList.remove("big"); cards[expanded].det.innerHTML = ""; }
  expanded = null;
  document.getElementById("grid").innerHTML = "";
  cards = {};
  svcUp = {};
  openG = {};
  mode = "dash";
  reachKnown = false;
  document.getElementById("dot").className = "dot wait";
  document.getElementById("st").textContent = "...";
  document.getElementById("monst").textContent = "";
  document.getElementById("down").textContent = fmt(0);
  document.getElementById("up").textContent = fmt(0);
  togglePmenu(false);
  var h = document.getElementById("title");
  h.textContent = t;
  h.classList.remove("tslide");
  void h.offsetWidth;
  h.style.setProperty("--sx", (dir > 0 ? 44 : dir < 0 ? -44 : 0) + "px");
  h.classList.add("tslide");
  animDraw = true;
  renderServices(p);
  // the Monitoring panel follows this server's settings
  if (monOpen && (UI.monitoring === false || (!UI.monOpen && !UI.monFixed))) {
    monOpen = false;
    document.getElementById("mon").className = "mon";
    document.getElementById("monb").className = "monbtn";
  } else if (!monOpen && UI.monitoring !== false && (UI.monOpen || UI.monFixed)) {
    toggleMon();
  }
}
// Add server: the same questions in the same order as its Settings (name, type, address, login)
var AS = null;
// Delete server: a confirmation popup over the Settings sheet
var delId = null;
function openDelServer(name){
  delId = st.cur;
  document.getElementById("dvt").textContent = "DELETE " + String(name || "SERVER").toUpperCase() + "?";
  document.getElementById("dvn").textContent = "Its settings, saved logins, buttons, stacks and layout are deleted from this phone. Your other servers stay. This can't be undone (unless you exported your settings).";
  ign = Date.now() + 350; // the tap that opened it doesn't press Delete
  document.getElementById("dv").className = "show";
}
function closeDelServer(){
  document.getElementById("dv").className = "";
}
function confirmDelServer(){
  if (Date.now() < ign || !delId) return;
  var id = delId;
  delId = null;
  closeDelServer();
  S.saved = true;
  closeSettings();
  go("srv://go?d=" + encodeURIComponent(JSON.stringify({ act: "remove", id: id, dir: -1 })));
}
function openAddServer(){
  togglePmenu(false);
  AS = { name: "", platform: "none", host: "", scheme: "", port: "", fo: false, foHost: "", u: "", p: "", err: "", busy: false };
  renderAddServer();
  document.getElementById("av").className = "show";
  setTimeout(function(){ var n = document.getElementById("asn"); if (n) n.focus(); }, 80);
}
function renderAddServer(){
  var m = document.getElementById("avm"), PL = st.platforms || {};
  m.innerHTML = "";
  var h = document.createElement("h2");
  h.textContent = "ADD SERVER";
  m.appendChild(h);
  var note = document.createElement("div");
  note.className = "cnote";
  note.textContent = "Each server has its own address, type, logins, Monitoring, buttons and layout. Swipe the server name to switch between them.";
  m.appendChild(note);
  var field = function(label, val, ph, type, set, id){
    var f = document.createElement("div");
    f.className = "f";
    var l = document.createElement("label");
    l.textContent = label;
    f.appendChild(l);
    var x = sInputEl(val, ph, null, type);
    if (id) x.i.id = id;
    x.i.oninput = function(){ set(x.i.value); };
    f.appendChild(x.w);
    m.appendChild(f);
    return x.i;
  };
  var hint = function(t){ var d = document.createElement("div"); d.className = "fh"; d.textContent = t; m.appendChild(d); };
  field("NAME", AS.name, "e.g. NAS", "text", function(v){ AS.name = v; }, "asn").maxLength = 20;
  var tl = document.createElement("div");
  tl.className = "f";
  tl.innerHTML = "<label>SERVER TYPE</label>";
  tl.appendChild(radioRow(typeOpts(PL), AS.platform, function(v){ AS.platform = v; AS.scheme = ""; AS.err = ""; renderAddServer(); }));
  m.appendChild(tl);
  hint(TYPE_HINT[AS.platform] || TYPE_HINT.none);
  serverAddrField(m, AS.fo ? "MAIN SERVER ADDRESS" : "SERVER ADDRESS", { PL: PL, platform: AS.platform, host: AS.host, scheme: AS.scheme, port: AS.port,
    onChange: function(a){ AS.host = a.host; AS.scheme = a.scheme; AS.port = a.port; } });
  var ftg = document.createElement("div");
  ftg.className = "tg";
  ftg.innerHTML = "<label>FAILOVER ADDRESS (OPTIONAL)</label>";
  ftg.appendChild(sSwitch(AS.fo, function(v){ AS.fo = v; AS.err = ""; renderAddServer(); }));
  m.appendChild(ftg);
  if (AS.fo) {
    field("FAILOVER SERVER ADDRESS", AS.foHost, "e.g. 192.168.1.10", "text", function(v){ AS.foHost = v; }).inputMode = "url";
    hint(FAILOVER_HINT);
  }
  var pl = PL[AS.platform];
  if (pl && pl.login) {
    field(pl.login.toUpperCase() + " USERNAME", AS.u, pl.userPh || "", "text", function(v){ AS.u = v; });
    field(pl.login.toUpperCase() + " PASSWORD", AS.p, "", "password", function(v){ AS.p = v; });
    hint("For Reboot / Shut down. Checked against the server before it's added, then stored in the iOS Keychain. Leave empty to be asked the first time.");
  } else if (AS.platform === "linux") {
    hint("After adding, its Settings open so you can set up the helper (one command over SSH).");
  }
  var er = document.createElement("div");
  er.className = "err";
  er.textContent = AS.err;
  m.appendChild(er);
  var bx = document.createElement("div");
  bx.className = "btns";
  var cb = document.createElement("button");
  cb.textContent = "Cancel";
  cb.onclick = closeAddServer;
  var ob = document.createElement("button");
  ob.className = "ok";
  ob.textContent = AS.busy ? "Checking..." : "Add";
  ob.onclick = submitAddServer;
  bx.appendChild(cb);
  bx.appendChild(ob);
  m.appendChild(bx);
}
function closeAddServer(){
  document.getElementById("av").className = "";
  if (document.activeElement) document.activeElement.blur();
  AS = null;
}
function submitAddServer(){
  if (Date.now() < ign || !AS || AS.busy) return;
  var fail = function(t){ AS.err = t; renderAddServer(); };
  if (AS.platform === "none") return fail("Pick the server type");
  if (!AS.host.trim()) return fail("Enter the server's IP or name");
  if (/\\s/.test(AS.host.trim()) || (AS.fo && /\\s/.test(AS.foHost.trim()))) return fail("An address can't contain spaces");
  if (AS.fo && !AS.foHost.trim()) return fail("Enter the failover server address, or switch Failover off");
  if (AS.fo && AS.foHost.trim().toLowerCase() === AS.host.trim().toLowerCase()) return fail("The failover server address has to be different from the main server address");
  if ((AS.u.trim() && !AS.p) || (!AS.u.trim() && AS.p)) return fail("Enter both the username and the password, or neither");
  AS.err = "";
  AS.busy = true;
  renderAddServer();
  go("srv://go?d=" + encodeURIComponent(JSON.stringify({ act: "add", name: AS.name.trim(), platform: AS.platform, host: AS.host.trim(), scheme: AS.scheme, port: AS.port, failoverHost: AS.fo ? AS.foHost.trim() : "", u: AS.u.trim(), p: AS.p, dir: 1 })));
}
// the answer to Add: added (the server is on screen now) or what went wrong (the popup stays open)
function addServerResult(r){
  if (!AS) return;
  if (r.ok) { closeAddServer(); return; }
  AS.busy = false;
  AS.err = r.error || "Couldn't add the server";
  renderAddServer();
}
var tipsClosed = false;
function closeTips(){
  if (Date.now() < ign) return;
  tipsClosed = true;
  document.getElementById("tipc").style.display = "none";
  go("tip://go");
}
function renderServices(p){
  st = p;
  applyUi(p.ui);
  if (typeof proPayload === "function") proPayload(p);
  // no server address yet (Settings was closed on the first run): a card that opens Settings
  document.getElementById("setupc").style.display = p.host ? "none" : "";
  document.getElementById("tipc").style.display = p.ui && p.ui.tips && !tipsClosed ? "" : "none";
  if (p.title) document.getElementById("title").textContent = p.title;
  renderDots();
  gmap = {};
  (st.dash || []).forEach(function(x){ if (x.kind === "group") gmap[x.id] = x; });
  if (dragging) { pendingDraw = true; return; }
  draw();
}
function toggleMode(){
  mode = mode === "dash" ? "widget" : "dash";
  animDraw = true;
  draw();
}
function init(t, p){
  document.getElementById("title").textContent = t;
  animDraw = true;
  renderServices(p);
  if (UI.monOpen && !monOpen && UI.monitoring !== false) toggleMon();
  // startup screen only when it's turned on in Settings
  if (UI.splash && !RM) boot(); else skipSplash(true);
}
function showMenu(sv){
  if (sv.kind === "group") { openStack(sv); return; }
  cur = sv;
  document.getElementById("sbtn").textContent = sv.group ? "Change stack" : "Add to stack";
  delArmed = false;
  document.getElementById("mt").textContent = sv.name;
  document.getElementById("dbtn").textContent = "Delete";
  document.getElementById("mv").className = "show";
}
function closeMenu(){ document.getElementById("mv").className = ""; }
function menuEdit(){
  if (Date.now() < ign) return;
  var sv = cur;
  closeMenu();
  openAdd(sv);
}
function menuDel(){
  if (Date.now() < ign) return;
  var sv = cur;
  closeMenu();
  go("del://go?id=" + encodeURIComponent(sv.id));
  // deleted at once; Undo puts it back where it was (for a minute)
  toast(sv.name + " deleted", 6000, { label: "Undo", fn: function(){
    rpc({ op: "undoDelete", id: sv.id }, function(r){ toast(r.msg || (r.ok ? "Button is back" : "Couldn't undo"), 2500); });
  } });
}
var usePort = true;
function applyPort(){
  document.getElementById("sw").className = usePort ? "sw on" : "sw";
  document.getElementById("sw").setAttribute("aria-checked", usePort ? "true" : "false");
  document.getElementById("pf").style.display = usePort ? "" : "none";
  document.getElementById("fa").placeholder = st.host || "192.168.1.10";
}
var onW = true;
function applyW(){
  document.getElementById("sw2").className = onW ? "sw on" : "sw";
  document.getElementById("sw2").setAttribute("aria-checked", onW ? "true" : "false");
}
function toggleWidget(){
  onW = !onW;
  applyW();
}
function togglePort(){
  usePort = !usePort;
  applyPort();
}
function openAdd(sv){
  editId = sv ? sv.id : null;
  usePort = sv ? !!sv.port : true;
  applyPort();
  onW = sv ? sv.onWidget !== false : true;
  applyW();
  document.getElementById("at").textContent = sv ? "EDIT SERVICE" : "ADD SERVICE";
  document.getElementById("okb").textContent = sv ? "Save" : "Add";
  document.getElementById("fn").value = sv ? sv.name : "";
  document.getElementById("fs").value = sv && (sv.scheme1 || sv.scheme) === "https" ? "https" : "http";
  // an address left empty follows the server's address, so it shows as empty again here
  document.getElementById("fa").value = sv ? (sv.addr1 != null ? sv.addr1 : sv.addr) : "";
  // Failover on: a main and a failover address (both may stay empty: the server's own addresses)
  var fo = st.failover || {}, mh = st.host || "192.168.1.10";
  document.getElementById("fal").textContent = fo.on ? "MAIN ADDRESS" : "ADDRESS";
  document.getElementById("ff2").style.display = fo.on ? "" : "none";
  document.getElementById("fa2").value = sv && fo.on ? sv.addr2 || "" : "";
  document.getElementById("fa2").placeholder = fo.host || "";
  document.getElementById("fah").textContent = fo.on
    ? "Leave both empty to use the server's main address (" + mh + ") and failover address (" + fo.host + "). The button opens the address the server is reached over right now, with the port below."
    : "Leave empty to use the server's address (" + mh + ").";
  document.getElementById("fp").value = sv && sv.port ? sv.port : "";
  document.getElementById("fl").value = sv && sv.logo ? sv.logo : "";
  document.getElementById("flh").textContent = "Empty = emoji. Auto guesses from the name.";
  previewLogo("fl", "flp");
  document.getElementById("wtg").style.display = sv && sv.group ? "none" : "";
  document.getElementById("er").textContent = "";
  document.getElementById("ov").className = "show";
  if (!sv) setTimeout(function(){ document.getElementById("fn").focus(); }, 80);
}
function closeAdd(){
  document.getElementById("ov").className = "";
  document.activeElement.blur();
}
function submitAdd(){
  if (Date.now() < ign) return;
  var n = document.getElementById("fn").value.trim();
  var a = document.getElementById("fa").value.trim();
  var sc = document.getElementById("fs").value;
  var p = usePort ? document.getElementById("fp").value.replace(/[^0-9]/g, "") : "";
  var lu = document.getElementById("fl").value.trim();
  var a2 = (st.failover || {}).on ? document.getElementById("fa2").value.trim() : "";
  if (!n) { document.getElementById("er").textContent = "Enter a name"; return; }
  var ap = addrProblem(a) || addrProblem(a2);
  if (ap) { document.getElementById("er").textContent = ap; return; }
  if (p && (Number(p) < 1 || Number(p) > 65535)) { document.getElementById("er").textContent = "The port has to be a number from 1 to 65535"; return; }
  if (lu && !/^https?:\\/\\//i.test(lu)) { document.getElementById("er").textContent = "Logo URL must start with http:// or https://"; return; }
  closeAdd();
  go("add://go?d=" + encodeURIComponent(JSON.stringify({ id: editId, name: n, scheme: sc, addr: a, addr2: a2, port: p, onWidget: onW, logo: lu })));
}
// what's wrong with an address typed in the add / edit form ("" = fine; empty is fine too)
function addrProblem(a){
  if (!a) return "";
  if (/\\s/.test(a)) return "The address can't contain spaces";
  var hp = a.replace(/^https?:[/][/]/i, "").split("/")[0];
  if (hp.indexOf("]") < 0 && hp.indexOf(":") >= 0) return "Type the port in the PORT field, not in the address";
  if (!/^([A-Za-z0-9._-]+|[[][0-9A-Fa-f:.]+[\\]])$/.test(hp)) return "Check the address: an IP or a name, e.g. 192.168.1.10";
  return "";
}
var lpT = {};
function previewLogo(uid, iid){
  clearTimeout(lpT[uid]);
  lpT[uid] = setTimeout(function(){
    var v = document.getElementById(uid).value.trim(), im = document.getElementById(iid);
    if (/^https?:\\/\\//i.test(v)) { if (im.getAttribute("src") !== v) { im.className = "lp"; im.src = v; } }
    else { im.className = "lp"; im.removeAttribute("src"); }
  }, 350);
}
// Guess a dashboard-icons logo from the name (e.g. "Uptime Kuma" -> uptime-kuma.png)
function guessLogo(nid, uid, iid, hid){
  var n = document.getElementById(nid).value.trim().toLowerCase();
  var h = document.getElementById(hid);
  if (!n) { h.textContent = "Type a name first."; return; }
  var slug = n.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  var im = document.getElementById(iid);
  var url = (st.cdn || "") + slug + ".png";
  h.textContent = "Checking " + slug + ".png ...";
  var t = new Image();
  t.onload = function(){ document.getElementById(uid).value = url; im.className = "lp"; im.src = url; h.textContent = "Found " + slug + ".png"; };
  t.onerror = function(){ h.textContent = "No logo named " + slug + ".png. Paste a URL instead."; };
  t.src = url;
}
// ---- Stacks: pick a stack for a button ----
var pickSv = null;
function menuStack(){
  if (Date.now() < ign) return;
  var sv = cur;
  closeMenu();
  openPick(sv);
}
function openPick(sv){
  pickSv = sv;
  var list = document.getElementById("pl");
  list.innerHTML = "";
  for (var id in gmap) {
    if (id === sv.group) continue;
    (function(g){
      var b = document.createElement("button");
      b.textContent = g.name;
      b.onclick = function(){ pickTo(g.id); };
      list.appendChild(b);
    })(gmap[id]);
  }
  document.getElementById("pvt").textContent = sv.group ? "MOVE TO STACK" : "ADD TO STACK";
  document.getElementById("prm").style.display = sv.group ? "" : "none";
  document.getElementById("pv").className = "show";
}
function closePick(){ document.getElementById("pv").className = ""; }
function pickTo(gid){
  if (Date.now() < ign) return;
  closePick();
  go("grp://go?d=" + encodeURIComponent(JSON.stringify({ act: "move", id: pickSv.id, to: gid })));
}
function pickRemove(){
  if (Date.now() < ign) return;
  closePick();
  go("grp://go?d=" + encodeURIComponent(JSON.stringify({ act: "move", id: pickSv.id, to: null })));
}
function pickNew(){
  if (Date.now() < ign) return;
  closePick();
  openStack(null, pickSv);
}
// ---- Stacks: create / edit / ungroup ----
var gEdit = null, gMember = null, gExp = false, gDelArmed = false;
function applyExp(){ document.getElementById("sw3").className = gExp ? "sw on" : "sw"; document.getElementById("sw3").setAttribute("aria-checked", gExp ? "true" : "false"); }
function toggleExp(){ gExp = !gExp; applyExp(); }
function openStack(g, member){
  gEdit = g ? g.id : null;
  gMember = member ? member.id : null;
  gExp = g ? !!g.expand : false;
  applyExp();
  gDelArmed = false;
  document.getElementById("gvt").textContent = g ? "EDIT STACK" : "NEW STACK";
  document.getElementById("gok").textContent = g ? "Save" : "Create";
  document.getElementById("gnm").value = g ? g.name : "";
  document.getElementById("gl").value = g && g.logo ? g.logo : "";
  document.getElementById("glh").textContent = "Empty = \\ud83d\\uddc2\\ufe0f. Auto guesses from the name.";
  previewLogo("gl", "glp");
  document.getElementById("gdw").style.display = g ? "" : "none";
  document.getElementById("gdel").textContent = "Ungroup";
  document.getElementById("ger").textContent = "";
  document.getElementById("gv").className = "show";
  if (!g) setTimeout(function(){ document.getElementById("gnm").focus(); }, 80);
}
function closeStack(){
  document.getElementById("gv").className = "";
  document.activeElement.blur();
}
function saveStack(){
  if (Date.now() < ign) return;
  var n = document.getElementById("gnm").value.trim();
  var lu = document.getElementById("gl").value.trim();
  if (!n) { document.getElementById("ger").textContent = "Enter a name"; return; }
  if (lu && !/^https?:\\/\\//i.test(lu)) { document.getElementById("ger").textContent = "Logo URL must start with http:// or https://"; return; }
  closeStack();
  go("grp://go?d=" + encodeURIComponent(JSON.stringify({ act: "save", gid: gEdit, member: gMember, name: n, logo: lu, expand: gExp })));
}
function ungroup(){
  if (Date.now() < ign) return;
  if (!gDelArmed) {
    gDelArmed = true;
    document.getElementById("gdel").textContent = "Tap again to ungroup";
    return;
  }
  closeStack();
  go("grp://go?d=" + encodeURIComponent(JSON.stringify({ act: "del", gid: gEdit })));
}
// ---- Reboot / shut down (tap the server name) ----
var pAct = "restart", tT = null;
function togglePmenu(force){
  var t = document.getElementById("tw");
  var open = force != null ? force : !t.classList.contains("open");
  if (open) t.classList.add("open"); else t.classList.remove("open");
}
document.getElementById("tw").addEventListener("click", function(e){
  if (Date.now() < ign) return; // just renamed by holding the name
  if (!UI.power) {
    // no server type yet: say where Reboot / Shut down come from (turned off in Settings: nothing)
    if (st.host && !(st.platforms || {})[UI.platform]) toast("Pick the server type in Settings > This server to get Reboot / Shut down here.", 3500);
    return;
  }
  if (e.target.closest && e.target.closest(".pmenu")) return;
  togglePmenu();
});
document.addEventListener("touchstart", function(e){
  var t = document.getElementById("tw");
  if (t.classList.contains("open") && !t.contains(e.target)) togglePmenu(false);
}, { passive: true });
function openPower(a, err, needLogin){
  togglePmenu(false);
  pAct = a;
  var re = a === "restart";
  document.getElementById("cvt").textContent = re ? "REBOOT SERVER?" : "SHUT DOWN SERVER?";
  document.getElementById("cvn").textContent = re
    ? "Every service goes offline until the server is back up, usually a minute or two."
    : "Every service goes offline. You'll have to switch the server back on by hand.";
  document.getElementById("cok").textContent = re ? "Reboot" : "Shut down";
  // Linux uses the helper's key from Settings, so it never asks for a login here
  var showL = !!UI.login && (needLogin || !st.hasLogin);
  if (UI.login) {
    document.getElementById("cul").textContent = UI.login.toUpperCase() + " USERNAME";
    document.getElementById("cpl").textContent = UI.login.toUpperCase() + " PASSWORD";
    document.getElementById("cu").placeholder = UI.userPh || "";
  }
  document.getElementById("cvl").style.display = showL ? "flex" : "none";
  document.getElementById("cp").value = "";
  document.getElementById("cer").textContent = err || "";
  document.getElementById("cv").className = "show";
}
function closePower(){
  document.getElementById("cv").className = "";
  document.activeElement.blur();
}
function confirmPower(){
  if (Date.now() < ign) return;
  var u = "", p = "";
  if (document.getElementById("cvl").style.display !== "none") {
    u = document.getElementById("cu").value.trim();
    p = document.getElementById("cp").value;
    if (!u || !p) { document.getElementById("cer").textContent = "Enter your " + UI.login + " username and password"; return; }
  }
  closePower();
  toast(pAct === "restart" ? "Sending reboot..." : "Sending shutdown...", 15000);
  go("pwr://go?d=" + encodeURIComponent(JSON.stringify({ a: pAct, u: u, p: p })));
}
function powerResult(r){
  st.hasLogin = r.hasLogin;
  if (r.auth) { toast("", 1); openPower(r.a, r.msg, true); return; }
  toast(r.msg, 5000);
}
document.getElementById("toast").addEventListener("click", function(){ clearTimeout(tT); this.className = "toast"; });
function toast(m, ms, act){
  var t = document.getElementById("toast");
  t.textContent = m;
  if (act && act.label) {
    var ab = document.createElement("button");
    ab.type = "button";
    ab.className = "tact";
    ab.textContent = act.label;
    ab.onclick = function(e){ e.stopPropagation(); clearTimeout(tT); t.className = "toast"; act.fn(); };
    t.appendChild(ab);
  }
  t.className = m ? "toast show" : "toast";
  clearTimeout(tT);
  tT = setTimeout(function(){ t.className = "toast"; }, ms || 2500);
}
// ---- Display settings that apply right away (sent with every button update) ----
var UI = { cols: 2, power: true, platform: "zimaos", login: "ZimaOS", widgetMax: 24, monOpen: false };
function applyUi(u){
  if (!u) return;
  UI = u;
  applyLook(u.look, u);
  document.body.classList.toggle("c3", u.cols === 3);
  // Monitoring always open: the fold button is hidden and the panel stays open
  // Monitoring off: the panel is gone (and Scriptable stops asking Glances)
  document.body.classList.toggle("nomon", u.monitoring === false);
  document.body.classList.toggle("monfixed", !!u.monFixed);
  if (u.monFixed && !monOpen && u.monitoring !== false) toggleMon();
  var tw = document.getElementById("tw");
  tw.classList.toggle("nop", !u.power);
  if (!u.power) togglePmenu(false);
  var wn = document.getElementById("wnote");
  if (wn) wn.textContent = "The large widget fits " + u.widgetMax + " buttons. Dimmed ones will not show. Press, hold and drag to reorder, or drag a button between the two panels to show or hide it.";
  if (typeof markOverflow === "function") markOverflow();
}

// ---- Text size: "auto" follows the iPhone's text size (Dynamic Type), else 100 / 115 / 130 % ----
// Every font size on the page is multiplied by --ts (between 0.9 and 1.35, so the layout still fits)
function applyTextSize(mode){
  var k = 1;
  if (!mode || mode === "auto") {
    if (window.CSS && CSS.supports && CSS.supports("font", "-apple-system-body")) {
      var p = document.createElement("div");
      p.style.cssText = "font:-apple-system-body;position:absolute;visibility:hidden";
      p.textContent = "x";
      document.body.appendChild(p);
      k = (parseFloat(getComputedStyle(p).fontSize) || 17) / 17;
      p.parentNode.removeChild(p);
    }
  } else k = Number(mode) / 100 || 1;
  k = Math.max(0.9, Math.min(1.35, k));
  document.documentElement.style.setProperty("--ts", k.toFixed(3));
}
// Reduce Motion (iPhone Settings > Accessibility > Motion): no sliding, springing or startup animation
var RM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

// ---- Theme & look ----
var LOOKK = ["theme", "accent", "glow", "movingBg", "cardStyle", "corners", "font", "buttonSize", "style", "textSize"];
function lookVars(look, U){
  var t = U.themes[look.theme] || U.themes.aurora;
  var a = U.accents[look.accent];
  var own = a && a.c;
  return {
    bg: t.bg, g1: t.g1, g2: t.g2,
    acc: own ? a.c : look.style === "plate" ? "#3a86f0" : t.acc, ink: own ? a.ink : look.style === "plate" ? "#ffffff" : t.ink,
    panel: t.panel, panel2: t.panel2,
    glowop: t.noGlow ? 0 : U.glows[look.glow],
    glass: { subtle: 0.04, normal: 0.07, strong: 0.12 }[look.cardStyle] || 0.07
  };
}
function applyLook(look, U){
  if (!look || !U || !U.themes) return;
  var v = lookVars(look, U), r = document.documentElement.style;
  r.setProperty("--bg", v.bg);
  r.setProperty("--g1", v.g1);
  r.setProperty("--g2", v.g2);
  r.setProperty("--acc", v.acc);
  r.setProperty("--acc-ink", v.ink);
  r.setProperty("--panel", v.panel);
  r.setProperty("--panel2", v.panel2);
  r.setProperty("--glowop", String(v.glowop));
  r.setProperty("--glass", String(v.glass));
  var b = document.body.classList;
  b.toggle("noanim", !look.movingBg);
  b.toggle("sharp", look.corners === "sharp");
  b.toggle("frnd", look.font === "rounded");
  b.toggle("fserif", look.font === "serif");
  b.toggle("compact", look.buttonSize === "compact");
  b.toggle("glass", look.style === "glass");
  b.toggle("graphite", look.style === "plate");
  applyTextSize(look.textSize);
}

// ---- Settings sheet (gear icon) ----
var S = {}, srq = 0, scb = {};
function sEl(id){ return document.getElementById(id); }
// quiet: a request that runs in the background (the sheet stays usable meanwhile)
function sSend(d, cb, quiet){
  d.rq = ++srq;
  scb[d.rq] = { cb: cb, quiet: !!quiet };
  if (!quiet) {
    S.busyN = (S.busyN || 0) + 1;
    S.busy = true;
    sEl("sbody").classList.add("sbusy");
  }
  go("set://go?d=" + encodeURIComponent(JSON.stringify(d)));
}
function setReply(rq, r){
  var e = scb[rq];
  delete scb[rq];
  if (e && !e.quiet) {
    S.busyN = Math.max(0, (S.busyN || 1) - 1);
    S.busy = S.busyN > 0;
    if (!S.busy) sEl("sbody").classList.remove("sbusy");
  }
  if (e && e.cb) e.cb(r || { ok: false, error: "No answer" });
}
// a question over everything else (Discard changes?, Import ...?)
var askOk = null;
function askConfirm(title, note, okLabel, onOk, cancelLabel){
  sEl("qvt").textContent = title;
  sEl("qvn").textContent = note;
  sEl("qvo").textContent = okLabel;
  sEl("qvc").textContent = cancelLabel || "Cancel";
  askOk = onOk;
  ign = Date.now() + 350; // the tap that opened it doesn't answer it
  sEl("qv").className = "show";
}
function closeAsk(){ sEl("qv").className = ""; askOk = null; }
function okAsk(){
  if (Date.now() < ign) return;
  var f = askOk;
  closeAsk();
  if (f) f();
}
var setupNext = null;
function openSettings(){
  if (Date.now() < ign) return;
  togglePmenu(false);
  // the settings window of the server on screen
  var tt = sEl("sttl");
  tt.innerHTML = "SETTINGS<small></small>";
  tt.querySelector("small").textContent = document.getElementById("title").textContent;
  S = { busy: false };
  sEl("serr").textContent = "";
  sEl("sbody").innerHTML = '<div class="swait">Loading...</div>';
  sEl("ssave").style.display = "none";
  sEl("sv").className = "show";
  sSend({ op: "load" }, function(r){
    if (!r.ok) { sEl("sbody").innerHTML = ""; sEl("serr").textContent = r.error || "Couldn't load the settings"; return; }
    S.info = r;
    S.f = JSON.parse(JSON.stringify(r.s));
    // what was opened, so Cancel can tell whether anything changed
    S.orig = JSON.stringify(S.f);
    S.origTitle = document.getElementById("title").textContent;
    // the drive and interface lists from Glances come afterwards (Glances may be slow or not answer)
    S.lists = r.lists ? "wait" : "done";
    if (r.lists) {
      setTimeout(function(){
        if (S.info !== r) return;
        sSend({ op: "lists" }, function(x){
          if (S.info !== r) return;
          r.mounts = x.mounts || null;
          r.ifaces = x.ifaces || null;
          S.lists = "done";
          sListsDraw();
        }, true);
      }, 300);
      setTimeout(function(){ if (S.info === r && S.lists === "wait") { S.lists = "done"; sListsDraw(); } }, 15000);
    }
    S.gpass = "";
    S.clearGpass = false;
    S.title = document.getElementById("title").textContent;
    S.loginOpen = null;
    S.lu = "";
    S.lp = "";
    S.lerr = "";
    S.page = r.firstRun ? "server" : null;
    if (typeof pageNext !== "undefined" && pageNext) { S.page = pageNext; pageNext = null; }
    // from a setup button in a button's menu ("Add Proxmox login", "Set up the helper" ...)
    var fx = setupNext;
    setupNext = null;
    if (fx) {
      S.page = "server";
      if (fx === "login" || fx === "loginAgain") { S.loginOpen = S.f.platform; S.focus = "login"; }
      else if (fx === "monitoring") { S.f.monitoring = true; S.focus = "monitoring"; }
      else S.focus = "helper";
    }
    sEl("ssave").style.display = "";
    sRender();
  });
}
function sDirty(){
  return !!(S.f && (JSON.stringify(S.f) !== S.orig || S.title !== S.origTitle || S.gpass || S.clearGpass));
}
// force: close without asking (after Save, Import, Delete server)
function closeSettings(force){
  if (force !== true && !S.saved && sDirty()) {
    askConfirm("DISCARD CHANGES?", "The changes you made on every Settings page are lost. Logins you checked and saved stay saved (Forget removes one).", "Discard", function(){ closeSettings(true); }, "Keep editing");
    return;
  }
  // a look that was only previewed goes back to the saved one
  if (S.previewed && !S.saved) applyLook(UI.look, UI);
  sEl("sv").className = "";
  if (document.activeElement) document.activeElement.blur();
}

// building blocks
function sSec(parent, title){
  var sec = document.createElement("div");
  sec.className = "ssec";
  var h = document.createElement("div");
  h.className = "sec";
  h.textContent = title;
  sec.appendChild(h);
  var card = document.createElement("div");
  card.className = "scard";
  sec.appendChild(card);
  parent.appendChild(sec);
  return card;
}
function sHint(parent, text){
  var d = document.createElement("div");
  d.className = "shint";
  d.textContent = text;
  parent.appendChild(d);
  return d;
}
function sLabel(parent, text){
  var f = document.createElement("div");
  f.className = "f";
  var l = document.createElement("label");
  l.textContent = text;
  f.appendChild(l);
  parent.appendChild(f);
  return f;
}
function sInputEl(val, ph, mode, type){
  var w = document.createElement("div");
  w.className = "in";
  var i = document.createElement("input");
  i.type = type || "text";
  i.value = val == null ? "" : String(val);
  i.placeholder = ph || "";
  i.setAttribute("autocapitalize", "none");
  i.setAttribute("autocorrect", "off");
  i.spellcheck = false;
  if (mode) i.inputMode = mode;
  w.appendChild(i);
  return { w: w, i: i };
}
// Address field: an http:// / https:// list plus the server's IP or domain (optionally :port and a path).
// o: { scheme (the usual one), ports: { http, https } (added when no port is typed), ph, host (for an empty field) }
// The full address (e.g. http://192.168.1.10:61208) is what's saved; the usual port is hidden while editing.
function sUrl(parent, label, key, o, hint){
  var f = sLabel(parent, label);
  var sel = document.createElement("select");
  ["http", "https"].forEach(function(x){
    var op = document.createElement("option");
    op.value = x;
    op.textContent = x + "://";
    sel.appendChild(op);
  });
  var chev = document.createElement("span");
  chev.className = "chev";
  chev.innerHTML = "&#9662;";
  var x = sInputEl("", o.ph || "", "url");
  var inp = x.i;
  var portOf = function(sc){ return o.ports && o.ports[sc]; };
  // the usual port is only added for IP addresses and local names; a public domain is usually behind a
  // reverse proxy on the standard http / https port
  var local = function(h){
    return /^[0-9.]+$/.test(h) || /^[[]/.test(h) || h.indexOf(".") < 0 || /[.](local|lan|home|internal|localdomain|home[.]arpa|ts[.]net)$/i.test(h);
  };
  var cur = String(S.f[key] || ""), m = cur.match(/^(https?):[/][/](.*)$/i);
  sel.value = m ? m[1].toLowerCase() : o.scheme;
  var rest = m ? m[2] : "";
  if (portOf(sel.value)) rest = rest.replace(new RegExp("^([^/:]+):" + portOf(sel.value) + "(?=/|$)"), "$1");
  inp.value = rest;
  function compose(){
    var v = inp.value.trim();
    var mm = v.match(/^(https?):[/][/](.*)$/i);
    // a full address was typed or pasted: take its http / https over
    if (mm) { sel.value = mm[1].toLowerCase(); v = mm[2].replace(/[/]+$/, ""); inp.value = v; }
    v = v.replace(/[/]+$/, "");
    var host = v;
    if (!host) {
      // empty: the usual address, unless the other http / https was picked
      if (sel.value === o.scheme || !o.host) { S.f[key] = ""; return; }
      host = o.host;
    }
    var hp = host.match(/^([^/:]+)(:[0-9]+)?(.*)$/);
    var port = hp && !hp[2] && portOf(sel.value) && local(hp[1]) ? ":" + portOf(sel.value) : "";
    S.f[key] = sel.value + "://" + (hp ? hp[1] + (hp[2] || "") + port + hp[3] : host);
  }
  inp.oninput = compose;
  sel.onchange = compose;
  x.w.insertBefore(chev, x.w.firstChild);
  x.w.insertBefore(sel, chev);
  f.appendChild(x.w);
  if (hint) sHint(parent, hint);
  return inp;
}
// ---- Shared by Settings and Add server: server types, the one server address field ----
var PLATFORM_ORDER = ["zimaos", "proxmox", "truenas", "unraid", "synology", "omv", "linux"];
var TYPE_HINT = {
  none: "Pick the system your server runs. It decides how Reboot / Shut down reach the server; until you pick one there is no Reboot / Shut down menu. Not sure? Debian, Ubuntu and similar are Linux.",
  zimaos: "ZimaOS: your ZimaOS login is used for Reboot / Shut down, the app controls (hold a button: Start / Stop / Restart / Logs / Update / Uninstall), app updates, adding apps from ZimaOS and installing apps from the ZimaOS App Store. Nothing to install.",
  proxmox: "Proxmox VE: Reboot / Shut down use the Proxmox API with your Proxmox login (e.g. root@pam). Nothing to install. Its self-signed certificate is accepted.",
  truenas: "TrueNAS: Reboot / Shut down use your TrueNAS login (the admin account, e.g. truenas_admin, or root on older versions). Nothing to install. With https, TrueNAS needs a certificate the iPhone trusts; plain http on your home network or VPN is fine.",
  unraid: "Unraid: Reboot / Shut down log in with your Unraid login (root) and send what Unraid's own Reboot / Shut down buttons send. Nothing to install.",
  synology: "Synology DSM: Reboot / Shut down use the DSM Web API with an administrator account. Nothing to install.",
  omv: "OpenMediaVault: Reboot / Shut down use OpenMediaVault's own API with an administrator account (admin by default). Nothing to install.",
  linux: "Linux (Debian, Ubuntu Server, Fedora ...): there's no web API for reboot, so -board uses a tiny helper service on the server, set up with one command over SSH from Settings. No login needed."
};
// a row of radio buttons (same look as in Settings)
function radioRow(opts, value, onPick){
  var row = document.createElement("div");
  row.className = "seg segw";
  row.setAttribute("role", "radiogroup");
  opts.forEach(function(o){
    var b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", value === o[0] ? "true" : "false");
    if (value === o[0]) b.className = "on";
    b.innerHTML = "<i></i><span></span>";
    b.querySelector("span").textContent = o[1];
    b.onclick = function(){ if (value !== o[0]) onPick(o[0]); };
    row.appendChild(b);
  });
  return row;
}
function typeOpts(PL){ return PLATFORM_ORDER.map(function(k){ return [k, PL[k].short || PL[k].name]; }); }
// the hint under the server address: which port is used when none is typed
function addrHint(PL, P){
  var pl = PL[P], ports = pl ? pl.ports : {};
  var usual = ports.http
    ? " For " + (pl.short || pl.name) + ", port " + (ports.http === ports.https ? ports.http : ports.http + " (http) or " + ports.https + " (https)") + (P === "linux" ? " (the helper)" : "") + " is used unless you type another."
    : "";
  return "Pick http or https, then type the IP or name, plus a port if it isn't the usual one (e.g. 192.168.1.10:90)." + usual + " LIVE / OFFLINE checks this address, Reboot / Shut down use it, and Glances is looked for on it. Use your VPN address to reach it away from home.";
}
var FAILOVER_HINT = "Used when the main server address doesn't answer (e.g. the VPN is down): -board then connects over this address, with the same http / https and port. The main address is always tried first, and used again as soon as it answers. Your buttons follow the address that answers.";
// The one server address field: http / https list + IP or name with an optional port.
// o: { PL, platform, host, scheme ("" = the usual one), port, onChange({ host, scheme, port }) }
function serverAddrField(parent, label, o){
  var f = document.createElement("div");
  f.className = "f";
  var l = document.createElement("label");
  l.textContent = label;
  f.appendChild(l);
  var usual = (o.PL[o.platform] || {}).scheme || "http";
  var sel = document.createElement("select");
  ["http", "https"].forEach(function(x){
    var op = document.createElement("option");
    op.value = x;
    op.textContent = x + "://";
    sel.appendChild(op);
  });
  sel.value = o.scheme || usual;
  var chev = document.createElement("span");
  chev.className = "chev";
  chev.innerHTML = "&#9662;";
  var x = sInputEl((o.host || "") + (o.port ? ":" + o.port : ""), "192.168.1.10 or a name", "url");
  x.w.insertBefore(chev, x.w.firstChild);
  x.w.insertBefore(sel, chev);
  f.appendChild(x.w);
  parent.appendChild(f);
  function changed(){
    var v = x.i.value.trim(), m = v.match(/^(https?):[/][/](.*)$/i);
    // a full address was typed or pasted: its http / https goes into the list
    if (m) { sel.value = m[1].toLowerCase(); v = m[2]; x.i.value = v; }
    v = v.replace(/[/?#].*$/, "");
    var hp = v.match(/^([^:]+)(?::([0-9]{1,5}))?$/);
    o.onChange({ host: hp ? hp[1] : v, port: hp && hp[2] ? hp[2] : "", scheme: sel.value === usual ? "" : sel.value });
  }
  x.i.oninput = changed;
  sel.onchange = changed;
  return x.i;
}
function sText(parent, label, key, ph, mode, hint){
  var f = sLabel(parent, label), x = sInputEl(S.f[key], ph, mode);
  f.id = "sf-" + key;
  x.i.oninput = function(){ S.f[key] = x.i.value.trim(); };
  f.appendChild(x.w);
  if (hint) sHint(parent, hint);
  return x.i;
}
function sNum(parent, label, key, ph, hint){
  var f = sLabel(parent, label), x = sInputEl(S.f[key], ph, "numeric");
  f.id = "sf-" + key;
  x.i.oninput = function(){ S.f[key] = x.i.value.trim(); };
  f.appendChild(x.w);
  if (hint) sHint(parent, hint);
}
function sSelect(parent, label, key, opts, hint, asNumber){
  var f = sLabel(parent, label);
  var w = document.createElement("div");
  w.className = "in";
  var s = document.createElement("select");
  s.style.flex = "1";
  opts.forEach(function(o){
    var op = document.createElement("option");
    op.value = String(o[0]);
    op.textContent = o[1];
    s.appendChild(op);
  });
  s.value = String(S.f[key]);
  s.onchange = function(){ S.f[key] = asNumber ? Number(s.value) : s.value; sChanged(key); };
  w.appendChild(s);
  var c = document.createElement("span");
  c.className = "chev";
  c.innerHTML = "&#9662;";
  w.appendChild(c);
  f.appendChild(w);
  if (hint) sHint(parent, hint);
}
function sSwitch(on, onChange){
  var sw = document.createElement("div");
  sw.className = on ? "sw on" : "sw";
  sw.innerHTML = "<i></i>";
  sw.setAttribute("role", "switch");
  sw.tabIndex = 0;
  sw.setAttribute("aria-checked", on ? "true" : "false");
  sw.onclick = function(){ sw.classList.toggle("on"); sw.setAttribute("aria-checked", sw.classList.contains("on") ? "true" : "false"); onChange(sw.classList.contains("on")); };
  return sw;
}
function sToggle(parent, label, key, hint){
  var tg = document.createElement("div");
  tg.className = "tg";
  var l = document.createElement("label");
  l.textContent = label;
  tg.appendChild(l);
  tg.appendChild(sSwitch(!!S.f[key], function(v){ S.f[key] = v; sChanged(key); }));
  parent.appendChild(tg);
  if (hint) sHint(parent, hint);
}
// a row of radio buttons; after(v) runs when the choice changes
function sRadio(parent, label, key, opts, after){
  var f = sLabel(parent, label);
  var row = document.createElement("div");
  row.className = "seg";
  row.setAttribute("role", "radiogroup");
  opts.forEach(function(o){
    var b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", S.f[key] === o[0] ? "true" : "false");
    if (S.f[key] === o[0]) b.className = "on";
    b.innerHTML = "<i></i><span></span>";
    b.querySelector("span").textContent = o[1];
    b.onclick = function(){
      if (S.busy || S.f[key] === o[0]) return;
      S.f[key] = o[0];
      if (after) after(o[0]);
    };
    row.appendChild(b);
  });
  f.appendChild(row);
  return f;
}
// theme / look changes are previewed on the dashboard straight away
function sChanged(key){
  if (LOOKK.indexOf(key) < 0) return;
  S.previewed = true;
  var o = {};
  LOOKK.forEach(function(k){ o[k] = S.f[k]; });
  applyLook(o, UI);
}
function sSwatches(parent, label, key, items){
  var f = sLabel(parent, label);
  var row = document.createElement("div");
  row.className = "swl";
  f.appendChild(row);
  var nm = document.createElement("div");
  nm.className = "swn";
  f.appendChild(nm);
  function draw(){
    row.innerHTML = "";
    items.forEach(function(it){
      var b = document.createElement("button");
      b.type = "button";
      b.className = "swt" + (S.f[key] === it.v ? " on" : "");
      b.style.background = it.css;
      if (it.dashed) b.style.borderStyle = "dashed";
      b.setAttribute("aria-label", it.name);
      b.onclick = function(){ S.f[key] = it.v; draw(); sChanged(key); if (it.after) it.after(); };
      row.appendChild(b);
      if (S.f[key] === it.v) nm.textContent = it.name;
    });
  }
  draw();
  return { redraw: function(next){ items = next; draw(); } };
}
function sChip(parent, text, fn){
  var b = document.createElement("button");
  b.type = "button";
  b.className = "chip";
  b.textContent = text;
  b.onclick = function(){ if (!S.busy) fn(b); };
  parent.appendChild(b);
  return b;
}
function sRow(parent, title, sub){
  var r = document.createElement("div");
  r.className = "srow";
  var t = document.createElement("div");
  t.className = "st";
  var b = document.createElement("b");
  b.textContent = title;
  t.appendChild(b);
  if (sub) {
    var sp = document.createElement("span");
    sp.textContent = sub;
    t.appendChild(sp);
  }
  r.appendChild(t);
  parent.appendChild(r);
  return r;
}
function sSize(b){
  var u = ["B", "KB", "MB", "GB", "TB"], i = 0;
  while (b >= 1024 && i < 4) { b /= 1024; i++; }
  return (b >= 100 || i === 0 ? Math.round(b) : b.toFixed(1)) + " " + u[i];
}
// a button that needs a second tap
function sArmed(btn, label, armedLabel, fn){
  var armed = false;
  btn.textContent = label;
  btn.onclick = function(){
    if (S.busy) return;
    if (!armed) { armed = true; btn.textContent = armedLabel; return; }
    armed = false;
    btn.textContent = label;
    fn();
  };
}
function sMsg(r){
  if (!r.ok) { sEl("serr").textContent = r.error || "Something went wrong"; return false; }
  sEl("serr").textContent = "";
  if (r.msg) toast(r.msg, 3000);
  return true;
}

function sRender(){
  var b = sEl("sbody"), I = S.info, f = S.f;
  b.innerHTML = "";

  if (I.firstRun) {
    var wel = document.createElement("div");
    wel.className = "cnote";
    wel.textContent = "Welcome to -board. Enter your server's IP or name below and pick its server type, then tap Test connection near the bottom of this page, and Save at the top. After that, add your services with the + button.";
    b.appendChild(wel);
  }

  // the list of pages; each page shows only its own sections
  var PG = S.page || "";
  if (!PG) {
    sPages(b);
    if (!S.animated) { S.animated = true; restagger(b.children); }
    return;
  }
  var bk = document.createElement("div");
  bk.className = "sback";
  sChip(bk, "\\u2039 All settings", function(){ S.page = null; S.animated = false; sEl("serr").textContent = ""; sRender(); sTopReset(); });
  b.appendChild(bk);

  if (PG === "server") {
  // ---------- SERVER ----------
  // the same order as Add server: name, type, address, login
  var c = sSec(b, "SERVER");
  var P = f.platform, hostPh = f.serverHost || I.host || "192.168.1.10", PL = I.platforms;
  var nmf = sLabel(c, "SERVER NAME"), nmx = sInputEl(S.title, "e.g. NAS", null);
  nmx.i.maxLength = 20;
  nmx.i.oninput = function(){ S.title = nmx.i.value; };
  nmf.appendChild(nmx.w);
  var tf = sLabel(c, "SERVER TYPE");
  tf.id = "sf-type";
  tf.appendChild(radioRow(typeOpts(PL), P, function(v){ f.platform = v; sRender(); }));
  sHint(c, TYPE_HINT[P] || TYPE_HINT.none);
  var am = document.createElement("div");
  am.id = "sf-address";
  c.appendChild(am);
  serverAddrField(c, f.failover ? "MAIN SERVER ADDRESS" : "SERVER ADDRESS", { PL: PL, platform: P, host: f.serverHost, scheme: f.serverScheme, port: f.serverPort,
    onChange: function(a){ f.serverHost = a.host; f.serverScheme = a.scheme; f.serverPort = a.port; } });
  sHint(c, addrHint(PL, P));
  // Failover: a second address for this server, tried when the main one doesn't answer
  var ftg = document.createElement("div");
  ftg.className = "tg";
  ftg.innerHTML = "<label>FAILOVER ADDRESS (OPTIONAL)</label>";
  ftg.appendChild(sSwitch(!!f.failover, function(v){ f.failover = v; sRender(); }));
  c.appendChild(ftg);
  if (f.failover) {
    var fof = sLabel(c, "FAILOVER SERVER ADDRESS"), fox = sInputEl(f.failoverHost || "", "e.g. 192.168.1.10", "url");
    fof.id = "sf-failover";
    fox.i.oninput = function(){ f.failoverHost = fox.i.value.trim(); };
    fof.appendChild(fox.w);
    sHint(c, FAILOVER_HINT);
  } else sHint(c, "On: a second address for this server, used when the main server address doesn't answer.");
  // an older separate address for the server system on another host (still used until it's cleared)
  if (P !== "none" && f[PL[P].url]) {
    var ov = sRow(c, "Reboot / Shut down use " + f[PL[P].url], "A separate address from an older version of -board");
    sChip(ov, "Use the server address", function(){ f[PL[P].url] = ""; sRender(); });
  }
  if (P === "proxmox") {
    sText(c, "NODE NAME", "proxmoxNode", "Automatic (e.g. pve)", null, "Only needed in a cluster: the node to reboot, as shown in the Proxmox web UI.");
  } else if (P === "linux") {
    var hb = sChip(c, I.logins.linux ? "Copy setup command" : "Create key & copy setup command", function(){
      var k = "";
      try {
        var a = new Uint8Array(24);
        crypto.getRandomValues(a);
        for (var i = 0; i < a.length; i++) k += ("0" + a[i].toString(16)).slice(-2);
      } catch (e) { k = ""; }
      sSend({ op: "helper", s: S.f, key: k }, function(r){ if (sMsg(r)) { I.logins.linux = true; st.hasLogin = (UI.platform === "linux") || st.hasLogin; sRender(); } });
    });
    hb.style.alignSelf = "flex-start";
    hb.id = "sf-helper";
    sHint(c, "Then SSH into the server (ssh you@" + hostPh + "), paste and press Enter. It asks for your sudo password once, installs the helper as a system service and opens its port in ufw / firewalld if they're on. Run it again after changing the address or port.");
  }
  if (P === "omv") {
    // OpenMediaVault's API has no container controls, so the -board helper runs them (the same one as for Linux)
    var oh = sChip(c, I.logins.linux ? "Containers helper: copy setup command" : "Containers helper: create key & copy setup command", function(){
      var k = "";
      try {
        var a = new Uint8Array(24);
        crypto.getRandomValues(a);
        for (var i = 0; i < a.length; i++) k += ("0" + a[i].toString(16)).slice(-2);
      } catch (e) { k = ""; }
      sSend({ op: "helper", s: S.f, key: k }, function(r){ if (sMsg(r)) { I.logins.linux = true; sRender(); } });
    });
    oh.style.alignSelf = "flex-start";
    oh.id = "sf-helper";
    sHint(c, "For Start / Stop / Restart / Logs of your Docker containers (hold a button). OpenMediaVault's API doesn't offer these, so a tiny helper runs them: SSH into the server (ssh you@" + hostPh + "), paste and press Enter. It uses port 61209.");
  }
  if (P !== "linux" && P !== "none") {
    var LN = PL[P].login;
    var openLogin = function(){ S.loginOpen = P; S.lu = ""; S.lp = ""; S.lerr = ""; sRender(); };
    if (I.logins[P]) {
      var zr = sRow(c, LN + " login saved", "Stored in the iOS Keychain");
      sChip(zr, "Change", openLogin);
      sChip(zr, "Forget", function(){
        sSend({ op: "forget", platform: P }, function(r){ if (sMsg(r)) { I.logins[P] = false; if (UI.platform === P) st.hasLogin = false; sRender(); } });
      });
    } else {
      var nr = sRow(c, "No " + LN + " login saved", "Enter it now, or you'll be asked the first time you use Reboot / Shut down");
      sChip(nr, "Enter login", openLogin);
    }
    // the login form (checked against the server before it's saved)
    if (S.loginOpen === P) {
      var lf = document.createElement("div");
      lf.className = "slogin";
      lf.id = "sf-login";
      c.appendChild(lf);
      var uf = sLabel(lf, LN.toUpperCase() + " USERNAME"), ux = sInputEl(S.lu, PL[P].userPh || "", null);
      ux.i.setAttribute("autocomplete", "username");
      ux.i.oninput = function(){ S.lu = ux.i.value; };
      uf.appendChild(ux.w);
      var pwf = sLabel(lf, LN.toUpperCase() + " PASSWORD"), pwx = sInputEl(S.lp, "", null, "password");
      pwx.i.setAttribute("autocomplete", "current-password");
      pwx.i.oninput = function(){ S.lp = pwx.i.value; };
      pwf.appendChild(pwx.w);
      if (S.lerr) {
        var le = document.createElement("div");
        le.className = "sres";
        le.innerHTML = '<div class="bad"><i></i><span></span></div>';
        le.querySelector("span").textContent = S.lerr;
        lf.appendChild(le);
      }
      var lb = document.createElement("div");
      lb.className = "srow";
      lf.appendChild(lb);
      sChip(lb, "Cancel", function(){ S.loginOpen = null; S.lp = ""; sRender(); });
      sChip(lb, "Check & save login", function(){
        if (!S.lu.trim() || !S.lp) { S.lerr = "Enter a username and a password."; sRender(); return; }
        S.lerr = "";
        sSend({ op: "login", platform: P, u: S.lu, p: S.lp, s: S.f }, function(r){
          if (!r.ok) { S.lerr = r.error || "The login didn't work."; sRender(); return; }
          I.logins[P] = true;
          if (UI.platform === P) st.hasLogin = true;
          S.loginOpen = null;
          S.lp = "";
          toast(r.msg, 3500);
          sRender();
        });
      });
      sHint(lf, "Checked against the server at the address above (even before you save Settings), then stored in the iOS Keychain. Cancel at the top doesn't remove it: use Forget." + (P === "proxmox" ? " Typing root means root@pam." : ""));
      if (!S.lu) setTimeout(function(){ ux.i.focus(); }, 60);
    }
  } else if (P === "linux" && I.logins.linux) {
    var kr = sRow(c, "Helper key saved", "Stored in the iOS Keychain");
    sChip(kr, "Forget", function(){
      sSend({ op: "forget", platform: "linux" }, function(r){ if (sMsg(r)) { I.logins.linux = false; if (UI.platform === "linux") st.hasLogin = false; sRender(); } });
    });
  }
  sToggle(c, "SHOW REBOOT / SHUT DOWN", "showPower", "Off hides the arrow and menu next to the server name.");

  // ---------- MONITORING ----------
  c = sSec(b, "MONITORING");
  c.id = "sf-monitoring";
  var mt = document.createElement("div");
  mt.className = "tg";
  mt.innerHTML = "<label>MONITORING (GLANCES)</label>";
  mt.appendChild(sSwitch(!!f.monitoring, function(v){ f.monitoring = v; sRender(); }));
  c.appendChild(mt);
  sHint(c, f.monitoring
    ? "CPU, RAM, storage and network from Glances, in a fold-away panel on the dashboard and as gauges on the widget."
    : "Off: no Monitoring panel, no gauges on the widget (it shows your service buttons instead), and -board sends no requests to Glances. The LIVE / OFFLINE status still works.");
  if (f.monitoring) {
    var gm = document.createElement("div");
    gm.id = "sf-glances";
    c.appendChild(gm);
    var gh = f.serverHost || I.host;
    sUrl(c, "GLANCES ADDRESS", "baseUrl", { scheme: "http", ports: { http: 61208, https: 61208 }, host: gh, ph: gh ? gh + " (the server)" : "IP or name" }, "Leave empty for " + (gh ? "http://" + gh + ":61208" : "the server address on port 61208") + ". Otherwise pick http or https and type the IP or name; port 61208 is added for IP addresses and local names unless you type another. A public domain (behind a reverse proxy) gets no port added.");
    sSelect(c, "GLANCES API VERSION", "apiVersion", [[4, "4 (Glances 4.x)"], [3, "3 (Glances 3.x)"]], null, true);
    sText(c, "GLANCES USERNAME", "username", "Only if Glances has a password");
    var pf = sLabel(c, "GLANCES PASSWORD"), px = sInputEl(S.gpass, I.hasGpass ? "Saved. Leave empty to keep it" : "Optional", null, "password");
    px.i.oninput = function(){ S.gpass = px.i.value; };
    pf.appendChild(px.w);
    if (I.hasGpass) {
      var cg = sChip(c, "Remove saved Glances password", function(){
        S.clearGpass = !S.clearGpass;
        cg.textContent = S.clearGpass ? "Will be removed when you save (tap to undo)" : "Remove saved Glances password";
      });
      cg.style.alignSelf = "flex-start";
    }
    var dbox = document.createElement("div");
    dbox.id = "sf-drives";
    dbox.className = "sgrp";
    c.appendChild(dbox);
    sDrives(dbox);
    sNum(c, "MAX DRIVES WHEN PICKED AUTOMATICALLY", "maxDisks", "3");
    var ibox = document.createElement("div");
    ibox.id = "sf-iface";
    ibox.className = "sgrp";
    c.appendChild(ibox);
    sIface(ibox);
    sToggle(c, "OPEN MONITORING ON START", "monitoringOpen");
    sToggle(c, "KEEP MONITORING ALWAYS OPEN", "monitoringFixed", "Removes the Monitoring button, so the cards and network speed always show.");
    sNum(c, "DASHBOARD UPDATES EVERY (SECONDS)", "liveSeconds", "3", "Lower = smoother graphs, more battery while the dashboard is open.");
    var tl = sLabel(c, "TEMPERATURE COLOURS (\\u00B0C)");
    tl.id = "sf-temps";
    var th = document.createElement("div");
    th.className = "trow th";
    th.innerHTML = "<span></span><span>ORANGE FROM</span><span>RED FROM</span>";
    tl.appendChild(th);
    [["cpu", "CPU"], ["nvme", "NVMe"], ["hdd", "HDD"]].forEach(function(k){
      var r = document.createElement("div");
      r.className = "trow";
      var lb = document.createElement("b");
      lb.textContent = k[1];
      r.appendChild(lb);
      ["warm", "hot"].forEach(function(w){
        var x = sInputEl(f.tempLimits[k[0]][w], "", "numeric");
        x.i.oninput = function(){ f.tempLimits[k[0]][w] = x.i.value.trim(); };
        r.appendChild(x.w);
      });
      tl.appendChild(r);
    });
  }

  // ---------- PORTAINER (optional): containers and stacks in the Control tab ----------
  c = sSec(b, "PORTAINER (OPTIONAL)");
  var ptr0 = sRow(c, S.f.portainerUrl ? "Connected" : "Not connected", S.f.portainerUrl || "Containers and stacks (compose files) in Control, on any server type");
  sChip(ptr0, S.f.portainerUrl ? "Change" : "Connect", function(){ closeSettings(true); setTimeout(ptSheet, 300); });

  // ---------- TEST CONNECTION: where you end up after typing the server and Monitoring details ----------
  c = sSec(b, "TEST CONNECTION");
  var res = document.createElement("div");
  res.className = "sres";
  var showTest = function(){
    res.innerHTML = "";
    if (!S.test) return;
    if (S.test === "busy") { res.innerHTML = '<div><span>Testing...</span></div>'; return; }
    S.test.forEach(function(l){
      var d = document.createElement("div");
      if (!l.ok) d.className = "bad";
      d.innerHTML = "<i></i><span></span>";
      d.querySelector("span").textContent = l.t;
      res.appendChild(d);
      if (!l.ok && l.fix && l.fix.length) {
        var fx = document.createElement("div");
        fx.className = "sfix";
        l.fix.forEach(function(x){ sChip(fx, x[1], function(){ testFix(x[0]); }); });
        res.appendChild(fx);
      }
    });
  };
  var tb = document.createElement("div");
  tb.className = "sbtns";
  var tbb = document.createElement("button");
  tbb.className = "ok";
  tbb.textContent = "Test connection";
  tbb.onclick = function(){ if (!S.busy) runTest(); };
  tb.appendChild(tbb);
  c.appendChild(tb);
  c.appendChild(res);
  showTest();
  sHint(c, S.test && S.test !== "busy" ? "Tap a button under a red line to fix it." : "Checks the server address, Glances and Reboot / Shut down with the values above, even before you save them. Anything that fails comes with a button that fixes it.");
  }

  if (PG === "widget") {
  c = sSec(b, "WIDGET");
  sHint(c, "Each widget shows one server: long-press the widget, Edit Widget, and type the server's name or number (1 = the first) under Parameter. Empty = the first server. Type all to see every server in one widget.");
  sNum(c, "REFRESH EVERY (MINUTES)", "refreshMinutes", "5", "iOS decides the exact moment, so this is the shortest gap, not a promise.");
  sText(c, "CORNER BUTTON LINK", "linkUrl", "https://... (empty = no button)", "url", "A small button in the widget corner, e.g. your ZimaOS or Proxmox page.");
  sToggle(c, "STATUS DOTS ON THE WIDGET", "widgetStatusDots", "Each widget refresh checks every button, which takes a couple of seconds.");
  sText(c, "WIDGET TITLE", "widgetTitle", "Same as the dashboard name");
  sSelect(c, "BUTTON ROWS", "widgetRows", [[1, "1 row (4 buttons)"], [2, "2 rows (8 buttons)"], [3, "3 rows (12 buttons)"], [4, "4 rows (16 buttons)"], [5, "5 rows (20 buttons)"], [6, "6 rows (24 buttons)"]], null, true);
  c = sSec(b, "LOCK SCREEN");
  sHint(c, "Add -board to the Lock Screen too (iOS 16 and newer): touch and hold the Lock Screen, Customize, Lock Screen, then tap the widget area and pick Scriptable. Round: one gauge. Rectangle: CPU, RAM and storage bars. Line above the clock: a short status.");
  sHint(c, "In the widget's Parameter, a round widget can show something else after a semicolon: cpu, ram, disk or up (services up), for example NAS;ram. all shows every server.");
  c = sSec(b, "SIRI AND SHORTCUTS");
  sHint(c, "In the Shortcuts app, add Scriptable's Run Script action and pick -board: it returns one line per server (online or offline, CPU, RAM, storage) without opening anything, so Siri can read it out. Give it a server's name to ask about that one, or the text check to also run the alert checks (Settings > Alerts), for example from a Shortcuts automation.");

  }

  if (PG === "buttons") {
  c = sSec(b, "BUTTONS");
  sToggle(c, "SHOW LOGOS", "useLogos", "Off shows the emoji instead.");
  sSelect(c, "DASHBOARD COLUMNS", "columns", [[2, "2 columns"], [3, "3 columns"]], null, true);
  sNum(c, "CHECK UP/DOWN EVERY (SECONDS)", "statusSeconds", "30");
  sNum(c, "COUNT AS DOWN AFTER (SECONDS)", "pingTimeout", "3", "How long a service may take to answer. The widget waits at most 3 seconds.");
  var rl = I.hasBuiltin || I.hidden.length ? sLabel(c, "DELETED BUTTONS") : null;
  if (!rl) {
    // no built-in buttons in this script, so nothing to restore
  } else if (I.hidden.length) {
    I.hidden.forEach(function(h){
      var row = sRow(rl, h.name);
      sChip(row, "Restore", function(){
        sSend({ op: "restore", id: h.id }, function(r){
          if (sMsg(r)) { I.hidden = I.hidden.filter(function(x){ return x.id !== h.id; }); sRender(); }
        });
      });
    });
    if (I.hidden.length > 1) {
      var ra = sChip(rl, "Restore all", function(){
        sSend({ op: "restore" }, function(r){ if (sMsg(r)) { I.hidden = []; sRender(); } });
      });
      ra.style.alignSelf = "flex-start";
    }
  } else {
    sRow(rl, "None", "Built-in buttons you delete show up here");
  }

  }

  if (PG === "look") {
  c = sSec(b, "THEME & LOOK");
  sRadio(c, "STYLE", "style", [["plate", "Graphite"], ["classic", "Classic"], ["glass", "Liquid Glass"]], function(){ sChanged("style"); sRender(); });
  sHint(c, f.style === "glass"
    ? "Liquid Glass: iOS 26 style glass cards with a bright rim, a third background glow, springy animation on every press, menu and sheet, and glass rings on the widget."
    : f.style === "plate" ? "Graphite (new in 4.0): machined metal with the server's rating plate at the top: its facts and its CPU, RAM and disk ratings. Theme and glow don't apply; the accent colour does."
    : "Classic: the plain -board look. Switch to Graphite or Liquid Glass for a newer look.");
  var ln = (typeof L10N !== "undefined" && L10N.names) || { en: "English" };
  sSelect(c, "LANGUAGE", "language", [["auto", "Automatic (iPhone's language)"]].concat(Object.keys(ln).map(function(k){ return [k, ln[k]]; })),
    "Automatic uses the iPhone's language when -board has it, else English. Names you typed stay as they are.");
  sToggle(c, "STARTUP ANIMATION", "splash", "A short animated -board logo when the dashboard opens (tap it to skip). Works with either style.");
  sRadio(c, "TEXT SIZE", "textSize", [["auto", "Auto"], ["100", "100%"], ["115", "115%"], ["130", "130%"]], function(){ sChanged("textSize"); sRender(); });
  sHint(c, "Auto follows the iPhone's text size (Settings > Display & Brightness > Text Size). Animations follow Reduce Motion (Accessibility > Motion).");
  var accRow = null;
  var accItems = function(){
    var ta = (UI.themes[f.theme] || UI.themes.aurora).acc;
    return Object.keys(UI.accents).map(function(k){
      var a = UI.accents[k];
      return { v: k, name: a.c ? a.name : "Same as theme", css: a.c || ta, dashed: !a.c };
    });
  };
  sSwatches(c, "THEME", "theme", Object.keys(UI.themes).map(function(k){
    var t = UI.themes[k];
    return {
      v: k,
      name: t.name,
      css: t.noGlow ? "#000" : "radial-gradient(circle at 28% 25%, rgb(" + t.g1 + ") 0%, rgba(" + t.g1 + ",0) 62%), radial-gradient(circle at 75% 82%, rgb(" + t.g2 + ") 0%, rgba(" + t.g2 + ",0) 66%), " + t.bg,
      after: function(){ if (accRow) accRow.redraw(accItems()); }
    };
  }));
  accRow = sSwatches(c, "ACCENT COLOUR", "accent", accItems());
  sHint(c, "Used for switches, Save buttons and the selected tab. Status colours (green / orange / red) stay the same.");
  sSelect(c, "BACKGROUND GLOW", "glow", [["off", "Off"], ["soft", "Soft"], ["normal", "Normal"], ["strong", "Strong"]]);
  sToggle(c, "MOVING BACKGROUND", "movingBg", "Off keeps the glow still (saves a little battery).");
  sSelect(c, "CARD STYLE", "cardStyle", [["subtle", "Subtle glass"], ["normal", "Normal glass"], ["strong", "Strong glass"]]);
  sSelect(c, "CORNERS", "corners", [["round", "Rounded"], ["sharp", "Sharper"]]);
  sSelect(c, "FONT", "font", [["system", "System (SF Pro)"], ["rounded", "Rounded (SF Pro Rounded)"], ["serif", "Serif (New York)"]]);
  sSelect(c, "BUTTON SIZE", "buttonSize", [["normal", "Normal"], ["compact", "Compact"]]);
  sHint(c, "Changes show on the dashboard behind this sheet as you pick them. Cancel puts the old look back. The widget background follows the theme and glow.");

  }

  if (PG === "backup") {
  c = sSec(b, "BACKUP");
  var bx = document.createElement("div");
  bx.className = "sbtns";
  c.appendChild(bx);
  var b1 = document.createElement("button");
  b1.textContent = "Clear logo cache";
  b1.onclick = function(){ if (!S.busy) sSend({ op: "clearlogos" }, sMsg); };
  bx.appendChild(b1);
  [["Export to clipboard", function(){ sSend({ op: "export" }, sMsg); }],
   ["Save to Files", function(){ sSend({ op: "exportFile" }, sMsg); }],
   ["Import from clipboard", function(){ importFrom("clip"); }],
   ["Import from Files", function(){ importFrom("file"); }]].forEach(function(x){
    var b = document.createElement("button");
    b.textContent = x[0];
    b.onclick = function(){ if (!S.busy) x[1](); };
    bx.appendChild(b);
  });
  var b4 = document.createElement("button");
  b4.className = "rtxt";
  sArmed(b4, "Reset layout", "Tap again to reset the layout", function(){
    sSend({ op: "reset" }, sMsg);
  });
  bx.appendChild(b4);
  sHint(c, "Export copies all settings, buttons, stacks and layout to the clipboard, or saves them as a file in Files (passwords stay on the phone). Import shows what it brings and asks before it replaces anything. Reset layout clears the button order and stacks but keeps your own buttons.");

  }

  if (PG === "about") sAbout(b);
  if (PG === "alerts") sAlerts(b);

  // ---------- DELETE SERVER (the very bottom of This server, asks to confirm) ----------
  if (PG === "server") {
  var dname = document.getElementById("title").textContent;
  c = sSec(b, "DELETE SERVER");
  var dbx = document.createElement("div");
  dbx.className = "sbtns";
  c.appendChild(dbx);
  var dbt = document.createElement("button");
  dbt.className = "del";
  dbt.textContent = "Delete " + dname;
  var only = (st.servers || []).length < 2;
  dbt.disabled = only;
  dbt.onclick = function(){ if (!S.busy && !only) openDelServer(dname); };
  dbx.appendChild(dbt);
  sHint(c, only
    ? "This is your only server, so it can't be deleted. Add another server first (swipe the server name left)."
    : "Deletes this server's settings, logins, buttons, stacks and layout from the phone. Your other servers stay. Asks to confirm.");
  }
  if (!S.animated) { S.animated = true; restagger(b.children); }
  // opened from a setup button in a button's menu: scroll to the part that fixes it
  if (S.focus) {
    var fe = sEl("sf-" + S.focus);
    S.focus = null;
    if (fe) setTimeout(function(){ fe.scrollIntoView({ behavior: "smooth", block: "center" }); var ip = fe.querySelector("input"); if (ip && !ip.value) ip.focus(); }, 120);
  }
}

// Monitoring: the drives to add up, picked from Glances' list (or typed while there's none)
function sDrives(box){
  var I = S.info, f = S.f;
  box.innerHTML = "";
  var dl = sLabel(box, "DRIVES IN THE STORAGE CARD");
  if (I.mounts && I.mounts.length) {
    var shown = I.mounts.slice();
    f.diskMounts.forEach(function(m){
      if (!shown.some(function(x){ return x.mnt === m; })) shown.push({ mnt: m, missing: true });
    });
    shown.forEach(function(m){
      var sub = m.missing ? "Not found in Glances right now" : sSize(m.size) + (m.dev ? " \\u00B7 " + m.dev : "") + (m.size ? " \\u00B7 " + Math.round(m.used / m.size * 100) + "% used" : "");
      var row = sRow(dl, m.mnt, sub);
      row.appendChild(sSwitch(f.diskMounts.indexOf(m.mnt) >= 0, function(on){
        f.diskMounts = f.diskMounts.filter(function(x){ return x !== m.mnt; });
        if (on) f.diskMounts.push(m.mnt);
      }));
    });
    sHint(box, "None picked = pick automatically. Paths are as the Glances container sees them.");
    return;
  }
  var dx = sInputEl(f.diskMounts.join(", "), "/, /mnt/data", null);
  dx.i.oninput = function(){ f.diskMounts = dx.i.value.split(",").map(function(x){ return x.trim(); }).filter(Boolean); };
  dl.appendChild(dx.w);
  sHint(box, S.lists === "wait"
    ? "Asking Glances for its drives... Meanwhile you can type the paths, separated by commas. Empty = pick automatically."
    : I.lists
      ? "Couldn't reach Glances to list the drives, so type the paths, separated by commas. Empty = pick automatically."
      : "Type the paths, separated by commas. Empty = pick automatically. After saving with Monitoring on, Settings lists the drives Glances has.");
}
// Monitoring: the network interface, from Glances' list
function sIface(box){
  var I = S.info, f = S.f;
  box.innerHTML = "";
  var ifo = [["", "Automatic (the busiest)"]];
  (I.ifaces || []).forEach(function(n){ ifo.push([n, n]); });
  if (f.networkInterface && !ifo.some(function(o){ return o[0] === f.networkInterface; })) ifo.push([f.networkInterface, f.networkInterface]);
  sSelect(box, "NETWORK INTERFACE", "networkInterface", ifo, I.ifaces ? null : S.lists === "wait" ? "Asking Glances for its interfaces..." : I.lists ? "Couldn't reach Glances to list the interfaces." : null);
}
// the lists arrived: redraw only those two parts (not while you're typing in one)
function sListsDraw(){
  var a = document.activeElement, d = sEl("sf-drives"), i = sEl("sf-iface");
  if (d && !d.contains(a)) sDrives(d);
  if (i && !i.contains(a)) sIface(i);
}

// the first screen of Settings: the pages
var SPAGES = [
  ["server", "This server", "Address, type, login, Monitoring, Test connection", true],
  ["widget", "Widget", "Refresh, corner button, rows, Lock Screen"],
  ["alerts", "Alerts", "Notifications when a server goes offline"],
  ["buttons", "Buttons", "Logos, columns, up / down checks"],
  ["look", "Appearance", "Style, theme, accent, font"],
  ["backup", "Backup", "Export, import, logo cache, reset layout"],
  ["about", "About", "Version and how -board keeps your data"]
];
function sPages(b){
  var sec = null;
  SPAGES.forEach(function(pg, i){
    if (i === 0 || i === 1) {
      var dv = document.createElement("div");
      dv.className = "sdiv";
      dv.textContent = i === 0 ? "THIS SERVER" : "SHARED BY ALL SERVERS";
      b.appendChild(dv);
      sec = document.createElement("div");
      sec.className = "scard";
      b.appendChild(sec);
    }
    var row = document.createElement("div");
    row.className = "spage";
    row.innerHTML = "<div><b></b><span></span></div><i>\\u203A</i>";
    row.querySelector("b").textContent = pg[1];
    row.querySelector("span").textContent = pg[2];
    row.onclick = function(){ if (Date.now() < ign || S.busy) return; S.page = pg[0]; S.animated = false; sEl("serr").textContent = ""; sRender(); sTopReset(); };
    sec.appendChild(row);
  });
}
function sTopReset(){ var sb = sEl("sbody"); if (sb) sb.scrollTop = 0; }
function sAbout(b){
  var c = sSec(b, "SETUP GUIDE");
  var gr = sRow(c, "Set up again", "Server type, address, login, Monitoring, buttons and look, step by step");
  sChip(gr, "Open", function(){ closeSettings(true); setTimeout(function(){ wzOpen({ again: true }); }, 300); });
  c = sSec(b, "-BOARD");
  var r1 = sRow(c, "Version", "-board for Scriptable");
  var v = document.createElement("b");
  v.textContent = S.info.version || "";
  r1.appendChild(v);
  sRow(c, "Servers", (st.servers || []).map(function(x){ return x.title; }).join(", "));
  sHint(c, "A live dashboard and home screen widget for your home server: LIVE / OFFLINE, Glances monitoring, service buttons, app and container controls, and Reboot / Shut down for ZimaOS, Proxmox, TrueNAS, Unraid, Synology, OpenMediaVault and Linux.");
  c = sSec(b, "YOUR DATA");
  sHint(c, "Settings, buttons and layout are stored only on this phone (in Scriptable's folder). Logins are kept in the iOS Keychain and never leave the phone, not even in an export.");
  sHint(c, "Every save writes a complete new copy first and keeps the previous one as a backup, so a phone that switches off mid-save can't wipe your servers and buttons.");
  if (S.info.loadNote) {
    var n = document.createElement("div");
    n.className = "sres";
    n.innerHTML = '<div class="bad"><i></i><span></span></div>';
    n.querySelector("span").textContent = S.info.loadNote;
    c.appendChild(n);
  }
  // Diagnostics: what to send along when something doesn't work (no addresses, passwords or keys)
  var D = S.info.diag || {};
  c = sSec(b, "DIAGNOSTICS");
  sRow(c, "iPhone", (D.model || "") + " \\u00B7 iOS " + (D.ios || "?"));
  sRow(c, "History", D.samples ? D.samples + " checks kept (the last 7 days)" : "No checks kept yet");
  var pl = sLabel(c, "RECENT PROBLEMS");
  if (D.logs && D.logs.length) D.logs.forEach(function(l){ sRow(pl, l.m || "(no text)", l.when + " \\u00B7 " + l.w); });
  else sRow(pl, "None", "Errors in the dashboard, widgets and checks show up here");
  var db = document.createElement("div");
  db.className = "sbtns";
  c.appendChild(db);
  var cb = document.createElement("button");
  cb.textContent = "Copy diagnostics";
  cb.onclick = function(){ if (!S.busy) sSend({ op: "diagCopy" }, sMsg); };
  db.appendChild(cb);
  if (D.logs && D.logs.length) {
    var xb = document.createElement("button");
    xb.textContent = "Clear the problems list";
    xb.onclick = function(){ if (!S.busy) sSend({ op: "logClear" }, function(r){ if (sMsg(r)) { D.logs = []; sRender(); } }); };
    db.appendChild(xb);
  }
  sHint(c, "Copy diagnostics puts the version, the iPhone model, your server types and the recent problems on the clipboard, without addresses, passwords or keys.");
  c = sSec(b, "THANKS");
  sHint(c, "Monitoring figures come from Glances (nicolargo/glances). Logos come from the dashboard-icons collection.");
}
// Settings > Alerts: which servers to watch, when to notify, a test notification
function sAlerts(b){
  var f = S.f, I = S.info, c = sSec(b, "ALERTS");
  var mt = document.createElement("div");
  mt.className = "tg";
  mt.innerHTML = "<label>NOTIFY ME</label>";
  mt.appendChild(sSwitch(!!f.alerts, function(v){
    f.alerts = v;
    // first time on: every server that's set up is watched
    if (v && !f.alertWatch.length) f.alertWatch = (I.servers || []).filter(function(x){ return x.host; }).map(function(x){ return x.id; });
    sRender();
  }));
  c.appendChild(mt);
  sHint(c, "A notification when a server you watch goes offline or comes back, its storage fills up, its CPU runs hot or one of its services stops answering. Each change is told once.");
  if (f.alerts) {
    var wl = sLabel(c, "SERVERS TO WATCH");
    wl.id = "sf-alertWatch";
    (I.servers || []).forEach(function(sv){
      var row = sRow(wl, sv.title, sv.host || "Not set up yet");
      row.appendChild(sSwitch(f.alertWatch.indexOf(sv.id) >= 0, function(on){
        f.alertWatch = f.alertWatch.filter(function(x){ return x !== sv.id; });
        if (on) f.alertWatch.push(sv.id);
      }));
    });
    sHint(c, "Watch a server only if this iPhone can always reach it, for example over a VPN such as Tailscale. Otherwise leaving home looks like an outage.");
    c = sSec(b, "WHEN");
    sToggle(c, "IT GOES OFFLINE OR COMES BACK", "alertDown", "After two failed checks at least 2 minutes apart, so one dropped request isn't an alert.");
    sToggle(c, "STORAGE GETS FULL", "alertDisk");
    sNum(c, "STORAGE ALERT FROM (%)", "alertDiskPct", "90", "Uses the drives in each server's storage card (This server > Monitoring).");
    sToggle(c, "CPU TEMPERATURE IN THE RED", "alertTemp", "From the red level of the server's temperature colours. Needs Monitoring.");
    sToggle(c, "A SERVICE STOPS ANSWERING", "alertSvc", "Checks every button of the server, which adds a few seconds to each check.");
  }
  c = sSec(b, "WHEN IT CHECKS");
  sHint(c, "Whenever a -board widget refreshes (iOS decides when, usually every 15 to 60 minutes; Lock Screen widgets count too), and whenever a Shortcuts automation runs -board with the text check. While the dashboard is open it keeps track without notifying you.");
  var lr = sRow(c, "Last check", I.alertLast ? I.alertLast.when + " (" + ({ widget: "a widget", shortcut: "Shortcuts", dashboard: "the dashboard" }[I.alertLast.by] || I.alertLast.by) + ")" : "None yet");
  lr.id = "sf-alertLast";
  var bx = document.createElement("div");
  bx.className = "sbtns";
  c.appendChild(bx);
  var tb = document.createElement("button");
  tb.textContent = "Send a test notification";
  tb.onclick = function(){ if (!S.busy) sSend({ op: "alertTest" }, sMsg); };
  bx.appendChild(tb);
  sHint(c, "The first time, iOS asks whether Scriptable may send notifications.");
}
// Import: read it, say what it brings, replace only after a yes
function importFrom(src){
  sSend({ op: "importPeek", src: src }, function(r){
    if (!sMsg(r)) return;
    askConfirm(r.title, r.note, "Import", function(){
      sSend({ op: "import" }, function(x){ if (sMsg(x)) closeSettings(true); });
    });
  });
}
// Test connection with the values in the form
function runTest(){
  S.test = "busy";
  sRender();
  sSend({ op: "test", s: S.f, gpass: S.gpass }, function(r){
    S.test = r.ok ? r.lines : [{ ok: false, t: r.error || "Test failed" }];
    sRender();
    var tc = document.querySelector(".sres");
    if (tc) tc.scrollIntoView({ behavior: "smooth", block: "center" });
  });
}
// the buttons under a failed test line
function testFix(code){
  var f = S.f;
  if (code === "failoverOff") { f.failover = false; runTest(); return; }
  if (code === "monitoringOff") { f.monitoring = false; runTest(); return; }
  if (code === "api3" || code === "api4") { f.apiVersion = code === "api3" ? 3 : 4; runTest(); return; }
  if (code === "login") { S.loginOpen = f.platform; S.lu = ""; S.lp = ""; S.lerr = ""; S.focus = "login"; sRender(); return; }
  if (code === "helper") { var hb = sEl("sf-helper"); if (hb) hb.click(); return; }
  S.focus = { address: "address", type: "type", glances: "glances" }[code] || null;
  sRender();
}

// A value that can't be saved: says which one and where, opens that page and goes to the field
var PAGE_NAME = { server: "This server", widget: "Widget", alerts: "Alerts", buttons: "Buttons", look: "Appearance", backup: "Backup" };
function sFail(msg, page, field){
  sEl("serr").textContent = msg;
  if (page && S.page !== page) { S.page = page; S.animated = true; sRender(); sTopReset(); }
  var fe = field ? sEl("sf-" + field) : null;
  if (!fe) return;
  setTimeout(function(){
    fe.scrollIntoView({ behavior: "smooth", block: "center" });
    var ip = fe.querySelector("input") || (fe.nextElementSibling && fe.nextElementSibling.querySelector && fe.nextElementSibling.querySelector("input"));
    if (ip) ip.focus();
  }, 80);
}
function saveSettings(){
  if (Date.now() < ign || S.busy || !S.f) return;
  var f = S.f, whole = function(v){ return /^\\d+$/.test(String(v).trim()); };
  var host = String(f.serverHost || "").trim();
  if (!host) return sFail("Enter your server's IP or name (This server).", "server", "address");
  if (/\\s/.test(host)) return sFail("The server address can't contain spaces (This server).", "server", "address");
  if (f.failover && !String(f.failoverHost || "").trim()) return sFail("Enter the failover server address, or switch Failover off (This server).", "server", "failover");
  if (f.failover && String(f.failoverHost).trim().toLowerCase() === host.toLowerCase()) return sFail("The failover server address has to be different from the main server address (This server).", "server", "failover");
  if (f.monitoring && f.baseUrl && !/^https?:[/][/][^/:]+/i.test(f.baseUrl)) return sFail("The Glances address must start with http:// or https:// (This server > Monitoring).", "server", "glances");
  // [field, label, lowest, highest, page, only with Monitoring on]
  var nums = [["maxDisks", "Max drives when picked automatically", 1, 12, "server", 1], ["liveSeconds", "Dashboard updates every", 1, 30, "server", 1],
    ["refreshMinutes", "Refresh every (minutes)", 1, 120, "widget"], ["statusSeconds", "Check up/down every (seconds)", 10, 600, "buttons"],
    ["pingTimeout", "Count as down after (seconds)", 1, 15, "buttons"]];
  for (var i = 0; i < nums.length; i++) {
    var q = nums[i], v = f[q[0]];
    if (q[5] && !f.monitoring) continue;
    if (!whole(v) || Number(v) < q[2] || Number(v) > q[3]) return sFail(q[1] + ": a whole number from " + q[2] + " to " + q[3] + " (" + PAGE_NAME[q[4]] + ").", q[4], q[0]);
  }
  if (f.monitoring) {
    var tk = [["cpu", "CPU"], ["nvme", "NVMe"], ["hdd", "HDD"]];
    for (i = 0; i < tk.length; i++) {
      var t = f.tempLimits[tk[i][0]];
      if (!whole(t.warm) || Number(t.warm) < 20 || Number(t.warm) > 120) return sFail(tk[i][1] + " orange from: a whole number from 20 to 120 (This server > Monitoring).", "server", "temps");
      if (!whole(t.hot) || Number(t.hot) < 21 || Number(t.hot) > 130) return sFail(tk[i][1] + " red from: a whole number from 21 to 130 (This server > Monitoring).", "server", "temps");
      if (Number(t.hot) <= Number(t.warm)) return sFail(tk[i][1] + ": red has to start above orange (This server > Monitoring).", "server", "temps");
    }
  }
  if (f.alerts && f.alertDisk && (!whole(f.alertDiskPct) || Number(f.alertDiskPct) < 50 || Number(f.alertDiskPct) > 99)) return sFail("Storage alert from (%): a whole number from 50 to 99 (Alerts).", "alerts", "alertDiskPct");
  if (f.linkUrl && !/^https?:[/][/][^\\s]+$/i.test(String(f.linkUrl).trim())) return sFail("The corner button link must start with http:// or https:// (Widget).", "widget", "linkUrl");
  sSend({ op: "save", s: f, title: S.title, gpass: S.gpass, clearGpass: S.clearGpass }, function(r){
    if (sMsg(r)) { S.saved = true; closeSettings(true); }
  });
}
// ================= Liquid Glass motion (only while the glass look is on) =================
function isGlass(){ return document.body.classList.contains("glass"); }
function restagger(list){
  if (!isGlass()) return;
  for (var i = 0; i < list.length; i++) {
    var e = list[i];
    e.classList.remove("enter");
    void e.offsetWidth;
    e.style.setProperty("--i", Math.min(i, 18));
    e.classList.add("enter");
  }
}
// entrance classes are removed when done (a finished transform would trap menus under other cards)
document.addEventListener("animationend", function(e){
  if (e.animationName === "rise" && e.target.classList) { e.target.classList.remove("enter", "intro"); }
}, true);
// FLIP: elements glide from where they were to where they end up
function flipEls(els, fn, opts){
  if (!isGlass() || RM) { fn(); return; }
  els = els.filter(Boolean);
  var first = els.map(function(e){ return e.getBoundingClientRect(); });
  fn();
  els.forEach(function(e){ if (e._fa) { e._fa.cancel(); e._fa = null; } });
  var last = els.map(function(e){ return e.getBoundingClientRect(); });
  els.forEach(function(e, i){
    if (!e.isConnected || !e.animate) return;
    var a = first[i], l = last[i], dx = a.left - l.left, dy = a.top - l.top;
    var k0 = { transform: "translate(" + dx + "px," + dy + "px)" }, k1 = { transform: "translate(0,0)" };
    if (opts && opts.clip && (l.width > a.width + 1 || l.height > a.height + 1)) {
      var rad = getComputedStyle(e).borderTopLeftRadius || "0px";
      k0.clipPath = "inset(0px " + Math.max(0, l.width - a.width) + "px " + Math.max(0, l.height - a.height) + "px 0px round " + rad + ")";
      k1.clipPath = "inset(0px 0px 0px 0px round " + rad + ")";
    }
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && !k0.clipPath) return;
    e._fa = e.animate([k0, k1], { duration: 620, easing: "cubic-bezier(.2,.9,.25,1.05)" });
    e._fa.onfinish = function(){ e._fa = null; };
  });
}
// drag reorder: neighbours slide out of the way; hit tests use their final spots
function sTop(){ return (document.scrollingElement || document.body).scrollTop; }
function moveFlip(fn){
  if (!isGlass() || RM) { fn(); return; }
  var els = [].slice.call(document.querySelectorAll("#svc>*,#hid>*,.gbody>*"));
  var anchor = els.map(function(e){ var p = e.parentNode; return p && p.classList.contains("gbody") ? p.closest(".grp") : null; });
  var first = els.map(function(e){ return e.getBoundingClientRect(); });
  var firstA = anchor.map(function(a){ return a ? a.getBoundingClientRect() : null; });
  fn();
  els.forEach(function(e){ if (e._fa) { e._fa.cancel(); e._fa = null; } });
  var now = performance.now(), s0 = sTop();
  var last = els.map(function(e){ return e.getBoundingClientRect(); });
  els.forEach(function(e, i){
    var l = last[i], f = first[i];
    e._fr = { l: l.left, t: l.top, w: l.width, h: l.height, s: s0, end: now + 340 };
    var dx = f.left - l.left, dy = f.top - l.top;
    var na = e.parentNode && e.parentNode.classList.contains("gbody") ? e.parentNode.closest(".grp") : null;
    if (na && na === anchor[i] && firstA[i]) {
      var la = na.getBoundingClientRect();
      dx -= firstA[i].left - la.left;
      dy -= firstA[i].top - la.top;
    }
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    if (!e.animate) return;
    e._fa = e.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "translate(0,0)" }], { duration: 340, easing: "cubic-bezier(.2,.9,.3,1)" });
  });
}
function rectOf(e){
  var r = e._fr;
  if (r && performance.now() < r.end) {
    var t = r.t - (sTop() - r.s);
    return { left: r.l, right: r.l + r.w, top: t, bottom: t + r.h };
  }
  return e.getBoundingClientRect();
}
// press: squish + a glint where the finger lands in the glass look; Classic shrinks and dims a little
var PRESS = ".svc,.monbtn,.addbtn,.gear,.lay,.btns button,.sbtns button,.shd button,.chip,.pmenu button,.swt,.card,.live,.seg button";
var prEl = null, prX = 0, prY = 0;
function clearPress(){ if (prEl) { prEl.classList.remove("prs"); prEl = null; } }
document.addEventListener("touchstart", function(e){
  clearPress();
  var el = e.target.closest && e.target.closest(PRESS);
  if (!el || el.classList.contains("ghost")) return;
  var t = e.touches[0], r = el.getBoundingClientRect();
  prX = t.clientX; prY = t.clientY;
  el.style.setProperty("--mx", (t.clientX - r.left) + "px");
  el.style.setProperty("--my", (t.clientY - r.top) + "px");
  el.classList.add("prs");
  prEl = el;
}, { passive: true });
document.addEventListener("touchmove", function(e){
  if (!prEl) return;
  var t = e.touches[0];
  if (Math.abs(t.clientX - prX) > 10 || Math.abs(t.clientY - prY) > 10) clearPress();
}, { passive: true });
document.addEventListener("touchend", function(){ setTimeout(clearPress, 70); }, { passive: true });
document.addEventListener("touchcancel", clearPress, { passive: true });
// startup screen (Settings > Appearance > Startup animation)
var booted = false, splashDone = false;
// it starts on the first frame actually drawn: the page is loaded before it's on screen, and an animation started
// then would be seen half-way through (or frozen)
function boot(){
  if (booted) return;
  booted = true;
  var started = false;
  var go = function(){
    if (started) return;
    started = true;
    document.body.classList.add("boot");
    setTimeout(endSplash, 1350);
  };
  requestAnimationFrame(function(){ requestAnimationFrame(go); });
  setTimeout(go, 2500); // in case no frame is drawn
}
function endSplash(now){
  if (splashDone) return;
  splashDone = true;
  var sp = document.getElementById("splash");
  document.body.classList.add("ready");
  if (!sp) return;
  if (now) { sp.parentNode.removeChild(sp); return; }
  sp.classList.add("out");
  setTimeout(function(){ if (sp.parentNode) sp.parentNode.removeChild(sp); }, 950);
}
// now = true: no startup screen at all (turned off), removed without fading
function skipSplash(now){ booted = true; document.body.classList.add("boot"); endSplash(now === true); }
setTimeout(function(){ if (!booted) skipSplash(); }, 3000); // in case the data never arrives
</script></body></html>`;

// Changing the server on screen: everything fetched for the last one is dropped, then the page redraws
let GEN = 0;
// ---------- Widget snapshot: the dashboard's latest figures, handed to the widget when you leave it ----------
// The widget uses them when they're under 3 minutes old and were taken with the same settings (no extra requests).
const SNAP_MS = 3 * 60 * 1000;
let lastUp = null;
function snapPath() {
  const fm = FileManager.local();
  return fm.joinPath(fm.documentsDirectory(), "board-snapshot.json");
}
function snapKey() {
  return JSON.stringify([serverHostOf(SAVED), SAVED.platform, SAVED.monitoring, SAVED.baseUrl, SAVED.apiVersion, SAVED.diskMounts, SAVED.maxDisks, SAVED.networkInterface, onFailover()]);
}
function writeSnapshot(stats, reach) {
  try {
    const fm = FileManager.local();
    const p = snapPath();
    let all = {};
    try { if (fm.fileExists(p)) all = JSON.parse(fm.readString(p)) || {}; } catch (e) {}
    all[CUR] = { at: Date.now(), key: snapKey(), stats: stats || null, reach: !!reach, up: lastUp };
    fm.writeString(p, JSON.stringify(all));
  } catch (e) {}
}
function readSnapshot() {
  try {
    const fm = FileManager.local();
    const p = snapPath();
    if (!fm.fileExists(p)) return null;
    const sn = (JSON.parse(fm.readString(p)) || {})[CUR];
    return sn && Date.now() - sn.at < SNAP_MS && sn.key === snapKey() ? sn : null;
  } catch (e) {
    return null;
  }
}

// ---------- Reboot / Shut down sent: the dashboard follows the server until it's back (or off) ----------
const WATCH_SECONDS = 3;
let WATCH = null; // { a, server, since, sawDown }
let REFRESH = false; // pull to refresh: check everything now
function fmtDur(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  return t < 60 ? `${t} s` : t < 3600 ? `${Math.floor(t / 60)} m ${t % 60} s` : `${Math.floor(t / 3600)} h ${Math.floor((t % 3600) / 60)} m`;
}
// returns a message for the toast when the watch ends
function watchTick(up) {
  const w = WATCH;
  if (!w) return null;
  if (w.server !== CUR) { WATCH = null; return ""; }
  const took = Date.now() - w.since;
  if (!up) {
    if (w.a === "off") { WATCH = null; return `${getTitle()} is off (after ${fmtDur(took)})`; }
    w.sawDown = true;
    if (took > 20 * 60 * 1000) { WATCH = null; return `Still offline after ${fmtDur(took)}. Check the server.`; }
    return null;
  }
  if (w.sawDown) {
    WATCH = null;
    statusDirty = true;
    return `Back online after ${fmtDur(took)}`;
  }
  if (took > 4 * 60 * 1000) {
    // it never went away: the command probably didn't do anything
    WATCH = null;
    return `The server kept answering for ${fmtDur(took)}. It may not have ${w.a === "off" ? "shut down" : "rebooted"}.`;
  }
  return null;
}

async function showServer(wv, dir) {
  GEN++;
  WATCH = null;
  lastUp = null;
  fsCache = null;
  lastStats = null;
  expanded = null;
  statusDirty = true;
  lastStatus = 0;
  await wv.evaluateJavaScript(`switchServer(${JSON.stringify(getTitle())}, ${JSON.stringify(getPayload())}, ${Number(dir) || 0})`, false);
  refreshLogos(wv);
}

async function showLiveDashboard(openStackId, openCard, openPage) {
  const sleep = (ms) => new Promise((resolve) => Timer.schedule(ms, false, resolve));
  const wv = new WebView();
  let lastReach = 0;

  // true until the dashboard page has loaded; after that nothing else may load in this web view
  let pageLoading = true;
  // a request that didn't work: said on the dashboard instead of nothing happening
  const failToast = (what) => wv.evaluateJavaScript(`toast(${JSON.stringify(what + " didn't work. Try again.")}, 4000)`, false).catch(() => {});
  // the settings file can't be saved this run (see LOAD_NOTE): said once, the first time something is changed
  let roWarned = false;
  const roWarn = () => {
    if (!DATA_READONLY || roWarned) return;
    roWarned = true;
    wv.evaluateJavaScript(`toast("Changes work for now but aren't kept: the settings file can't be saved (Settings > About).", 6000)`, false).catch(() => {});
  };

  // Service buttons use an open:// link; open it in an in-app browser
  // instead of navigating away from the dashboard.
  // One request from the page (add://, set://, rpc:// ...); they arrive through the queue (q:// below)
  const handleUrl = (url) => {
    const req = { url };
    if (/^(add|del|ord|grp|wrd|ttl|srv|tip):\/\//.test(req.url)) roWarn();
    if (req.url.startsWith("log://")) {
      logError("dashboard page", decodeURIComponent(req.url.slice(req.url.indexOf("?m=") + 3)));
      return false;
    }
    if (req.url.startsWith("tip://")) {
      try {
        const data = loadData();
        data.settings = { ...data.settings, tipsSeen: true };
        saveData(data);
        applySettings();
      } catch (e) {}
      return false;
    }
    if (req.url.startsWith("add://")) {
      (async () => {
        try {
          const d = JSON.parse(decodeURIComponent(req.url.slice(req.url.indexOf("?d=") + 3)));
          const data = loadData();
          const item = makeCustom(d);
          let id = d.id;
          if (d.id && String(d.id).startsWith("b:")) {
            data.edits[d.id] = { name: item.name, port: item.port, url: item.url, logo: item.logo, auto: item.auto, url2: item.url2 };
          } else if (d.id) {
            const i = data.custom.findIndex((c) => c.id === d.id);
            if (i >= 0) data.custom[i] = { ...data.custom[i], name: item.name, port: item.port, url: item.url, logo: item.logo, auto: item.auto, url2: item.url2 };
          } else {
            item.id = "c:" + Date.now();
            id = item.id;
            data.custom.push(item);
          }
          data.widgetHidden = data.widgetHidden.filter((x) => x !== id);
          if (d.onWidget === false) data.widgetHidden.push(id);
          saveData(data);
          statusDirty = true;
          clearLogoFail(item.logo); // a re-saved logo gets a fresh download try
          await pushServices(wv);
          refreshLogos(wv);
        } catch (e) {
          failToast("Saving the button");
        }
      })();
      return false;
    }
    if (req.url.startsWith("del://")) {
      (async () => {
        try {
          deleteButton(decodeURIComponent(req.url.slice(req.url.indexOf("?id=") + 4)));
          await pushServices(wv);
        } catch (e) {
          failToast("Deleting the button");
        }
      })();
      return false;
    }
    if (req.url.startsWith("exp://")) {
      expanded = decodeURIComponent(req.url.slice(req.url.indexOf("?k=") + 3)) || null;
      if (expanded) {
        (async () => {
          try {
            await pushDetail(wv);
          } catch (e) {}
        })();
      }
      return false;
    }
    if (req.url.startsWith("ord://")) {
      try {
        const o = JSON.parse(decodeURIComponent(req.url.slice(req.url.indexOf("?o=") + 3)));
        const str = (x) => typeof x === "string";
        const data = loadData();
        if (Array.isArray(o)) {
          data.order = o.filter(str);
        } else if (o && Array.isArray(o.o)) {
          // o: top-level order, g: each stack's buttons (buttons can be dragged in and out of open stacks)
          data.order = o.o.filter(str);
          if (o.g && typeof o.g === "object") {
            for (const g of data.groups) if (Array.isArray(o.g[g.id])) g.members = o.g[g.id].filter(str);
          }
        }
        saveData(data);
        pushServices(wv).catch(() => {});
      } catch (e) {
        failToast("Moving the button");
        pushServices(wv).catch(() => {});
      }
      return false;
    }
    if (req.url.startsWith("grp://")) {
      (async () => {
        try {
          stackAction(JSON.parse(decodeURIComponent(req.url.slice(req.url.indexOf("?d=") + 3))));
          statusDirty = true;
          await pushServices(wv);
          refreshLogos(wv);
        } catch (e) {
          failToast("Changing the stack");
        }
      })();
      return false;
    }
    if (req.url.startsWith("wrd://")) {
      try {
        const o = JSON.parse(decodeURIComponent(req.url.slice(req.url.indexOf("?o=") + 3)));
        if (o && Array.isArray(o.s) && Array.isArray(o.h)) {
          const data = loadData();
          data.widgetOrder = o.s.filter((x) => typeof x === "string");
          data.widgetHidden = o.h.filter((x) => typeof x === "string");
          saveData(data);
          pushServices(wv).catch(() => {});
        }
      } catch (e) {
        failToast("Changing the widget layout");
        pushServices(wv).catch(() => {});
      }
      return false;
    }
    if (req.url.startsWith("ttl://")) {
      try {
        const t = decodeURIComponent(req.url.slice(req.url.indexOf("?t=") + 3)).trim().slice(0, 20);
        if (t) {
          const data = loadData();
          data.title = t;
          saveData(data);
        }
      } catch (e) {
        failToast("Renaming");
      }
      return false;
    }
    if (req.url.startsWith("set://")) {
      (async () => {
        const langWas = langCode();
        let d = {};
        try {
          d = JSON.parse(decodeURIComponent(req.url.slice(req.url.indexOf("?d=") + 3)));
        } catch (e) {}
        let r;
        try {
          r = await settingsOp(d);
        } catch (e) {
          r = { ok: false, error: "Something went wrong: " + ((e && e.message) || e) };
        }
        try {
          await wv.evaluateJavaScript(`setReply(${JSON.stringify(d.rq)}, ${JSON.stringify(r)})`, false);
          // anything that changes buttons, logos or layout is redrawn right away
          if (r.ok && langCode() !== langWas) await wv.evaluateJavaScript(`l10nSet(${JSON.stringify(l10nPayload())})`, false);
          if (r.ok && d.op === "import") {
            await showServer(wv, 0);
          } else if (r.ok && ["save", "restore", "clearlogos", "reset"].includes(d.op)) {
            await pushServices(wv);
            refreshLogos(wv);
          }
        } catch (e) {}
      })();
      return false;
    }
    if (req.url.startsWith("pwr://")) {
      (async () => {
        let d = {};
        try {
          d = JSON.parse(decodeURIComponent(req.url.slice(req.url.indexOf("?d=") + 3)));
        } catch (e) {}
        let r;
        try {
          r = await handlePower(d);
        } catch (e) {
          r = { ok: false, msg: "Something went wrong: " + ((e && e.message) || e), a: d.a, hasLogin: hasLogin() };
        }
        if (r && r.ok) {
          // REBOOTING... / SHUTTING DOWN... until the server is back (or off)
          WATCH = { a: d.a === "off" ? "off" : "restart", server: CUR, since: Date.now(), sawDown: false };
          lastReach = 0;
        }
        try {
          await wv.evaluateJavaScript(`powerResult(${JSON.stringify(r)})`, false);
          if (WATCH) await wv.evaluateJavaScript(`watchState(${JSON.stringify(WATCH.a)})`, false);
        } catch (e) {}
      })();
      return false;
    }
    // switch / add / remove a server (swipe the server name, the dots, or Settings)
    if (req.url.startsWith("srv://")) {
      (async () => {
        let d = {};
        try {
          d = JSON.parse(decodeURIComponent(req.url.slice(req.url.indexOf("?d=") + 3)));
        } catch (e) {}
        try {
          const before = listServers().map((x) => x.id);
          let ok = false;
          if (d.act === "switch") ok = setCurrentServer(d.id);
          else if (d.act === "add") {
            // the new server's address and type; the login (if given) is checked before the server is added
            const own = cleanSettings({
              ...SAVED, serverHost: d.host, serverScheme: d.scheme, serverPort: d.port, platform: d.platform || "none",
              failover: !!d.failoverHost, failoverHost: d.failoverHost || "",
              proxmoxNode: "", baseUrl: "", username: "", diskMounts: [], networkInterface: "",
              ...Object.fromEntries(PLATFORM_KEYS.map((k) => [PLATFORMS[k].url, ""])),
            });
            const withLogin = !!(DRIVERS[own.platform] && d.u && d.p);
            if (withLogin) {
              let r = await DRIVERS[own.platform](null, d.u, d.p, platformBase(own.platform, own), own);
              // the main address can't be reached: check the login over the failover address
              if (!r.ok && r.net && failoverReady(own)) {
                const fo = viaFailover(own);
                const r2 = await DRIVERS[own.platform](null, d.u, d.p, platformBase(own.platform, fo), fo);
                if (r2.ok || !r2.net) r = r2;
              }
              if (!r.ok) {
                const error = (r.msg || "The login didn't work.") + (r.net ? " Check the address, or add the server without the login and enter it later." : "");
                await wv.evaluateJavaScript(`addServerResult(${JSON.stringify({ ok: false, error })})`, false);
                return;
              }
            }
            const id = addServer(d.name, { serverHost: own.serverHost, serverScheme: own.serverScheme, serverPort: own.serverPort, platform: own.platform,
              failover: own.failover, failoverHost: own.failoverHost });
            if (withLogin) {
              Keychain.set(loginKeys(own.platform, id).user, d.u);
              Keychain.set(loginKeys(own.platform, id).pass, d.p);
            }
            await wv.evaluateJavaScript(`addServerResult({ ok: true })`, false);
            ok = true;
            d.next = own.platform === "linux" ? "settings" : withLogin ? "Server added, login checked and saved" : "Server added";
          }
          else if (d.act === "remove") ok = removeServer(d.id);
          if (!ok) return;
          await showServer(wv, before.indexOf(CUR) < 0 ? 1 : d.dir || 0);
          // Linux still needs its helper set up: straight to its settings
          if (d.act === "add") {
            await wv.evaluateJavaScript(d.next === "settings" ? "setTimeout(openSettings, 450)" : `toast(${JSON.stringify(d.next)}, 3000)`, false);
          }
          if (d.act === "remove") await wv.evaluateJavaScript(`toast("Server deleted", 2500)`, false);
        } catch (e) {}
      })();
      return false;
    }
    // apps / containers, Pick from, logos, pull to refresh: the page asks, rpcReply answers
    if (req.url.startsWith("rpc://")) {
      (async () => {
        let d = {};
        try {
          d = JSON.parse(decodeURIComponent(req.url.slice(req.url.indexOf("?d=") + 3)));
        } catch (e) {}
        let r;
        try {
          r = await rpcOp(d);
        } catch (e) {
          r = { ok: false, msg: (e && e.message) || String(e) };
        }
        try {
          if (r && r.server) await showServer(wv, r.server);
          else if (r && r.reload) {
            await pushServices(wv);
            refreshLogos(wv);
          }
          await wv.evaluateJavaScript(`rpcReply(${JSON.stringify(d.rq)}, ${JSON.stringify(r)})`, false);
        } catch (e) {}
      })();
      return false;
    }
    if (req.url.startsWith("open://")) {
      // only web addresses (an imported button could carry any other kind of link)
      const u = decodeURIComponent(req.url.split("u=")[1] || "");
      if (/^https?:\/\//i.test(u)) Safari.open(u);
      else wv.evaluateJavaScript(`toast("This button's address isn't a web address (http or https). Fix it with Edit.", 4500)`, false).catch(() => {});
      return false;
    }
    return false;
  };
  // The page queues its requests and sends one q:// signal; the queue is collected here, in order
  let draining = false;
  let drainAgain = false;
  const drain = async () => {
    if (draining) { drainAgain = true; return; }
    draining = true;
    try {
      do {
        drainAgain = false;
        let list = [];
        try {
          list = JSON.parse((await wv.evaluateJavaScript("__drain()", false)) || "[]");
        } catch (e) {
          list = [];
        }
        for (const u of Array.isArray(list) ? list : []) {
          try {
            handleUrl(String(u));
          } catch (e) {
            logError("dashboard request", e);
          }
        }
      } while (drainAgain);
    } finally {
      draining = false;
    }
  };
  wv.shouldAllowRequest = (req) => {
    const url = String((req && req.url) || "");
    if (url.startsWith("q://")) {
      // collected a moment later, outside iOS's page-load decision
      Timer.schedule(1, false, () => {
        drain();
      });
      return false;
    }
    // a request sent as a page load of its own still works
    if (/^(add|del|exp|ord|grp|wrd|ttl|set|pwr|srv|rpc|open|tip|log):\/\//.test(url)) {
      handleUrl(url);
      return false;
    }
    // Nothing else loads here once the dashboard is up: a page from the network could send the requests above
    // (Reboot, logins ...). While the dashboard itself loads, and for about: / data: pages, it's allowed.
    return pageLoading || /^(about|data):/i.test(url);
  };

  // the chosen style and startup screen are set before the first paint (no flash of the other look)
  const bodyCls = [SET.style === "glass" ? "glass" : SET.style === "plate" ? "graphite" : "", SET.splash ? "splashon" : ""].join(" ").trim();
  // (a function as replacement: "$" in the page code is then taken as it is)
  // every font size follows the text size setting (--ts, set by the page)
  // 4.0: its CSS and page code, the language (L10N_INIT) and the labels drawn by CSS in that language
  const l10n = l10nPayload();
  const html = LIVE_HTML.replace("<body>", () => `<body class="${bodyCls}">`)
    .replace("</style>", () => LIVE_PRO_CSS + "</style>")
    .replace("</script></body>", () => LIVE_EXTRA + "\n" + LIVE_PRO + "</script></body>")
    .replace(/font-size:(\d+(?:\.\d+)?)px/g, (m, n) => `font-size:calc(${n}px * var(--ts,1))`)
    .replace(/content:"([^"\\]*[A-Za-z][^"\\]*)"/g, (m, t) => 'content:"' + T(t).replace(/["\\]/g, "\\$&") + '"')
    .replace("<script>", () => "<script>var L10N_INIT=" + JSON.stringify(l10n).replace(/</g, "\\u003c") + ";</script><script>");
  await wv.loadHTML(html);
  pageLoading = false;
  await wv.evaluateJavaScript(
    `init(${JSON.stringify(getTitle())}, ${JSON.stringify(getPayload())})`,
    false
  );
  // opened from a stack pill on the widget: open that stack and scroll to it
  if (openStackId) await wv.evaluateJavaScript(`focusStack(${JSON.stringify(openStackId)})`, false);
  // opened from a widget gauge or a notification: that card; ?page=settings / all: Settings / All servers
  if (openCard && SET.monitoring) await wv.evaluateJavaScript(`openCard(${JSON.stringify(openCard)})`, false);
  if (openPage === "settings" && serverHostOf(SET)) await wv.evaluateJavaScript(`setTimeout(openSettings, 400)`, false);
  if (openPage === "all") await wv.evaluateJavaScript(`setTimeout(openOverview, 400)`, false);
  // download any logos not saved yet (first run, or new ones) without holding up the dashboard
  refreshLogos(wv);
  // first run: no server yet, so the setup guide (after the startup screen, when it's on)
  if (!serverHostOf(SET)) await wv.evaluateJavaScript(`setTimeout(function(){ if (typeof wzOpen === "function") wzOpen({ first: true }); else openSettings(); }, ${SET.splash ? 1700 : 300})`, false);
  // 4.0 switched this install to the Graphite look: say so once
  if (NEW_LOOK) await wv.evaluateJavaScript(`setTimeout(function(){ toast(${JSON.stringify(T("New in 4.0: the Graphite look. Settings > Appearance switches back."))}, 6000); }, 900)`, false);

  let open = true;
  const presented = wv.present(true).then(() => {
    open = false;
  });

  // LIVE / OFFLINE: is anything on the server answering? Checked in the background every REACH_SECONDS
  // (every WATCH_SECONDS while a reboot is followed), and not at all while Glances answers on the main address.
  let reachBusy = false;
  let reachFor = "";
  let lastGlancesOk = 0;
  let lastReachOk = false;
  // Glances not answering: asked less often (back to normal when it answers, or on pull to refresh)
  let glFails = 0;
  // history samples and the alert state need a LIVE / OFFLINE answer for the server on screen first
  let reachDone = false;
  let sampleGen = GEN;
  let alertSeen = null;
  let alertAt = 0;
  const endWatch = async (m) => {
    if (m === null) return;
    await wv.evaluateJavaScript(`watchState(null)`, false);
    if (m) await wv.evaluateJavaScript(`toast(${JSON.stringify(m)}, 5500)`, false);
  };
  let plateAt = 0;
  let plateGen = -1;
  while (open) {
    if (serverHostOf(SET) && (plateGen !== GEN || Date.now() - plateAt > 5 * 60 * 1000 || REFRESH)) {
      plateAt = Date.now();
      plateGen = GEN;
      const g = GEN;
      plateFacts(REFRESH)
        .then((f) => (g === GEN ? wv.evaluateJavaScript(`plate(${JSON.stringify(f)})`, false) : null))
        .catch(() => {});
    }
    if (REFRESH) {
      REFRESH = false;
      glFails = 0;
      lastReach = 0;
      statusDirty = true;
      lastStatus = 0;
    }
    if (!serverHostOf(SET)) {
      await wv.evaluateJavaScript("offline(true)", false);
      await sleep(1000);
      continue;
    }
    // a changed address is checked straight away. With Failover on, this also picks the address to use:
    // the main one, or the failover one if only it answers.
    const rk = serverUrlOf(SAVED) + "|" + SAVED.platform + "|" + SAVED.monitoring + "|" + SAVED.baseUrl + "|" + (failoverReady(SAVED) ? SAVED.failoverHost : "");
    // Glances is asked first, so it never waits behind the LIVE checks
    const gG = GEN;
    const statsP = SET.monitoring && (rk === reachFor || !failoverReady(SAVED)) ? getStats({ fsMaxAge: 10000 }).then((x) => ({ ok: x }), () => ({ ok: null })) : null;
    const every = (WATCH ? WATCH_SECONDS : REACH_SECONDS) * 1000;
    // Glances answered on the main address within the last check interval: the server is up, no LIVE checks needed
    // (on the failover address the checks still run, so -board notices when the main address is back)
    if (!reachBusy && rk === reachFor && Date.now() - lastReach > every && SET.monitoring && !onFailover() && Date.now() - lastGlancesOk < every) {
      lastReach = Date.now();
      lastReachOk = true;
      reachDone = true;
      await wv.evaluateJavaScript(`setReach(true, false)`, false);
      await endWatch(watchTick(true));
    } else if (!reachBusy && (rk !== reachFor || Date.now() - lastReach > every)) {
      reachBusy = true;
      const first = rk !== reachFor;
      reachFor = rk;
      const g = GEN;
      const check = resolveRoute(SAVED)
        .then(async (r) => {
          if (g !== GEN) return;
          if (r.changed) {
            // the buttons, Glances and Reboot / Shut down follow the address that answered
            fsCache = null;
            statusDirty = true;
            await pushServices(wv);
            await wv.evaluateJavaScript(`toast(${JSON.stringify(r.failover ? `Main address not answering: connected over the failover address (${SAVED.failoverHost})` : "Connected over the main address again")}, 3500)`, false);
          }
          lastReachOk = !!r.answered;
          reachDone = true;
          // offline: when it was last seen, and its uptime today (the card on the dashboard)
          const info = r.answered ? null : { seen: offlineLine(CUR), day: historyOf(CUR).day };
          await wv.evaluateJavaScript(`setReach(${JSON.stringify(!!r.answered)}, ${JSON.stringify(onFailover())}, ${JSON.stringify(info)})`, false);
          await endWatch(watchTick(!!r.answered));
        })
        .catch(() => {})
        .then(() => {
          reachBusy = false;
          lastReach = Date.now();
        });
      // with Failover on, the first check decides the address before Glances and the buttons are asked
      if (first && failoverReady(SAVED)) await check;
    }
    // Monitoring off: no requests to Glances at all
    if (SET.monitoring) {
      const g = gG;
      const sr = statsP ? await statsP : await getStats({ fsMaxAge: 10000 }).then((x) => ({ ok: x }), () => ({ ok: null }));
      if (g === GEN) {
        if (sr.ok) {
          glFails = 0;
          lastStats = sr.ok;
          if (!onFailover()) lastGlancesOk = Date.now();
          await wv.evaluateJavaScript(`update(${JSON.stringify(sr.ok)})`, false);
        } else {
          glFails++;
          await wv.evaluateJavaScript("offline()", false);
        }
      }
      try {
        await pushDetail(wv);
      } catch (e) {}
    }
    if (!statusBusy && (statusDirty || Date.now() - lastStatus > SET.statusSeconds * 1000)) {
      statusBusy = true;
      statusDirty = false;
      const g = GEN;
      checkServices(getServices(false), SET.pingTimeout)
        .then((m) => { if (g !== GEN) return null; lastUp = m; return wv.evaluateJavaScript(`setUp(${JSON.stringify(m)})`, false); })
        .catch(() => {})
        .then(() => {
          statusBusy = false;
          lastStatus = Date.now();
        });
    }
    // history (one sample per 5 minutes) and the alert state (no notification: you're looking at it)
    if (sampleGen !== GEN) {
      sampleGen = GEN;
      reachDone = false;
      alertSeen = null;
    }
    if (reachDone) {
      addHistory(CUR, lastReachOk, SET.monitoring && lastReachOk ? lastStats : null);
      if (lastReachOk !== alertSeen || Date.now() - alertAt > 5 * 60 * 1000) {
        alertSeen = lastReachOk;
        alertAt = Date.now();
        alertsCheck(CUR, { reach: lastReachOk, stats: SET.monitoring ? lastStats : null }, "dashboard", false).catch(() => {});
      }
    }
    // the next round; pull to refresh cuts the wait short. Glances not answering 3 times in a row: 2x, 4x ... slower
    // (at most every 30 s), which saves battery while the server is off
    const base = WATCH ? Math.min(SET.liveSeconds, WATCH_SECONDS) : SET.liveSeconds;
    const until = Date.now() + (glFails >= 3 && !WATCH ? Math.min(30, base * Math.pow(2, Math.min(4, glFails - 2))) : base) * 1000;
    while (open && !REFRESH && Date.now() < until) await sleep(250);
  }
  await presented;
  // leaving the dashboard: the widget gets its latest figures
  if (serverHostOf(SAVED)) writeSnapshot(SET.monitoring ? lastStats : null, lastReachOk || !!lastStats);
}

// The apps / containers part of the dashboard page (added to LIVE_HTML when it's loaded)
const LIVE_EXTRA = String.raw`
// ================= Apps and containers (same features as the Android app 2.4) =================
// The page asks Scriptable over rpc:// and gets the answer in rpcReply.
var rq2 = 0, rcb = {};
function rpc(d, cb){
  d.rq = "r" + (++rq2);
  rcb[d.rq] = cb;
  go("rpc://go?d=" + encodeURIComponent(JSON.stringify(d)));
}
function rpcReply(rq, r){
  var cb = rcb[rq];
  delete rcb[rq];
  if (cb) cb(r || { ok: false, msg: "No answer" });
}
function h(tag, cls, text){
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
function hbtn(parent, text, cls, fn){
  var b = h("button", cls || "", text);
  b.onclick = function(){ if (Date.now() >= ign) fn(b); };
  parent.appendChild(b);
  return b;
}
// a button that needs a second tap
function armed(parent, text, again, cls, fn){
  var on = false, tm = null;
  return hbtn(parent, text, cls, function(b){
    if (!on) {
      on = true;
      b.textContent = again;
      // not tapped again soon: back to normal
      tm = setTimeout(function(){ on = false; b.textContent = text; }, 4000);
      return;
    }
    clearTimeout(tm);
    fn(b);
  });
}
var PSHORT = { zimaos: "ZimaOS", proxmox: "Proxmox", truenas: "TrueNAS", unraid: "Unraid", synology: "Synology", omv: "OMV", linux: "Linux" };
function ctrOn(){ return !!UI.ctr; }
function isZima(){ return UI.platform === "zimaos"; }
function pickLabel(){
  var P = UI.platform;
  return P === "zimaos" ? "Pick from ZimaOS apps" : P === "proxmox" ? "Pick from Proxmox" : P === "truenas" ? "Pick from TrueNAS apps" : "Pick from " + (PSHORT[P] || "server") + " containers";
}

// one popup for everything below (filled by each feature)
function xModal(){
  var v = document.getElementById("xv");
  if (!v) {
    v = h("div");
    v.id = "xv";
    v.innerHTML = '<div class="modal" id="xm" role="dialog" aria-modal="true"></div>';
    document.body.appendChild(v);
  }
  return v;
}
function xOpen(title){
  var v = xModal(), m = document.getElementById("xm");
  m.innerHTML = "";
  m.appendChild(h("h2", "", title));
  v.className = "show";
  return m;
}
function xClose(){ var v = document.getElementById("xv"); if (v) v.className = ""; }

// ---------- what Settings can do about a problem ("Add Proxmox login", "Set up the helper" ...) ----------
function ctrProblem(parent, err, what, onClose, retry){
  var fix = err && err.fix;
  if (!fix) {
    var e = h("div", "err", (err && err.msg) || "Something went wrong");
    e.style.textAlign = "center";
    parent.appendChild(e);
    var b = h("div", "btns col");
    hbtn(b, "Try again", "", retry);
    parent.appendChild(b);
    return;
  }
  var login = UI.login || "server";
  var t = {
    login: [what + " need your " + login + " login.", "Add " + login + " login"],
    loginAgain: [login + " didn't accept the saved login.", "Enter " + login + " login again"],
    helper: [what + " need a small helper on the server.", "Set up the helper"],
    helperOld: ["The helper on the server is from an older -board.", "Update the helper"],
    helperAgain: ["The helper on the server doesn't answer or refused the key.", "Set up the helper again"],
    monitoring: ["On Unraid the container list comes from Glances.", "Turn on Monitoring"]
  }[fix] || [err.msg, "Open Settings"];
  parent.appendChild(h("div", "cnote", t[0]));
  var bx = h("div", "btns col");
  hbtn(bx, t[1], "gtxt", function(){ onClose(); openSetup(fix); });
  parent.appendChild(bx);
}
// opens Settings > This server where the problem is fixed (with the login form already open)
function openSetup(fix){
  setupNext = fix;
  setTimeout(openSettings, 0);
}

// ---------- the hold menu: Start / Stop / Restart / Logs for the button's app or container ----------
var menuSv = null, menuGen = 0;
function ctrSection(){
  var m = document.getElementById("mctr");
  if (!m) {
    m = h("div");
    m.id = "mctr";
    var mod = document.querySelector("#mv .modal");
    mod.insertBefore(m, mod.querySelector(".btns"));
  }
  return m;
}
function menuCtr(sv, force){
  var box = ctrSection();
  box.innerHTML = "";
  menuSv = sv;
  if (!ctrOn() || !sv || sv.kind === "group") return;
  // ZimaOS without its login: no app controls (Settings > This server > Enter login)
  if (isZima() && !st.hasLogin) return;
  var g = ++menuGen;
  box.appendChild(h("div", "cnote", isZima() ? "Looking for its app..." : "Looking for its container..."));
  rpc({ op: "ctrFor", id: sv.id, force: !!force }, function(r){
    if (g !== menuGen) return;
    box.innerHTML = "";
    if (r.none) return;
    // the menu grows now and its buttons move: a tap in the next moment is taken as aimed at the old spot, so ignored
    if (document.getElementById("mv").className === "show") ign = Date.now() + 450;
    if (!r.ok) {
      ctrProblem(box, r.err, isZima() ? "App controls" : "Start, Stop and Logs", closeMenu, function(){ menuCtr(sv, true); });
      return;
    }
    var c = r.c;
    if (!c) {
      if (isZima()) return;
      var bp = h("div", "btns col");
      hbtn(bp, "Pick its container", "", function(){ closeMenu(); openCtrPick(sv); });
      box.appendChild(bp);
      return;
    }
    var nm = c.name && c.name.toLowerCase() !== String(sv.name).toLowerCase() ? " " + c.name : "";
    box.appendChild(h("div", "cnote", c.label + nm + " \u00B7 " + (c.running ? "running" : c.status || "stopped") + (c.update ? " \u00B7 update available" : "")));
    var bx = h("div", "btns col");
    if (c.controllable) {
      if (!c.known || c.running) {
        armed(bx, "Stop", "Tap again to stop", "rtxt", function(){ ctrRun(c, "stop", "Stopping"); });
        armed(bx, "Restart", "Tap again to restart", "", function(){ ctrRun(c, "restart", "Restarting"); });
        // Proxmox: Stop asks the guest to shut down; one that ignores it needs Force stop
        if (UI.platform === "proxmox") armed(bx, "Force stop", "Tap again to force stop (like pulling the plug)", "rtxt", function(){ ctrRun(c, "kill", "Force stopping"); });
      }
      if (!c.running) hbtn(bx, "Start", "gtxt", function(){ ctrRun(c, "start", "Starting"); });
    }
    hbtn(bx, "Logs", "", function(){ closeMenu(); openLogs(c); });
    if (c.update) armed(bx, "Update", "Tap again to update", "gtxt", function(){ ctrRun(c, "update", "Updating"); });
    box.appendChild(bx);
    if (isZima() && c.controllable) zUninstallRow(box, c, sv);
    if (!isZima()) {
      var ch = h("div", "cctr");
      var k = h("button", "chip", sv.ctr ? "Change container" : "Not this one? Pick another");
      k.onclick = function(){ closeMenu(); openCtrPick(sv); };
      ch.appendChild(k);
      box.appendChild(ch);
    }
  });
}
function ctrRun(c, action, busy){
  closeMenu();
  xClose();
  toast(busy + " " + c.name + "...", 120000);
  rpc({ op: "ctrAction", cid: c.id, action: action }, function(r){
    toast(r.msg || (r.ok ? "Done" : "The server didn't accept the command"), 4000);
    if (isZima()) checkUpdates(true);
  });
}

// ---------- Logs: the last 300 lines ----------
function openLogs(c){
  var m = xOpen(c.name);
  var pre = h("pre", "logs", "Loading...");
  m.appendChild(pre);
  var bx = h("div", "btns");
  var load = function(){
    pre.textContent = "Loading...";
    pre.classList.remove("bad");
    rpc({ op: "ctrLogs", cid: c.id }, function(r){
      pre.textContent = r.text || "";
      pre.classList.toggle("bad", !r.ok);
      pre.scrollTop = pre.scrollHeight;
    });
  };
  hbtn(bx, "Refresh", "", load);
  hbtn(bx, "Close", "ok", xClose);
  m.appendChild(bx);
  load();
}

// ---------- Pick its container (hold menu) ----------
function openCtrPick(sv){
  var m = xOpen("CONTAINER");
  m.appendChild(h("div", "cnote", "Which container does " + sv.name + " control?"));
  var list = h("div", "btns col");
  list.appendChild(h("div", "cnote", "Loading..."));
  m.appendChild(list);
  var back = function(){ xClose(); showMenu(sv); };
  var load = function(){
    list.innerHTML = "";
    list.appendChild(h("div", "cnote", "Loading..."));
    rpc({ op: "ctrList" }, function(r){
      list.innerHTML = "";
      if (!r.ok) { ctrProblem(list, r.err, "Start, Stop and Logs", xClose, load); return; }
      if (!r.list.length) list.appendChild(h("div", "cnote", "The server lists no containers."));
      r.list.forEach(function(c){
        hbtn(list, c.name + (c.known ? "  \u00B7  " + (c.running ? "running" : c.status) : ""), sv.ctr === c.id ? "ok" : "", function(){
          rpc({ op: "ctrLink", id: sv.id, cid: c.id }, function(){ sv.ctr = c.id; back(); });
        });
      });
    });
  };
  var bx = h("div", "btns col");
  if (sv.ctr) hbtn(bx, "Find it automatically", "", function(){ rpc({ op: "ctrLink", id: sv.id, cid: "" }, function(){ sv.ctr = ""; back(); }); });
  hbtn(bx, "Cancel", "", back);
  m.appendChild(bx);
  load();
}

// ---------- + > Pick from ...: add apps / containers as buttons ----------
function pickFromRow(){
  var w = document.getElementById("pfw");
  if (!w) {
    w = h("div", "btns col");
    w.id = "pfw";
    var b = h("button", "", "");
    b.id = "pfb";
    b.onclick = function(){ if (Date.now() < ign) return; closeAdd(); openPickFrom(); };
    w.appendChild(b);
    var sb = h("button", "", "ZimaOS App Store");
    sb.id = "pfs";
    sb.onclick = function(){ if (Date.now() < ign) return; closeAdd(); openStore(); };
    w.appendChild(sb);
    var mod = document.querySelector("#ov .modal");
    mod.insertBefore(w, mod.querySelector(".f"));
  }
  return w;
}
function openPickFrom(){
  var zima = isZima(), P = UI.platform;
  var m = xOpen(zima ? "ADD FROM ZIMAOS" : "ADD FROM " + (PSHORT[P] || "SERVER").toUpperCase());
  m.appendChild(h("div", "cnote", zima ? "Your installed apps. Pick the ones to add as buttons; they get their address, a logo and the app controls."
    : P === "proxmox" ? "Your containers and VMs. Pick the ones to add as buttons; they get the guest's address, a logo and the Start / Stop / Logs controls."
    : "Your " + (P === "truenas" ? "apps" : "containers") + ". Pick the ones to add as buttons; they get the address and port, a logo and the Start / Stop / Logs controls."));
  var body = h("div", "pfl");
  body.appendChild(h("div", "cnote", "Loading..."));
  m.appendChild(body);
  var picked = {}, list = [], adding = false;
  var bx = h("div", "btns");
  hbtn(bx, "Cancel", "", xClose);
  var add = hbtn(bx, "Add", "ok", function(){
    if (adding) return;
    var ids = list.filter(function(c){ return picked[c.id] && !c.has; }).map(function(c){ return c.id; });
    if (!ids.length) return;
    adding = true;
    add.textContent = "Adding...";
    rpc({ op: "ctrAdd", ids: ids }, function(r){
      adding = false;
      if (!r.ok) { add.textContent = "Add"; toast("Couldn't add them" + (r.msg ? ": " + r.msg : ""), 4000); return; }
      xClose();
      toast(r.n + (zima ? " app" : " button") + (r.n === 1 ? "" : "s") + " added", 3500);
    });
  });
  var count = function(){
    var n = list.filter(function(c){ return picked[c.id] && !c.has; }).length;
    add.textContent = n ? "Add " + n : "Add";
    add.disabled = !n; // greyed out until something is picked
  };
  var render = function(){
    body.innerHTML = "";
    var free = list.filter(function(c){ return !c.has; });
    if (free.length > 1) {
      var all = free.every(function(c){ return picked[c.id]; });
      var sa = h("div", "cctr");
      var chip = h("button", "chip", all ? "Select none" : "Select all");
      chip.onclick = function(){ free.forEach(function(c){ picked[c.id] = !all; }); render(); };
      sa.appendChild(chip);
      body.appendChild(sa);
    }
    list.forEach(function(c){
      var row = h("div", "pfr" + (c.has ? " has" : ""));
      var tx = h("div", "pft");
      tx.appendChild(h("b", "", c.title || c.name));
      tx.appendChild(h("span", "", c.has ? "Already a button" : (zima ? (c.port ? "port " + c.port : "") : c.where) + (c.known ? " \u00B7 " + (c.running ? "running" : c.status) : "")));
      row.appendChild(tx);
      if (!c.has) {
        var sw = h("div", picked[c.id] ? "sw on" : "sw");
        sw.appendChild(h("i"));
        sw.onclick = function(){ picked[c.id] = !picked[c.id]; render(); };
        row.appendChild(sw);
      }
      body.appendChild(row);
    });
    body.appendChild(h("div", "fh", zima ? "Apps that already have a button are greyed out." : P === "proxmox" ? "A button opens the guest's address; add its port afterwards with Edit if its page isn't on port 80." : "Check the port with Edit afterwards if a container publishes several."));
    count();
  };
  add.disabled = true;
  var load = function(){
    body.innerHTML = "";
    body.appendChild(h("div", "cnote", "Loading..."));
    rpc({ op: "ctrList" }, function(r){
      body.innerHTML = "";
      if (!r.ok) { ctrProblem(body, r.err, "These", xClose, load); return; }
      list = r.list;
      if (!list.length) { body.appendChild(h("div", "cnote", "The server lists nothing to add.")); return; }
      render();
    });
  };
  m.appendChild(bx);
  load();
}

// ---------- ZimaOS: the "^ 2 updates" (up arrow) chip next to Widget layout ----------
var updList = [], updAt = 0;
function checkUpdates(force){
  var b = document.getElementById("updb");
  if (!b) {
    b = h("button", "lay upd", "");
    b.id = "updb";
    b.onclick = function(){ if (Date.now() >= ign) openUpdates(); };
    var head = document.querySelector(".sechead");
    head.insertBefore(b, document.getElementById("layb"));
  }
  if (!isZima() || !st.hasLogin) { b.style.display = "none"; return; }
  if (!force && Date.now() - updAt < 60000) return;
  updAt = Date.now();
  rpc({ op: "zUpdates", force: !!force }, function(r){
    updList = r.list || [];
    b.textContent = "\u2191 " + updList.length + (updList.length === 1 ? " update" : " updates");
    b.style.display = updList.length ? "" : "none";
  });
}
function openUpdates(){
  var m = xOpen("APP UPDATES");
  var shown = updList.slice();
  if (!shown.length) m.appendChild(h("div", "cnote", "Everything is up to date."));
  shown.forEach(function(a){
    var row = h("div", "pfr");
    var tx = h("div", "pft");
    tx.appendChild(h("b", "", a.name));
    var sub = h("span", "", "New version in the App Store");
    tx.appendChild(sub);
    row.appendChild(tx);
    var ub = h("button", "chip", "Update");
    ub.onclick = function(){
      if (ub.disabled) return;
      ub.disabled = true;
      ub.textContent = "Updating...";
      rpc({ op: "ctrAction", cid: a.id, action: "update" }, function(r){
        ub.textContent = r.ok ? "Updating" : "Failed";
        sub.textContent = r.msg || "";
        checkUpdates(true);
      });
    };
    row.appendChild(ub);
    m.appendChild(row);
  });
  var bx = h("div", "btns");
  hbtn(bx, "Close", "ok", xClose);
  m.appendChild(bx);
}

// ---------- ZimaOS App Store (+ > App Store): browse, search and install ----------
(function(){
  var css = document.createElement("style");
  css.textContent = ".zcats{display:flex;gap:6px;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:2px;scrollbar-width:none}.zcats::-webkit-scrollbar{display:none}" +
    ".zcats .chip{margin:0;flex:none}.zcats .chip.on{background:var(--acc,#34e0a1);color:#06121f}" +
    ".zic{width:40px;height:40px;border-radius:10px;flex:none;object-fit:contain}.zic.big{width:56px;height:56px}.zic.none{visibility:hidden}" +
    ".pfr.tap:active{opacity:.6}.zarr{font-size:20px;opacity:.4;flex:none}.zsub{font-size:14px;font-weight:700;opacity:.85}" +
    ".zdesc{font-size:13px;opacity:.7;line-height:1.4;max-height:34vh;overflow:auto;-webkit-overflow-scrolling:touch;white-space:pre-wrap}" +
    "#pfw button{flex:none}";
  document.head.appendChild(css);
})();
var zStoreList = null, zStoreKey = "", zInstalling = {}, zIcons = {}, zStoreView = null;
// the store's icon; none, or one that doesn't load: the dashboard-icons logo for that name
function zIcon(a, big){
  var im = h("img", "zic" + (big ? " big" : ""));
  im.alt = "";
  var fallback = function(){
    im.onerror = function(){ im.className += " none"; };
    if (zIcons[a.id] === "") { im.className += " none"; return; }
    if (zIcons[a.id]) { im.src = zIcons[a.id]; return; }
    rpc({ op: "logo", names: [a.title, a.id] }, function(r){
      zIcons[a.id] = r.url || "";
      if (r.url) im.src = r.url; else im.className += " none";
    });
  };
  if (/^https?:/i.test(a.icon || "")) { im.onerror = fallback; im.src = a.icon; } else fallback();
  return im;
}
function zIsInstalled(a){ return !!a.installed; }
function openStore(){
  var key = st.cur + "|" + st.host;
  if (zStoreKey !== key) { zStoreList = null; zStoreKey = key; }
  var q = "", cat = "", body, cats;
  var showList = function(){
    zStoreView = "list";
    var m = xOpen("ZIMAOS APP STORE");
    var f = h("div", "f"), inw = h("div", "in"), inp = h("input");
    inp.type = "text"; inp.placeholder = "Search apps"; inp.maxLength = 40; inp.value = q;
    inp.setAttribute("autocomplete", "off"); inp.setAttribute("autocorrect", "off"); inp.setAttribute("autocapitalize", "none");
    inp.oninput = function(){ q = inp.value; render(); };
    inw.appendChild(inp); f.appendChild(inw); m.appendChild(f);
    cats = h("div", "zcats");
    m.appendChild(cats);
    body = h("div", "pfl");
    m.appendChild(body);
    var bx = h("div", "btns");
    hbtn(bx, "Close", "", function(){ zStoreView = null; xClose(); });
    m.appendChild(bx);
    if (zStoreList) render(); else load();
  };
  var load = function(){
    body.innerHTML = "";
    cats.innerHTML = "";
    body.appendChild(h("div", "cnote", "Loading the App Store..."));
    rpc({ op: "zStore" }, function(r){
      if (zStoreView !== "list") return;
      body.innerHTML = "";
      if (!r.ok) { ctrProblem(body, r.err, "The App Store and app controls", xClose, load); return; }
      zStoreList = r.list || [];
      render();
    });
  };
  var render = function(){
    if (zStoreView !== "list" || !zStoreList) return;
    var all = zStoreList;
    cats.innerHTML = "";
    var cl = [];
    all.forEach(function(a){ if (a.category && cl.indexOf(a.category) < 0) cl.push(a.category); });
    cl.sort();
    if (cl.length) {
      [""].concat(cl).forEach(function(c){
        var ch = h("button", "chip" + (c === cat ? " on" : ""), c || "All");
        ch.onclick = function(){ cat = cat === c ? "" : c; render(); };
        cats.appendChild(ch);
      });
    }
    var words = q.trim().toLowerCase().split(/\s+/).filter(function(w){ return w; });
    var list = all.filter(function(a){
      return (!cat || a.category === cat) && words.every(function(w){
        return a.title.toLowerCase().indexOf(w) >= 0 || a.id.toLowerCase().indexOf(w) >= 0 || a.tagline.toLowerCase().indexOf(w) >= 0;
      });
    });
    body.innerHTML = "";
    if (!all.length) { body.appendChild(h("div", "cnote", "The App Store is empty. Check the app sources in ZimaOS.")); return; }
    if (!list.length) { body.appendChild(h("div", "cnote", "No apps match.")); return; }
    // the same app from two app sources: say who made each
    var count = {};
    all.forEach(function(a){ var k = a.title.toLowerCase(); count[k] = (count[k] || 0) + 1; });
    var max = 80;
    list.slice(0, max).forEach(function(a){
      var row = h("div", "pfr tap");
      row.appendChild(zIcon(a, false));
      var tx = h("div", "pft");
      tx.appendChild(h("b", "", a.title));
      var who = count[a.title.toLowerCase()] > 1 ? (a.author || a.id) + " \u00B7 " : "";
      tx.appendChild(h("span", "", who + (zInstalling[a.id] ? "Installing..." : zIsInstalled(a) ? "Installed" : a.tagline || a.category)));
      row.appendChild(tx);
      row.appendChild(h("span", "zarr", "\u203A"));
      row.onclick = function(){ if (Date.now() >= ign) showApp(a); };
      body.appendChild(row);
    });
    if (list.length > max) body.appendChild(h("div", "cnote", "Showing " + max + " of " + list.length + ". Search to find the rest."));
  };
  // one app: what it is and Install
  var showApp = function(a){
    zStoreView = "app";
    var m = xOpen("ZIMAOS APP STORE");
    var top = h("div", "pfr");
    top.appendChild(zIcon(a, true));
    var tx = h("div", "pft");
    tx.appendChild(h("b", "", a.title));
    tx.appendChild(h("span", "", [a.category, a.author].filter(function(x){ return x; }).join(" \u00B7 ")));
    top.appendChild(tx);
    m.appendChild(top);
    if (a.tagline) m.appendChild(h("div", "zsub", a.tagline));
    if (a.description) m.appendChild(h("div", "zdesc", a.description.slice(0, 1500)));
    if (a.port) m.appendChild(h("div", "fh", "Web page on port " + a.port));
    var addBtn = true;
    if (zIsInstalled(a)) m.appendChild(h("div", "cnote", "Already installed. Hold its button for Start / Stop / Update / Uninstall."));
    else {
      var tg = h("div", "tg");
      tg.appendChild(h("label", "", "ADD IT AS A BUTTON"));
      var sw = h("div", "sw on");
      sw.appendChild(h("i"));
      sw.onclick = function(){ addBtn = !addBtn; sw.className = addBtn ? "sw on" : "sw"; };
      tg.appendChild(sw);
      m.appendChild(tg);
      m.appendChild(h("div", "fh", "ZimaOS downloads and starts it in the background. It uses the App Store's usual settings; change them later in ZimaOS."));
    }
    var bx = h("div", "btns");
    hbtn(bx, "Back", "", showList);
    if (!zIsInstalled(a)) hbtn(bx, zInstalling[a.id] ? "Installing..." : "Install", "ok", function(){
      if (zInstalling[a.id]) return;
      zStoreInstall(a, addBtn);
      showList();
    });
    m.appendChild(bx);
  };
  window.zStoreRender = function(){ if (zStoreView === "list") render(); };
  showList();
}
// Installs a store app, waits (up to 10 minutes) until ZimaOS runs it, then adds it as a button if asked
function zStoreInstall(a, addBtn){
  zInstalling[a.id] = true;
  toast("Installing " + a.title + "...", 6000);
  var done = function(msg){
    delete zInstalling[a.id];
    toast(msg, 6000);
    if (window.zStoreRender) zStoreRender();
  };
  rpc({ op: "zInstall", sid: a.id }, function(r){
    if (!r.ok) { done("Couldn't install " + a.title + (r.msg ? ": " + r.msg : "")); return; }
    toast(a.title + ": installing. ZimaOS downloads it in the background; this can take a few minutes.", 6000);
    rpc({ op: "zWait", sid: a.id, title: a.title, add: !!addBtn }, function(w){
      if (w.ok) a.installed = true;
      done(w.msg || (w.ok ? a.title + " installed" : a.title + " isn't installed yet. Check the ZimaOS App Store."));
      checkUpdates(true);
    });
  });
}
// hold menu: Uninstall (removes the app from ZimaOS and deletes the button)
function zUninstallRow(box, c, sv){
  var wrap = h("div");
  wrap.style.display = "flex"; wrap.style.flexDirection = "column"; wrap.style.gap = "10px";
  var bx = h("div", "btns col");
  var on = false, delData = false;
  hbtn(bx, "Uninstall", "rtxt", function(b){
    if (!on) {
      on = true;
      b.textContent = "Tap again to uninstall";
      wrap.insertBefore(h("div", "cnote", "Removes " + c.name + " from ZimaOS and deletes this button."), bx);
      var tg = h("div", "tg");
      tg.appendChild(h("label", "", "ALSO DELETE ITS DATA"));
      var sw = h("div", "sw");
      sw.appendChild(h("i"));
      sw.onclick = function(){ delData = !delData; sw.className = delData ? "sw on" : "sw"; };
      tg.appendChild(sw);
      wrap.insertBefore(tg, bx);
      return;
    }
    closeMenu();
    toast("Uninstalling " + c.name + "...", 120000);
    rpc({ op: "zUninstall", cid: c.id, data: delData, id: sv.id }, function(r){
      toast(r.msg || (r.ok ? c.name + " uninstalled" : "ZimaOS didn't uninstall " + c.name), 4000);
      if (r.ok && zStoreList) zStoreList.forEach(function(x){ if (x.id.toLowerCase() === String(c.storeId || c.id).toLowerCase() || x.id.toLowerCase() === c.id.toLowerCase()) x.installed = false; });
      checkUpdates(true);
    });
  });
  wrap.appendChild(bx);
  box.appendChild(wrap);
}

// ---------- Auto logo: asks Scriptable (the dashboard-icons list, loose matching) ----------
guessLogo = function(nid, uid, iid, hid){
  var n = document.getElementById(nid).value.trim();
  var hh = document.getElementById(hid);
  if (!n) { hh.textContent = "Type a name first."; return; }
  hh.textContent = "Looking for a logo ...";
  rpc({ op: "logo", name: n }, function(r){
    if (r.url) {
      var im = document.getElementById(iid);
      document.getElementById(uid).value = r.url;
      im.className = "lp";
      im.src = r.url;
      hh.textContent = "Found " + r.url.split("/").pop();
    } else hh.textContent = 'No logo found for "' + n + '". Paste a URL instead.';
  });
};

// the hold menu and the + popup get the new parts
(function(){
  var oa = openAdd;
  openAdd = function(sv){
    oa(sv);
    var w = pickFromRow();
    w.style.display = !sv && ctrOn() && (isZima() ? st.hasLogin : true) ? "" : "none";
    document.getElementById("pfb").textContent = pickLabel();
    document.getElementById("pfs").style.display = isZima() && st.hasLogin ? "" : "none";
  };
  var rs = renderServices;
  renderServices = function(p){ rs(p); checkUpdates(false); };
})();

// ================= Dashboard: reboot follow-through, pull to refresh, old figures =================
// REBOOTING... / SHUTTING DOWN... in the status pill until the server is back (or off)
var watching = null, reachOk = null;
(function(){
  var ss = setStatus;
  setStatus = function(ok){
    reachOk = !!ok;
    ss(ok);
    if (watching) {
      document.getElementById("dot").className = "dot wait";
      document.getElementById("st").textContent = watching === "off" ? "SHUTTING DOWN\u2026" : "REBOOTING\u2026";
    }
  };
})();
function watchState(a){
  watching = a || null;
  setStatus(reachOk === null ? true : reachOk);
}

// Monitoring bar: one line of figures while folded; old figures are dimmed with "updated 40 s ago"
var statsAt = 0, glFail = false;
function agoText(ms){
  var t = Math.max(0, Math.floor(ms / 1000));
  return "updated " + (t < 60 ? t + " s" : t < 3600 ? Math.floor(t / 60) + " m" : Math.floor(t / 3600) + " h") + " ago";
}
function pctTxt(v){ return Math.round(v) + "%"; }
function monLine(){
  var b = document.getElementById("monb"), m = document.getElementById("monst");
  if (!b || !m) return;
  var stale = last && statsAt && (glFail || Date.now() - statsAt > Math.max((UI.liveSeconds || 3) * 3, 15) * 1000);
  document.body.classList.toggle("stale", !!stale);
  if (!last) { b.classList.remove("line"); m.textContent = glFail ? "NO DATA" : ""; return; }
  if (stale) { b.classList.remove("line"); m.textContent = agoText(Date.now() - statsAt); return; }
  if (monOpen) { b.classList.remove("line"); m.textContent = ""; return; }
  var parts = ["CPU " + pctTxt(last.cpu), "RAM " + pctTxt(last.ram)];
  if (last.storage) parts.push("DISK " + pctTxt(last.storage.percent));
  if (last.net) parts.push("\u2193" + fmt(last.net.down));
  b.classList.add("line");
  m.textContent = parts.join(" \u00B7 ");
}
(function(){
  var up = update, off = offline, gs = glancesState, tm = toggleMon;
  update = function(s){ statsAt = Date.now(); glFail = false; up(s); monLine(); refreshDone(); };
  offline = function(setup){ if (!setup) glFail = true; off(setup); monLine(); refreshDone(); };
  glancesState = function(ok){ gs(ok); monLine(); };
  toggleMon = function(){ tm(); monLine(); };
  setInterval(monLine, 1000);
})();

// VoiceOver: the server name and the status pill say what they show right now
(function(){
  var tw = document.getElementById("tw"), tl = document.getElementById("title"), lp = document.getElementById("livep"), stx = document.getElementById("st"), fo = document.getElementById("fot");
  var upd = function(){
    tw.setAttribute("aria-label", (tl.textContent || "Server") + ". Tap for Reboot or Shut down, hold to rename, swipe to switch servers.");
    lp.setAttribute("aria-label", "Status: " + (stx.textContent || "checking") + (fo.style.display === "none" ? "" : ", over the failover address") + ". Tap to check now.");
  };
  var mo = new MutationObserver(upd);
  mo.observe(tl, { childList: true, characterData: true, subtree: true });
  mo.observe(stx, { childList: true, characterData: true, subtree: true });
  mo.observe(fo, { attributes: true, attributeFilter: ["style"] });
  upd();
})();

// Tap the status pill (or Try again on the offline card): everything is checked now
function checkNow(){
  if (Date.now() < ign) return;
  toast("Checking now\u2026", 1500);
  rpc({ op: "refresh" }, function(){});
}

// ---------- All servers: each server's status, figures and its last 24 hours (the chip next to the dots) ----------
(function(){
  var css = document.createElement("style");
  css.textContent = ".ovl{display:flex;flex-direction:column;gap:10px}" +
    ".ovr{display:flex;flex-direction:column;gap:6px;padding:12px;border-radius:16px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);cursor:pointer}" +
    ".ovr.cur{border-color:var(--acc)}.ovr:active{background:rgba(255,255,255,.12)}" +
    ".ovt{display:flex;align-items:center;gap:8px}.ovt b{flex:1;min-width:0;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".ovs{font-size:11px;font-weight:800;letter-spacing:.1em;opacity:.8;white-space:nowrap}" +
    ".ovd{font-size:12px;opacity:.75;font-variant-numeric:tabular-nums}" +
    ".ovh{display:flex;gap:2px;height:6px}.ovh i{flex:1;border-radius:2px;background:rgba(255,255,255,.14)}.ovh i.u{background:#34e0a1}.ovh i.d{background:#ff5d73}" +
    ".ovu{font-size:11px;opacity:.6}";
  document.head.appendChild(css);
})();
function openOverview(){
  var m = xOpen("ALL SERVERS");
  var box = h("div", "ovl");
  m.appendChild(box);
  var note = h("div", "fh", "");
  m.appendChild(note);
  var bx = h("div", "btns");
  hbtn(bx, "Check again", "", function(){ load(true); });
  hbtn(bx, "Close", "ok", xClose);
  m.appendChild(bx);
  var draw = function(r){
    box.innerHTML = "";
    (r.list || []).forEach(function(s){
      var row = h("div", "ovr" + (s.id === r.cur ? " cur" : ""));
      row.setAttribute("role", "button");
      row.setAttribute("tabindex", "0");
      var top = h("div", "ovt");
      top.appendChild(h("i", "dot" + (s.reach === true ? "" : s.reach === false ? " off" : " wait")));
      top.appendChild(h("b", "", s.title));
      var stx = !s.host ? "NOT SET UP" : s.reach == null ? "\u2026" : s.reach ? (s.failover ? "LIVE \u00B7 FAILOVER" : "LIVE") : "OFFLINE";
      top.appendChild(h("span", "ovs", stx));
      row.appendChild(top);
      var sub = [];
      if (s.host) sub.push(s.host);
      if (s.stats) {
        sub.push("CPU " + Math.round(s.stats.cpu) + "%", "RAM " + Math.round(s.stats.ram) + "%");
        if (s.stats.disk != null) sub.push("DISK " + Math.round(s.stats.disk) + "%");
      } else if (s.reach === false && s.seen) sub.push(s.seen);
      else if (s.reach === true && s.monitoring) sub.push("Glances not answering");
      if (sub.length) row.appendChild(h("div", "ovd", sub.join(" \u00B7 ")));
      var hs = s.hist || {};
      if (hs.samples) {
        var strip = h("div", "ovh");
        strip.setAttribute("aria-hidden", "true");
        (hs.hours || []).forEach(function(x){ strip.appendChild(h("i", x === 1 ? "u" : x === 0 ? "d" : "")); });
        row.appendChild(strip);
        row.appendChild(h("div", "ovu", hs.day != null ? "Answered " + hs.day + "% of the last 24 h" + (hs.week != null ? " \u00B7 " + hs.week + "% of the last 7 days" : "") : hs.samples + (hs.samples === 1 ? " check so far" : " checks so far")));
      }
      row.setAttribute("aria-label", s.title + ", " + stx.toLowerCase() + (sub.length ? ", " + sub.join(", ") : ""));
      row.onclick = function(){
        if (Date.now() < ign) return;
        xClose();
        if (s.id !== st.cur) goServer(s.id, idxOf(s.id) > idxOf(st.cur) ? 1 : -1);
      };
      box.appendChild(row);
    });
  };
  var load = function(live){
    note.textContent = live ? "Checking every server\u2026" : "";
    rpc({ op: "overview", live: !!live }, function(r){
      if (!r.ok) { note.textContent = r.msg || "Couldn't check the servers."; return; }
      draw(r);
      if (live) note.textContent = "Checked just now. Each bar is one of the last 24 hours: green = it always answered, red = an outage, grey = not checked. Tap a server to show it.";
      else load(true);
    });
  };
  ign = Date.now() + 350;
  load(false);
}

// Pull to refresh: drag the dashboard down from the top
var pr = null, prOn = false, prBusy = false;
function ptrEl(){
  var e = document.getElementById("ptr");
  if (!e) { e = h("div", "", ""); e.id = "ptr"; document.body.appendChild(e); }
  return e;
}
function anyPopup(){
  return !!document.querySelector("#ov.show,#mv.show,#rv.show,#gv.show,#pv.show,#cv.show,#av.show,#dv.show,#sv.show,#xv.show,#qv.show");
}
function refreshDone(){
  if (!prBusy) return;
  prBusy = false;
  var e = ptrEl();
  e.textContent = "Updated";
  setTimeout(function(){ if (!prBusy) e.className = ""; }, 500);
}
document.addEventListener("touchstart", function(e){
  pr = null;
  if (prBusy || anyPopup() || (document.scrollingElement || document.body).scrollTop > 0) return;
  pr = { y: e.touches[0].clientY, x: e.touches[0].clientX, d: 0 };
}, { passive: true });
document.addEventListener("touchmove", function(e){
  if (!pr || dragging) { if (pr) { pr = null; ptrEl().className = ""; } return; }
  var t = e.touches[0], dy = t.clientY - pr.y;
  if (Math.abs(t.clientX - pr.x) > 30 && dy < 30) { pr = null; ptrEl().className = ""; return; }
  pr.d = dy;
  var e2 = ptrEl();
  if (dy > 12) {
    e2.className = "show";
    e2.style.setProperty("--pd", Math.min(dy, 110) + "px");
    e2.textContent = dy > 80 ? "Release to refresh" : "Pull to refresh";
  } else e2.className = "";
}, { passive: true });
document.addEventListener("touchend", function(){
  if (!pr) return;
  var d = pr.d;
  pr = null;
  var e = ptrEl();
  if (d > 80 && !dragging) {
    prBusy = true;
    e.className = "show busy";
    e.textContent = "Refreshing\u2026";
    rpc({ op: "refresh" }, function(){});
    setTimeout(refreshDone, 8000);
  } else e.className = "";
}, { passive: true });
`;

// ==================== 4.0 additions ====================

// ==================== 4.0 (Scriptable side): languages, the plate, page requests ====================

// ---------- Languages (Settings > Appearance > Language, and the setup guide) ----------
// English is written in the code. A translation maps the English text (with {placeholders}) to its own; the page
// translates everything it shows the same way, and T() does it for alerts, notifications, the widget and Siri.
const LANG_NAMES = { en: "English", de: "Deutsch", es: "Espa\u00F1ol", fr: "Fran\u00E7ais", it: "Italiano", pt: "Portugu\u00EAs", nl: "Nederlands", pl: "Polski" };
let L_CODE = null;
let L_DICT = null;
let L_PATS = null;
let L_PR = null;
function langReset() {
  L_CODE = null;
  L_DICT = null;
  L_PATS = null;
  L_PR = null;
}
// the language in use: the one picked, else the iPhone's own (when -board has it), else English
function langCode() {
  if (L_CODE) return L_CODE;
  let want = "auto";
  try { want = SAVED.language || "auto"; } catch (e) {}
  if (want !== "auto" && LANG_CODES.includes(want)) return (L_CODE = want);
  let dev = "en";
  try {
    const pl = Device.preferredLanguages ? Device.preferredLanguages() : null;
    dev = String((pl && pl[0]) || Device.language() || "en");
  } catch (e) {}
  dev = dev.slice(0, 2).toLowerCase();
  return (L_CODE = LANG_CODES.includes(dev) ? dev : "en");
}
// { english: translation } for a language (null for English)
function langDict(code = langCode()) {
  if (code === "en") return null;
  if (L_DICT && L_DICT.code === code) return L_DICT.d;
  let d = null;
  try {
    const raw = I18N_DATA[code];
    if (Array.isArray(raw)) {
      d = {};
      raw.forEach((x, i) => { if (x != null && x !== "" && I18N_KEYS[i] != null) d[I18N_KEYS[i]] = x; });
    } else if (raw && typeof raw === "object") d = raw;
  } catch (e) {
    d = null;
  }
  L_DICT = { code, d };
  L_PATS = null;
  L_PR = null;
  return d;
}
function langPlural(o, n) {
  try {
    if (!L_PR) L_PR = new Intl.PluralRules(langCode());
    const c = L_PR.select(Number(String(n).replace(",", ".")));
    if (o[c] != null) return o[c];
  } catch (e) {}
  return o.other != null ? o.other : o.many != null ? o.many : o.one;
}
function langPatterns(d) {
  if (L_PATS) return L_PATS;
  L_PATS = [];
  for (const k of Object.keys(d)) {
    if (k.indexOf("{") < 0) continue;
    const parts = k.split(/\{(\w+)\}/);
    let re = "^";
    let lit = 0;
    const names = [];
    parts.forEach((p, i) => {
      if (i % 2 === 0) { re += p.replace(/[.*+?^()|[\]\\$]/g, "\\$&"); lit += p.replace(/\s/g, "").length; }
      else { names.push(p); re += /^n\d?$|^count$|^pct$/.test(p) ? "(-?\\d+(?:[.,]\\d+)?)" : "(.+?)"; }
    });
    if (lit < 2) continue;
    try { L_PATS.push({ re: new RegExp(re + "$"), names, key: k, lit }); } catch (e) {}
  }
  L_PATS.sort((a, b) => b.lit - a.lit);
  return L_PATS;
}
// T("{name} is offline", { name }) -> the same in the language in use
function T(s, v) {
  const d = langDict();
  let t = s;
  if (d) {
    const x = d[s];
    if (typeof x === "string") t = x;
    else if (x && typeof x === "object") t = langPlural(x, v && v.n != null ? v.n : 1);
    else if (!v) {
      // a text put together from parts ("Can't reach ZIMA"): its pattern
      for (const p of langPatterns(d)) {
        const m = p.re.exec(s);
        if (!m) continue;
        const vv = {};
        p.names.forEach((n, i) => { const y = m[i + 1]; vv[n] = typeof d[y] === "string" ? d[y] : y; });
        return T(p.key, vv);
      }
    }
  }
  t = String(t);
  if (v) t = t.replace(/\{(\w+)\}/g, (m, n) => (v[n] != null ? String(v[n]) : m));
  return t;
}
// what the page gets: the language and its dictionary
function l10nPayload() {
  const code = langCode();
  return { lang: code, dict: langDict(code), names: LANG_NAMES };
}

// ---------- The plate (Graphite look): the server's facts ----------
// From Glances (system, uptime, CPU, memory) and, with a saved login, the server system itself (model, version).
// Kept 5 minutes per server; uptime is counted on from when it was read.
const PLATE = {};
function parseUptime(u) {
  if (typeof u === "number" && isFinite(u)) return u;
  const s = String(u || "");
  const m = s.match(/(?:(\d+)\s*days?,?\s*)?(\d+):(\d+):(\d+)/);
  if (!m) return null;
  return (Number(m[1]) || 0) * 86400 + Number(m[2]) * 3600 + Number(m[3]) * 60 + Number(m[4]);
}
const cleanCpu = (x) => String(x || "").replace(/\((R|TM)\)/gi, "").replace(/\bCPU\b|\bProcessor\b/gi, "").replace(/@.*$/, "").replace(/\s+/g, " ").trim();
function plateCached(id = CUR) {
  const k = id + "|" + serverUrlOf(SAVED);
  return PLATE[k] ? PLATE[k].f : null;
}
async function plateFacts(force) {
  const k = CUR + "|" + serverUrlOf(SAVED);
  const c = PLATE[k];
  if (!force && c && Date.now() - c.at < 5 * 60 * 1000) return c.f;
  const f = { address: serverHostOf(SAVED), type: SET.platform };
  const P = PLATFORMS[SET.platform];
  if (SET.monitoring) {
    const [sys, up, ql, mem, cpu] = await Promise.all(["system", "uptime", "quicklook", "mem", "cpu"].map((x) => api(x).catch(() => null)));
    if (sys && typeof sys === "object") {
      f.os = String(sys.linux_distro || sys.hr_name || [sys.os_name, sys.os_version].filter(Boolean).join(" ") || "").replace(/\s+64bit$/i, "").trim();
      f.host = sys.hostname || "";
    }
    const us = parseUptime(up);
    if (us != null) f.uptime = us;
    if (ql && ql.cpu_name) f.cpu = cleanCpu(ql.cpu_name);
    if (mem && mem.total) f.mem = mem.total;
    if (cpu && cpu.cpucore) f.cores = cpu.cpucore;
  }
  // the server system's own facts, only with a login that's saved already (never asks for one)
  try {
    if (SET.platform === "zimaos" && hasLogin("zimaos")) {
      const [dv, ver] = await Promise.all([zCall("/v2/zimaos/device/info", "GET", null, 6).then(zData).catch(() => null), zCall("/v1/sys/version", "GET", null, 6).then(zData).catch(() => null)]);
      if (dv && typeof dv === "object") {
        const md = zCleanModel(dv.device_model || dv.model || "");
        if (md) f.model = md;
      }
      const v = typeof ver === "string" ? ver : ver && typeof ver === "object" ? ver.current_version || (ver.version && ver.version.version) || "" : "";
      if (v) f.os = "ZimaOS " + String(v).replace(/^v/i, "");
    } else if (SET.platform === "proxmox" && hasLogin("proxmox")) {
      const node = await pveNodeName().catch(() => "");
      if (node) {
        const ns = await pveApi(`/nodes/${enc(node)}/status`, "GET", 8).catch(() => null);
        if (ns) {
          if (ns.pveversion) f.os = "Proxmox VE " + String(ns.pveversion).replace(/^pve-manager\//, "").split("/")[0];
          if (ns.cpuinfo) { f.cpu = cleanCpu(ns.cpuinfo.model) || f.cpu; f.cores = ns.cpuinfo.cpus || f.cores; }
          if (ns.memory && ns.memory.total) f.mem = ns.memory.total;
          if (ns.uptime != null) f.uptime = ns.uptime;
          f.model = f.model || node;
        }
      }
    } else if ((SET.platform === "linux" || SET.platform === "omv") && kcHas(helperKey())) {
      const sy = await helperReq("/system", "GET", null, 8).catch(() => null);
      if (sy && sy.ok) {
        if (sy.model) f.model = sy.model;
        if (sy.os) f.os = sy.os;
        if (sy.cpu) f.cpu = cleanCpu(sy.cpu);
        if (sy.cores) f.cores = sy.cores;
        if (sy.mem) f.mem = sy.mem;
        if (sy.uptime != null) f.uptime = sy.uptime;
      }
    }
  } catch (e) {}
  if (!f.model && P) f.model = P.name;
  PLATE[k] = { at: Date.now(), f };
  return f;
}
// ZimaOS on a PC sends the error of reading the board name ("cat: /proc/device-tree/model: No such file ...")
function zCleanModel(m) {
  const x = String(m || "").replace(/\u0000/g, "").trim();
  return !x || x.startsWith("cat:") || /no such file|not found/i.test(x) ? "" : x;
}
async function pveNodeName() {
  if (SET.proxmoxNode) return SET.proxmoxNode;
  const nodes = (await pveApi("/nodes", "GET", 8)) || [];
  if (nodes.length === 1) return nodes[0].node;
  const want = serverHostOf(SET).toLowerCase();
  const hit = nodes.find((n) => String(n.node).toLowerCase() === want.split(".")[0]);
  return (hit || nodes.find((n) => n.status === "online") || nodes[0] || {}).node || "";
}
// the dashboard's last figures (from when it was closed), shown dimmed until fresh ones arrive (up to an hour old)
function dashSnap() {
  try {
    const fm = FileManager.local();
    const p = snapPath();
    if (!fm.fileExists(p)) return null;
    const sn = (JSON.parse(fm.readString(p)) || {})[CUR];
    return sn && sn.stats && Date.now() - sn.at < 3600 * 1000 && sn.key === snapKey() ? sn.stats : null;
  } catch (e) {
    return null;
  }
}

// ---------- 4.0 requests from the page (rpc ops "p.*") ----------
async function proOp(d) {
  const op = d.op;
  if (op === "p.copy") {
    Pasteboard.copy(String(d.text || ""));
    return { ok: true };
  }
  if (op === "p.lang") {
    // a language picked in the setup guide: saved straight away (Settings saves it with Save)
    if (!["auto"].concat(LANG_CODES).includes(d.lang)) return { ok: false };
    const data = loadData();
    data.settings = { ...data.settings, language: d.lang };
    saveData(data);
    applySettings();
    return { ok: true, l10n: l10nPayload() };
  }
  if (op === "p.plate") return { ok: true, f: await plateFacts(!!d.force) };
  if (op === "p.logs") return ctlLogs(d);
  if (op.startsWith("p.wz")) return wzOp(d);
  return ctlOp(d);
}


// ==================== 4.0: Control (the Control tab): apps, containers, stacks, guests, system, storage ====================
// One set of requests for every server type. Where a section's data comes from ("src"):
//   zima    ZimaOS's own API (apps, compose files, system, storage, shares, notices)
//   helper  the -board helper on Linux / OpenMediaVault (v4 adds compose stacks, details, pause, remove, system)
//   pt      Portainer, when it's set up for this server (Settings > This server > Portainer): containers and stacks
//   pve     Proxmox VE (guests with snapshots, the node, its storage)
//   tn / syno / unraid   the container drivers from 2.2 (start, stop, restart, logs)
//   glances storage from Glances when the server system has nothing better

// ---------- the -board helper, with a body (v4) ----------
let HELPER_V = {};
async function helperReq(path, method = "GET", body = null, timeout = 20) {
  if (!kcHas(helperKey())) throw CtrErr("Set up the -board helper on the server first: Settings > This server > " + (SET.platform === "omv" ? "Containers helper" : "Copy setup command") + ".", "helper");
  const base = helperBase();
  let r;
  try {
    r = await http(base + path, {
      method,
      headers: { Authorization: "Bearer " + (Keychain.get(helperKey()) || ""), ...(body != null ? { "Content-Type": "application/json" } : {}) },
      body: body != null ? JSON.stringify(body) : method === "GET" ? null : "",
      timeout,
    });
  } catch (e) {
    throw CtrErr(`Can't reach the -board helper at ${base}. Is it set up on the server?`, "helperAgain");
  }
  if (r.code === 401) throw CtrErr("The helper refused the key. Copy the setup command from Settings and run it on the server again.", "helperAgain");
  if (r.code === 404 || r.code === 405) throw CtrErr("The helper on the server is from an older -board. Copy the setup command from Settings (This server) and run it on the server again.", "helperOld");
  const j = jparse(r.body);
  if (!j) throw CtrErr("The helper answered HTTP " + r.code);
  if (r.code >= 300 || j.ok === false) throw CtrErr(j.error || "The helper answered HTTP " + r.code);
  return j;
}
// the helper's version (v4 has stacks); asked once a minute at most
async function helperVersion() {
  const k = CUR + "|" + helperBase();
  const c = HELPER_V[k];
  if (c && Date.now() - c.at < 60000) return c.v;
  let v = 0;
  try {
    const j = await helperReq("/health", "GET", null, 8);
    v = Number(j.version) || 3;
    HELPER_V[k] = { at: Date.now(), v, compose: !!j.compose };
  } catch (e) {
    HELPER_V[k] = { at: Date.now(), v: 0, err: e };
  }
  return v;
}

// ---------- Portainer (optional, any server type) ----------
const PT_TOKEN = "board-portainer-token";
const ptKey = (id = CUR) => kname(PT_TOKEN, id);
const PT_ENV = {};
function portainerReady(s = SET, id = CUR) {
  return !!(s.portainerUrl && kcHas(ptKey(id)));
}
async function ptReq(path, method = "GET", body = null, timeout = 15, base0, token0) {
  const base = String(base0 || SET.portainerUrl || "").replace(/\/+$/, "");
  const token = token0 || (kcHas(ptKey()) ? Keychain.get(ptKey()) : "");
  let r;
  try {
    r = await http(base + path, { method, headers: { "X-API-Key": token, ...(body != null ? { "Content-Type": "application/json" } : {}) }, body: body != null ? JSON.stringify(body) : null, timeout });
  } catch (e) {
    throw CtrErr("Can't reach Portainer at " + base + ".", "portainer");
  }
  if (r.code === 401 || r.code === 403) throw CtrErr("Portainer refused the access token. Make a new one in Portainer (My account > Access tokens) and enter it in Settings > This server > Portainer.", "portainer");
  const j = jparse(r.body);
  if (r.code >= 300) {
    const msg = j && (j.message || j.details) ? String(j.details || j.message) : "Portainer answered HTTP " + r.code;
    const e = CtrErr(msg);
    e.code = r.code;
    throw e;
  }
  return j;
}
// the Docker environment on this server: the one picked, else the local one, else the first that's up
async function ptEnv(base0, token0) {
  if (SET.portainerEnv && !base0) return SET.portainerEnv;
  const key = CUR + "|" + (base0 || SET.portainerUrl);
  if (!base0 && PT_ENV[key]) return PT_ENV[key];
  const list = (await ptReq("/api/endpoints", "GET", null, 15, base0, token0)) || [];
  const docker = list.filter((e) => [1, 2, 4].includes(Number(e.Type)));
  const pick = docker.find((e) => Number(e.Type) === 1 && Number(e.Status) === 1) || docker.find((e) => Number(e.Status) === 1) || docker[0];
  if (!pick) throw CtrErr("Portainer has no Docker environment.");
  if (!base0) PT_ENV[key] = String(pick.Id);
  return String(pick.Id);
}
const ptDocker = async (path, method = "GET", body = null, timeout = 20) => ptReq(`/api/endpoints/${await ptEnv()}/docker${path}`, method, body, timeout);
function dockerPorts(ports) {
  const out = [];
  for (const p of ports || []) {
    if (p.PublicPort) out.push(`${p.PublicPort}:${p.PrivatePort}${p.Type && p.Type !== "tcp" ? "/" + p.Type : ""}`);
  }
  return [...new Set(out)];
}
function webPortOf(ports) {
  const nums = (ports || []).map((x) => Number(String(x).split(":")[0])).filter((n) => n > 0 && !NOT_WEB.has(n));
  return nums.length ? String(Math.min(...nums)) : "";
}
const statusWord = (s) => String(s || "").toLowerCase();
function ptItem(o) {
  const name = String((o.Names && o.Names[0]) || o.Id || "").replace(/^\//, "");
  const ports = dockerPorts(o.Ports);
  const labels = o.Labels || {};
  return {
    id: o.Id, name, image: o.Image || "", state: statusWord(o.State), statusText: o.Status || "", running: /running/i.test(o.State || ""),
    paused: /paused/i.test(o.State || ""), ports, port: webPortOf(ports), project: labels["com.docker.compose.project"] || "",
    created: o.Created ? o.Created * 1000 : 0, kind: "container", controllable: true,
  };
}
async function ptList() {
  const arr = (await ptDocker("/containers/json?all=1")) || [];
  return arr.map(ptItem);
}
// Docker's log stream: 8-byte headers before each part (no TTY); with a TTY, plain text
function demuxDocker(bytes) {
  const b = bytes || [];
  const isFrame = (i) => i + 8 <= b.length && (b[i] === 0 || b[i] === 1 || b[i] === 2) && b[i + 1] === 0 && b[i + 2] === 0 && b[i + 3] === 0;
  if (!isFrame(0)) return Data.fromBytes(b).toRawString();
  const out = [];
  let i = 0;
  while (isFrame(i)) {
    const n = ((b[i + 4] << 24) >>> 0) + (b[i + 5] << 16) + (b[i + 6] << 8) + b[i + 7];
    out.push(...b.slice(i + 8, i + 8 + n));
    i += 8 + n;
  }
  if (i < b.length) out.push(...b.slice(i));
  return Data.fromBytes(out).toRawString();
}
async function ptLogs(id, lines) {
  const r = new Request(`${String(SET.portainerUrl).replace(/\/+$/, "")}/api/endpoints/${await ptEnv()}/docker/containers/${enc(id)}/logs?stdout=1&stderr=1&tail=${lines}&timestamps=0`);
  r.allowInsecureRequest = true;
  r.timeoutInterval = 20;
  r.headers = { "X-API-Key": Keychain.get(ptKey()) };
  let d;
  try {
    d = await r.load();
  } catch (e) {
    throw CtrErr("Can't reach Portainer.");
  }
  const code = (r.response && r.response.statusCode) || 0;
  if (code >= 300) throw CtrErr("Portainer answered HTTP " + code);
  return cleanLog(demuxDocker(d.getBytes()));
}
async function ptStacks() {
  const env = Number(await ptEnv());
  const all = (await ptReq("/api/stacks")) || [];
  const ctrs = await ptList().catch(() => []);
  return all.filter((s) => Number(s.EndpointId) === env && Number(s.Type) === 2).map((s) => {
    const mine = ctrs.filter((c) => c.project && c.project.toLowerCase() === String(s.Name).toLowerCase());
    const run = mine.filter((c) => c.running).length;
    return {
      id: String(s.Id), name: s.Name, running: Number(s.Status) === 1 && run > 0, up: run, total: mine.length, active: Number(s.Status) === 1,
      path: s.EntryPoint || "docker-compose.yml", git: !!(s.GitConfig && s.GitConfig.URL), env: s.Env || [],
      services: mine.map((c) => ({ id: c.id, name: c.name, running: c.running, image: c.image })),
    };
  });
}

// ---------- the container list of a section, with figures from Glances where it has them ----------
let CTL_CACHE = {};
async function glancesStatsMap() {
  if (!SET.monitoring) return {};
  const list = await glancesContainers().catch(() => []);
  const m = {};
  for (const c of list) m[String(c.name).toLowerCase()] = { cpu: c.cpu, mem: c.mem };
  return m;
}
async function logoFor(names) {
  try {
    const idx = await logoIndex();
    if (!idx) return "";
    return pickLogo(names.filter(Boolean), idx) || "";
  } catch (e) {
    return "";
  }
}
const imageBase = (img) => String(img || "").split("/").pop().split(":")[0].split("@")[0];

// which sections the Control tab shows for the server on screen
async function ctlCaps() {
  const P = SET.platform;
  const pt = portainerReady();
  const out = { platform: P, name: PLATFORMS[P] ? PLATFORMS[P].name : "", sections: [], need: null, portainer: !!SET.portainerUrl, ptReady: pt, monitoring: !!SET.monitoring };
  const add = (id, label, src) => out.sections.push({ id, label, src });
  if (P === "zimaos") {
    if (!hasLogin("zimaos")) out.need = "login";
    add("apps", "Apps", "zima");
    if (pt) { add("ctrs", "Containers", "pt"); add("stacks", "Stacks", "pt"); }
    add("sys", "System", "zima");
    add("stor", "Storage", "zima");
    add("shares", "Shares", "zima");
    add("notes", "Notices", "zima");
  } else if (P === "linux" || P === "omv") {
    if (pt) { add("ctrs", "Containers", "pt"); add("stacks", "Stacks", "pt"); }
    else {
      if (!kcHas(helperKey())) out.need = "helper";
      const v = kcHas(helperKey()) ? await helperVersion() : 0;
      out.helper = v;
      add("ctrs", "Containers", "helper");
      add("stacks", "Stacks", v >= 4 ? "helper" : "helperOld");
    }
    add("sys", "System", kcHas(helperKey()) ? "helper" : "glances");
    add("stor", "Storage", "glances");
  } else if (P === "proxmox") {
    if (!hasLogin("proxmox")) out.need = "login";
    add("guests", "Guests", "pve");
    if (pt) { add("ctrs", "Containers", "pt"); add("stacks", "Stacks", "pt"); }
    add("sys", "System", "pve");
    add("stor", "Storage", "pve");
  } else if (P === "truenas") {
    if (!hasLogin("truenas")) out.need = "login";
    add("apps", "Apps", "tn");
    if (pt) { add("ctrs", "Containers", "pt"); add("stacks", "Stacks", "pt"); }
    add("stor", "Storage", "glances");
  } else if (P === "synology" || P === "unraid") {
    if (pt) { add("ctrs", "Containers", "pt"); add("stacks", "Stacks", "pt"); }
    else {
      if (P === "synology" && !hasLogin("synology")) out.need = "login";
      if (P === "unraid" && !hasLogin("unraid")) out.need = "login";
      add("ctrs", "Containers", P === "synology" ? "syno" : "unraid");
    }
    add("stor", "Storage", "glances");
  } else {
    if (pt) { add("ctrs", "Containers", "pt"); add("stacks", "Stacks", "pt"); }
    if (SET.monitoring) add("stor", "Storage", "glances");
  }
  return out;
}

async function ctlListOf(src) {
  const gl = await glancesStatsMap();
  const withStats = (x) => {
    const s = gl[String(x.name).toLowerCase()] || (x.title && gl[String(x.title).toLowerCase()]);
    return s ? { ...x, cpu: s.cpu, mem: s.mem } : x;
  };
  let list = [];
  if (src === "zima") {
    const [apps, ups] = await Promise.all([zApps(), zUpdates().catch(() => [])]);
    list = apps.map((a) => ({
      id: a.id, name: a.title, title: a.title, image: "", running: zRunning(a), state: a.status || "stopped", port: a.port, ports: a.port ? [a.port] : [],
      update: a.controllable && ups.includes(String(a.storeId || a.id).toLowerCase()), controllable: a.controllable, kind: a.controllable ? "app" : "system", icon: a.icon || "",
      url: zAppUrl(a, serverHostOf(SET)),
    }));
    for (const x of list) { const s = gl[String(x.id).toLowerCase()] || gl[String(x.name).toLowerCase()]; if (s) { x.cpu = s.cpu; x.mem = s.mem; } }
    return list;
  }
  if (src === "pt") list = await ptList();
  else if (src === "helper") {
    const j = await helperReq("/containers");
    list = (j.containers || []).map((o) => ({ id: o.id || o.name, name: o.name || "", image: o.image || "", state: statusWord(o.state || o.status), statusText: o.status || "",
      running: /running|^up/i.test(o.state || o.status || ""), paused: /paused/i.test(o.state || ""), ports: (o.ports || []).map(String), port: webPortOf((o.ports || []).map(String)), project: o.project || "",
      kind: "container", controllable: true })).filter((c) => c.name);
  } else if (src === "tn" || src === "syno" || src === "unraid") {
    list = (await ctrList()).map((c) => ({ id: c.id, name: ctrTitle(c) || c.name, image: c.image || "", state: statusWord(c.status), running: ctrRunning(c), ports: (c.ports || []).map(String),
      port: webPort(c), kind: c.kind || "container", controllable: true, raw: c }));
  } else if (src === "pve") {
    return pveGuests();
  }
  list = list.map(withStats);
  // logos from dashboard-icons by name / image (the list loads the picture itself)
  const idx = await logoIndex().catch(() => null);
  if (idx) for (const x of list) x.logo = pickLogo([x.name, imageBase(x.image), x.project].filter(Boolean), idx) || "";
  return list;
}


// ---------- details of one app / container ----------
const SECRET_KEY = /pass|secret|token|key|auth|cred|private|cookie|session|salt/i;
function envRows(pairs) {
  return pairs.filter((p) => p && p[0]).map((p) => [String(p[0]), String(p[1] == null ? "" : p[1]), SECRET_KEY.test(p[0]) && !!p[1]]);
}
function inspectOut(j) {
  // docker inspect (from Portainer or the helper v4) -> what the page shows
  const c = j || {};
  const cfg = c.Config || {};
  const hc = c.HostConfig || {};
  const ns = c.NetworkSettings || {};
  const ports = [];
  for (const [k, v] of Object.entries(ns.Ports || {})) for (const b of v || []) if (b && b.HostPort) ports.push(`${b.HostPort}:${k.replace(/\/tcp$/, "")}`);
  const mounts = (c.Mounts || []).map((m) => `${m.Source || m.Name || ""} \u2192 ${m.Destination || ""}${m.RW === false ? " (ro)" : ""}`);
  const env = envRows((cfg.Env || []).map((e) => [e.split("=")[0], e.includes("=") ? e.slice(e.indexOf("=") + 1) : ""]));
  const labels = cfg.Labels || {};
  const st0 = c.State || {};
  return {
    image: cfg.Image || "", created: c.Created || "", state: st0.Status || "", health: (st0.Health && st0.Health.Status) || "", started: st0.StartedAt || "",
    restart: (hc.RestartPolicy && hc.RestartPolicy.Name) || "", ports: [...new Set(ports)], mounts, env, networks: Object.keys(ns.Networks || {}),
    project: labels["com.docker.compose.project"] || "", service: labels["com.docker.compose.service"] || "", cmd: Array.isArray(cfg.Cmd) ? cfg.Cmd.join(" ") : cfg.Cmd || "",
  };
}
async function ctlDetail(d) {
  const src = d.src;
  if (src === "zima") {
    const det = await zGet(`/v2/app_management/compose/${enc(d.id)}`, "GET", null, 15);
    const c = await zOpt(`/v2/app_management/compose/${enc(d.id)}/containers`);
    const z = zDetailOut(det, c);
    return { ok: true, d: { ...z, compose: true, actions: ["start", "stop", "restart", "update"] } };
  }
  if (src === "pt") {
    const j = await ptDocker(`/containers/${enc(d.id)}/json`);
    const o = inspectOut(j);
    let stack = null;
    if (o.project) {
      try { stack = (await ptStacks()).find((s) => s.name.toLowerCase() === o.project.toLowerCase()) || null; } catch (e) {}
    }
    return { ok: true, d: { ...o, compose: !!(stack && !stack.git), stack: stack ? { id: stack.id, name: stack.name, src: "pt" } : null, actions: ["start", "stop", "restart", "pause", "unpause", "kill", "remove"] } };
  }
  if (src === "helper") {
    const v = await helperVersion();
    if (v < 4) return { ok: true, d: { old: true, actions: ["start", "stop", "restart"] } };
    const j = await helperReq(`/containers/${enc(d.id)}/inspect`);
    const o = inspectOut(j.inspect);
    return { ok: true, d: { ...o, compose: !!o.project, stack: o.project ? { id: o.project, name: o.project, src: "helper" } : null, actions: ["start", "stop", "restart", "pause", "unpause", "kill", "remove"] } };
  }
  if (src === "pve") return { ok: true, d: await pveGuestDetail(d.id) };
  return { ok: true, d: { actions: ["start", "stop", "restart"] } };
}

// ---------- actions ----------
const ACT_DONE = { start: "{name} started", stop: "{name} stopped", restart: "{name} restarted", kill: "{name} force stopped", update: "{name} is updating",
  pause: "{name} paused", unpause: "{name} resumed", remove: "{name} removed", shutdown: "{name} is shutting down", reboot: "{name} is restarting",
  suspend: "{name} suspended", resume: "{name} resumed" };
async function ctlAct(d) {
  const allowed = ["start", "stop", "restart", "kill", "update", "pause", "unpause", "remove", "shutdown", "reboot", "suspend", "resume"];
  if (!allowed.includes(d.action)) return { ok: false, msg: "Unknown command" };
  const src = d.src;
  const name = d.name || d.id;
  try {
    if (src === "zima") {
      if (d.action === "update") zData(await zCall(`/v2/app_management/compose/${enc(d.id)}`, "PATCH", "", 300, true));
      else if (["start", "stop", "restart"].includes(d.action)) zData(await zCall(`/v2/app_management/compose/${enc(d.id)}/status`, "PUT", JSON.stringify(d.action), 60));
      else return { ok: false, msg: "ZimaOS apps can't do that." };
    } else if (src === "pt") {
      if (d.action === "remove") await ptDocker(`/containers/${enc(d.id)}?force=false&v=false`, "DELETE", null, 60);
      else if (d.action === "update") return { ok: false, msg: "Update its stack instead: Stacks > Pull and redeploy." };
      else await ptDocker(`/containers/${enc(d.id)}/${d.action}`, "POST", null, 120);
    } else if (src === "helper") {
      const a = d.action === "remove" ? "rm" : d.action;
      if (!["start", "stop", "restart", "pause", "unpause", "kill", "rm"].includes(a)) return { ok: false, msg: "The helper can't do that." };
      if (!["start", "stop", "restart"].includes(a) && (await helperVersion()) < 4) return { ok: false, msg: "Update the -board helper first: Settings > This server > Copy setup command, run it on the server." };
      await helperReq(`/containers/${enc(d.id)}/${a}`, "POST", null, 120);
    } else if (src === "pve") {
      await pveGuestAct(d.id, d.action);
    } else if (src === "tn" || src === "syno" || src === "unraid") {
      const c = ((await ctrList()) || []).find((x) => x.id === d.id);
      if (!c) return { ok: false, msg: "It's no longer on the server." };
      if (!["start", "stop", "restart"].includes(d.action)) return { ok: false, msg: "This server type can't do that." };
      await ctrAction(c, d.action);
    } else return { ok: false, msg: "Unknown request" };
  } catch (e) {
    return { ok: false, msg: e.message || String(e), fix: e.fix || null };
  }
  statusDirty = true;
  CTRS = null;
  if (["start", "stop", "restart", "kill", "pause", "unpause"].includes(d.action)) await sleepMs(1200);
  return { ok: true, msg: T(ACT_DONE[d.action] || "{name}: done", { name }) };
}

// ---------- logs: a button's container (cid) or one from the Control tab (src + id) ----------
async function ctlLogs(d) {
  const lines = [100, 300, 1000].includes(Number(d.lines)) ? Number(d.lines) : 300;
  try {
    let text = "";
    if (d.cid != null && !d.src) {
      const cache = await loadCtrs(false);
      const c = ctrById(cache, d.cid);
      if (!c) return { ok: false, text: T("It's no longer on the server.") };
      text = SET.platform === "zimaos"
        ? lastLines(String(zData(await zCall(`/v2/app_management/compose/${enc(c.id)}/logs?lines=${lines}`, "GET", null, 20)) || ""), lines)
        : await ctrLogs(c, lines);
    } else if (d.src === "zima") text = lastLines(String(zData(await zCall(`/v2/app_management/compose/${enc(d.id)}/logs?lines=${lines}`, "GET", null, 20)) || ""), lines);
    else if (d.src === "pt") text = lastLines(await ptLogs(d.id, lines), lines);
    else if (d.src === "helper") text = lastLines((await helperReq(`/containers/${enc(d.id)}/logs?lines=${lines}`)).text || "", lines);
    else if (d.src === "pve") text = await pveLogs({ id: d.id, name: d.name || d.id });
    else if (d.src === "stack-helper") text = lastLines((await helperReq(`/compose/${enc(d.id)}/logs?lines=${lines}`, "GET", null, 30)).text || "", lines);
    else {
      const c = ((await ctrList()) || []).find((x) => x.id === d.id);
      if (!c) return { ok: false, text: T("It's no longer on the server.") };
      text = await ctrLogs(c, lines);
    }
    return { ok: true, text: text || T("(no log lines)") };
  } catch (e) {
    return { ok: false, text: e.message || String(e) };
  }
}

// ---------- stacks (Docker Compose projects) ----------
async function ctlStacks(src) {
  if (src === "pt") return (await ptStacks()).map((s) => ({ ...s, can: { edit: !s.git, start: true, stop: true, pull: !s.git, remove: true, logs: false } }));
  if (src === "helper") {
    const j = await helperReq("/compose", "GET", null, 30);
    return (j.projects || []).map((p) => ({
      id: p.name, name: p.name, running: /running/i.test(p.status || ""), up: Number(p.running) || 0, total: Number(p.total) || 0, status: p.status || "", path: (p.files || [])[0] || "",
      services: (p.services || []).map((x) => ({ id: x.name, name: x.name, running: /running|^up/i.test(x.state || ""), image: x.image || "" })),
      can: { edit: !!(p.files || []).length, start: true, stop: true, pull: true, remove: false, logs: true },
    }));
  }
  throw CtrErr("Stacks need Portainer or the -board helper.");
}
async function ctlStackAct(d) {
  const a = d.action;
  try {
    if (d.src === "pt") {
      const env = await ptEnv();
      if (a === "start" || a === "stop") await ptReq(`/api/stacks/${enc(d.id)}/${a}?endpointId=${env}`, "POST", null, 300);
      else if (a === "pull" || a === "restart") {
        const f = await ptReq(`/api/stacks/${enc(d.id)}/file`);
        const s = (await ptReq(`/api/stacks/${enc(d.id)}`)) || {};
        await ptReq(`/api/stacks/${enc(d.id)}?endpointId=${env}`, "PUT", { stackFileContent: f.StackFileContent, env: s.Env || [], prune: false, pullImage: a === "pull" }, 600);
      } else if (a === "remove") await ptReq(`/api/stacks/${enc(d.id)}?endpointId=${env}`, "DELETE", null, 300);
      else return { ok: false, msg: "Unknown command" };
    } else if (d.src === "helper") {
      if (!["up", "start", "stop", "down", "restart", "pull"].includes(a)) return { ok: false, msg: "Unknown command" };
      await helperReq(`/compose/${enc(d.id)}/${a === "start" ? "up" : a}`, "POST", null, 600);
    } else return { ok: false, msg: "Unknown request" };
  } catch (e) {
    return { ok: false, msg: e.message || String(e) };
  }
  statusDirty = true;
  CTRS = null;
  const words = { start: "{name} started", up: "{name} started", stop: "{name} stopped", down: "{name} stopped and removed", restart: "{name} restarted", pull: "{name}: newest images pulled and redeployed", remove: "{name} removed" };
  return { ok: true, msg: T(words[a] || "{name}: done", { name: d.name || d.id }) };
}
// the compose file of an app (ZimaOS), a stack (Portainer, helper)
async function ctlCompose(d) {
  if (d.src === "zima") { const c = await zCompose(d.id); return { ok: true, text: c.text, etag: c.etag, v2: c.v2, path: "docker-compose.yml" }; }
  if (d.src === "pt") {
    const s = (await ptReq(`/api/stacks/${enc(d.id)}`)) || {};
    if (s.GitConfig && s.GitConfig.URL) return { ok: false, msg: "This stack comes from a Git repository. Change its file there." };
    const f = await ptReq(`/api/stacks/${enc(d.id)}/file`);
    return { ok: true, text: String((f && f.StackFileContent) || ""), path: s.EntryPoint || "docker-compose.yml" };
  }
  if (d.src === "helper") {
    const j = await helperReq(`/compose/${enc(d.id)}/file`, "GET", null, 20);
    return { ok: true, text: String(j.text || ""), path: j.path || "" };
  }
  return { ok: false, msg: "This server type has no compose files to edit." };
}
// saves it; deploy: the stack is recreated with the new file (ZimaOS always recreates the app)
async function ctlComposeSave(d) {
  const text = String(d.text || "").replace(/\r\n?/g, "\n").replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");
  if (!/\S/.test(text)) return { ok: false, msg: "The file is empty." };
  if (text.length > 400000) return { ok: false, msg: "The file is too big." };
  try {
    if (d.src === "zima") {
      await zSaveCompose(d.id, { text, etag: d.etag || "", v2: d.v2 !== false });
      statusDirty = true;
      CTRS = null;
      await sleepMs(1500);
      return { ok: true, msg: T("{name}: new settings saved. ZimaOS recreates the app; its data stays.", { name: d.name || d.id }) };
    }
    if (d.src === "pt") {
      const env = await ptEnv();
      const s = (await ptReq(`/api/stacks/${enc(d.id)}`)) || {};
      await ptReq(`/api/stacks/${enc(d.id)}?endpointId=${env}`, "PUT", { stackFileContent: text, env: s.Env || [], prune: !!d.prune, pullImage: !!d.pull }, 600);
      statusDirty = true;
      CTRS = null;
      return { ok: true, msg: T("{name}: saved and redeployed", { name: d.name || d.id }) };
    }
    if (d.src === "helper") {
      await helperReq(`/compose/${enc(d.id)}/file`, "PUT", { text, deploy: d.deploy !== false }, 600);
      statusDirty = true;
      CTRS = null;
      return { ok: true, msg: T(d.deploy !== false ? "{name}: saved and redeployed" : "{name}: saved", { name: d.name || d.id }) };
    }
  } catch (e) {
    return { ok: false, msg: e.message || String(e) };
  }
  return { ok: false, msg: "Unknown request" };
}
// a new stack from a compose file
async function ctlStackNew(d) {
  const name = String(d.name || "").trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{0,62}$/.test(name)) return { ok: false, msg: "Use lowercase letters, digits, - and _ for the name (it must start with a letter or digit)." };
  const text = String(d.text || "").replace(/\r\n?/g, "\n").replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");
  if (!/^services\s*:/m.test(text)) return { ok: false, msg: "A compose file needs a services: section." };
  try {
    if (d.src === "pt") {
      const env = await ptEnv();
      try {
        await ptReq(`/api/stacks/create/standalone/string?endpointId=${env}`, "POST", { name, stackFileContent: text, env: [] }, 600);
      } catch (e) {
        // Portainer before 2.19
        if (e.code !== 404 && e.code !== 405) throw e;
        await ptReq(`/api/stacks?type=2&method=string&endpointId=${env}`, "POST", { Name: name, StackFileContent: text, Env: [] }, 600);
      }
    } else if (d.src === "helper") await helperReq("/compose", "POST", { name, text }, 600);
    else return { ok: false, msg: "Unknown request" };
  } catch (e) {
    return { ok: false, msg: e.message || String(e) };
  }
  statusDirty = true;
  CTRS = null;
  return { ok: true, msg: T("{name} created and started", { name }) };
}

// ---------- Proxmox guests (VMs and LXC containers), snapshots ----------
async function pveReq(path, method = "GET", form = null, timeout = 15, what = "do that") {
  const base = platformBase("proxmox");
  for (let attempt = 0; attempt < 2; attempt++) {
    const h = await pveAuthC(base);
    let r;
    try {
      r = await http(base + "/api2/json" + path, { method, headers: method !== "GET" ? { ...h, "Content-Type": "application/x-www-form-urlencoded" } : h, body: method !== "GET" ? (form ? formBody(form) : "") : null, timeout });
    } catch (e) {
      throw CtrErr("Can't reach Proxmox at " + base);
    }
    if (r.code === 401) { for (const k of Object.keys(PVET)) delete PVET[k]; if (attempt === 0) continue; throw CtrErr("Proxmox refused the saved login. Enter it again in Settings > This server.", "loginAgain"); }
    if (r.code === 403) throw CtrErr(`This Proxmox user isn't allowed to ${what}.`);
    const j = jparse(r.body);
    if (r.code >= 300) throw CtrErr((j && j.message) || "Proxmox answered HTTP " + r.code);
    return j ? j.data : null;
  }
}
async function pveGuests() {
  const arr = (await pveApi("/cluster/resources?type=vm", "GET", 12, "list the guests (needs VM.Audit)")) || [];
  return arr.filter((o) => o.template !== 1 && (o.type === "lxc" || o.type === "qemu")).map((o) => ({
    id: `${o.node}/${o.type}/${o.vmid}`, name: o.name || `${o.type} ${o.vmid}`, vmid: o.vmid, node: o.node, kind: o.type, running: o.status === "running", paused: o.status === "paused",
    state: o.status || "", cpu: o.cpu != null ? o.cpu * 100 : null, cores: o.maxcpu || 0, mem: o.mem || 0, maxmem: o.maxmem || 0, uptime: o.uptime || 0, controllable: true,
  })).sort((a, b) => (a.running === b.running ? a.vmid - b.vmid : a.running ? -1 : 1));
}
async function pveGuestDetail(id) {
  const [node, type, vmid] = String(id).split("/");
  const p = `/nodes/${enc(node)}/${type}/${vmid}`;
  const [cfg, cur, snaps] = await Promise.all([pveReq(p + "/config").catch(() => ({})), pveReq(p + "/status/current").catch(() => ({})), pveReq(p + "/snapshot").catch(() => [])]);
  const rows = [];
  const OS = { l26: "Linux", l24: "Linux 2.4", win11: "Windows 11 / 2022", win10: "Windows 10 / 2016 / 2019", win8: "Windows 8 / 2012", win7: "Windows 7 / 2008 R2", wxp: "Windows XP", w2k: "Windows 2000", solaris: "Solaris", other: "Other" };
  if (cfg.ostype) rows.push(["System", OS[cfg.ostype] || String(cfg.ostype).charAt(0).toUpperCase() + String(cfg.ostype).slice(1)]);
  if (cfg.cores || cfg.sockets) rows.push(["Processor", T("{n} cores", { n: (cfg.cores || 1) * (cfg.sockets || 1) })]);
  if (cfg.memory) rows.push(["Memory", Math.round(cfg.memory / 1024 * 10) / 10 + " GB"]);
  if (cfg.hostname) rows.push(["Host name", cfg.hostname]);
  const disks = Object.keys(cfg).filter((k) => /^(scsi|virtio|sata|ide|rootfs|mp)\d*$/.test(k) && !/media=cdrom/.test(cfg[k])).map((k) => k + ": " + String(cfg[k]).split(",").slice(0, 2).join(", "));
  const nets = Object.keys(cfg).filter((k) => /^net\d+$/.test(k)).map((k) => k + ": " + String(cfg[k]).split(",").filter((x) => /bridge|ip=|firewall/.test(x) || /^(virtio|e1000|vmxnet3|veth|name)/.test(x)).join(", "));
  const list = (snaps || []).filter((s) => s.name !== "current").map((s) => ({ name: s.name, desc: s.description || "", time: s.snaptime ? s.snaptime * 1000 : 0, vmstate: !!s.vmstate, parent: s.parent || "" }))
    .sort((a, b) => b.time - a.time);
  const running = cur.status === "running";
  const actions = running ? (type === "qemu" ? ["shutdown", "reboot", "suspend", "kill"] : ["shutdown", "reboot", "kill"]) : cur.status === "paused" ? ["resume", "kill"] : ["start"];
  return { kind: type, vmid, node, state: cur.status || "", uptime: cur.uptime || 0, rows, disks, nets, snaps: list, actions, agent: !!cfg.agent, onboot: !!cfg.onboot };
}
async function pveGuestAct(id, action) {
  const [node, type, vmid] = String(id).split("/");
  const cmd = { start: "start", stop: "shutdown", shutdown: "shutdown", kill: "stop", reboot: "reboot", restart: "reboot", suspend: "suspend", resume: "resume" }[action];
  if (!cmd) throw CtrErr("Unknown command");
  await pveReq(`/nodes/${enc(node)}/${type}/${vmid}/status/${cmd}`, "POST", null, 30, "start or stop guests (needs VM.PowerMgmt)");
}
async function pveSnapAct(d) {
  const [node, type, vmid] = String(d.id).split("/");
  const p = `/nodes/${enc(node)}/${type}/${vmid}/snapshot`;
  try {
    if (d.action === "take") {
      const name = String(d.name || "").trim();
      if (!/^[A-Za-z][A-Za-z0-9_-]{1,39}$/.test(name)) return { ok: false, msg: "Snapshot names start with a letter and use letters, digits, - and _ (2 to 40)." };
      const f = { snapname: name };
      if (d.desc) f.description = String(d.desc).slice(0, 200);
      if (d.vmstate && type === "qemu") f.vmstate = 1;
      await pveReq(p, "POST", f, 60, "take snapshots (needs VM.Snapshot)");
      return { ok: true, msg: T("Snapshot {name} is being taken", { name }) };
    }
    if (d.action === "rollback") { await pveReq(`${p}/${enc(d.snap)}/rollback`, "POST", null, 60, "roll back snapshots (needs VM.Snapshot.Rollback)"); return { ok: true, msg: T("Rolling back to {name}", { name: d.snap }) }; }
    if (d.action === "delete") { await pveReq(`${p}/${enc(d.snap)}`, "DELETE", null, 60, "delete snapshots (needs VM.Snapshot)"); return { ok: true, msg: T("Snapshot {name} deleted", { name: d.snap }) }; }
  } catch (e) {
    return { ok: false, msg: e.message || String(e) };
  }
  return { ok: false, msg: "Unknown command" };
}

// ---------- system and storage ----------
async function ctlSys(src) {
  if (src === "zima") {
    const [info, ota] = await Promise.all([zInfo(), zOta().catch((e) => ({ err: e.message }))]);
    return { kind: "zima", info, ota };
  }
  if (src === "pve") {
    const node = await pveNodeName();
    const ns = (await pveReq(`/nodes/${enc(node)}/status`)) || {};
    const ver = await pveReq("/version").catch(() => ({}));
    const upd = await pveReq(`/nodes/${enc(node)}/apt/update`).catch(() => null);
    return { kind: "pve", node, version: ver.version || "", release: ver.release || "", kernel: ns.kversion || "", pve: ns.pveversion || "", uptime: ns.uptime, load: ns.loadavg || [],
      cpu: ns.cpuinfo ? cleanCpu(ns.cpuinfo.model) : "", cores: ns.cpuinfo ? ns.cpuinfo.cpus : 0, mem: ns.memory || {}, root: ns.rootfs || {}, updates: Array.isArray(upd) ? upd.length : null };
  }
  if (src === "helper") {
    const j = await helperReq("/system", "GET", null, 10);
    return { kind: "helper", ...j };
  }
  const f = await plateFacts(false);
  return { kind: "glances", facts: f };
}
async function ctlStorage(src) {
  if (src === "zima") return { kind: "zima", list: await zStorages() };
  if (src === "pve") {
    const node = await pveNodeName();
    const [st0, disks] = await Promise.all([pveReq(`/nodes/${enc(node)}/storage`).catch(() => []), pveReq(`/nodes/${enc(node)}/disks/list`).catch(() => [])]);
    return {
      kind: "pve",
      list: (st0 || []).filter((s) => s.active !== 0 && s.total).map((s) => ({ name: s.storage, dir: s.type + (s.content ? " \u00B7 " + String(s.content).split(",").slice(0, 3).join(", ") : ""), size: s.total || 0, used: s.used || 0, health: s.enabled === 0 ? "warn" : "ok" })),
      disks: (disks || []).map((x) => ({ name: x.devpath || "", model: x.model || "", size: x.size || 0, healthy: !x.health || /passed|ok/i.test(x.health), health: x.health || "", wear: x.wearout != null && x.wearout !== "N/A" ? x.wearout : null, type: x.type || "" })),
    };
  }
  if (!SET.monitoring) return { kind: "none" };
  const fs = await api("fs").catch(() => []);
  const seen = new Set();
  const list = (Array.isArray(fs) ? fs : []).filter(isRealDrive).sort((a, b) => b.size - a.size).filter((d) => (seen.has(driveKey(d)) ? false : seen.add(driveKey(d))))
    .map((d) => ({ name: d.mnt_point === "/" ? "Root" : d.mnt_point.split("/").filter(Boolean).pop(), dir: d.mnt_point + " \u00B7 " + (d.fs_type || ""), size: d.size || 0, used: d.used || 0, health: d.percent >= 95 ? "bad" : d.percent >= 85 ? "warn" : "" }));
  return { kind: "glances", list };
}

// ---------- Portainer: check and save (Settings > This server > Portainer, and the Control tab) ----------
async function ptSetup(d) {
  let url = String(d.url || "").trim().replace(/\/+$/, "");
  if (url && !/^https?:\/\//i.test(url)) url = "https://" + url;
  if (!/^https?:\/\/[^\/\s]+/i.test(url)) return { ok: false, msg: "Type Portainer's address, e.g. https://192.168.1.10:9443" };
  const token = String(d.token || "").trim() || (kcHas(ptKey()) ? Keychain.get(ptKey()) : "");
  if (!token) return { ok: false, msg: "Paste an access token from Portainer (My account > Access tokens > Add access token)." };
  let env;
  try {
    env = await ptEnv(url, token);
    await ptReq(`/api/endpoints/${env}/docker/containers/json?all=1`, "GET", null, 15, url, token);
  } catch (e) {
    return { ok: false, msg: e.message || String(e) };
  }
  if (d.save !== false) {
    const data = loadData();
    data.settings = { ...data.settings, portainerUrl: url, portainerEnv: "" };
    saveData(data);
    Keychain.set(ptKey(), token);
    applySettings();
    for (const k of Object.keys(PT_ENV)) delete PT_ENV[k];
  }
  return { ok: true, msg: T("Portainer connected (environment {n})", { n: env }) };
}
function ptForget() {
  const data = loadData();
  data.settings = { ...data.settings, portainerUrl: "", portainerEnv: "" };
  saveData(data);
  kcRemove(ptKey());
  applySettings();
  return { ok: true, msg: T("Portainer disconnected") };
}

// ---------- the dispatcher for the Control tab ----------
async function ctlOp(d) {
  const wrap = async (fn) => {
    try {
      return await fn();
    } catch (e) {
      return { ok: false, msg: e.message || String(e), fix: e.fix || null };
    }
  };
  switch (d.op) {
    case "p.caps": return wrap(async () => ({ ok: true, caps: await ctlCaps() }));
    case "p.list": return wrap(async () => ({ ok: true, list: await ctlListOf(d.src) }));
    case "p.detail": return wrap(() => ctlDetail(d));
    case "p.act": return ctlAct(d);
    case "p.stacks": return wrap(async () => ({ ok: true, list: await ctlStacks(d.src) }));
    case "p.stackAct": return ctlStackAct(d);
    case "p.compose": return wrap(() => ctlCompose(d));
    case "p.composeSave": return ctlComposeSave(d);
    case "p.stackNew": return ctlStackNew(d);
    case "p.guestAct": return wrap(async () => { await pveGuestAct(d.id, d.action); statusDirty = true; return { ok: true, msg: T(ACT_DONE[d.action] || "{name}: done", { name: d.name || d.id }) }; });
    case "p.snap": return pveSnapAct(d);
    case "p.sys": return wrap(async () => ({ ok: true, sys: await ctlSys(d.src) }));
    case "p.storage": return wrap(async () => ({ ok: true, st: await ctlStorage(d.src) }));
    case "p.z": return wrap(async () => ({ ok: true, v: await zPanelOp(d) }));
    case "p.ptSetup": return ptSetup(d);
    case "p.ptForget": return ptForget();
    case "p.addCtr": {
      // add containers from the Control tab as dashboard buttons
      const n = await addFromList(d.items || []);
      statusDirty = true;
      return { ok: true, n, reload: true, msg: T(n === 1 ? "{n} button added" : "{n} buttons added", { n }) };
    }
  }
  return { ok: false, msg: "Unknown request" };
}
// buttons for items picked in the Control tab: { name, port, scheme, logo, id, src, url }
async function addFromList(items) {
  const data = loadData();
  const used = new Set(getServices(true).map((s) => s.name.trim().toLowerCase()));
  const t = Date.now();
  let n = 0;
  for (const it of items.slice(0, 50)) {
    const name = uniqueName(String(it.name || "App").slice(0, 24), used);
    const logo = String(it.logo || "") || (await autoLogo([it.name, imageBase(it.image)].filter(Boolean), it.icon || "").catch(() => ""));
    let item;
    if (it.src === "zima") item = { name, port: String(it.port || ""), icon: "\uD83D\uDCE6", logo, custom: true, zima: it.id, app: it.id, url: it.url || "", auto: true };
    else item = { ...makeCustom({ name, scheme: webScheme(it.port), addr: "", port: String(it.port || ""), logo }), icon: "\uD83D\uDCE6", ctr: it.src === "helper" || SET.platform !== "linux" ? it.name : "" };
    used.add(name.toLowerCase());
    item.id = `c:${t}-${n}`;
    data.custom.push(item);
    clearLogoFail(logo);
    n++;
  }
  saveData(data);
  return n;
}


// ---------- ZimaOS: system, updates, storage, shares, notices, app details and compose files (Control tab; same calls as Android 2.6) ----------
// ZimaOS 1.8 paths first, the older CasaOS ones as a fallback. A part this ZimaOS lacks (HTTP 404 / 405)
// answers NOT_OFFERED and the page leaves it out or says so.
const Z_NOT = "This ZimaOS doesn't offer this.";
// one call: 404 / 405 -> Z_NOT; extra headers on top of the login
async function zGet(path, method = "GET", body = null, timeout = 12, extra = null, dropOk = false) {
  const r = await zCall(path, method, body, timeout, dropOk, extra);
  if (r && (r.code === 404 || r.code === 405)) throw CtrErr(Z_NOT);
  return zData(r);
}
async function zOpt(path) {
  try {
    return await zGet(path, "GET", null, 8);
  } catch (e) {
    if (e.fix) throw e;
    return null;
  }
}
async function zV2or1(v2, v1) {
  try {
    return await v2();
  } catch (e) {
    if (e.message !== Z_NOT) throw e;
    return v1();
  }
}
const zArr = (d, ...keys) => (Array.isArray(d) ? d : d && typeof d === "object" ? keys.map((k) => d[k]).find(Array.isArray) || [] : typeof d === "string" ? jparse(d) || [] : []);
const zStr = (o, ...k) => {
  for (const key of k) if (o && o[key] != null && String(o[key]).trim()) return String(o[key]).trim();
  return "";
};
const zNum = (x) => (typeof x === "number" ? x : typeof x === "string" && x.trim() && !isNaN(Number(x)) ? Number(x) : null);
const zCap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ----- System -----
async function zInfo() {
  const i = { version: "", deviceName: "", model: "", arch: "", cpuPct: null, cores: 0, memTotal: 0, memUsed: 0, nets: [], extra: [] };
  const u = await zGet("/v1/sys/utilization", "GET", null, 8);
  if (u && typeof u === "object") {
    const cpu = u.cpu || {}, mem = u.mem || {};
    i.cpuPct = zNum(cpu.percent);
    i.cores = zNum(cpu.num) || 0;
    i.memTotal = zNum(mem.total) || 0;
    i.memUsed = zNum(mem.used) || 0;
    i.nets = zArr(u.net).map((n) => ({ name: n.name || "", state: n.state || "", sent: zNum(n.bytesSent) || 0, recv: zNum(n.bytesRecv) || 0 })).filter((n) => n.name);
    const t = zNum(cpu.temperature);
    if (t > 0 && t < 150) i.cpuTemp = t;
  }
  const v = await zOpt("/v1/sys/version");
  i.version = typeof v === "string" ? v.trim() : v && typeof v === "object" ? zStr(v, "current_version", "version_name") || (v.version && typeof v.version === "object" ? zStr(v.version, "version") : zStr(v, "version")) : "";
  const hw = await zOpt("/v1/sys/hardware");
  if (hw && typeof hw === "object") { i.model = zCleanModel(zStr(hw, "drive_model", "model")); i.arch = zStr(hw, "arch"); }
  const dv = await zOpt("/v2/zimaos/device/info");
  if (dv && typeof dv === "object" && !Array.isArray(dv)) {
    const skip = ["device_name", "name", "hash", "device_image_path", "image", "icon", "token", "password", "arch", "os_version", "version", "device_model", "model", "device_code", "serial", "serial_number", "uuid", "id"];
    i.deviceName = zStr(dv, "device_name", "name");
    i.model = zCleanModel(zStr(dv, "device_model", "model")) || i.model;
    i.version = i.version || zStr(dv, "os_version", "version");
    i.extra = Object.keys(dv).filter((k) => !skip.includes(k) && !k.startsWith("can_")).map((k) => {
      const x = dv[k];
      if (x == null || typeof x === "object") return null;
      const t = typeof x === "boolean" ? (x ? "Yes" : "No") : String(x).trim();
      return t && t.length <= 60 ? [zCap(k.replace(/_/g, " ")), t] : null;
    }).filter(Boolean).slice(0, 12);
  }
  // CPU power: the same reading the CPU card uses
  try {
    const p = await zimaCpu(null);
    if (p && p.watts != null) i.watts = p.watts;
  } catch (e) {}
  return i;
}
async function zHealth() {
  const d = (await zGet("/v2/casaos/health/services")) || {};
  const l = (k) => zArr(d[k]).map((x) => String(x).replace(/\.service$/, "")).filter(Boolean);
  return { running: l("running"), stopped: l("not_running") };
}
async function zZt() {
  const d = await zGet("/v2/casaos/zt/info");
  const o = Array.isArray(d) ? d[0] : d;
  const id = o ? zStr(o, "id", "network_id", "nwid") : "";
  return id ? { id, name: zStr(o, "name"), status: zStr(o, "status"), online: /^(online|ok)$/i.test(zStr(o, "status")) } : { id: "" };
}
async function zLog() {
  const d = await zGet("/v1/sys/logs?line=200", "GET", null, 15);
  return cleanLog(Array.isArray(d) ? d.join("\n") : d == null ? "" : typeof d === "object" ? JSON.stringify(d) : String(d)).replace(/\s+$/, "");
}

// ----- ZimaOS updates: /v2/installer (ZimaOS's OTA service) -----
function zRelease(d) {
  if (!d || typeof d !== "object") return { version: typeof d === "string" ? d.trim() : "", notes: "", important: false };
  return { version: zStr(d, "version"), notes: String(d.release_note || "").replace(/\\n/g, "\n").trim(), important: !!d.important };
}
async function zOta() {
  const cur = zRelease(await zGet("/v2/installer/release/current"));
  const notice = String((await zOpt("/v2/installer/web/notice")) || "").trim();
  let latest = { version: "", notes: "", important: false };
  try {
    latest = zRelease(await zGet("/v2/installer/release/latest", "GET", null, 20));
  } catch (e) {
    if (e.fix) throw e;
  }
  const s = await zOpt("/v2/installer/status");
  const b = await zOpt("/v2/installer/beta-subscription");
  const status = s && typeof s === "object" ? zStr(s, "status") : "";
  const strip = (x) => x.replace(/^v/i, "");
  const available = (/-update$/.test(notice) && notice !== "no-update") || (!!latest.version && !!cur.version && strip(latest.version) !== strip(cur.version) && notice !== "no-update");
  return { current: cur.version, latest: latest.version, notes: latest.notes, important: latest.important, status,
    installing: /^installing$/i.test(status), failed: /^installError$/i.test(status), available,
    beta: b && typeof b === "object" && zStr(b, "status") ? /^enabled$/i.test(zStr(b, "status")) : null };
}

// ----- Storage: ZimaOS 1.8's list (/v2/local_storage), else the older volumes (/v1/storage) -----
const Z_RANK = { "": 0, ok: 1, busy: 2, warn: 3, bad: 4 };
const zWorst = (a, b) => ((Z_RANK[b] || 0) > (Z_RANK[a] || 0) ? b : a);
const zHealthy = (h) => !(h === false || (typeof h === "string" && /^false$/i.test(h)));
function zRaidHealth(st) {
  st = String(st || "").toLowerCase();
  return !st || st === "ok" ? "ok" : ["rebuilding", "resyncing", "reshape", "recovering", "creating"].includes(st) ? "busy" : ["degraded", "inactive"].includes(st) ? "warn" : ["fail", "urge"].includes(st) ? "bad" : "";
}
function zBuildStorages(storages, raids, disks) {
  const dl = zArr(disks, "list", "disks").map((o) => {
    const t = zNum(o.temperature), hrs = zNum(o.power_on_hours);
    return { d: { name: zStr(o, "name") || String(o.path || "").split("/").pop(), model: o.model === "System" ? "" : zStr(o, "model"), size: zNum(o.size) || 0,
      healthy: zHealthy(o.health), missing: false, temp: t > 0 && t < 150 ? t : null, hours: hrs > 0 ? Math.round(hrs) : null }, o };
  });
  const diskFor = (path, name) => (dl.find((x) => path && x.o.path === path) || dl.find((x) => name && x.d.name === name) || {}).d || null;
  const rl = zArr(raids, "list", "raids");
  const used = new Set();
  const raidFor = (name, dir) => {
    for (let i = 0; i < rl.length; i++) {
      const r = rl[i];
      if (used.has(i)) continue;
      if ((name && (zStr(r, "name") === name || zStr(r, "storage_name") === name)) || (dir && zStr(r, "mount_point") === dir)) { used.add(i); return r; }
    }
    return null;
  };
  const withRaid = (p, r) => {
    const st = zStr(r, "raid_status") || "ok";
    const pct = zNum(r.percentage);
    const drives = zArr(r.devices).map((dv) => {
      const nm = zStr(dv, "name") || String(dv.path || "").replace(/^\/dev\//, "");
      const k = diskFor(dv.path, nm);
      return { name: nm, model: zStr(dv, "model") || (k ? k.model : ""), size: zNum(dv.size) || (k ? k.size : 0),
        healthy: zHealthy(dv.health) && !dv.faulty && (k ? k.healthy : true), missing: !!dv.missing, temp: k ? k.temp : null, hours: k ? k.hours : null };
    });
    let hl = zWorst(p.health, zRaidHealth(st));
    for (const x of drives) hl = zWorst(hl, x.missing ? "warn" : !x.healthy ? "bad" : "");
    const lv = zNum(r.raid_level);
    return { ...p, kind: "raid", state: st, level: lv == null ? null : Math.round(lv), progress: st !== "ok" && pct > 0 && pct < 100 ? pct : null, drives, health: hl,
      size: p.size || zNum(r.size) || 0, used: p.size ? p.used : zNum(r.used) || 0 };
  };
  const out = [];
  for (const o of zArr(storages, "list", "storages")) {
    const ext = o.extensions || {};
    const h = ext.health;
    let p = { name: zStr(o, "name"), dir: zStr(o, "path"), kind: zStr(o, "type").toLowerCase(), size: zNum(ext.size) || zNum(o.size) || 0, used: zNum(ext.used) || zNum(o.used) || 0,
      health: h === true || /^true$/i.test(String(h)) ? "ok" : h === false || /^false$/i.test(String(h)) ? "bad" : "", state: "", level: null, progress: null, drives: [] };
    const r = raidFor(p.name, p.dir);
    if (r) p = withRaid(p, r);
    else {
      // the drives it is on: a partition mounted at its folder, or named after it; the system storage is /DATA
      p.drives = dl.filter((x) => (p.kind === "system" && x.o.model === "System") || zArr(x.o.children).some((ch) => {
        const mp = ch.mount_point || "";
        return (mp && (mp === p.dir || (p.kind === "system" && mp === "/DATA"))) || (ch.storage_name && ch.storage_name === p.name);
      })).map((x) => x.d);
      for (const x of p.drives) if (!x.healthy) p.health = zWorst(p.health, "bad");
    }
    if (p.name || p.dir) out.push(p);
  }
  // a RAID ZimaOS has but doesn't list as a storage (not mounted yet)
  rl.forEach((r, i) => { if (!used.has(i)) out.push(withRaid({ name: zStr(r, "name"), dir: zStr(r, "mount_point"), kind: "raid", size: 0, used: 0, health: "" }, r)); });
  return out;
}
async function zStorages() {
  let st;
  try {
    st = await zGet("/v2/local_storage/storages", "GET", null, 15);
  } catch (e) {
    if (e.message !== Z_NOT) throw e;
    // older ZimaOS: volumes and the storage pool
    const drives = await zDrives().catch(() => []);
    const vols = zArr(await zGet("/v1/storage?system=show", "GET", null, 15), "list").flatMap((disk) => {
      const dn = zStr(disk, "disk_name", "model") || String(disk.path || "").split("/").pop();
      return zArr(disk.children).map((c) => ({ label: zStr(c, "label") || String(c.mount_point || "").split("/").pop() || "Volume", mount: c.mount_point || "", path: c.path || "", fs: c.type || "",
        size: zNum(c.size) || 0, used: zNum(c.used) || 0, disk: dn }));
    }).filter((v) => v.mount && v.fs !== "swap" && v.mount !== "/boot/efi");
    let pools = [];
    try { pools = zArr(await zGet("/v2/local_storage/merge"), "list").filter((m) => m.mount_point); } catch (e2) { if (e2.fix) throw e2; }
    return vols.map((v) => {
      const d = zDriveFor(v.path, drives);
      return { name: v.label, dir: v.mount, kind: v.fs, size: v.size, used: v.used, health: !d ? "" : d.ok ? "ok" : "bad", state: "", drives: d ? [{ name: d.name, model: d.model, size: d.size, healthy: d.ok, missing: false, temp: d.temp, hours: null }] : [] };
    }).concat(pools.map((m) => ({ name: "Storage pool", dir: m.mount_point, kind: "pool", size: 0, used: 0, health: "", state: zArr(m.source_volume_uuids).length ? zArr(m.source_volume_uuids).length + " drives" : "", drives: [] })));
  }
  return zBuildStorages(st, await zOpt("/v2/local_storage/raid?all=true"), await zOpt("/v2/local_storage/disk"));
}
async function zUsb() {
  const list = zArr(await zGet("/v1/disks/usb"), "list").map((u) => ({ name: u.name || "", model: String(u.model || "").trim(), size: zNum(u.size) || 0,
    parts: zArr(u.children).map((c) => ({ name: c.name || "", mount: c.mount_point || "", size: zNum(c.size) || 0, avail: zNum(c.avail) || 0 })).filter((p) => p.mount) }));
  let auto = null;
  try { auto = /^true$/i.test(String(await zGet("/v1/usb/usb-auto-mount"))); } catch (e) { if (e.fix) throw e; }
  return { list, auto };
}

// ----- Shares: ZimaOS 1.8's Files service (/v2_1/files), else /v1/samba -----
const zShares = async () => zV2or1(() => zGet("/v2_1/files/share"), () => zGet("/v1/samba/shares")).then((d) =>
  zArr(d, "list", "shares").map((o) => ({ id: zStr(o, "id"), path: o.path || "", anonymous: o.anonymous !== false, name: zStr(o, "name") })).filter((x) => x.path));
const zConns = async () => zV2or1(() => zGet("/v2_1/files/connect"), () => zGet("/v1/samba/connections")).then((d) =>
  zArr(d, "list").map((o) => ({ id: zStr(o, "id"), host: o.host || "", port: zStr(o, "port") || "445", user: o.username || "", mount: o.mount_point || "" })).filter((x) => x.host));

// ----- Alerts: ZimaOS's dashboard cards (/v2/message_bus/ysk), plus /v2/users/events where it exists -----
function zYsk(d) {
  return zArr(d, "list", "cards").map((c) => {
    const ct = c.content || {};
    const iw = ct.bodyIconWithText ? zStr(ct.bodyIconWithText, "description") : "";
    const list = zArr(ct.bodyList).map((li) => [zStr(li, "description"), zStr(li, "rightText")].filter(Boolean).join(": ")).filter(Boolean);
    const pr = ct.bodyProgress || null;
    const msg = [iw, list.slice(0, 6).join("\n"), pr ? zStr(pr, "label") : ""].filter(Boolean).join("\n");
    const id = zStr(c, "id"), title = zStr(ct, "titleText", "title");
    return id || title ? { uuid: id, source: "", title: title || "ZimaOS", message: msg, time: 0, ysk: true, progress: pr ? zNum(pr.progress) : null } : null;
  }).filter(Boolean);
}
function zEventsOld(d) {
  return zArr(d, "list", "events").map((e) => {
    const props = {};
    let p = e.properties;
    if (typeof p === "string") p = jparse(p);
    if (Array.isArray(p)) p.forEach((x) => { if (x) props[x.name] = String(x.value == null ? "" : x.value); });
    else if (p && typeof p === "object") Object.keys(p).forEach((k) => (props[k] = String(p[k])));
    const name = zStr(e, "name");
    const title = props["casaos-ui:title"] || props.title || zCap(name.replace(/^[^:]*:/, "").replace(/[:_-]/g, " ").trim());
    const msg = props["casaos-ui:message-1"] || props.message || Object.keys(props).filter((k) => !k.startsWith("casaos-ui:")).slice(0, 3).map((k) => props[k]).join(" \u00B7 ");
    let t = zNum(e.timestamp) || 0;
    if (t > 0 && t < 1e11) t *= 1000;
    return { uuid: zStr(e, "uuid", "event_uuid"), source: zStr(e, "source_id", "sourceID"), title, message: msg, time: t, ysk: false, progress: null };
  }).filter((x) => x.uuid || x.title).sort((a, b) => b.time - a.time);
}
async function zEvents() {
  let cards = null;
  try { cards = zYsk(await zGet("/v2/message_bus/ysk")); } catch (e) { if (e.message !== Z_NOT) throw e; }
  let old = [];
  try { old = zEventsOld(await zGet("/v2/users/events")); } catch (e) { if (e.message !== Z_NOT || cards == null) throw e; }
  return (cards || []).concat(old);
}

// ----- Apps tab -----
const zMods = async () => zArr(await zGet("/v2/mod_management/modules"), "list").map((m) => {
  const ui = m.ui || {};
  const name = zStr(m, "name");
  return name ? { name, title: zText(ui.title) || zText(m.title) || zCap(name), icon: ui.icon || "", entry: ui.entry || "" } : null;
}).filter(Boolean);
const zAbs = (x, base) => (!x ? "" : /^https?:\/\//i.test(x) ? x : base.replace(/\/+$/, "") + (x.startsWith("/") ? "" : "/") + x);
async function zAddModules(names) {
  const base = zBase();
  const mods = (await zMods()).filter((m) => names.includes(m.name) && m.entry);
  const logos = await Promise.all(mods.map((m) => autoLogo([m.title, m.name], zAbs(m.icon, base))));
  const data = loadData();
  const used = new Set(getServices(true).map((s) => s.name.trim().toLowerCase()));
  const t = Date.now();
  mods.forEach((m, n) => {
    const url = zAbs(m.entry, base);
    const um = url.match(/^https?:\/\/[^/:]+(?::(\d+))?/i);
    const item = { id: `c:${t}-m${n}`, name: uniqueName(m.title, used), port: (um && um[1]) || "", icon: "\uD83E\uDDE9", logo: logos[n] || "", custom: true, url };
    used.add(item.name.toLowerCase());
    data.custom.push(item);
    clearLogoFail(item.logo);
  });
  saveData(data);
  return mods.length;
}

// ----- One app: details and its compose file -----
function zDetailOut(d, ctrs) {
  const o = d && typeof d === "object" ? d : {};
  const comp = o.compose || {};
  const sv = comp.services;
  const svcs = Array.isArray(sv) ? sv : sv && typeof sv === "object" ? Object.keys(sv).map((k) => ({ name: k, ...sv[k] })) : [];
  const uniq = (a) => a.filter((x, i) => x && a.indexOf(x) === i);
  const ports = uniq(svcs.flatMap((s) => zArr(s.ports).map((p) => {
    if (typeof p === "string") return p;
    if (!p || typeof p !== "object") return "";
    const pub = zStr(p, "published"), tgt = zStr(p, "target"), pr = zStr(p, "protocol") || "tcp";
    return tgt ? (pub ? pub + " \u2192 " + tgt : tgt) + (pr !== "tcp" ? "/" + pr : "") : "";
  })));
  const folders = uniq(svcs.flatMap((s) => zArr(s.volumes).map((v) => {
    if (typeof v === "string") return v.replace(":", " \u2192 ");
    const src = v ? zStr(v, "source") : "", tgt = v ? zStr(v, "target") : "";
    return tgt ? (src ? src + " \u2192 " + tgt : tgt) : "";
  })));
  const env = [];
  svcs.forEach((s) => {
    const e = s.environment;
    const pairs = Array.isArray(e) ? e.map((x) => [String(x).split("=")[0], String(x).includes("=") ? String(x).slice(String(x).indexOf("=") + 1) : ""]) : e && typeof e === "object" ? Object.keys(e).map((k) => [k, e[k] == null ? "" : String(e[k])]) : [];
    pairs.forEach((p) => { if (!env.some((q) => q[0] === p[0])) env.push(p); });
  });
  const co = ctrs && typeof ctrs === "object" && !Array.isArray(ctrs) ? ctrs : null;
  const list = co && co.containers && typeof co.containers === "object" && !Array.isArray(co.containers) ? Object.values(co.containers) : zArr(ctrs, "containers");
  return { status: zStr(o, "status"), update: !!o.update_available, images: uniq(svcs.map((s) => zStr(s, "image"))), ports, folders,
    env: env.map((p) => [p[0], /KEY|TOKEN|SECRET|PASS/i.test(p[0]) && p[1] ? "\u2022\u2022\u2022\u2022\u2022\u2022" : p[1]]),
    containers: list.map((c) => ({ name: zStr(c, "Name", "name", "Service").replace(/^\//, ""), image: zStr(c, "Image", "image"), state: zStr(c, "State", "state"), health: zStr(c, "Health", "health") })) };
}
const zComposePath = (app) => "/v2/app_management/zimaapp/v2app/files/compose?zimaapp_id=" + enc("zimaapp://v2app/" + app);
// a compose answer to text: YAML as is; JSON (the file itself, or { data: ... }) pretty-printed (JSON is valid YAML too)
function zComposeText(body) {
  const b = String(body || "").trim();
  if (!b.startsWith("{")) return String(body || "").replace(/\r/g, "");
  const j = jparse(b);
  if (!j) return String(body);
  const d = "data" in j && !("services" in j) ? j.data : j;
  if (typeof d === "string") return d.replace(/\r/g, "");
  if (d && typeof d.compose === "string") return d.compose.replace(/\r/g, "");
  if (d && d.compose && typeof d.compose === "object") return JSON.stringify(d.compose, null, 2);
  return JSON.stringify(d, null, 2);
}
async function zCompose(app) {
  const r = await zCall(zComposePath(app), "GET", null, 15, false, { Accept: "application/yaml" });
  if (r.code >= 200 && r.code < 300 && r.body.trim()) return { text: zComposeText(r.body), etag: headerOf(r.headers, "Etag"), v2: true };
  const o = await zCall(`/v2/app_management/compose/${enc(app)}`, "GET", null, 15, false, { Accept: "application/yaml" });
  if (o.code === 404) throw CtrErr(Z_NOT);
  if (o.code >= 400) zData(o);
  return { text: zComposeText(o.body), etag: "", v2: false };
}
// saves a changed compose file: ZimaOS recreates the app with it (its data stays)
async function zSaveCompose(app, c) {
  const h = { "Content-Type": "application/yaml" };
  if (c.v2 && c.etag) h["If-Match"] = c.etag;
  const path = c.v2 ? zComposePath(app) + "&sync=false" : `/v2/app_management/compose/${enc(app)}?check_port_conflict=false`;
  const r = await zCall(path, "PUT", c.text, 300, true, h);
  if (!r) return;
  if (r.code === 404 || r.code === 405) throw CtrErr(Z_NOT);
  if (r.code === 412) throw CtrErr("The app's settings changed in ZimaOS meanwhile. Open Edit settings again.");
  try {
    zData(r);
  } catch (e) {
    if (/invalid user override/.test(e.message)) throw CtrErr("ZimaOS can't apply changes to this app's file. Change it in ZimaOS's app settings.");
    throw e;
  }
}

// The page's ZimaOS panel asks here (rpc op "zp"); the answer: { ok, v } or { ok: false, msg, missing }
async function zPanelOp(d) {
  const a = d.a || {};
  const bodyJ = (o) => JSON.stringify(o);
  switch (d.what) {
    case "info": return zInfo();
    case "ota": return zOta();
    case "otaInstall": return zGet("/v2/installer/install", "POST", "", 60);
    case "otaReset": return zGet("/v2/installer/reset", "PUT", "", 20);
    case "otaBeta": return zGet("/v2/installer/beta-subscription?status=" + (a.on ? "enable" : "disable"), "PUT", "", 20);
    case "health": return zHealth();
    case "zt": return zZt();
    case "ztSet": return zGet(`/v2/casaos/zt/${enc(a.id)}/status`, "PUT", bodyJ({ status: a.on ? "online" : "offline" }), 20);
    case "log": return zLog();
    case "storage": return zStorages();
    case "usb": return zUsb();
    case "eject": return zGet("/v1/disks/usb", "DELETE", bodyJ({ mount_point: a.mount }), 30);
    case "usbAuto": return zGet("/v1/usb/usb-auto-mount", "PUT", bodyJ({ state: a.on ? "on" : "off" }));
    case "shares": return zShares();
    case "shareAdd": return zV2or1(
      () => zGet("/v2_1/files/share", "POST", bodyJ({ name: String(a.path).replace(/\/+$/, "").split("/").pop(), path: a.path, anonymous: true }), 20),
      () => zGet("/v1/samba/shares", "POST", bodyJ([{ path: a.path, anonymous: true }]), 20));
    case "shareDel": return zV2or1(() => zGet(`/v2_1/files/share/${enc(a.id)}`, "DELETE", null, 20), () => zGet(`/v1/samba/shares/${enc(a.id)}`, "DELETE", null, 20));
    case "conns": return zConns();
    case "connAdd": {
      const b = bodyJ({ host: a.host, port: a.port || "445", username: a.user, password: a.pass });
      return zV2or1(() => zGet("/v2_1/files/connect", "POST", b, 30), () => zGet("/v1/samba/connections", "POST", b, 30));
    }
    case "connDel": return zV2or1(() => zGet(`/v2_1/files/connect/${enc(a.id)}`, "DELETE", null, 20), () => zGet(`/v1/samba/connections/${enc(a.id)}`, "DELETE", null, 20));
    case "events": return zEvents();
    case "eventDel": return a.ysk ? zGet(`/v2/message_bus/ysk/${enc(a.uuid)}`, "DELETE") : zGet(`/v2/users/event/${enc(a.uuid)}`, "DELETE");
    case "mods": {
      const base = zBase();
      const taken = new Set(getServices(true).map((s) => String(s.url || "").replace(/\/+$/, "")));
      return (await zMods()).filter((m) => m.entry).map((m) => ({ ...m, url: zAbs(m.entry, base), has: taken.has(zAbs(m.entry, base).replace(/\/+$/, "")) }));
    }
    case "modsAdd": { statusDirty = true; return { n: await zAddModules(a.names || []), reload: true }; }
    case "sources": return zArr(await zGet("/v2/app_management/appstore"), "list").map((o) => ({ id: zStr(o, "id"), url: zStr(o, "url") })).filter((x) => x.url);
    case "sourceAdd": return zGet("/v2/app_management/appstore?url=" + enc(a.url), "POST", "", 120);
    case "sourceDel": return zGet(`/v2/app_management/appstore/${enc(a.id)}`, "DELETE", null, 30);
    case "globals": return zArr(await zGet("/v2/app_management/global"), "list").map((o) => ({ key: zStr(o, "key"), value: o.value == null ? "" : String(o.value), desc: zStr(o, "description") })).filter((x) => x.key);
    case "globalSet": return zGet(`/v2/app_management/global/${enc(a.key)}`, "PUT", bodyJ({ key: a.key, value: a.value }));
    case "updateAll": {
      const cache = await loadCtrs(true);
      if (cache.err) throw CtrErr(cache.err.msg);
      const list = cache.list.filter((x) => x.controllable && cache.updates.includes(String(x.storeId || x.id).toLowerCase()));
      let ok = 0;
      const failed = [];
      for (const x of list) {
        try { zData(await zCall(`/v2/app_management/compose/${enc(x.id)}`, "PATCH", "", 300, true)); ok++; } catch (e) { failed.push(x.title); }
      }
      statusDirty = true;
      await loadCtrs(true);
      return { msg: !list.length ? "No app updates waiting" : failed.length ? "Started " + ok + ". Couldn't update: " + failed.join(", ") : ok + " update" + (ok === 1 ? "" : "s") + " started. ZimaOS pulls the new versions in the background." };
    }
    case "detail": {
      const det = await zGet(`/v2/app_management/compose/${enc(a.app)}`, "GET", null, 15);
      const c = await zOpt(`/v2/app_management/compose/${enc(a.app)}/containers`);
      return zDetailOut(det, c);
    }
    case "compose": return zCompose(a.app);
    case "composeSave": {
      await zSaveCompose(a.app, a.c);
      statusDirty = true;
      await sleepMs(2000);
      await loadCtrs(true);
      return { msg: (a.title || a.app) + ": new settings saved. ZimaOS recreates the app; its data stays." };
    }
  }
  throw CtrErr("Unknown request");
}



// ---------- 4.0 look for older installs (once) ----------
let NEW_LOOK = false;
function migrate40() {
  try {
    if (DATA_READONLY) return false;
    const st = readStore();
    if (st.settings.v4look) return false;
    const old = st.servers.some((x) => x.settings && x.settings.serverHost);
    st.settings = { ...st.settings, v4look: true };
    let switched = false;
    if (st.settings.style !== "glass" && st.settings.style !== "plate") {
      st.settings.style = "plate";
      switched = old;
    }
    writeStore(st);
    applySettings();
    return switched;
  } catch (e) {
    return false;
  }
}

// ==================== 4.0: the setup guide (first run, Add server, Settings > About > Set up again) ====================
// It saves as it goes: the server is saved after the address step, then the login, Monitoring, buttons and look.
// Names a server type usually answers to on the home network (Bonjour), for "Find my server"
const WZ_NAMES = {
  zimaos: ["zimaos", "zima", "casaos", "zimacube", "zimaboard"],
  truenas: ["truenas"],
  unraid: ["tower"],
  synology: ["diskstation", "synology", "ds"],
  omv: ["openmediavault", "omv"],
  proxmox: ["pve", "proxmox"],
  linux: ["raspberrypi", "ubuntu", "debian", "server", "homeserver", "nas"],
};
// what a server's own web page says about it
function wzDetect(body, headers, port) {
  const b = String(body || "").slice(0, 20000);
  const h = JSON.stringify(headers || {});
  if (/zimaos|zima\s?os|icewhale|casaos/i.test(b)) return "zimaos";
  if (/proxmox/i.test(b) || /pve-api-daemon/i.test(h) || port === 8006) return /proxmox|pve/i.test(b + h) ? "proxmox" : "";
  if (/truenas|freenas|ixsystems/i.test(b)) return "truenas";
  if (/unraid|limetech/i.test(b)) return "unraid";
  if (/synology|diskstation|webman/i.test(b) || /synology/i.test(h)) return "synology";
  if (/openmediavault/i.test(b)) return "omv";
  return "";
}
async function wzTry(url, timeout = 3) {
  try {
    const r = await http(url, { timeout, follow: true });
    return { url, code: r.code, type: wzDetect(r.body, r.headers, Number((url.match(/:(\d+)\//) || [])[1])), body: r.body.slice(0, 300) };
  } catch (e) {
    return null;
  }
}
async function wzFind(platform) {
  const types = platform && WZ_NAMES[platform] ? [platform] : Object.keys(WZ_NAMES);
  const tries = [];
  for (const t of types) {
    for (const n of WZ_NAMES[t]) {
      const host = n + ".local";
      if (t === "proxmox") tries.push({ host, url: `https://${host}:8006/`, t });
      else if (t === "synology") tries.push({ host, url: `http://${host}:5000/`, t });
      else tries.push({ host, url: `http://${host}/`, t });
      if (t === "linux") tries.push({ host, url: `http://${host}:61208/api/4/system`, t, glances: true });
    }
  }
  const seen = {};
  const res = await inPoolAll(tries, 8, async (x) => {
    const r = await wzTry(x.url, 3);
    if (!r) return null;
    return { host: x.host, type: r.type || (x.glances ? "" : x.t === "linux" ? "" : x.t), glances: !!x.glances && r.code < 300 };
  });
  const out = [];
  for (const r of res) {
    if (!r) continue;
    const k = r.host;
    if (seen[k]) { if (!seen[k].type && r.type) seen[k].type = r.type; if (r.glances) seen[k].glances = true; continue; }
    seen[k] = r;
    out.push(r);
  }
  return out;
}
// like Promise.all with at most n at once
async function inPoolAll(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  const worker = async () => {
    while (i < items.length) {
      const k = i++;
      try { out[k] = await fn(items[k]); } catch (e) { out[k] = null; }
    }
  };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, worker));
  return out;
}
// the settings the guide builds for a server: { host, scheme, port, platform, failoverHost }
function wzOwn(d) {
  return cleanSettings({
    ...SAVED, serverHost: String(d.host || ""), serverScheme: d.scheme || "", serverPort: d.port || "", platform: d.platform || "none",
    failover: !!d.failoverHost, failoverHost: d.failoverHost || "", proxmoxNode: "", baseUrl: "", username: "", diskMounts: [], networkInterface: "",
    portainerUrl: "", portainerEnv: "", ...Object.fromEntries(PLATFORM_KEYS.map((k) => [PLATFORMS[k].url, ""])),
  });
}
async function wzOp(d) {
  switch (d.op) {
    case "p.wzFind":
      return { ok: true, list: await wzFind(d.platform) };
    case "p.wzProbe": {
      // does anything answer at this address, and what kind of server is it?
      const own = wzOwn(d);
      if (!serverHostOf(own)) return { ok: false, msg: "Type your server's IP address or name." };
      const P = own.platform;
      const urls = [serverUrlOf(own, P), `http://${own.serverHost}/`, `https://${own.serverHost}:8006/`, `http://${own.serverHost}:5000/`];
      const res = await Promise.all([...new Set(urls.map((u) => u.replace(/\/?$/, "/")))].map((u) => wzTry(u, 4)));
      const hit = res.find((r) => r && r.code);
      const type = (res.find((r) => r && r.type) || {}).type || "";
      const gl = await glancesRequest({ ...own, monitoring: true, baseUrl: "", username: "", apiVersion: 4 }, "quicklook", "", 4).then(() => 4)
        .catch(() => glancesRequest({ ...own, monitoring: true, baseUrl: "", username: "", apiVersion: 3 }, "quicklook", "", 4).then(() => 3).catch(() => 0));
      return { ok: true, answered: !!hit || !!gl, type, glances: gl, url: serverUrlOf(own, P) };
    }
    case "p.wzSave": {
      // first run / set up again: this server; Add server: a new one, shown at once
      const own = wzOwn(d);
      if (!serverHostOf(own)) return { ok: false, msg: "Type your server's IP address or name." };
      const keys = { serverHost: own.serverHost, serverScheme: own.serverScheme, serverPort: own.serverPort, platform: own.platform, failover: own.failover, failoverHost: own.failoverHost };
      const name = String(d.name || "").trim().slice(0, 20);
      if (d.mode === "add" && !d.id) {
        const id = addServer(name || "SERVER", keys);
        setCurrentServer(id);
        applySettings();
        return { ok: true, id, server: 1 };
      }
      const data = loadData();
      data.settings = { ...data.settings, ...keys };
      if (name) data.title = name;
      saveData(data);
      applySettings();
      for (const k of Object.keys(PLATE)) delete PLATE[k];
      statusDirty = true;
      return { ok: true, id: CUR, reload: true, title: getTitle() };
    }
    case "p.wzLogin": {
      const P = SET.platform;
      if (!DRIVERS[P]) return { ok: false, msg: "This server type has no login." };
      const user = String(d.user || "").trim();
      const pass = String(d.pass || "");
      if (!user || !pass) return { ok: false, msg: "Type the user name and password." };
      let r = await DRIVERS[P](null, user, pass, platformBase(P), SET);
      if (!r.ok && r.net && failoverReady(SAVED)) {
        const fo = viaFailover(SAVED);
        const r2 = await DRIVERS[P](null, user, pass, platformBase(P, fo), fo);
        if (r2.ok || !r2.net) r = r2;
      }
      if (!r.ok) return { ok: false, msg: r.msg || T("The login didn't work.") };
      Keychain.set(loginKeys(P).user, user);
      Keychain.set(loginKeys(P).pass, pass);
      dropSessions();
      CTRS = null;
      return { ok: true, msg: r.msg || "" };
    }
    case "p.wzHelper": {
      // Linux / OpenMediaVault: a key and the setup command on the clipboard
      // the key is made on the page (crypto.getRandomValues), as in Settings
      if (!kcHas(helperKey())) {
        if (!/^[a-f0-9]{32,128}$/.test(String(d.key || ""))) return { ok: false, msg: "Couldn't make a key. Try again." };
        Keychain.set(helperKey(), d.key);
      }
      const cmd = helperSetupScript(Keychain.get(helperKey()), helperPort(SET));
      Pasteboard.copy(cmd);
      return { ok: true, port: helperPort(SET), head: cmd.split("\n").slice(0, 3).join("\n") + "\n..." };
    }
    case "p.wzHelperCheck": {
      if (!kcHas(helperKey())) return { ok: false, msg: "Copy the setup command first." };
      const code = await helperCall(helperBase(), Keychain.get(helperKey()), "/health", "GET");
      if (code === 200) { HELPER_V = {}; return { ok: true, msg: T("The helper answers.") }; }
      if (code === 401) return { ok: false, msg: T("The helper answers but refused the key. Run the setup command again.") };
      return { ok: false, msg: T("No answer from the helper yet. Paste the command in an SSH session on the server, press Enter, then check again.") };
    }
    case "p.wzMon": {
      const data = loadData();
      data.settings = { ...data.settings, monitoring: !!d.on, ...(d.api ? { apiVersion: Number(d.api) === 3 ? 3 : 4 } : {}) };
      saveData(data);
      applySettings();
      for (const k of Object.keys(PLATE)) delete PLATE[k];
      return { ok: true, reload: true };
    }
    case "p.wzLook": {
      const data = loadData();
      const look = {};
      if (["plate", "classic", "glass"].includes(d.style)) look.style = d.style;
      if (d.accent != null && Object.keys(ACCENTS).includes(d.accent)) look.accent = d.accent;
      data.settings = { ...data.settings, ...look };
      saveData(data);
      applySettings();
      return { ok: true, reload: true };
    }
    case "p.wzAlerts": {
      const data = loadData();
      const watch = new Set(SAVED.alertWatch || []);
      if (d.on) watch.add(CUR); else watch.delete(CUR);
      data.settings = { ...data.settings, alerts: d.on ? true : SAVED.alerts, alertWatch: [...watch] };
      saveData(data);
      applySettings();
      return { ok: true };
    }
    case "p.wzDone": {
      const data = loadData();
      data.settings = { ...data.settings, tipsSeen: true };
      saveData(data);
      applySettings();
      return { ok: true, reload: true };
    }
    case "p.wzState": {
      // what the guide shows when it opens on a server that's set up already
      return { ok: true, s: { name: getTitle(), host: SAVED.serverHost, scheme: SAVED.serverScheme, port: SAVED.serverPort, platform: SAVED.platform, failoverHost: SAVED.failover ? SAVED.failoverHost : "",
        monitoring: SAVED.monitoring, style: SAVED.style, accent: SAVED.accent, language: SAVED.language, hasLogin: PLATFORMS[SAVED.platform] ? hasLogin(SAVED.platform) : false,
        alerts: SAVED.alerts && (SAVED.alertWatch || []).includes(CUR), lang: langCode() } };
    }
  }
  return { ok: false, msg: "Unknown request" };
}

const I18N_KEYS = [];
const I18N_DATA = {};

// The 4.0 page parts: their CSS (with the Graphite look's display face, Barlow Semi Condensed, SIL Open Font License)
// and their code. Both are String.raw: no backticks and no dollar-brace inside.
const LIVE_PRO_CSS = String.raw`
/* ==================== 4.0: shared tokens (every look) ==================== */
:root{--ink:#fff;--ink2:rgba(255,255,255,.68);--ink3:rgba(255,255,255,.44);--line:rgba(255,255,255,.1);--line2:rgba(255,255,255,.16);
  --well:rgba(255,255,255,.06);--raise:rgba(255,255,255,.1);--raise2:rgba(255,255,255,.16);--sheet:var(--panel2);--group:rgba(255,255,255,.06);
  --ok:#34e0a1;--warn:#ffb454;--stop:#ff5d73;--info:#5ac8fa;--ok-ink:#04170e;--warn-ink:#1d1200;--stop-ink:#fff;
  --r:14px;--r2:20px;--tabh:56px;--mono:ui-monospace,"SF Mono",Menlo,monospace;--disp:-apple-system,system-ui,sans-serif;
  --ease:cubic-bezier(.2,.9,.3,1);--spring2:cubic-bezier(.32,1.4,.5,1)}
body.sharp{--r:6px;--r2:8px}
/* icons: one stroke family, drawn on a 24 grid */
svg.i{width:22px;height:22px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;display:block}
svg.i circle,svg.i path,svg.i rect{stroke-width:inherit;fill:none}
svg.i.s{width:18px;height:18px}
svg.i.xs{width:14px;height:14px;stroke-width:2}
.mono{font-family:var(--mono);font-size:.92em;letter-spacing:0}
.tn{font-variant-numeric:tabular-nums}
.vh{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
::selection{background:color-mix(in srgb,var(--acc) 40%,transparent)}
input,textarea{caret-color:var(--acc)}

/* status lamps */
.lamp{display:inline-block;width:9px;height:9px;border-radius:50%;flex:none;background:#59616b;box-shadow:inset 0 -1px 1px rgba(0,0,0,.45),0 0 0 2px rgba(0,0,0,.28)}
.lamp.ok{background:radial-gradient(circle at 40% 35%,#9ff2c8 0,var(--ok) 55%);box-shadow:inset 0 -1px 1px rgba(0,0,0,.3),0 0 0 2px rgba(0,0,0,.28),0 0 7px color-mix(in srgb,var(--ok) 55%,transparent)}
.lamp.warn{background:radial-gradient(circle at 40% 35%,#ffe9a6 0,var(--warn) 55%);box-shadow:inset 0 -1px 1px rgba(0,0,0,.3),0 0 0 2px rgba(0,0,0,.28),0 0 7px color-mix(in srgb,var(--warn) 50%,transparent)}
.lamp.stop{background:radial-gradient(circle at 40% 35%,#ffb3ad 0,var(--stop) 55%);box-shadow:inset 0 -1px 1px rgba(0,0,0,.3),0 0 0 2px rgba(0,0,0,.28),0 0 7px color-mix(in srgb,var(--stop) 50%,transparent)}
.lamp.info{background:radial-gradient(circle at 40% 35%,#c5dcff 0,var(--acc) 55%)}

/* skeleton while something loads */
.skel{display:block;height:12px;border-radius:6px;background:linear-gradient(90deg,var(--well) 0,var(--raise2) 40%,var(--well) 80%);background-size:300% 100%;animation:skel 1.4s linear infinite}
@keyframes skel{from{background-position:100% 0}to{background-position:-200% 0}}
.skrow{display:flex;align-items:center;gap:12px;padding:14px 16px}
.skrow .skel.c{width:34px;height:34px;border-radius:10px;flex:none}

/* ---------- tab bar (Overview / Control / Servers) ---------- */
main{padding-bottom:calc(env(safe-area-inset-bottom,0px) + var(--tabh) + 40px)}
#tabbar{position:fixed;left:0;right:0;bottom:0;z-index:9;display:flex;justify-content:space-around;align-items:flex-start;
  height:calc(var(--tabh) + env(safe-area-inset-bottom,0px));padding:6px 10px env(safe-area-inset-bottom,0px);
  background:color-mix(in srgb,var(--bg) 82%,transparent);-webkit-backdrop-filter:blur(20px) saturate(160%);backdrop-filter:blur(20px) saturate(160%);
  border-top:1px solid var(--line)}
#tabbar button{flex:1;max-width:130px;display:flex;flex-direction:column;align-items:center;gap:3px;min-height:46px;padding:4px 0 0;border:0;background:none;
  color:var(--ink3);font:600 10px/1.1 -apple-system,system-ui,sans-serif;letter-spacing:.02em;transition:color .2s}
#tabbar button svg.i{width:24px;height:24px}
#tabbar button[aria-selected="true"]{color:var(--acc)}
#tabbar button .bdg{position:absolute;margin:-2px 0 0 18px;min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:var(--stop);color:#fff;font-size:10px;font-weight:700;line-height:16px;text-align:center}
#tabbar button .bdg:empty{display:none}
body.nav-hide #tabbar{display:none}
.tabv{display:none;position:relative;min-height:100vh;padding:calc(env(safe-area-inset-top,0px) + 56px) 16px calc(env(safe-area-inset-bottom,0px) + var(--tabh) + 40px);flex-direction:column;gap:18px}
body.t-ctl main,body.t-srv main{display:none}
body.t-ctl #vctl,body.t-srv #vsrv{display:flex}
.tabv.tin{animation:tabin .28s var(--ease)}
@keyframes tabin{from{opacity:0;transform:translateY(6px)}}

/* large title row of a view */
.vhd{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;min-height:44px}
.vhd h2{font:700 30px/1.05 var(--disp);letter-spacing:.005em;margin:0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vhd .sub{display:block;font:600 12px/1.3 -apple-system,system-ui,sans-serif;color:var(--ink2);margin-top:4px;letter-spacing:.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vhd .acts{display:flex;gap:6px;flex:none}
.ibtn{width:44px;height:44px;border-radius:22px;border:0;padding:0;display:flex;align-items:center;justify-content:center;background:var(--raise);color:var(--ink)}
.ibtn:active{background:var(--raise2)}
.ibtn:disabled{opacity:.35}

/* segmented control / chip row */
.segc{display:flex;gap:2px;padding:2px;border-radius:10px;background:var(--well);overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.segc::-webkit-scrollbar{display:none}
.segc button{flex:1 0 auto;min-height:34px;padding:0 14px;border:0;border-radius:8px;background:none;color:var(--ink2);font:600 13px/1 -apple-system,system-ui,sans-serif;white-space:nowrap}
.segc button[aria-selected="true"]{background:var(--raise2);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.35)}
.chips{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding:1px}
.chips::-webkit-scrollbar{display:none}
.chips button{flex:none;min-height:34px;padding:0 13px;border-radius:17px;border:1px solid var(--line2);background:none;color:var(--ink2);font:600 13px/1 -apple-system,system-ui,sans-serif;white-space:nowrap}
.chips button[aria-pressed="true"]{background:var(--ink);color:var(--bg);border-color:transparent}

/* inset grouped lists (iOS) */
.grp4{display:flex;flex-direction:column;gap:6px}
.grp4>h3{margin:0 16px;font:600 12px/1.3 var(--disp);letter-spacing:.12em;text-transform:uppercase;color:var(--ink3)}
.grp4>.note{margin:0 16px;font-size:12px;line-height:1.4;color:var(--ink3)}
.lst{border-radius:var(--r);background:var(--group);overflow:hidden}
.row{position:relative;display:flex;align-items:center;gap:12px;min-height:52px;padding:10px 16px;color:var(--ink);text-decoration:none;width:100%;border:0;background:none;text-align:left;font:inherit}
.row+.row::before{content:"";position:absolute;top:0;left:16px;right:0;height:1px;background:var(--line)}
.row.ico+.row::before,.row+.row.ico::before{left:62px}
button.row:active,a.row:active,.row.tap:active{background:var(--raise)}
.row .rt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.row .rt b{font-size:16px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row .rt span{font-size:12.5px;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row .rt span.wrap{white-space:normal}
.row .rv{flex:none;font-size:14px;color:var(--ink2);text-align:right;max-width:46%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row .chev{flex:none;color:var(--ink3)}
.row.red{color:var(--stop)}
.row.blue{color:var(--acc)}
.row.dis{opacity:.4;pointer-events:none}
.row .ic2{width:34px;height:34px;flex:none;border-radius:9px;display:flex;align-items:center;justify-content:center;background:var(--raise);color:var(--ink)}
.row .ic2 img{width:26px;height:26px;object-fit:contain}
.row .ic2.ok{color:var(--ok)}.row .ic2.stop{color:var(--stop)}.row .ic2.warn{color:var(--warn)}.row .ic2.blue{color:var(--acc)}
.tag{display:inline-flex;align-items:center;gap:5px;height:20px;padding:0 7px;border-radius:5px;font:700 10.5px/1 var(--disp);letter-spacing:.08em;text-transform:uppercase;background:var(--raise);color:var(--ink2);white-space:nowrap}
.tag.ok{background:color-mix(in srgb,var(--ok) 20%,transparent);color:var(--ok)}
.tag.warn{background:var(--warn);color:var(--warn-ink)}
.tag.stop{background:color-mix(in srgb,var(--stop) 22%,transparent);color:var(--stop)}
.tag.blue{background:color-mix(in srgb,var(--acc) 22%,transparent);color:var(--acc)}
.empty4{padding:28px 20px;text-align:center;color:var(--ink2);font-size:14px;line-height:1.45}
.empty4 svg.i{width:34px;height:34px;margin:0 auto 10px;color:var(--ink3)}

/* buttons */
.b4{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:0 18px;border:0;border-radius:var(--r);background:var(--raise);color:var(--ink);
  font:600 16px/1 -apple-system,system-ui,sans-serif;text-decoration:none}
.b4:active{background:var(--raise2)}
.b4.pri{background:var(--acc);color:var(--acc-ink)}
.b4.pri:active{filter:brightness(.9)}
.b4.red{background:var(--stop);color:var(--stop-ink)}
.b4.ghost{background:none;color:var(--acc)}
.b4.wide{width:100%}
.b4:disabled{opacity:.4}
.b4.busy{pointer-events:none;opacity:.7}
.brow{display:flex;gap:10px}
.brow .b4{flex:1}

/* action tiles: the main actions of a sheet */
.atiles{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.atile{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:70px;padding:8px 4px;border:0;border-radius:var(--r);background:var(--raise);color:var(--ink);font:600 12px/1.15 -apple-system,system-ui,sans-serif;text-align:center}
.atile:active{background:var(--raise2)}
.atile.ok{color:var(--ok)}.atile.stop{color:var(--stop)}.atile.blue{color:var(--acc)}.atile.warn{color:var(--warn)}
.atile.armed{background:var(--stop);color:var(--stop-ink)}
.atile:disabled{opacity:.35}

/* ---------- sheets (bottom sheets over the page) ---------- */
#shv{position:fixed;inset:0;z-index:13;display:none;flex-direction:column;justify-content:flex-end;background:rgba(0,0,0,.5);opacity:0;transition:opacity .25s}
#shv.show{display:flex}
#shv.on{opacity:1}
#shv.top{z-index:15}
.sheet{position:relative;max-height:calc(100% - env(safe-area-inset-top,0px) - 56px);display:flex;flex-direction:column;border-radius:var(--r2) var(--r2) 0 0;background:var(--sheet);
  box-shadow:0 -10px 40px rgba(0,0,0,.45);transform:translateY(100%);transition:transform .42s var(--ease);padding-bottom:env(safe-area-inset-bottom,0px)}
#shv.on .sheet{transform:none}
.sheet.full{height:calc(100% - env(safe-area-inset-top,0px) - 56px)}
.sheet .grab{width:38px;height:5px;border-radius:3px;background:var(--line2);margin:7px auto 0;flex:none}
.shh{display:flex;align-items:center;gap:12px;padding:12px 16px 10px;flex:none}
.shh .shi{width:44px;height:44px;flex:none;border-radius:11px;background:var(--raise);display:flex;align-items:center;justify-content:center;overflow:hidden}
.shh .shi img{width:32px;height:32px;object-fit:contain}
.shh .sht{flex:1;min-width:0}
.shh .sht b{display:block;font:700 20px/1.15 var(--disp);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.shh .sht span{display:flex;align-items:center;gap:6px;margin-top:3px;font-size:12.5px;color:var(--ink2);white-space:nowrap;overflow:hidden}
.shh .x{flex:none}
.shb{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:4px 16px 20px;display:flex;flex-direction:column;gap:18px}
.shf{flex:none;display:flex;gap:10px;padding:10px 16px 12px;border-top:1px solid var(--line)}
.shf .b4{flex:1}

/* toast: a banner above the tab bar */
.toast{bottom:calc(env(safe-area-inset-bottom,0px) + var(--tabh) + 14px)}
.toast.t4{display:flex;align-items:center;gap:10px;text-align:left;padding:11px 16px;border-radius:16px;font-size:14px;font-weight:600;line-height:1.3;max-width:min(92vw,420px)}
.toast.t4 .lamp{margin-left:1px}
.toast.t4 .tx{flex:1;min-width:0}

/* logs */
pre.lg4{margin:0;padding:12px;border-radius:var(--r);background:#07080a;color:#d6dbe1;font:11.5px/1.45 var(--mono);white-space:pre-wrap;word-break:break-word;min-height:200px;
  -webkit-user-select:text;user-select:text}
pre.lg4 mark{background:color-mix(in srgb,var(--warn) 55%,transparent);color:inherit;border-radius:2px}
pre.lg4 .le{color:#ff8a80}pre.lg4 .lw{color:#ffd166}
.lgbar{display:flex;gap:8px;align-items:center}
.lgbar .in{flex:1 1 auto;min-width:0;height:40px}
.lgbar .ibtn{flex:none;white-space:nowrap}

/* key / value rows for details */
.kv{display:flex;flex-direction:column}
.kv div{display:flex;gap:12px;padding:9px 16px;font-size:13.5px;align-items:baseline}
.kv div+div{border-top:1px solid var(--line)}
.kv dt{flex:0 0 34%;color:var(--ink2);margin:0}
.kv dd{flex:1;margin:0;min-width:0;word-break:break-word;font-variant-numeric:tabular-nums}

/* ---------- compose editor ---------- */
.ed{position:relative;flex:1 1 auto;min-height:280px;border-radius:var(--r);background:#0a0b0d;border:1px solid var(--line);overflow:hidden}
.ed .gut{position:sticky;left:0;z-index:2;flex:none;align-self:stretch;min-height:100%;padding:12px 8px 12px 10px;text-align:right;color:#4b525a;font:12.5px/1.55 var(--mono);white-space:pre;-webkit-user-select:none;user-select:none;background:#0d0f12;border-right:1px solid var(--line)}
.ed .code{position:relative;flex:1 0 auto;min-width:0}
.ed .gut b{display:block;font-weight:400}
.ed .gut b.bad{color:var(--stop);font-weight:700}
.ed .ar{position:absolute;inset:0;display:flex;align-items:flex-start;overflow:auto;-webkit-overflow-scrolling:touch}
.ed pre,.ed textarea{margin:0;padding:12px 14px;font:12.5px/1.55 var(--mono);white-space:pre;tab-size:2;letter-spacing:0;border:0;min-width:100%;box-sizing:border-box}
.ed pre{position:absolute;inset:0 auto auto 0;color:#d4d9df;pointer-events:none;min-height:100%}
.ed textarea{position:relative;display:block;width:100%;min-height:100%;height:100%;background:none;color:transparent;caret-color:var(--acc);resize:none;outline:none;overflow:hidden}
.ed textarea::selection{background:color-mix(in srgb,var(--acc) 35%,transparent);color:transparent}
.ed .y-k{color:#8fc1ff}.ed .y-s{color:#e8c07a}.ed .y-n{color:#b8e0a4}.ed .y-c{color:#5f6871;font-style:italic}.ed .y-p{color:#7d8791}.ed .y-v{color:#d4d9df}.ed .y-a{color:#d6a8ff}
.edbar{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}
.edbar::-webkit-scrollbar{display:none}
.edbar button{flex:none;min-width:44px;height:38px;padding:0 12px;border:0;border-radius:9px;background:var(--raise);color:var(--ink);font:600 14px/1 var(--mono)}
.edbar button:active{background:var(--raise2)}
.edmsg{font-size:13px;line-height:1.4;padding:10px 12px;border-radius:10px;background:var(--well);color:var(--ink2)}
.edmsg.bad{background:color-mix(in srgb,var(--stop) 16%,transparent);color:#ffb4ae}
.edmsg.ok{background:color-mix(in srgb,var(--ok) 14%,transparent);color:var(--ok)}

/* ---------- search ---------- */
#pal{position:fixed;inset:0;z-index:17;display:none;flex-direction:column;background:rgba(0,0,0,.55);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
#pal.show{display:flex}
#pal .pbox{margin:calc(env(safe-area-inset-top,0px) + 56px) 12px 0;display:flex;flex-direction:column;max-height:calc(100% - env(safe-area-inset-top,0px) - 120px);border-radius:var(--r2);background:var(--sheet);box-shadow:0 20px 60px rgba(0,0,0,.5);overflow:hidden;animation:palin .22s var(--ease)}
@keyframes palin{from{opacity:0;transform:translateY(-10px) scale(.98)}}
#pal .pin{display:flex;align-items:center;gap:10px;padding:0 14px;height:54px;border-bottom:1px solid var(--line)}
#pal .pin input{flex:1;min-width:0;height:100%;border:0;outline:0;background:none;color:var(--ink);font-size:17px}
#pal .pin input::-webkit-search-cancel-button{display:none}
#pal .pres{overflow-y:auto;-webkit-overflow-scrolling:touch;padding:6px 0}
#pal .pres h4{margin:10px 16px 4px;font:600 11.5px/1 var(--disp);letter-spacing:.12em;text-transform:uppercase;color:var(--ink3)}
#pal .row{min-height:46px}
#pal .row.sel{background:var(--raise)}

/* ---------- setup wizard ---------- */
#wz{position:fixed;inset:0;z-index:18;display:none;flex-direction:column;background:var(--bg);overflow:hidden}
#wz.show{display:flex}
#wz .wzt{flex:none;display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 54px) 16px 6px}
#wz .wzt .steps{flex:1;display:flex;gap:4px}
#wz .wzt .steps i{flex:1;height:4px;border-radius:2px;background:var(--line2);transition:background .3s}
#wz .wzt .steps i.on{background:var(--acc)}
#wz .wzb{flex:1 1 auto;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:18px 18px 24px;display:flex;flex-direction:column;gap:20px}
#wz .wzb.wzin{animation:wzin .32s var(--ease)}
#wz .wzb.wzback{animation:wzback .32s var(--ease)}
@keyframes wzin{from{opacity:0;transform:translateX(24px)}}
@keyframes wzback{from{opacity:0;transform:translateX(-24px)}}
#wz h2{font:700 32px/1.05 var(--disp);margin:0;letter-spacing:.005em}
#wz .lead{font-size:16px;line-height:1.45;color:var(--ink2);margin:-8px 0 0}
#wz .wzf{flex:none;display:flex;gap:10px;padding:12px 18px calc(env(safe-area-inset-bottom,0px) + 14px);border-top:1px solid var(--line);background:var(--bg)}
#wz .wzf .b4{flex:1 1 auto;min-width:0;padding:0 14px;white-space:nowrap;font-size:15.5px}
#wz .wzf .b4.ghost{flex:0 0 auto;padding:0 6px}
.fld{display:flex;flex-direction:column;gap:6px}
.fld>label{font:600 12px/1.2 var(--disp);letter-spacing:.12em;text-transform:uppercase;color:var(--ink3);margin-left:4px}
.fld .in{height:50px;border-radius:var(--r);background:var(--group);border:1px solid var(--line)}
.fld .in input{font-size:17px}
.fld .fhint{font-size:12.5px;line-height:1.4;color:var(--ink3);margin:0 4px}
.chk{display:flex;flex-direction:column}
.chk div{display:flex;align-items:flex-start;gap:12px;padding:12px 16px;font-size:15px;line-height:1.35}
.chk div+div{border-top:1px solid var(--line)}
.chk .lamp{margin-top:5px}
.chk small{display:block;color:var(--ink2);font-size:12.5px;margin-top:2px}
.found{display:flex;flex-direction:column;gap:8px}
pre.cmd{margin:0;padding:12px;border-radius:var(--r);background:#07080a;color:#cfd5db;font:11px/1.45 var(--mono);white-space:pre-wrap;word-break:break-all;max-height:140px;overflow:auto}
.langs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.langs button{min-height:48px;border-radius:var(--r);border:1px solid var(--line2);background:var(--group);color:var(--ink);font:600 15px/1 -apple-system,system-ui,sans-serif}
.langs button[aria-pressed="true"]{border-color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc);color:var(--acc)}

/* the plate is the Graphite look's header; other looks keep the Monitoring bar */
.plate{display:none}

/* ==================== Graphite (the 4.0 default look) ==================== */
body.graphite{--bg:#121417;--ink:#e4e7eb;--ink2:#a7aeb7;--ink3:#79818b;--line:rgba(255,255,255,.075);--line2:rgba(255,255,255,.13);
  --well:#0c0e10;--raise:#262a2f;--raise2:#30353b;--group:#1b1e22;--sheet:#1a1d21;--panel:#1a1d21;--panel2:#1a1d21;
  --ok:#31b57a;--warn:#ffc21a;--stop:#ef4136;--info:#3a86f0;--warn-ink:#1a1300;--ok-ink:#03150c;
  --disp:"Barlow Semi Condensed",-apple-system,system-ui,sans-serif;
  --plate:linear-gradient(180deg,#30353b 0%,#272b30 46%,#212428 100%);
  background:linear-gradient(180deg,#16191c 0%,#111316 38%,#0e1012 100%) fixed;color:var(--ink);-webkit-font-smoothing:antialiased}
body.graphite .bg,body.graphite .topfade{display:none}
body.graphite h1{font:700 32px/1 var(--disp);letter-spacing:.01em;color:var(--ink)}
body.graphite main{gap:14px;padding-left:16px;padding-right:16px}
body.graphite header{align-items:flex-end;min-height:48px}
body.graphite .tchev{opacity:.5}
body.graphite .live{background:none;padding:6px 4px 6px 8px;gap:7px;font:700 13px/1 var(--disp);letter-spacing:.14em;color:var(--ink2)}
body.graphite .live .dot{width:9px;height:9px}
body.graphite .dot{background:radial-gradient(circle at 40% 35%,#9ff2c8 0,var(--ok) 55%);box-shadow:0 0 0 2px rgba(0,0,0,.35),0 0 7px color-mix(in srgb,var(--ok) 60%,transparent)}
body.graphite .dot.off{background:radial-gradient(circle at 40% 35%,#ffb3ad 0,var(--stop) 55%);box-shadow:0 0 0 2px rgba(0,0,0,.35),0 0 7px color-mix(in srgb,var(--stop) 55%,transparent)}
body.graphite .dot.wait{background:#59616b;box-shadow:0 0 0 2px rgba(0,0,0,.35)}
body.graphite .live .fo{color:var(--warn)}
body.graphite .gear,body.graphite .hr .ibtn{width:44px;height:44px;background:var(--raise);color:var(--ink)}
body.graphite .gear svg{width:21px;height:21px;opacity:1}
body.graphite .sdots{margin-top:-6px}
body.graphite .sdots i{background:var(--raise2);height:6px;border-radius:2px;width:12px}
body.graphite .sdots i.on{background:var(--ink);width:22px}
body.graphite .sdots b{color:var(--ink2);opacity:1}
body.graphite #monb,body.graphite .netcard{display:none}
body.graphite .plate{display:block}
body.graphite .monpad{padding-top:0}
body.graphite #grid{display:block}
body.graphite #grid .card:not(.big){display:none}

/* the rating plate */
.plate{position:relative;padding:16px 18px 14px;border-radius:12px;background:var(--plate);color:#cfd4da;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.13),inset 0 -1px 0 rgba(0,0,0,.55),inset 1px 0 0 rgba(255,255,255,.04),inset -1px 0 0 rgba(0,0,0,.3),0 1px 0 rgba(0,0,0,.6),0 14px 30px -12px rgba(0,0,0,.7);
  overflow:hidden;isolation:isolate}
body.sharp .plate{border-radius:4px}
.plate::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;opacity:.55;
  background:repeating-linear-gradient(90deg,rgba(255,255,255,.022) 0 1px,rgba(0,0,0,.018) 1px 2px,transparent 2px 4px)}
.plate::after{content:"";position:absolute;inset:5px;border-radius:8px;pointer-events:none;box-shadow:inset 0 0 0 1px rgba(0,0,0,.35),0 0 0 1px rgba(255,255,255,.045)}
.plate .scr{position:absolute;width:9px;height:9px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#7d848c,#3d4248 70%);box-shadow:inset 0 0 0 1px rgba(0,0,0,.5),0 1px 0 rgba(255,255,255,.08)}
.plate .scr::before{content:"";position:absolute;left:1.5px;right:1.5px;top:4px;height:1px;background:rgba(0,0,0,.6);transform:rotate(var(--sr,35deg))}
.plate .scr.a{top:9px;left:9px}.plate .scr.b{top:9px;right:9px;--sr:-20deg}.plate .scr.c{bottom:9px;left:9px;--sr:70deg}.plate .scr.d{bottom:9px;right:9px;--sr:10deg}
.pl-top{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:0 10px 10px;border-bottom:1px solid rgba(0,0,0,.4);box-shadow:0 1px 0 rgba(255,255,255,.05)}
.pl-model{font:700 19px/1.1 var(--disp);letter-spacing:.07em;text-transform:uppercase;color:#e3e7eb;text-shadow:0 -1px 0 rgba(0,0,0,.6),0 1px 0 rgba(255,255,255,.06);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.pl-os{flex:none;font:600 12px/1.1 var(--disp);letter-spacing:.08em;text-transform:uppercase;color:#9aa2ab;white-space:nowrap;max-width:48%;overflow:hidden;text-overflow:ellipsis}
.pl-facts{display:grid;grid-template-columns:1fr 1fr;gap:8px 14px;margin:12px 10px 0}
.pl-facts div{min-width:0}
.pl-facts dt{font:600 10.5px/1.2 var(--disp);letter-spacing:.14em;text-transform:uppercase;color:#868e97;text-shadow:0 -1px 0 rgba(0,0,0,.5)}
.pl-facts dd{margin:2px 0 0;font:600 14px/1.25 var(--disp);letter-spacing:.02em;color:#dde1e6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.pl-facts dd.mono{font:500 13px/1.3 var(--mono);letter-spacing:0}
.pl-facts dd .skel{width:70%;height:11px;margin-top:4px}
.pl-rates{display:flex;flex-direction:column;gap:2px;margin:12px 0 0;padding:8px 0 0;border-top:1px solid rgba(0,0,0,.4);box-shadow:inset 0 1px 0 rgba(255,255,255,.05)}
.rate{display:grid;grid-template-columns:62px 1fr 58px;align-items:center;gap:10px;min-height:40px;padding:4px 10px;border:0;border-radius:8px;background:none;color:inherit;text-align:left;font:inherit;width:100%}
.rate:active,.rate.on{background:rgba(0,0,0,.22)}
.rate .rl{font:700 12px/1 var(--disp);letter-spacing:.14em;text-transform:uppercase;color:#a6adb5}
.rate .rbar{position:relative;height:10px;border-radius:2px;background:#0d0f11;box-shadow:inset 0 1px 2px rgba(0,0,0,.8),0 1px 0 rgba(255,255,255,.06)}
.rate .rbar i{position:absolute;left:1px;top:1px;bottom:1px;width:0;border-radius:1px;background:linear-gradient(180deg,#e9ecef,#b9c0c7);transition:width .9s var(--ease),background-color .4s}
.rate .rbar::after{content:"";position:absolute;left:0;right:0;top:12px;height:4px;
  background:repeating-linear-gradient(90deg,rgba(255,255,255,.22) 0 1px,transparent 1px 10%),linear-gradient(90deg,transparent calc(50% - .5px),rgba(255,255,255,.35) calc(50% - .5px) calc(50% + .5px),transparent calc(50% + .5px));opacity:.6}
.rate.w .rbar i{background:var(--warn)}
.rate.c .rbar i{background:var(--stop)}
.rate .rv{text-align:right;font:600 22px/1 var(--disp);color:#eef1f4;font-variant-numeric:tabular-nums;letter-spacing:.01em}
.rate .rv small{font-size:13px;color:#959da6;margin-left:1px}
.rate.w .rv{color:var(--warn)}.rate.c .rv{color:#ff7a70}
.pl-net{display:flex;align-items:center;gap:14px;margin:6px 10px 0;font:600 13px/1.2 var(--disp);letter-spacing:.04em;color:#c6ccd2;font-variant-numeric:tabular-nums}
.pl-net .nl{font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:#868e97;margin-right:auto}
.pl-net svg.i{width:13px;height:13px;stroke-width:2.4;display:inline-block;vertical-align:-1px;margin-right:3px}
.pl-net .dn,.pl-net .up{color:#c6ccd2}.pl-net .dn svg{color:#8ec5ff}.pl-net .up svg{color:#ffb27a}
.pl-note{margin:10px 10px 0;font:600 12px/1.35 -apple-system,system-ui,sans-serif;color:#a7aeb7}
.plate.off .pl-rates,.plate.off .pl-net{opacity:.4}
.plate.nomon .pl-rates,.plate.nomon .pl-net{display:none}
/* values stamp into the plate when they arrive or change */
.stamp{animation:stamp .26s var(--ease)}
@keyframes stamp{0%{opacity:.2;transform:scale(1.12);filter:blur(1.5px)}60%{opacity:1;transform:scale(.985);filter:none}100%{transform:none}}

/* monitoring details under the plate */
body.graphite .mon.open .monpad{padding-top:2px}
body.graphite .card{background:var(--group);border:1px solid var(--line);border-radius:var(--r);box-shadow:none;padding:16px 14px 14px}
body.graphite .card .ringwrap,body.graphite .card .lbl{display:none}
body.graphite .card.big .detail{padding-top:0}
body.graphite .ds{background:var(--well);border-radius:9px}
body.graphite .ds b{font:600 15px/1.1 var(--disp);letter-spacing:.02em}
body.graphite .ds span,body.graphite .dh,body.graphite .gcap{font-family:var(--disp);letter-spacing:.12em}
body.graphite .gbox,body.graphite .drv{background:var(--well)}
body.graphite .bigval{font:700 26px/1 var(--disp)}

/* services */
body.graphite .sechead{margin:8px 2px -2px}
body.graphite .sec{font:600 12px/1 var(--disp);letter-spacing:.14em;opacity:1;color:var(--ink3)}
body.graphite .lay{min-height:34px;padding:0 13px;border-radius:17px;border:1px solid var(--line2);background:none;color:var(--ink2);font:600 13px/1 -apple-system,system-ui,sans-serif}
body.graphite .lay.on{background:var(--ink);color:var(--bg);border-color:transparent}
body.graphite .lay.upd{color:#fff;background:var(--acc);border-color:transparent}
body.graphite #svc{gap:10px}
body.graphite .svc{background:var(--group);border:1px solid var(--line);border-radius:var(--r);padding:12px 12px 11px;gap:3px;color:var(--ink);box-shadow:0 1px 0 rgba(0,0,0,.4)}
body.graphite .svc:active{background:var(--raise)}
body.graphite .svc img.ic{width:34px;height:34px;padding:5px;border-radius:9px;background:#0d0f11;box-shadow:inset 0 1px 2px rgba(0,0,0,.7),0 1px 0 rgba(255,255,255,.05);margin-bottom:5px}
body.graphite .svc span.ic{display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:9px;background:#0d0f11;box-shadow:inset 0 1px 2px rgba(0,0,0,.7);font-size:19px;margin-bottom:5px}
body.graphite .nm{font-size:15px;font-weight:600;letter-spacing:-.01em}
body.graphite .pt{font:500 11.5px/1.3 var(--mono);color:var(--ink3);opacity:1}
body.graphite .sd{top:13px;right:13px;width:9px;height:9px;background:#4a5058;box-shadow:inset 0 -1px 1px rgba(0,0,0,.4),0 0 0 2px rgba(0,0,0,.3)}
body.graphite .sd.up{background:radial-gradient(circle at 40% 35%,#9ff2c8 0,var(--ok) 55%);box-shadow:0 0 0 2px rgba(0,0,0,.3),0 0 6px color-mix(in srgb,var(--ok) 55%,transparent)}
body.graphite .sd.dn{background:radial-gradient(circle at 40% 35%,#ffb3ad 0,var(--stop) 55%);box-shadow:0 0 0 2px rgba(0,0,0,.3),0 0 6px color-mix(in srgb,var(--stop) 55%,transparent)}
body.graphite .sd.part{background:var(--warn);box-shadow:0 0 0 2px rgba(0,0,0,.3)}
body.graphite .wide .svc{height:36px;padding:0 6px;border-radius:8px}
body.graphite .wide img.ic,body.graphite .wide span.ic{width:16px;height:16px;padding:0;margin:0;background:none;box-shadow:none;font-size:13px}
body.graphite .grph{background:var(--group);border:1px solid var(--line);border-radius:var(--r);color:var(--ink);font-family:inherit;letter-spacing:0;font-size:15px}
body.graphite .gbody:empty,body.graphite #svc:empty,body.graphite #hid{border-color:var(--line2)}
body.graphite .addbtn{width:100%;height:50px;border-radius:var(--r);border:1px dashed var(--line2);background:none;color:var(--ink2);font-size:15px;font-weight:600;gap:8px}
body.graphite .addbtn::after{content:"Add service";font-size:15px}
body.graphite .addbtn:active{background:var(--group)}
body.graphite .infoc{background:var(--group);border:1px solid var(--line);border-radius:var(--r)}
body.graphite #offc{border-color:color-mix(in srgb,var(--stop) 45%,transparent)}

/* popups, Settings and menus in graphite */
body.graphite .modal{background:var(--sheet);border:1px solid var(--line2);border-radius:var(--r2);box-shadow:0 24px 60px rgba(0,0,0,.6)}
body.graphite .modal h2{font:700 19px/1.15 var(--disp);letter-spacing:.06em;text-transform:uppercase}
body.graphite .f label,body.graphite .tg label{font:600 11.5px/1.2 var(--disp);letter-spacing:.12em;color:var(--ink3);opacity:1}
body.graphite .in{background:var(--well);border:1px solid var(--line);border-radius:11px}
body.graphite .in input::placeholder{color:#5d656e}
body.graphite .btns button,body.graphite .sbtns button,body.graphite .shd button{background:var(--raise);border-radius:11px}
body.graphite .btns button.ok,body.graphite .shd button.ok{background:var(--acc);color:var(--acc-ink)}
body.graphite .btns button.del{background:var(--stop);color:#fff}
body.graphite .chip{background:var(--raise);border-radius:9px}
body.graphite .scard{background:var(--group);border:1px solid var(--line);border-radius:var(--r)}
body.graphite .spage+.spage{border-color:var(--line)}
body.graphite .spage b{font-size:16px}
body.graphite .ssec>.sec{font:600 12px/1 var(--disp);letter-spacing:.14em;color:var(--ink3);opacity:1}
body.graphite .shd h2 small{font-family:var(--disp)}
body.graphite .sw{background:#3a3f46}
body.graphite .pmenu{background:var(--sheet);border:1px solid var(--line2);border-radius:14px}
body.graphite .toast{background:#24282d;border:1px solid var(--line2);color:var(--ink);box-shadow:0 12px 30px rgba(0,0,0,.5)}
body.graphite #ptr{background:#24282d;border:1px solid var(--line2)}
body.graphite pre.logs{background:#07080a}
body.graphite #ov,body.graphite #mv,body.graphite #rv,body.graphite #gv,body.graphite #pv,body.graphite #cv,body.graphite #av,body.graphite #dv,body.graphite #xv,body.graphite #qv,body.graphite #sv{background:rgba(0,0,0,.55);-webkit-backdrop-filter:none;backdrop-filter:none}

/* Liquid Glass keeps its glass on the new parts too */
body.glass{--sheet:rgba(24,30,50,.9);--group:rgba(255,255,255,.08)}
body.glass .sheet,body.glass #pal .pbox{-webkit-backdrop-filter:blur(40px) saturate(190%);backdrop-filter:blur(40px) saturate(190%);background:linear-gradient(165deg,rgba(255,255,255,.14),rgba(255,255,255,.03) 55%,rgba(255,255,255,.07)),rgba(14,18,34,.72)}
body.glass #tabbar{background:rgba(14,18,34,.4)}
body:not(.plate):not(.glass){--sheet:var(--panel2)}

/* Reduce Motion: no slide, no stamp */
@media (prefers-reduced-motion:reduce){.sheet{transition:none}.stamp,.tabv.tin,#wz .wzb.wzin,#wz .wzb.wzback{animation:none!important}.skel{animation:none}}

@font-face{font-family:"Barlow Semi Condensed";font-style:normal;font-weight:600;font-display:block;src:url(data:font/woff2;base64,d09GMgABAAAAAD5YAA4AAAAAkpQAAD38AAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGoE6G7ECHIl2BmAAhQ4RCAqBxgiBnGILhCIAATYCJAOIQAQgBYQWB4h2G896NcruiyhwHgD5Cv3eoZGIwHkEKh9O5ZEIm71JEbL//9MCJ0Ok3f6Aqk60IFMTR8jBdTiMMdcsc2tqjKFMpoa1BfLJoglaaCq3ZbbQLXeffTuvXajrlG9Y+w+gVCpduL8RHJ0mofmgRpbDS4unrlMIWmgRT+GZG2s15oT6jXLKzePT++Xb7HKa6xYe7veO0NLHeFKiaK3+I6tnHzCrj8hCfoUkmTSBAgAJLN/1z/Pb/HNfwiNSe8iwMcHGyGE0qzQRBXRGL6pdtv8Pt/3pwrV/2S6qdXjaVv9keCoDKiEqqNDCUA5DG8gMpYAC2mAk6q654Xa4kboVnvtjK+52veq9vY2/V1Gf/n/soc15X7BoNHSTIQtbBNuyoVnFEg2GbK22KPd/9/udTiyQK7RMtfRN7W7PbPNFN2GiSQmiU9Pj3DX4fm7HORayYcXYN3CtvVIEl4MzCR8Ei0M51buNT7/twOakhCipTJ9P8q03PgiCIcSWY7cukN2AZA2AfoiRbpdnsBAEHqNQwvWv/drt7Onu/0dliJAsQrIIWUxKuQftvblQMO0eiTTS19kTZQ8VhKmMXkiY+PQ20/Y/fe141yiZeEOsFJW5xCpUpeP6Syvf7dfq+6SDEZlAa5ZRukQxVOerwlS5CnC1RzOnM+2dgTBAZdIBUp8ufZs6RdlnAvX9xirDpmfiTP5IKA2gsTSSGA3RUozWajX6f1N7n2r22mnoKaU09gBL74AEsKDx3JHGM1dykb3xyn69O61oZCdP0m7KbtoWlFphaQ0Ft4JyPv2HV4A/Q59gGEC+bzbteXKjdW1wHOMYwdz39Iv/yVTzvghkyUnacgLbaqKIb07VcVheW93YnceY+v81tnala/sSosQgIF4E8Txx/G6RAOsApkC6MDCgYEC5Mei/uy0CA+GxgtiQQxS8IH6CIaFCIRrxEK1ESIoMSJahkOH0ECMTpFQlpFo1pFYDpNF4mNtuw9x1F9LpPuShh5B33kG6dMEDKICHQDTgEDBJqGrYfgek9QHZz5xKM/ARgN4Nh+BIvXpQCNSl55ebIfjBN6aaga9cYnK6DeEZpBBYvVUHQc3bjXw0kjqpCR9VAMFqC5JiQ3CDjQ3mT8mFjO19I4bsvGOQjdcGMeWlxt7wC6jnmBr3+Y37ukKs9nntnqMQCzGIiwRAgdFJYHQMGB0GRgeA0V5gtAuE0sXVSTcCqDTE7cgR1nUiBNSbp4TA8JveeBoILI8Rhr+ADQfM3OeVdnHB/+L4QBxSyf3t37aDQsN4G26boK5py9smLBSzB6GpLcUb02Z1G2mzFLpFq+CNKqZroY1rw5irFbWqufk2DyiE40C1bsLG6IQoVF0qR/2oT/WmntWDul1XFc6L04IfzZtttbeaiW8jc0OtqqXA/DyImSo5ucZWPXkF0coagtymlerDEO9M6EPgde5+FeEpQAKipBSEOtRF5c3ibjDlZV9STvIxFoZBQX/Et4H5Ia/yhHJ35mYu52xO5kgOxJJdhD9iC2V+GMZnXZqyGJjLF4ep0yHn6u4i5GcdGToPb5lICiqzDp/nEj/ZcwOc8258jUJ635THYx4lzP6d//wo+OhpF9uX/BJ/9DUNqx8Rl5/8pqErXUwFrIAaUOi4XD2sRqqAvweesPiR/Iz8GOVLPo343afHGgT7fH+UKOA7013BayFrEBZAP6Z59dRpjV2F1Y4tcHZrHYjVFNT9w7g47ZtZ1cb2ohYx8LEfBTlKBRQhiHcbf3euQ9CTm09AJwyT62CT/iyijoXX+ptZRWzroFzItN4HjZZDuIULYJhPueh5h+6mb47NPTxnKRH4KsGrFCiCTNgNQCPEHhe88SGEMKJIoy/9Gfo2DEluLIYV42+kNFoxNAL58qDgyLplK925Azr/5a3AEFdPNYA/f86/nThFaqCie5DuksL40Dv0v3GQCEgwxB+ihLgAy7DImgOELd1OemMotZzvh3+i8XNKQwP2jfzQlbO1QwKhIsUI/RY9MSA9PKIEtQSXHEX9ozsmzF3WFMw/33zNEc3q2l1XVXcJlcRZDq7EsQv72bJmIIDrWZvPMHFXCoQilBGyqGqm6eKOAEPqnaaBB8IKSlpcvZbpFmVgKdPkmEqUapJakMIE3kDFxU62FDck462vPTNXlRK5e71/QtqRA5XLA7yl/98wNosWbdpddNkVN92CFcsDgYODi0uCh09IQEBCxJqEDRtCMjJcTpywyckxFJxJuPAgpORFyJs3CV++hPz5E1FRQUKEwmiEw0VKwKOVgZIpEy1LFtIwwwnkKEIxKCZQogTJyEjAxITPzEyiVClamUosVaoRatQQq1WP0KCB1Bhj0cYZh9ShAwXop5+IEELAg6G0aYNp145y0UW4yy4jXHEF6aZbEOwKEeD4XW14bBCxUIrH57jX2kAUiCjaavl6+DLcY4S7zmUMYAGCDrnJIERs3z2klHTO2OTbwxIBh1kqOgMXbH9N5cGFrS4J19wz9nh7mRdPWou9ZdrTzvsA5ce04mn3ZHph+WMirmeQ/0x1NrJ8TmO/RCg02+HOFzwAHwbrGs6LSu3WuQ9VVI+UzUd7ihQlWoxYceL1ooe3TpYpSzadwYb4xlvnyJUnX4FCeg+hEsKgUh/46Fp16o3T4WcQYHp6HlE+B3TM12siqxgYYMVc2XCt6FxrA12pwWTli8R4IXH9j3ieJ30OELABAQdYMdfMiYRoc23CXvtItMIVaXcFOlzGJel1xxUT5qmAGL/fWpR4uOYMP28iBAzgxNY5xgyZiAuXxl1PjwCKcCOIwRMgiTIFOETHEjGAAQJoB28OvviqMHp4qCTiBIz47L2znJGSZx1SpPj/gBtzjRg0DpoTkkb3LnLFfZEiaYXcAaXvx0qyFKto8YX+mXeyPJoDCSvi0f08MpGEciZVNCUhOELiAj/I4Qbln+H7NQwyXY/yx7LP9NZB+fURA/DDV175k6jC7XlrKBdXFmL5mqHJQ3gmHCmqrpI8hVj73AJbPCvDgPiFz7p1AmOkMnnIUj5Uk6AoRUREkcNdBfhbvwUGW9dlAj3XvdhESPz9HWdHwyytMHTxsz/8E6VOxNwggE1BZl+uZPC23YUBQFyMivj/M+PAD2JtSkh4mBcSVpKBjb9IRWTuaDbVT7GZ3U6YnicqVWkShgbOC0ZPHuNC/A13FC6WxYbu69vjJU7AGL/oAoT++YA7hXhljQGFZwVrs2T5aX5LUU/AknJxnPeDW/FfX2VTD8xAAg1soIEGNuBBhxBoYAMbaLFNBW5Y1bWrkSM8A2fsMgSJZEEKTYAH/OTGWAriKjN2+/GAAW4wyKd/oKErhmoAgCADgglMSiEL4IMQckEILOLTBAiADcgUskACnjldwvOMWEq2dKOTwQhnwQd2cIDAnLvlOWOX0uTyyq5TxXWruh61fq+6Nh94sV8PCS5YEk5LQMBDppsIMuDxYP2jgxtqvm8gxF0cK2qBVqM8U6i+iVPqRcozQHqszUit8047irn32wZx/zJDKSxsDG7rtXTfitiw48SFKzfuPCh58+HLjz+NSMkymZWp0XB08HrDOY2SL+E3ASPHop6EhCEh7Sg9RQJ7AHsCewF7A/sA+wL7AQcMJA4kDSQPpAykDqQNpA9kDGQtksNq7kAe8lGAQuhRxEvypmnSOJh798O+Re+gHRgCEFcmEFrR2sdcInCFCDJ2vw1F9G1IgAINFthgwPHk9q94/Tk+F3guAsSQQAorWHMb5SnbkHyKAs7cJeauBDe4wwNKeHFv4r5Usd8k/2GRu4kiRCMGsYhDPBJU7SoSkYRkpCAVaUhHRsWZu8pa3rCtDC94DngukId8FKAQehSphq0U8xI5jLlNezEvUrqrsp2NBMpRgUq1agfVZs0eapnXAfVmw0xjFB8Lz3FrY1mzFr4XfB/S2zfWsYqfyAh1P4aEdakiRP+KJFCgwQIbDDieqjEh84R6hs2i2U24almXlkQram4DwW1DN9Luc2zw/MeFYdRjwmAwLIS75uqDDyNHAHvwgCFA/3S0os3DJuaRx6TippjCH00cRb6MJjQQdnJ04G7HBXCZ0pnUnWYmYUtMiB0xdpGZue+du4t9eN/+w45HIAmEqONPp07CghFpRdRnaYJpz4bazT/LHO88cdtV/7vquAMsdtlinSaLzTVdLbMiwyBSk0w2xVTTTDfDTLPMtsJ6G2yx1Tb0zVq1ewwzZayZ80NmgsYlLFewEJYtaOVUq9h6AAfSvH1IMxjQhHrDNZrCmpg8I3eZYb4pVrQf3eGfaalmrkM8jRJTx8rJoimQUSRffGjz4dLSecu24w7U3qf0koPFL7F9lHvsi6598ffYQYV93l60j3rTpa6pB+jdWGgCNpy48hEk0mBQ24JsGRfeAkXAIGN32T048xIgHJkELilHCjVcTYPl4TgkHPTkSSXsqhSGIWbPN/cnH60JDWETsePOTwgCZJ+PwARCttz4Chb1I89Uhp7Ir0bnmUtNaGbBP+KtP6GLV6vLDPocdPrE0jwjmqbH6AG6h267Om28ospUjlbzq8ythJbCcV0/GjsTEDw04AINJGCAAwICKMantp0ljk4s6gez+pC7z2TBIU2ZnfpPUsc+XFhqujJuEP/6GAW+CSY+fJVllluhyUqrrLbGWuu89BNcRMpZbjdutMnmpXfadjtiw+0MU++BMBTmIGRkGxTH8VakPny5sCfE+tswHSUbDwNh3FsRZKwJMUYdUx+zEUZnrM4MaIwiHZeNJlnYyC5qQTpnvr/pizFaj+rffi6qrZljKcDO4Nu6YeAQMcQXCDATBllmHWAzx+OL3fV2sOSbRZv3u+fRboaUNLdFVtadZHY4jkW4FmTPxewJoCEE40xkSFmXhEKd5uBCsF6uMSLvy5Hpo6GZpNAc79L/WDQIUgF1L9crPGzWDbw7OLQvZ1CnngzBuPQ1uO/kuNe4gXAErPqEv+jvYNg7UA7dCUjH2oAVphFsDpsDh1yi6mkXqvqz2QNT+QkzWjdSpXfN1Mm6XXcbwgmcjTuvkMrt5TK5Qu4mD5Br5Any01KZQqyw6tYAU8n501iTKrq6Ue4QwBvOOkwit5U7nl8tD/ubQv0rcDygKwBj+6lmV0AXdAVg66+xX8CPf2N+nHywMowPlt63Oy93ngMEsANwjNsg92SpRze3udTckvm+bfOfm47o9N5Htxxz3GGPtehg0T7/WPvScy8cfaCA9TwCohmXa8uu34lcTwoKkaH0D6GiFiJUGI0Ipxx12lvn4kKkXrSSpKzpZQemdcM6HpWlVPPHz1/LJ/xy0ht3HHDXA/c89NvncOCLCa567X9fw4PvXtlldyx455ODsWGnia751z/2aMNCojBobBx8VsQkpHqw58CRkDMPrtwouXvKU7AAgYKE82EWK0q0eDHiJEiUIVWadAP00Vc/yUYokCuPXr5nClUaqVyFOsXqeSny1x9doeCyK8676JILENS7CQCZAagVIDPA8j8A1nwGGC4C9R9AW7tRjyth8EBrMQYxCF1aWZUmyu4CV0+DufErRdpeOOy4WIC9JLmUOJ/XllrGAQ1ORZqUqImJ4Ypfxrhza6QT64+ToK87wWBRuheiJ4+JpXxZFm+FThxKeLJVArIV8S0kxIRYqnisWGnrfYgdtxsDeTCh61cRyyt2ejhYTLWLFCnplbTECgBTfg5GMMSSOAxH9UI+nCzgQpCWpOZZzl5mFgitkpIFIlDVMk3VBVlFKTNWVYSsnBKtk71+I6sXssk0fIVTklVSFRCG1FzHJISsrcbc4taxo1lZLkrvpw3W52ZKm9lelQtKqlldmJ0FOZOmFEQGgKRkKuYost0QI51Ms94Ih2kEugF0wqzOaUbt0K6+uI46wkwwDCtu1okdaS+pmQnJK6fTM1VKHMMVgifeuyEBcrrZ7LQ0JSFIzpZSzSQYAmQgSLeEDDrnJhIQOhBaQAmOOnFPFa5GDiCzKhr9LyrsuCYJEqsoipLUlEgg1ofuyM4pLYOcISVIOOIYpehJmY4f/58LDyvRBMXxWkYyDUNCvoBxkt1S7MD7XQxy0IXf2swoDIHRNGGiccQBn7hRkxAmdNB/98uI2YXCk4CrteGID/ehJhOTxoAZL85MkdYv++HbNtJ56TonKQCuGrIzzpAsrIiA7Fc3PEArKEOapRkbCVcb7IqnvqhPkX+Gpj/r7Qi+EysYQR5RP0c6OFj6tv3acCgTswP5yO/JAmmwYE7qraUeNkAbPX2HiXdKDmKZ5CHWx2sGxXtnu3AaPHmNFxZNj3d+tifYqe+3wsc5OSEASKAFtXWupyU2CUDRk2aBdKMHoqbkGm4mhmDHDMEC7OQJ9MefEAqOgIRqGldtFd/gD1jnpJv9SbhH3saLOD0g2TFFe0q97m7Bliqy//LKCDuVMPHbboPbhplYI9zybjEm8TOn9Ni0XyjIzmS+okz3yXGsOf28WH5hFTiesLpBfMb2n7QSZfP5fnd5kCQ9Kd0B5dR2ncdcprMKYG2b2Po5hI78nidn44Flbv0M0J7b7UA4ot9Q6iETsldjCi3zcW1tK+hZCC0cRO4eDJ/maJ990HdCOu6AFaoEyIvOlG6xgWl/q10JeSHnRPnUKH7BkTcyYNfUWQ7Vw3R8mds1wi/vGKtaFsHhpvJeHbWNIU/aGWiwxs+d/eeEYJo1pdkcLWom25AzW7DExzKjHmB7nxdSndMo6VfEEALX2QgLPomjMOrYGHw15nFWoCRgn3qZBhQ5/FwbJHchjjVpjQx72CnU85FFVYBgt0ZLnYJZAyHsTa1iYWS/jpCW0grhokijOmWWpf1M6TEPrHY4+z1Xnb2tF262MvMMbKAPClNOqjq9DSVqVNFmfbda40EINVBtkcLVH2ECtZR6L2l0dypXnX1pDa1ZImXj4GrINdjecHR0TguPeduJ+7RjLEKCpARv4+SOY9gAdjxlavR+BAV4Z/AwOI1auKuS9RUNEPw16TMKVqAM9KljO7QGBRrT04cSzZq6gSPdizZQrq7dXoC2KxyEYLLmWBUmXt3ZGgI24imVZ51NJT13Bri1G9lRzbdtKQWwUIpPHvDt3M5aG/M/1K6mNJxA9Qe1bdPek0YTI8cQgdXtSTFFtujPhAlaN7YVv4y5+SLCOl0NghPgjVn85Gh0jmSVyeXN00XzeIEv/yrIbIHLhhC2zJAtEtmClMdgd5WOuLebDjdOmlJj2ys1iQUPrcMVEs8bhpZAYEvd5R2ho4Pl23UCbzq/t+naVMbdCzJHNtwppqfDfzpibEq8JarnZ3mGG+u91SnNsW3by7hMWS1siL5i+IScqFxg9RW58dQku+X2uBHIKlcNwNXt82P3LuvbTv11usA6h+Fu4L4WcLIWUTkpJ7lwZMWMxEqcUWfoWLH+5f3OHXMrBJtLBKw0TF3KW/U1de6u+L0zZX0nGB3QY4F2bOaDxn/0U31dqSPfvZqfgK2h0Ek52fsRPUlprt1PlMbPjgfTD9rDn3NsKpMmjj7JIIljv2gG2vVgZ1jJ41cbp+3RHwL55ywSidvmcf7/v3+b/UOLsM/UVBwcGhVTk4GMogeh/hdXZRTcFpoLmaVz/e0C/XXuGDL2bsPB/nI8B78trM3ST1HF2NDuc48X6p0bh1PCG0Uxpyskq7X3hIU5UZP3gradHB84Q23NOloV6apCSGU88nWD1QBPlY3chL+ymueriJsoLY55y2NPrFkHTh28zjMrMOPvgmwTEpDxGBwAyrpOgwo2mBujZ2Usdbywnusbb8ro0Xk/AuYNviZkpV0wvLCNJf21ep2vB+E0RDdb8HTyMeWkknym9Y8Hh+ayHAaG7ErozGk+mxhd9Coo3PAxKh9uL2wWGhm5KTRiphK/RLDEU3Scxcc/2RJaA0eiuoWwI4udHrMIaN2Nx0UkO6fUrQ9KwIBXAbLlkg4ISzvXds34nFe0sFNCc353ZuvoLE6G53/zywmVMwsT/fHLdCRhGXtF0n+r3aLTkDRM27WUYMKR1FKcRN6KkkPYAWRO5CngpuP2lDKrVoVgbh83uPjapTMoKXtKPpR4C24cY/eaiOxoTMBMdszgiHSHCinj9gtbwsjC04wsOKF2nFDY2yD0pc7mON/aQT6LcDJab1QDTwCktuUADsheDUVPUgnEfQW8zysSXMIBT9MC9mAm0az0uwuznKpxgsNlrumbLJ1yIlHsp/qfIZwISZ8d7H2Q8pjUZAwhrkV6QnN2kJdKmlPeb0sCjp2w7hQbs7rU/vlQBZQSHcUo7/FCcVv9AVfRsFdhVobHFh3EaLAqRrYwgevrAETEJlQ4t021gZJkxze6pNlb3iSUR/S+ypmKtviw3Xke5YI568umFQAaU+LC1PTw2vmRfX2dH5j1RyA8ECyfVLojvg7hKJJsIZGMGy/aP9DWCh0Z4es0oZqSU1YRXMeTe3E+Ho5UQvvgkixE2TfCHW/wKncaXR7d3Juem0x3ozYaiOTFC+2yZkXbgMQdV2tbCZ7OkGXp/iKjMB5FtxOdjbDYzd9deV3wDCmSNbqllRb0UVNKtnBynAgXgjonWk5kvkjFKL43j/NlsJFGX06SEjyZun7A7xSV/qiAJm2LoSCWVj9SbmBxoWDEEWwVdjooTs3CsxPk3hmHhs3BsdxtbRvgGCJtZUkP7K0DL3FdCDUeEdkTIxCa0WH0wzU7qbwAfOkuTh7vmfZ99f6NAHPZXkWflE4aYcZ5abpNm6bjp40he3qhVpcSmVy+w00BQ0uklF0jicnDZMtVU8UpL6csNEe/WlnxHuDGinPrHMnEa2pmWuPyCTj7Toorw3u1xIWuZJATmoGdNqgTbJVJZ2cXF246oOEIrtV4CykdOOCy94DcX7hpfDuPzGEFnEM8t/cRiYdG18iMUNscXXNdBEtV3NRIGrHkCqwfy+6wpB2E0wi7WofQBu/iZnmDuuEWJfPHlE1doNzRWvCmw0tpI3bKanp6Boc3r85hDargGTABsam/7uKONpaZQFLcCRGbJGas+1tMrpSUVJoaWvFita5p98WDwp/hpq5FyhNIn6egxOacQ96yjjrT6JR4jnEbRHq83GHEL7JOZ/XIwU0gsPySohc5WuSC03XPf8v/QSYX4Q7x/aIeUwXEOA4Fv11xYEbLAMJ5nO6ZFq3rny6GmykNV1mqbV1HyYk0hzWBHmKqXjBjgcSetJNyQD9InWkjD+pRNfm/OBVdVObKumzzt4tBZrBhnLV1qKKR1fobzcrZgjE0ETi6gtyplV2E22VlAKfL1OcSixmybCrMQ7m5vpfwK394amk8uIsCVfO44M1U2rCAJHRpHVSY76v0Fvs4SRmzBetcuNjUyGwKI+MXD6quj6NkdojVvjg64uvoJkOWZrWXVetAlV1l2hyEGnexLPQ1GQk1eKKvY2TNSN4XpDZWqkswIj3OniF9HLndw49npwDz2pbxEgJapOaO80S4YnDIyevCfLMiQWED4aVxSMpMDi33AzXjiBRHNJyiFqIZ/0+YEE9V5J9iozuNk8XOMnmJ9CCs24J2ML01VhC+UZY11FpFcdHJSPen5Ba49KOJfuo4NhENOSwlh9GRXKRWGYq8bJgdYjwayn7RUcPMrk9Ck76QVYWPGewnMuiS35FOJpIF6LzzHAiLDjKLr4/HWZyuWaAtzW0AXPXRwzQoq48inqNKAZ0mz3hfJx6uywGis9ZF7jzDVji0/57QCespXcv9dZHaTv0BeL4cOnv5zajVs+X3qy/X1P7sine9gb985Y2ABhdCBzZntKN7H+kKlpfOn+K7uJtHPmdsDe97Sumzmlj2khQ0zfbefDF49xKvXpmttZlNl027a46st3gxJqcqBV9NBO0ITdmLJtLotHAiIBRtCZgO4QyE/4EDD4FxDD4GY3+GL6Fa+0j4KJ2Hz7ajXbTPrWSKAxdy6uU3zqPtgTBA0Ll7K8CPnfM6W++n+FR7HD3fM9La2hvRUEQMHyubhNchbPGjDIXuwpadP/gJotHQBeGLEHbDi3RXoLWtrKDM2tplIskuwtrsTIa9ZDPOYrEKNxnm0xSaCjcWGqJpTNaJCRMk3XntCSZI8NmLHo6fYl3+UA2jPWGxnqUd+Usi8O1GPZy7O+l5cSRFLqiuyKgzRiocxgB+vWd8uWPe7BgeW9et4+XeLtgJWg03yxTUdUH4Bdhyg+0VjbZCmLfHCJjgIigsN/quqVh/bfzDEPr3E7/V6xB2gVZDA28Mg5EFtHSRXpSysEZMfcRC8Lqwl3yer0RzEbo6/QW6M8Da6tQ412CnIcPjxdkcFtn6jYWGzbgB/88e7TaE7yKOCjz3DIe6Fox0gyWWkwWb62E8UquFGVRgCBpoof1zwoaUuaa47980v49PpxvTf1drlTzatyWWWIex7IidIUGM3JtKP6OHLg+ayaEhLyzn0VLRBFO+EqPRObYQj3afK//O33iCZ/ojrgTtrWiLSm/tDTrO7T9rQ3morf8MF6e/rheLn3H1baVy5W2wtH5mB7v81qOi64PrF5PaGfsbj++xmgFnWd1B1k5S6FrZT4hy10lbp0tIEqONcuNdZwmZ6awRP2KSEUdwAC5DGl9VTqPtKM2102OhPIOAjv43a93diUZNFZK0KkVcpLvBvlYSuR+bOFV3lk7nnrFmSl/T4GdNrxRnKrEh3Ae1xrMEwP2QotI0nZZQLFhzPmLk6ILmegvR4ZQ5ifZ6izmo4xiRrLyKQqdTD+Ea/LBBv3Vfo6UG0NfWaMJbS0vweCPhWAIhp854wM6nwtKAkQjq+iG8DWE/tCkbZKSFGF1G+2h5qyyArNzgUbsiP0FU6NogvAlhG7iPdVgtnaQwHB3ycXB6feFrm2Q9gfvYn9GIkPxi2W51dd0xDuh1A0b1Luv0zwGswWaLeEi9je3ETx0NRGFzCVncZiIz5yuT6Klo+60G+CyE/Up7IW7X9IPH6C5fa72jm/HYskWZ2iumQrEq96ok+HKFkai018/paiW7cEtTEf+wfZ520qjNU+fuJWN+tVtvKLc0zu/tAm+3nvNKDD8Iodt6eRjcCxmTzoKrdJcDiHfYWR8RWwsLDxMf/Q69Q4LlbFPgjuf5KTqD2cVg839B6Micrxq0g6eLZ8aY3XAdOxyfpp0jbL5Mm1S3B2U1/BDEssEiZDbzdXtOCpmxQY4/4abVH00DubbgVIhGW94aj5bK7GDso5/J5SOflTPa6b11tbPLyz5VKEY/taMd8D/A7sLTW4BaeidHPTutoGBWmprZRdv4Z7YgeDQOBciqYVlzPlSmpDkR1i3y3+sCN6pBiQeNNd7+vxti5BwNU3FfpHZWtDUMoUC5WZEf8GmY7SRM4G3F4TDv/CGlGUK3t1IhaReDZXRrXDTaU9VaA6FItVQlOuDTHY+nXEAHiyuDhQFFpVweCij1Ff01DE9WC4uVAiE/XapSig9Ox3b7BK7yzF9aKZ8lov7LQhO3qEu/MsGDEGYIXKck0lM4ojz37iJlIYQeL6lUNCoFT4UXl57kBINBp7+Na0SElvqKvo/gXJ1vjWhy9jmSvBowm/884aF2pVvsYjCVktCh/lpv2TLUq6+OVPZXnUNyGTTG8VgqjSFMyQ5MSaWnXF6zo9o1IZVNFzPoYzFNKReY7FS3IRoBvi1ZfdGz70tfRE37C1nakT8lOYnVqIfzxChM05fSoOLz6ucrw+MV3Bjw9cKvFyFi5Lb5F0snz7ipcdHk6vJ8rhG5Dz5SnhN/mi1FT1Ol02K7JR08RFDFfai7MBIO94RRTy5JdjaEKuYdzzbekUq5l+4mSdm1WXgqthJJ3XWbVFRtNtFT0Di7/uJ9rkka5ifJHNurl0dldOUAnSw9hONlrgmJ+FS4DFdVvF5+YslkGDxs0qIsFgvC3DzXq/Lb4/8K7IqyLxWVtlO+mq5wui9FS5gDjHJ9faRhVgcMP6+cdinzIDwKIUeEX5MCVVcCesgEGSXhroGB8TCIQwbBS2WVyXwhkQv4LLzVsV13NRkQRsHzHYiXy2vzlo0sSL9znkULcx/bkRn828tAjNy4m2wKob6hVTXLGe7eYcq7lIMj2XKjAy+blEgmw7UWozd8TSLdUAYSVHRwtArW5+TEtssVx7BSd7F8FTFyV/hAXUKvWDzXJElIxAvEhCcBP8vTPkJgNo5PBRlFoTrhSlD8vJwNItTEZQW5bPygHiA3bwTx9ow0qWoBwM/ul1ocsTKlGqxKAsc568/VM3qYFEQx9wCXt66sJ6ySg8W+oSGcsgiPNvlQbvFAPMcAFRpcXdm4WaWaFVL5dsyZm//bnyM+/XjXCxCcs82n+4nDoSNdCRIVRNKnVPg7Drg6nGmBtJo3C2xffZ3HeUFrFH6UmvuJl0433UzY3/wryOkXUI4nU/b0CTtmJ1N6+6EVY2yOFWi5oTYS7q1F/SNtJbPQgL4+Kul60W2SSE3u56Wyh9wEYcLdN2TgwEWauC5/5fpBnDsTm3ijlk6X/8jjdsbFrKKpDOe+17/uzQ2NmqR3EJw75zE5+QrvavQZsUQUvbAGrynIKY70RTcoHnTmWmC3P2cKU7c4fS0Wj9xk8TRVJapRX35FsBP1FlZXNVq9hNzmqQ/31TI85goWiwGhUEF+WvDWrKKiMpftzeLCHXgA//rGXv57ElfkQHgIwnyR65QEPBfuLFot2rfGp+PiyH3Y7feWMxRkB/vPk+Qujstu/f98yn3iL7M5AB6trIo0p/r61Li9tVwj0nxi4IO/fvNrIfV5aiKpbvNJgqiompSI14cfLNsgkZwqA77v1eB+tfnlq0X7xknPacnkEhz9WQLWeGrX/9t2jusBJ/V0kcX8FzAQwQohO8Z86ilOyh3usxph61WspUu4ThKMw970stQw0ODY9c65K5Nuz8nZdHafmx+lKF9XpLquu9qblD5gtWSCpAt2yKTLc3gP6h/51iV90+BNVDWA24XwvUTvSGvzUA+oz/OrKKpO01jaPtLflwcTZBAVyh4rtlr+XCWCCdJdVJavPKbRX8ZUH+PfJmMBqHaijPqn8tZ73ApDnAuaQIWpXAWh4Z27Ft1wYA4ayRxEYy4oUwvVpqZcBOeKKjxNkar4zk51aoaUyh2aEnAKG/8MYTB7GKwqgNCRymQN2oPSdOOfYMw+mMCWfEZnDOthj+NL0hsmZFZfUsqLZF+Y2oTSdUv15ljxazeUUgqZcRD0t4x/w+WOf81PZXZybDU7lMroDj/aS6fUr2m08W/O28X4dbsUiupdDUmA9qQVlnOZrlUHFiYhO75B0DGIEq6Tw302sR2SteSBNL5P563Kr0gG0kJYR/svijly5HGYqG3YRyoXy3etDQ+5PTwMN/sx3rvNIfrJBWENWKQGE2gmE4ufzQh9PtGnymtqfK00nuP2xeTh02qhcJGsx8jFr6ofy8fUm/UbUlW/O9/b8zdyYcLlE1MgFOGH9NpPwawBHMmGw0zJOzmFP4mI27m6RlUBWFxaBZepHNS99h75LFZXmf5UVSIZg/jGeB4yCRopIj6up2fybzapBoCnAyHk5t7O5V1wBkbuXkC9cbjR7i01vgnFhifIFATn/Ac3PEpYveYS9p4VQgmEBrFaoDeOzU7AHwy02oddMGigrMtbMG3LMspiJkjLsm65dmDYW5t4rocsdrnCZnkoM9PKNsUU5fOZqy8LL/kHbizBUXSkrNXcOjLc2rb4bj/kkTasm693GfgajG9w6fkY2HwDbW/wD9dGM7FjOTjKpFHM3FwDeKiXh/wZji6/kvYb18QXBRIO7HaB8l21lCBfPlokXNpRX9KE43VWQ0HbmLuuF/kVXMh1ucL+xmJPZW+E5U7LYrGauaxcU9secf6KpXMw4ojDxhYQdGi6Z4JQtusBb+r7cjDLOsL2TDikcO194jfwnqxHJKiYdTmbOVetlKTUJ46qmZ2CymUbk+S0PfMhL+9aqAAzeZRlN4fs9AUC3RUZnoFpNJTVwghzK5e05InmDPcoFLMGl4lyN05iTYDNIlH9XvwdwusIzsGj+cVReyZ4OLOo8MUM1whvwNtSpuX/aAdF2QPtjbX97WGb3OVpyiMS+S3VbMTIqbY561w5HRvk2HmFxao8ZFAtYRYVpYFhbdZjbn7yeQjVMLH6UALWLuD8bYqw+Y/7MLQLric7bUVdzUWks80xT2+xu/gIFfBkRkMI+fVYvcZqq8XWf++0Lkp70kQgmcjnYvlruxXZeOyaXHpljV+Qbd27f1ylvd5GCCrW38BU1zcGBILAPrDWlWwpjs5ub9IWUgw0NhVNzC0xXathQ9t3aqWjS4fyitOWuOvOmC25wUXgCDpsT12Gh1taG7Xi58uAapDUmlIPgkawp8xshO4lq5k1/yLBY0YCdPNpfWUbYvNDvRf6TlXwLUa2iuFGu/NFbXPvg2PWReYr6a6CimCorzKdGpNdkBabYnLFLolo2/gOnfURn4PdKoXQ/IqskE17mqV8grk117Lqph60pPxAOW6BaxdOuTPmTMdR0l64eGMorMXOmB05eJnBTVtZ7qJQVShRwXa7sguZ2Vo7sX2HSHJ8eYNS3jd4VCx+c4FGG7ZKQyTpxwNm6HQOOVdMxcpZJLwssmHz070FoXAoUZHhXloAirOH22P1A22Rzc/cy7KC71RLEJyzzEfWl2eQhiFJweaBHWLJzsEeTBkbPCGRHG8HW+uzbrv5yc86lWN3K0p9e/s8hxyOYEerw1XWbptnLy4uUnmrqyHoDS65sbHJ4Chq0G16u7j40xg+dBNuNfp5nvj53T6BoGFquIGd+9DePqGgf+L4eqVox/6leXkD+w9LlTcpS25sEhwdMNwea5itsMwqIErXYsS4yV6qoTydWmbTr0rzFoQioUR5hmehpuS/l1ct6yuQx4dUzzUowRYs3SEGMdqTUHTZsapFXo/jsmVRFvWSYEbwcnbWI0JX0Zls4Fqf6oAJcksJy5aGKXIPjcmUomveBPJCaEjxXaxq3vWgPHszn38gK4Oj7iyOx2G1UU6rZXN6WYjDQ2CBZkd+AkQbpdIN0//RGb7fqM1mscwsljiTquXkz3SIpSOn8xldKhoboZvGLevUSIM3ZVkpfr+u3pBaF18pJ7u5m4GiGXGDGct3MOvxA0fWQJGsbvlWzbRlVPZ9B8IQCd15xL1LMkDyPziR93nA8NZ+YyoNZVpRoRavZou3tggFladF+VeUNeQY/FiaJnWPbIewAzdyVkpFN58H/F16/Qu3Vql1L57qybuR5NbYzK4inGlyBj1zMSdzc5br6k5JyMVfP1TSl5/bekjEdlU6BcKSsIudUVYJSG3WUCU/uYWEozWoAiDkCrxbu+3L4I9GMNQO3rpFbD+wWZi9+MLrGvW1J9fn5a87uJ2ihv+zR5A98dhJDLv02LqcV33+M7ysGUU1eDWXW42rmUxsl0zX2nQvnZ1j7OZwu6U57DS9VACoht2Ng9TwvOsE1VQJ9UD4/dzMxVlOZb7URpJO++a7o2rdi/+qXXquRJgbLKtsiA4N5Qojp0Vgpc+6/wEbWpzC2Ff/EqAexMp/F2VF+DrLexjTBroTbkrFX4lnXdpYkocTkP+GEI3ydHqbzbSC4dcJiF6bWwNMGuWFz2uExtg7RrcHl57Uwtrvclolje0bLQrW3Lc7D5ONJl0pccpVt5Sq71V8JiuOw14yw2FqbMFLmmYl6nTnGj77zc6VpTfgveK6Ke8LEvemyPiKGytYuGBnqszs91tMy7Exy1JXScGJTQnYiRs5dYSRlmL182jJNQMIimrEiZxMv2I1VUdwjEgHmSB1MEGCdpbZwENgrUAnhPGJxsZHmAwgagbh9QnopiB7AaSbdu3fFoqC/B0oKw4sbuZWSB8ZFmYGcRdzFoCGFjkCMntsHguCt7emwdFPVdMI5Gmz3j2Joc2USsJGJsLQIQYLhibJjQTlw21EsOT+ylWlrxMBG9pE+13VUcu9xYssd9SRWFxaDK7+ajMGSr87VyMmYxF5yeLGWHgN43B400zxPc1/njqOernnE9FbxTNFod5yhTkXJWfiMYqKN1+QXMwRnoAcHwLNtD4XZF0XmuPuWPyMEIzU8KBmpvgW9p8nz7O8zPGnrmvuFc8UAeW0BEzECxXmbCHhLQhbnYx+EWSO34ZootWssTTDuE3A5ZeAQFMscr6UahrVSPKoHORqkNiskQ3Aelif5XkcQym+zvAExmxc0sJNSKKfjjbCwRsEQ3HD+qpOsnsDfJDul5kejtODNMPpG9e1wHKUgkYZW+dhPo3O2yxsaJT2BXcdotHszTwJzTcX/BopDpKK+zKXy/kCUn36jsOcZMjtqLUalHfHIPoki9nIYTGehH5K2YkxyNApGgOK+448gVY8McELPixKmNVXVXmdpCd5g14qyU/iW/yVm04Nmhv8wWW4ynv9yfAS5LLKwJ4ThZV99CmPcP8fAOmmlR/svsglvypxvIFL95voSM1YAkLTDRnvh8/b3c6UMlw3pHh3Z4ZL9E8cmkYop9vNoZ+zevUUZSgkyUIDywaqBnC7pKErwCSJ9C19ZgadTEmry60QeqPhtLv7AUJ/2mlJ8aN+Iz41UNPmZ7bO4dd94jMks+r1Qb4WhW+/Adf8dZ51xiKvijTobYLOwc9RzAtN6REtRMuLaiKxgcFmZwkHVIxvCDFtV5CDBwZi1X11aABjHI+jNJRB7pcq72l9EF5NbrC6iqGnqicnkuutn6nJ+mp8yntK8LYeQVSzqba1zA6zekrLoxCWHAEz3jLYlzdrqLm8tYrnR1KP17OQVPVJV556yjIA4VEGObqcSBwE/FZfwd76JB6tZ1NJloatcMvXxJKoGmMBN+QMmj1Pe4wJjJe0pz5abwH52gLnVDkjQqtrlU7Z0Sic7toeTNkC4Th87Hlc2sqI5UuASzJ0OVnB4h2Qburo4NA5ZbaFRveITHRajc6OGJRzTrgJcVNnZxKQvWS0wFszgJc2eISC2SX0CO5M+MSE6+uvP2exAQ4jDGY9s4Y7v7qaO7aWUU//zLj8/Bo0yl5r42CPUWOJaJRZgwCbxc6YwEv6/GwN9XC6MwEDdFL7WCbxgoLm/0W0XxnatjWNq13bv068Dvu93KTNGSyupj2fwTtxvn9v53SjjTKqQYF3fdbqMQwNM9jasSSEwQwwWC2C0JEaHEMD4InqzBngctly2qXrMudO77RXKI9jaWd2e9UqrwZbGBdi2KAJpqlBtdumHH3AjxanIN19n6ZQJMnlSbdYG6p8p4W6l+rry0jGvyOQMW68vHJ9U46G1T5iVohyELKcUpPLLuY0JLdNe5KyFWr2eZIhyrSl5WXfgCzJR0JFoXuJKnv2skWzKtdW1G9MbbRjBTQDCYfLUJk1KoUpmdMKJJlKniUurlsbCmxryVEzZ5dO/zvWQXz4p5ndXGHKOpiVletdaunnJx/MAiGGnoIm2PWpcqK6pLtpoKHWTbVMynhGUkQWBDqbo9Y6TWGlyUk2Tch4dJMLmojP3f3r3AUTjZo5MlndQGvAK+bZcuWEvUMsqhXl/7OQMuW+r5cTjnlS+ecYeLf1dCTchUJ4MgdCeNbwIp3UMbrr4i5Tot1RBra+1N4EKujenmLSHKL8CpHwo1dH/tf7j6zQPr22VELnjBkqcIM+WKO1RrpaQEBwALffU2SB/PyARKHxXmyxpZRYes8MSBBpnbHZWBioVVuwsbKT+ZKPYzLeB9uP5+dfchYAEz3V0nIy0d1yYqo50bswDnUnQhZb9Ub8awKBNdFwYBVFo9HVProyElWM1i9qGNlr2GXYY8RP6pmsUS4L4Y7xMse4B7nreTxtH4EJcpTL1E3hIPNk3GRutDnM8bjZbi8ZhRy2kMW57FjMXVDg0aoLKE8BpvFRSq0lRuyYtG87nhmbWQnvmhU8JBlCG0x8eRZHZ7ILvsup4R89WrHRGQY6g7IBf4Llkq74LaiCga8cAKZnDar/jg3VCP/HFh/Rca6u3MZAbdtoLk7/CHlv6brGrr2ZS6c5msHmtwJabdBg0AYCWr0+6BGQg8GkIiRXFswupbygEiU4eaM+q/wmhm6AHS/Ndv6GL8t9c4OevClkNq1/d3r1wlwW2gQFmQmIT1JNsYhMpQ1DECJeM446QcISkN0Ig9nMwfAn6Ew8D/A/DkrikdaAkYSlok6GP7GHS1c7J8T4QxPgEadNaU/40SBdHuTr8TOcQBdpt7gTfkY/269NVEr6GZvKBZ22WtpQP+y3eTwE4XFrh5t5i6HvsnP+b5P9f9tstTvBvJT9jOqwe6l5ykUL0hYkffl3kHc9aNT8lJqb7CMR09cmCLlv5M1ZKIOPp8QWS94fqe2s35f4tr7b5jKO/1RBxEfTKVJxB0VB8eFbFRpfdxsfhWhU0txrYPxn9sjvK5tZxao4wF78nGHdty+ibcSKjTVkMqOe2HeLmfc1K0u0LQT1N/crgVUIYHwQanJQGwhD+y+gK5YLBtABA+OosRWBWoXIHV0oieg/kojulER0D2FXh2KSHZVJdmXtza0AnhYKz+7/HZZc3Eu1SS7CovkhmuFH2X3QikD7qDqB0Gr40QZDrX4HYh/8MA4G1SQQmgtEoo2sARgIQwsZvKJGMDCglbfHUX9qRaDFNGVghOrLYGbNHZ0vpdA1tPftEbyngTDEvaCu0AN1g6VTAO4vHPKx3epBvPISOc2go6QcukzKoYuknLLrqBWBmkSZA9rYc5lUJhZiIYjaMI/QI8grMsYAmedudFUCaQi1S8h8ZpvLQBYzlmOBWKGLJoiVJqzCQqzGUmkN1mIRXed3IT0hPfFxf5LCBmC1ZjeAZkX7wEOrlbU4NzXNSzl23eN1w4n/w9x1w9O9AS3C/zNCamlpCTE4jozfgn13C6YDKC3AeJfA1rek8OS+Yd2RG+csHjdPFKA8sY6bxxLQnoCOA+YKsE43jQOtu/sVDg+CO9NIpE4do6/eEuDtTsHh888fgdLA+B93i7BZI+J9kAkm7g5qfwGwfJ/Xg/M7eeQYrcAcULNanSpvAaRHqaPFgHyTWgQVLACJlv2kdIs3YM0X5QjW1MtvWk3Fx1It6X2rRXnzxXMbRTPS51aHggUwnaB8knIn3FlztYlyrqNZc3W388ahRaDMdbQH3g/0UPO/iZwIZ3zOUw48c1e6Qx5QBJlvPHN5PsGRRVB51/XTt1ONZlkECq5jTvE+sqOO4Py32YGaiF2pIP/XYTEjt0dSsXWSWNVxkmzNJtUmh9ikO2QVcR0iSClR6qK2e2isVcw6ghxnEcDTJkl42DFig+2CbFWedLJVaTqywRsmJaDeh6bwA3FoUNu2DlFNOWSmbKTOOkm5wzvaww0tFZD5ncy08dy3PVaCvqloYyUo6WpOkfleAxOHuiVLThO27dKC/GzntY0duiRQn7O9aAcwE/uLin8TWEpJHRzQmiq90CDcVY1PTXl1AbmKF12zN+3tH8MFJf+zaPwF4Mv3f+4F+1jblq2WuQ7eQzgwHgYQ0JGiN0NK7wh5Oikzsk7wvdtLVBtIq3yS2ZxMzPGprnhPz8PoTVK4z8EFeeJT5DORaKVbZJ0BK4A55yrB17POFXVpojF4OVU8h70KPx7e5EPEETSZDT5n54e7hUt2Oh8asnbU48HB7uzJTpj3QekBOnt/jwGfY5+EeMOLGNw+vV3SE949hmU6u15R9lqwQvVzjg/xVrbjDUA+o+P5Rl6g4joFuyPQV0EnHxou7RXPXsQ/chUZDwlefROe54H8cfOpn6AOcemvkJLY9JKq16L7WTa3cXSXSWQFYng2sb9Qdudx3s9ing52T+8dcucoO88vFWEJbPrLrzAOveBWJ8Ux4KhiPt1Hrv2sesKzB5z7za9AEnyghC1CEAwvqDM9UrK2gwQz2+TFochl+BNMlIJtLGDFhU0KYk5v7Bayz+DBvupjOt19I3mSx3yiErql+csOhdD7TJWvjPfu59jncnSXR4FkNbK98YitZYPuQSm7PhNtVZyo+URTA2RkU/iqOVcH6Q3gmRZkHzhag2c65DehqQmRfOqDZDGJZfDVGeM0mJ826dxJ+8rtgqhOJebaJPY72y6REWh3pZ5qMNhXvS/3S3wQ/CjEPHzKa+B6nhxq5/4EUfUf6fUnSBlpz0EuJmUhh2zitQkw9groRrB+OjJkH+iezN5jNDv3v53JNbYWwyNnn4HENQ7peCclbRApBDJDJdIa9Lrlmw0IYIJCODSwAdyRbHAEEuHRERi+q0fgMkzOEvYjSPaMR1BCBWp+uxZcpHI6pIyG39YV8pQzhLrSu74qtJF1aeKH1/OTSStNnBzljErV6K2AiUG8Umb5CphVKJDPx8zimFH3c6ycDLy/V07FVyB/oeX84frQiTNwu/hgunV6VYx1bQd1eTaePDtBOdp7ZerCQfowvbGcmj+VEHJ9IlaQ4lxnUVyqOEl53DhWFVNR+HRFWPcId1iR9fQM1rhKLuk8kTYl3GJlnLK5juueFx05Twu1tU36g0EKMDgXHU7JtVOeXeZy5Safu5c8FDjtf2d4UvLi7axzzrvApyNbXei++4su0btint2aBXgrUJBgIUJddU2R68JohIvwWqQExMXM3Uet0YtWqUSvJClr+W83UrIUqdLcUKlaTQhUSY8OGTKDkCVbLZ06DRrVW2uUf/T2rqvZP2Ka/gYYbaxxxhhokMGGeOOAoU5QVkmWSpuotoqEQu2wFzu7ffNo1nE9337QIW/CyF9SjIeXj19AUEhYkWJTTDXNdDPMNMtsc+Tnpc0XX30jItCDzHaE9RTWOWYKHopYNA6uYUaIEkOYt3/tEee4Eyxa7LXPVtscchiJiU98TXQQHT+TLM4f33sf7CfXk5MFNsgRmxGLM7apJpthupkmpE6A4V4UmKAEJyShCYsm4YlIZKISbZZON80W77Z7fpKfzn3T0tgGX+NwnrGPLpWuMhv81SYb3ZhfWslKHp7ia+zX5zCFwwuHG/pgXMHSDy9OywZD/70o21QmqFJzQRpV1mjEugRzhQx9bmZMWoZq264Vhlo8B7UgvJy0uG+ZDSMT25X4mfWGJbGodAhiJEpiS7xDiRwhEShlH6WsJCRCSvEz5hFYVICQQInAOwQCgRwEQgLvEQgM6EJ/yqHKRMn0GNIjLlr0/6YNhic4Hr3XI5z4zQjF0Eq12mip07ZQ5/UOqEtby+k1SrkVUHsE4PbJNsYfCV8RrTHlsnPy7mDpmUNCPQ/JqDQY8x/6zGlFpaUll8UWhuXc/NLK82GLIQAA) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:"Barlow Semi Condensed";font-style:normal;font-weight:600;font-display:block;src:url(data:font/woff2;base64,d09GMgABAAAAACYUAA4AAAAAX/QAACW9AAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGoIoG5psHCgGYACFNBEICvwA5WsLg1QAATYCJAOHJAQgBYQWB44iGxhSJeyYIW4HUD7y/aijqFgVoygjm4bs/z8myDFiMPubIH4VKAJlhwUbZ8JUV+xDOI339jguhayyJJMOTgRtJ4JAkBCoKedp1em9+X3+fW4vnIDMIM3qIDtqeUrdmvp2+j156yPhv8jnjtDYJ7k83zMW7O+bWUHcMtU8mTaxRMYjDQ+JyiGRTJOZfdn5eZrb+//u1nRsA2QbtY2KMTqsQAGrsRuxChFtBKNgzGyqDUqbqv08bvu/bjvENlTAQCyMotyGlEEviNIGn/LgOYwXzY+OoIJuc/v8YCmFGLCkgl3DkuKgp/ic+liSrusXUMYpiP0PIBDQ3h/T/LwCCo3KVygmo6/yXmp5m60fKlMAiB9N2lQpYWnrCQIff4nh7SAtq7wWUNKHAMqgtzs1Y4l+fq4d1ihhoQCdNjG58z+xN/uIyOA5MJ9YVD4KIMDCbej9NHVEQ18puP6fqlk7n5+zIRKLzZXw9unJckhFpZV9qaP2uboQuyuvAgcYgMPBiJQIeglpM1fvFM/mUhsyQerZpCTnXF3OTjnXF2Iuc1H0VxTV1aWP5//dWGX+goeyd2yGFFm8swyLVszfq+ZOmGZsD/WFUCNG5leXqVmaIZMev9yGoaquoLIyQTCKYgja279u+2YvpnSWLhLWA6RY9e/u6SsOBTgCYBsYqUQJrEw5rFY9rFEjBBOiMCAsahBNWhAdBhAjJhAz5hBLfIg1a4gtEcSeI0RMCnHhCnHnDfHlB/EXAgkTCYmWAEkyCTJFCmSGdMgssyBzLYEssxKy2lrIBlsg22yH7LQTslsmJMtByGHHICecgJxyGpLtHOS8C5BL7kLuK4IUewx56jmkRAlCmXKEWvUIjRoRELAVd4vgk0+NTATzG6YumQfqSMCoNIRAsYRWDqddf+WieeD8xr6W6eAwafbcqI0lk1jeHYiuGCzW3gqtx0IrgLRdm8T1/gzEQbFizpA2DhStegZtnq42aKbWU2iyroAmB1lULexbcQsaWL3Uw4vwNDwKjwQPQ7YqEcXq1LfHULNjDjYCyxXRIBfyhaaAEOoOaC6G1TkQFOVIRftYpS/d4ZXle0M+StmAiTUj1EG1VE0BRvyDht+If8SQDxg8BF+R35lqoEQk3uCil8h35IvgEVlIcXvedx15icwhnDRekIfJTNiJm+PXEnvAdmMjIRMFkusAjGLSD6QIiQiRNkq4WjA5wIIwe9FNaAODoSMUHRySFgPiPwvIbYgu+LN52xITX7uuKzRV4bunPy2xDzlHP/FeNp2p3/Szl2ZLTCj7PtyEa3u/ucTEhc7u4/4Sg4fgYO/dqu1MN9aspskUhmViAWAWTIdJMAbiSWSBLOxgCcjAE5zBoc+2eW0K1Nc0mzWRbH5wMVQj1Wd01K9qIU2TlrhZ1VRZfWh4VU+a9TqlYJ6YFdOzymSZHJuWP1liCbnbgQt6uAK5m5+uo5VVu2urivWAlWKJ1Tev0msab8g0yPuoID6XL6S1FN/gZSKN9Ss3e9QbiriTOsLQHv02A4RfildMwQmzijOEn+pQVSniiuxvY96jNEFj3mDItxnwZFGNmQeqO134QnU/+q/oUg26R1aR+S7KNDvOCv1ssYb5vmqTNMzkMLQzTMzRTXMAI6PpLT+Lnv8AOhe9T9V/lYtodtHQo87pUPX9/xaNdpBY+PqT2fHgCsPdHa1eH7bct7rOWCohjTomffEEMEFqXcq2IIdZFNPn6Pe0GAJgE5VqunmdWIboMFwGQao+BJgtaISP5gY3ZffpVYcbBCl+qg4q6eBs6ZXZeNZblMkiYGVoK0+ztjKGVRwOsQoHWPY4xMMAp6AAx1GpGcVUUjoLISvVBYrNeRYBSWQgCzVQG3XREI3QDC2Rj9YoRDuUohv6YAhGYAzG4hiciFNwBqZhOs7FBbgEl+JyXIVrcDdm3j+H0CFyiDfEFeIEEUKsgP2gKQjOaJOjklvecCJm4IfI5KOin7X+hjXCGHAlY8F+IUFeiRwLG0xnwAwbjvC4yQxqDuZHOasvVl2p+hGB9svf0Qb+UW7LYrHfLTEdhg3J1jeiCmkdaKHCsgXt/kVqiKrZMV+hZbXHByoQgSmmmibFDKnSLbPabntlOeCgI446tjWm18/KeSDzXJevwA033XLfA4WKFFN66JHHymEGvHmjOkjirgkIE04aNkni3gHm5qko6dJRos1GaQtRJi+Y7ohjKNlyMCwDUh40uusayw2NdFNjuDU6eVUW0JRjgAnTtVJYU6ymhu3WmPZKZjdKzJKoU5KGSLVkBEj+ScMKJGmODKSQgTTbluDOnNy0v8j6ISPYtMH81aTIRw916zWiw4Dq6NjfQLV5n3Zf9QctYujEtlE0t9aNdFMnOVbu9MVRbd+X648o8FtdnOoQ9gT2IrX83jek3z/yTpo0w687vUGNaiZ/pF0K2bguattjS1buN/1tvn7PPPBWny+qg3mtIZhKX6zaqo9s/Fxvy3/6P/eWe6+mPas7l7+uqmza4RFzq2Nttxvidn6fIwqNkjHiUu2IyY6UF9wiWwJCImIS0iPibt158OT9wMrRGCwOTySRKQKhWGKh0QKd3r8bdUQGtSE2RG0PpGvSAA0wWmnCZK/T3J0nzBvpkjjy4iEc9fmOjTlpeyZoBybJQIjeluqjhHSkIx3pktbhqIl01ERGKRNdgWvA6nNJG2yp2dvIREYpE92Gu8BiZEv2iKEWqrMakbTPPxJVh6QkzzaSYEk2VFKVIg1ZpXQkhxBgsGRyQHpxjT1p2HhJ1Yt0u66AZQ8Vc581x4YN1QZw9lZW6EpF6QVQd+pscNZPOleQRAJYrwDgALD2+JCc98rHwiNw4M5E27iDxQmhLKF7ABl8D3DA7k0CLdoFAWlkZb/0LyNDMQW2ZSl7OhHFKW7xTWiiEpe12ZesnE1BPqQszWlNe/5GhZvLogTlVmMrqxT1sl5XfSOCJJgEf78tsX6TpeW5RGGiOKlTna18xYB2i32k8Ygs4YlJ4t3bZic/78HQmq0BRBOMtutjHZ9zptu3BB57NnnjPj9t5Ru1ydyc3WzZnASbSWATuzEa/nBDRtpGVCNbDr/x/4/g/wrAJw812TZpN2k2KgDBb+M8K+W64iaFd0pUAHJYbCM0K80BIIdAOAW7tN0l5q8sXJuGMgVDCpYZONKoSceWStMsWmbTt4Ce+QwspGMuYxmMLGNihTHymFvLzGp8W3BtsgHPZpY2srbdWNfZ2k1oL4E99hHJZC/LOPkcHODoIKljDpM4ysUp4xVwdZq7bF7O8ZTDw1kT3ODnAl/nhbgr0DX+Lgl2R4CrgtwW7oFoxWIkeWq055I9I3aE3BU0U0100yS36JqnRL1IRcLcF6FQnIdiKcV7JMFjCBqV7QG+BeQ14A6w400AOz8DsPoDLI4H6HOBRUtl9ioxQ2xVTvVYNkoyrpSX8zcaphuPoDBCc9WozJ0zhRw7rh1TK+PKXNtwSVnkvFSpwlWrazjiysAecWXVQwHIUw1ur7PgDBhQ2NRJ/VdcR5QQoKYci1S2517lAI1XvWGubXKOMzT5ZCU2SpSG5VimTCvqpHWuOVnIXLIyrNrjRGEDVThOTVuFlm2n7RpzZvhq3wstrtqXVTmTw2z5X1GlSQpl5sADcppBJOYFzBohXoLYq9AK5CGICmto0LuqsxOiB3EKACFRmH+4gDBWD4i729va7vKuUYcjnaT9YG2oyQLaBySONJDnungzmk0Fco3V5XJclqEvkzQvFIKCsIb0/qAeixBu8h7xLYgQ73biQ3R5OKoKAGEMUg2tuBBeIWkkP8HxYseiyNZJLqrvnAFqKHiRRrATyr4XlSgAgd1QSjJMO/l9PZanWnoPGd9q02ZHLseYS5N0GoiXiEs1t12qaoxOiL36EAP4XSJTQFDVjJXzKzQFCNKEOOHTEPtcmIrosZqKlyEkrGn00eNDRslyrHwQwXB8QVnIpb+7N3aEaHiiy1uoyMDQnX5+4LR/5FFIzOpwWjrAre6y3YpnfmxG0iRNV0CI5Um+I/sYMltuwZrJh9VToasTd33mgxqCp7pQTJPUEqUHFBDmQjixVk4qQfrNBjRduTAlEasz5gsEY8DaawclhckdFRq7WWNMTcbsHvQ8BG2vTFNs6x2Ku7x11g4O/6xVdxc7bj77JsvQbmSmTdd+fKq89fSLD/8Qhnql4+I3ED2vTz5PjQWPKn0JRPerEx5YAR2MQ/STJ1Vjp4cKZOE/MX+whUANDCWgC37xNYTQ+0tLsoDmSJX4P4YXubYnbSQS6z38ICeNqrHS8WS8D7nQj5i2LuOGlUuJaj75Uf7Vvd0snVNNzrJT+qEhnbAes/1kLKY+qCwHBn1GXqF8+fsKkiVpL9KQnIiQgyPqBkiORATEkAEvdYmv3NsTkSJ5JB8UdGyS12Tqw7KVNS1kJjOWYJNYhjd+nTx7I5HVVk7j4ig+qa8hzrlamdPdJy9xqAtBpUZuz8K2c3aB6mHSwe80C7KKGcQpqwqIlOpprLPJ3HWpX4EEE814w5aJhEvtCbfeKYSvgan1usl+pjcRZuQaI4tsFaHWfAaWSOhblNPqaTyYTO5WlvSReLCiASKZtGtDU1ZZXPxAXljNDFIY6/AiZdr88nBeCFWNbvL1ybgfGzrwYC2E6BO9BHOfdYCDpdXAPLQr4anVYNdC4bTAlM7tpIZxuPQR1nCWhFKbYy1udP3D9cGlzufgYOOdBeNQHw4YftYBt0ihAeHzhEgClqc/2/IwA/1wUTLvrLddfNRekmFrpYJKMjP63Tz5AQOh+KzMCMuj02Wuv2ozAzEW6zQQU2j5DC7mhG+YDcnJn4yychbm8t45GhMwFZUyaSSVoV92uX8CjJUXsXCMqD1u1SNDQSN1roSOcwMi9YKcX3ZThvX3A//qtRmSPIt6AESJNf56IKj6WSazdiPEwppr71JdQ9FVSxQeVFmjzphId3LTfiPPUnbPZ9qeYnALbtVktWRnB/ieTS7r8YF0bFHxuvSMIvvzFI4+0/r9HjItjWdKGQm+L1GB8Y8FGRrMUR/g5R8yvd4kxMTWpaUydERmyNgnrX14y7B3rwAf8oDqMxX99mVKKRLDxy/+Sz/ziqrKrZmRQ1lfq2Qi1/fZQL5YD6B8q7q7WcqEizBzAhO0vP6IHSacKqM8J0m7gSVOCxu5j199/tJAOItWH5D7tZ3E9lNzhWWsKJDo4mlkxEIs0SXdeS1TYOtaGskyfHVhjMxEraVJxa+9zWRaR6nNRCUppWONk05ZjjfItCVjwb5j7or6TCyORfx7nSjMcCuHldqlV/n/zHEd5yEilFX7JHFZHzsa1Xx1g84EK4eSRrTKB190PAmnBrG73oUKDLcNz4R18+XtsiJ12KJyQ/thI8S7u/gsJcsjLTknY+sDDL7XkcAv/FajPENc4bPhjfQVxj9njrdWu84W7es0b5PF938KBk9Do/7OjKV8Jh8qFQzaD/mAMuXj7JxMvgxAlUk5OwnMMOmtd34HYtvt6sbrlqW6RSMul2yn5pWTWJuXqGaFdVXJSK0Ycabs6Z2V+p+8N5klWWmgsylhIiIrReedX+krINqWtxHJlpox1g7Dj4+z/VVo1jmBZuXA0FLSOOaGojaT9drqCkNgvHO3FZ2goktgVdssBdFl0dbX6Ofr2PKzJDqp82tY3Ui0/hiteVZ+JhTIcJG/FSpfNhEMxKUxW6exGNXXgwwjijPe6us/48g91+5ufTgpMFrFiedIwrA6QC1qrLfmTrHt1MCjQjCpwhcVHD4PS7CsiBFYWkRv6SlDrkV/r9+1UHIEgyXONe9TQBnmcZqmB490wC4cpYNHODrk1Sg60QcyEL66Yi6IQlLhkut7+PzUJWs5Jrdzbf3zaSlQRCJPXYMjbi0BfAWXiviJptUugJYp4EDWLBj1VpdIvWx1PfdSlFhNxHN7k6JKSOSJoZpJIA3Je1ZwU1cCZGTIA6qB8Q+m2mevhy0h+Sfc8YSOdtY66Oppkk9iBVIv7Sc0WH3XpWLiDIjf+hmE+A0eDRtr1RAnyhjqCKHcIRtM/2y1aOxHaOngxwNt+oY+zeFa8Jl9g1ec2ob8SCPICZ5Lo+0IR4ejnByYq1C0wZ4GyDsR7eGJbc5JWb51A1p1W0xeIm5hJu9DMMzBpuImZB4ug8efcw/AV8ImE7ZbTwtQCDMDPefepyZXsGfHym5r66Nt9MWb8sLsZqJNsFp3235YQ/6jfe/tklvP+hVutQlndc9Yh6iXlJLzHkOMP7VWB1ORMimdK8CE1p2I5KuQrrjlAUo/1esdAD9SqLov4sD+3B8hxNqwkyOIyIEuuBvaf6mDKKqIqvT8izbKidiJfPIjv3fTRD0BR/H7CterpTcf6pwIVHjUXyA9bz2uSCvkfo5v0DCLjXena2kUzqk1P8Iiq1Qmv3zrUu/mEDh8DO8Y052uYtAYGMzPTCjc97qLAWOQJm96mCldJ+E5rhM7nSflcec5Qf4eQusZi1hmXl1I6SfiutBJp35bsaODpq2wrPQePqwXnH4txNdJYJNgdpsen/aB+/Fzj9Hc4PxocGTREazb1VNFqMjCm6OpxylqxewZZDzmFfSInmJ3TXtDTuS2d6nOcqvUsb2v+TbLiOfDxFzSM729tBAsMc654fr5/8nTW04Xi1r6m0/1Hyf2h212yTm7q1xCtbPGb0iRhciRDmqWrX8nDPJBrEDqof24Fqfrfk2MM+TiUqKFlxvSy05OXKXm9ttYXDsgg16y2tU0LQPQE9v5MdcNf3tjJ8cYXyzUlyqZueK+Zc3cbRv8fUpt7QC/A9VpDkf8Q6i+SKaSIMPZFEXSQQHgVIpTuA6+T+Qnb1xBCgZJSkWkSERlD2W23tVhr2tQGT3FWeo9ye0+kexxdDxX8v1r5j1/2yxdaAhZb9LksKk9GeKmmXEFFS4iaLzQmkNb0drbyjd0bMqOSRJjp9r0XA1xYixDHcFVBwcbpZfP1Sw5ssnq/PZJkOsHhYJTuSSTKlDG+VswiU/dzOLMfBLiUmduMWbPV1tPOWfMzlHG/EM5DZt+aEtUBqlUNVyzmyrXp0j1r2l6e1c1/VRJ6a6/djelHs4XiWxSYULlMnxsTdcEIBxacXZHsKHNmJk4O5GOng6c1Z4fI88LmcnV7EIaoKnnKCuzmGCmCgAyvriaTutvOGntDBC29nSbCu3ocsYgv3i9ot1h1+J4jYkS2LySSnsb/aqn1Uu5Hj1Xi5949qPJv3u59NRxUtyD9+9L8uXxTHIldT1hosbUF45jYGqjsjF2CZd7uSxoyDseOI3Lu8yLSewOzClvZGuqwivZDAqOv/eiEWd1i+JeHafnBciPNj+yMdRMx+Kvwv9Q5KLB4Rx+VO5zmYW7sxq1ZDhgSOe4TWqDWYD9QIzsRzlTzxY6zy40989WsVRE0jQN0NwSeJ3/adcV4Vlxmjd7+hRCwkQpXS3ELNxQTC2VpzMzq+sh/XnUBZl1C8D5FKVtY27n6l4pEgLerKNs01i2/pMwyAdnxm8fJmuYwnSaGAfUqcSzRi9cNxGsYOzlPO1QDWzz4h+ig1INe922wTOlcU+FR9x9lb+vnFHQl2fSvslq/qMbW4Kv8c3OGTlJbVWJXZZzUWZjVJ3f3s7c8cT8pBP4utqFvcejwlrFE3UdsJGNk4qdWZ+ZnwkLw5FMsGPvWkLZe4sOhsi1p7QI/DYqNewj/HD11MnbIbDXHi+GN5as2VqpfrGAxmn6gcy6iH+3apzV5cPBuQQprEtN7KcOT6RD/D5aBm/sYr2M/3RLy9NjEp0sn77dknu4H/zrtjGxH173muFkIE8Os7/25HC/fbKKMkdt0TexPqTSsvlsSvxz8g0cz7e6QOCzrPAJf50Q6/YXxHoaAAYaIANqlENGaYVUvCjEpSUFltvby+0m2dReaeciafnFDX/NIOcu8rmC/TyKD6zx2h+u4nBzlkNHx+la5mx7IC6+GpzvyMz1TSJg3lXTdZFczdhAboiMM9rD8pOZS6QS795xlrbOoX6Z7wKpgdx3mND6M3rs9DZH9VqBuYjUTExNbhrtIFzXl/ozLtGOsbjCdasOVkwsOk0aOdj/grU/s4lj7fwcMXeQnhGVX8wP6lGVv1EyY8nU0CJNb/vdJapiOOKnM5rNZyvoHD1tmozu7/buT0ork5l0eZIUt7lHV8lYeTprKj0dIDV1OMJPcnl3Bkg4BxO+mwcP3XL12bKf0ZbPNMmDxLxmykLTILJc1xMs+dqRP3fmPh0Ax29iiymDa7ZtYnT3jDtck0gSXT/rdcW8WsbhN8/lg5lbarfNCqveI0LJ9gf4/q/p6Ky+1sKybbbOptut/C/R0vveOZDxHcbaHPXIMy39Re2XQuMPfN4WwqTzBdEuKi3pV8Vipr/uuOElHvd4Q8Mjrx8N0MuGQkIpMz61YZyvssUk8kTTCaXbs59Bf4e98q+M+7ZDkJyaQdkJ4bEAmXWc5cg5es1uEk7+tqLZqet6XIwFZTbuXr0bRuVdAPT93fNck06uNEHdKAyPOqQ+ADvIEBhlsX0KZkFWs40lnIKeAEDmIoJkRlstJ6cpa0ZaZSNWOxq/3sZdXDPO6NqikblMKt+JP3zmzT09Jwi9kdo47Xvb24m47+8SF9/ZfOXxv4DIm27WHlkkE0rJKS6Jah8qPOZVa16JOoFrf+3/otwrxy+OZkhvOjQ+43SXph4lP2O/JemLhPFrPyD/9Xr8QGi9ndulzdUSJ8JhwaovSOaF0GVEvDiB814jNU4OSMPh3AWvmZyrqrbu85mAPT+fLFoyIXPp2uWR6IUrJdFU4LzjGQg/4Q/BokqLyempu5yeNJMFRBPgLDU9wcqnWqMKxE2FKaX4goVWF/7g+cREQmIq4dU5evyF25lG14qiQh4UsCPVVuYhAXseDc73R5KtoYYbCjgg3r6zp2e1dgUIvvhjmlSAt3xMvqHbueqaosMkeo76vZHpLpYUYDMMmpqDjZ+MiRywCcKmP9+73n1nXboq4tu+lzRNXOTFoWswrjZaz6gGniAYJ00yYXHmN/qkemQ1cUHygg62kSn6nyLpBx21EzHuVPaD4XJfo6gUTM1gAk3PI2Y3nFrgNrCS29RRq5iaowIJGcizKMoLM+7kF56jHcy60VE2P8t69nfAsxS1YvOwDq9tBc1800NkUZnXImZYgABZUB8kyAcv2UU0eQGhqCt0EdB50bjg1EyKU00eICEUfd1VuHLicB6BFGKrddLokDeS8qWLh44JMAFKmxysa7tnkwlJaL+SxpnblupbOnkUCLQ1Gdwgw4fUlIPZ5zxSvvGVNsSUMBXpU4viko5QkQlS9MhI6Tt8EEfhXKJ9hV52yUMmlWaRc0kixTPEjKdT0iYSsvPxOMNyW/+KWhTkdTYRSXdfQEdgQ9Id7i/0xj14OImRlIU0CkaDweI0khaaSoojTnTMLTDCcZEwx4VfTDyFm3/wDP9z/n8C/6ERLQk/kxnvfZlh2rNnRVORvh5u1d8VITb/ojJRCIA7vpVSoHvL1Bz9z8ngqRE9926yQ/6qpCuZ6mxGUzP6ojUNOk+S00CXvJIntPc12jq1+0onlMOc8mSz1qm2s7kyV10o6+bBev5Cqpa7iEsSKAXJqacszkvRFYi4audzibTTOqVmSQURuZS7L7q1aIpIGE5hJGUnjU6qsZFyGkk7TaWEERcyySeL4c+DtdVu1WBYRibBzaaxzNj5MXVH+JNFktDa5H4na3vFwaFvrwPha4BOIH0FAGvfraGImqqiUNTYaqbi5q0tu4FkprXyHHIQ32x2fGVu6qUZp9TV4XY3pqGjtAtxls3xpRmrt5qGhk3fLfMwvjI3mAWDMk1rxZRRi3d7qRizW+cT+Wfj9tV9AL02XM9KYWqJ1Kh6ETPea2vIEaA3ZZqyE6286iH0ZhvQqakibRR6q1R0birPLsV6s6nKLY1bqFvL8XplcpRPe+GyCZQdVJ1rlNxUkb+K41vNja/JOr02SgyNLy/N+Mqyjy8pW70shRjVVJk8inklubzH1pgxgJXUeopOXF/B0GuTrxKbgMtoYm1kpJfGCw2NpqyaPrCB1vYBaofHqDOuRx/9SxYpNwVcqHyghY4KJg+W7xdDsFpeezSptZ4CML2klWcNZojTfK6sdOCQXho5ztQbaq+ao4zH1RwR+tmk12WuWgzc4S11F7mSLsVctdQWs+lSDFWraOVJRZEJ7ZwCuR5GtSFAcl2JvtV3b33F8rFAnmEHK/XJcOFruT7Sa6OuttmjodphiIe8XVs8Va/aNWq4JLprqkJt1wXjJbUSqf2Nxo3R/ZGLvEOup2YnHtIr8j56KHKmOl6MK9XJiEZZWpGD1ZkkzoyeweN4TbhF5frGfeqiA9xhR41VOTUq1w+DC9yhmmzUfsLZ0ZO+Bx54d2rJM6ByaaUPSnt2TSbwbcAT6l4ltVUcX5nu+JL8U2XNVYrOWL4ZSWyg8Q5VKK20DWXGNuRWqCfGmOw9aaM8JvCuVCZH8OD5/8f18l9Mb9WwV8BhStdEesuJRyA0b4wXlvLd+r8N9//Vug+pWrB+9K1FXS3Hfh6/qnek9cFdL1bnU0XJ4rO3UfaXCcAuoHbqSUyXk+QfkJGXeSmIp2/tvWLadyYZyK+9nEmtWLwPm2mmTMbytp4KukpmoeGXXkk6yZPNZijw56XzRu52imkPsm+vpbtods1eyU+9o516xyr7R/Fe/UBtS6zao3h697czZBKrf0oYvSOb6VudsCgZX/Zynss7ew7oCppMvxavZQTqR1QAPcC0hlA6OgMka9IIj64UKXUJsCaAPCoVsGUm8QSlrZ7VOqW0E1BqtUNfn8XI0wxh0wJ1ZoyRJhv7VlA5tEg7RnRAikoRK2Xf8U0AO6G8xyZaKq4icEueNVw4rnlQOeTGVNFQyhXkejlu65xpDnxT+RxHklNVOu2Bz+oY6ci9Bqm4wGyFH89HEsNYUWI818s5d73VK+hG5dpSTKcol1JwAZ7uTG1TXNqjYPr2qPIdDD/Get7teUkuZxOc/46sZmBnDYNR5ZA9iqd/tyufFlHFwDGuE6XJYDwouqojiCwKELItBQYTH9vaKM21dUnzxwxA3VWBacU+FbTHI9fqEQhrIWag/96154xBbi/FvVVKPCMp7War0p3NAPlMXoqNskJBvbV5V77TiqJJKL/pxqYeEzW13mSISQrvEATkmhsz/nXZTdbw/lNFJ9oA76yHHoC5ubl3/n97rBd2Cy9gDQME/OdXokDmnwzkcfm3yWHvxZfXX0fQXbIescElK8aZxoPQ1ohYsycDli7TSaRFqqG+4WGg/QC7YJE12X4X/PJH+KxZzd9H8kNbS+J5RmRLRmCz1xCiIsHiANvzfCeaAKPWeqNKk0XbNLHqBWvmk/mZRYIFmzrS0Lde37poXgf7d/ydXb4tsk4p0ZJ/EMJg7CfXzhkCA9Hg6D37omneW44w2usD6fCKWudjbVi4Bq4L1XLuzE5cyHTWDS5ZQUeLE/x6ez8I0mb8Z52vjclcMvbtKVnl0bxQBu+onTg/WS2qwap77HTIeFkIZ1vnGby84ShptznJ+CJ0gFgdW3kjcUMDRiUiaypppZBtH/N85JoT/7K5jRLMHEg2fMDmGnyEz6J9DlzjFRi6kQImQcyF8pgua5ZyhrGjlwimWR5+tuLZOQwE+NYSlGz08b1pCySwhVQEtGACuHvmaES8fW3E1FW4rJEQ7aOWzDdSjM1ppHHnLNS3fQDpppPROedYvNjWoIjFFLRTi0Wtz8x8g8yZGBwFZW1QA5dsSKNAA60dpDVCdk7SQEEtPJGDHpN9pQQxB86cuM9795LIQgkPHQuwggwOrDSkkCaWTsciTlsnWH135xoPmeH0s0SQcCLmxlKiHEIYF7EIQGnKrWzgD6vM8RNjnLbFW42nIm3LagNsIyKlSTSGNktnsnaa4YL0BbC7dzh3kvj/7W9BCjCCVQhEIgrRwMYwqJASMWCU9jARC2zDRhykhtSRBgj1Ic1oEUU7OuwMIN3oRZ99DDhwjGGMYuwrcUxiGjOSmMcillzCDY9r+L4bRFax5habjOIe2wgijCh2sY8DzzjGKeJIeEeqaM5xieu97/M50NLj6Pjk9Oz8QmAylc4INhL2Kickf49QKJbKlWqtLlz/2GarLaLT7YlUefRgOBqLmpyLvhBzeXV945u427tI/HQ2XzgbSFqtJW80GzrP6LAzZn84nuIXL1+9fvP23fsPH437FEaxCd/SLC9M/K31Tlqeule7oPfu1sauH8ZpXtZtP87rft7P9/e3R60vGtVown7TXGNAbu7u7wi3U4C5iWyq5j52ImE49m6R9N9F6/z/2b2C3h1vgX3/3Wow26ohMZkuWUXIWvoHEdnDyuSIhaJsS34iH/OEzZGkwM+RqBMVPxPEaVrbTkrzM1Bc/nu7qazdQeQAjYPaublsO/h6fty7HpNfMOfmfZm1KvmkQ/uwJNHKwj48srT7YEH22mnOhj4cEemilfVdk4u7yu1y1DXL7Dv6zGqr4z586Bb+e3N/N3X/E4aZmZ/d1T9K2G5JWCeB8Ip/VdlrdwER1FIRIWh31Cc6nMYybUw1WU/qlhPawUkWrO0/p2hN1y23LbbRXR1ye5w/iKIosuf70w+Vd7FQB5n2kWXWxMSMS8yfLd/w3p74vDkFZNHzIacoqWhMFR6DhX1xtqxv6dK15VBbv672oEy2O9YeL9pqryURQT7A6giLQxTyEsZr/xm11PBiY+SNjm8xdnqTR0WnWox/YY8Lm18cRzG3MWWqVKhSpp4M5R6JOIqjly0vJ15GL1u/bpPCNc1nl3DTys2svnpP1GPt484h9nBapJc9Xc7dDrJ6txH+F44kh2XvnK/ilRJNKp3rHl5IumT8ORzLN0iWcUqQvx28Px9ZdpQjeaWaMg==) format("woff2");unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF}
@font-face{font-family:"Barlow Semi Condensed";font-style:normal;font-weight:700;font-display:block;src:url(data:font/woff2;base64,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) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:"Barlow Semi Condensed";font-style:normal;font-weight:700;font-display:block;src:url(data:font/woff2;base64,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) format("woff2");unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF}
`;
const LIVE_PRO = String.raw`
// ==================== 4.0 page: icons, languages, tabs, the plate, sheets ====================
// (String.raw: write "\u00B7" escapes as they are; no backticks and no dollar-brace in this part)

// ---------- icons (one stroke family on a 24 grid) ----------
var ICONS = {
  gauge: '<path d="M3.5 16.5a8.5 8.5 0 1 1 17 0"/><path d="M12 16.5l4.2-5.2"/><path d="M5.5 20h13"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  rack: '<rect x="4" y="4" width="16" height="7" rx="1.6"/><rect x="4" y="13" width="16" height="7" rx="1.6"/><path d="M7.5 7.5h.01M7.5 16.5h.01M12 7.5h4.5M12 16.5h4.5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  chevr: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
  chevl: '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
  chevd: '<path d="M6 9.5l6 6 6-6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  play: '<path d="M7.5 5.5v13L18 12z"/>',
  stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="1.6"/>',
  pause: '<path d="M9 6v12M15 6v12"/>',
  restart: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4.5H15"/>',
  power: '<path d="M12 3.5v8.5"/><path d="M6.6 7a7.5 7.5 0 1 0 10.8 0"/>',
  logs: '<path d="M7 3.5h7l4 4v12.5a.5.5 0 0 1-.5.5h-10.5a.5.5 0 0 1-.5-.5v-16a.5.5 0 0 1 .5-.5z"/><path d="M14 3.5V8h4M9.5 12h5M9.5 15.5h5"/>',
  update: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v8M8.5 12.2l3.5 3.5 3.5-3.5"/>',
  trash: '<path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12.3a1 1 0 0 0 1 .7h6.4a1 1 0 0 0 1-.7L17 7"/>',
  edit: '<path d="M15.5 4.5l4 4L9 19l-5 1 1-5z"/><path d="M13.5 6.5l4 4"/>',
  stack: '<rect x="5" y="9" width="14" height="11" rx="1.6"/><path d="M7.5 6h9M10 3h4"/>',
  cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  layers: '<path d="M12 4l8 4-8 4-8-4z"/><path d="M4 12l8 4 8-4M4 16l8 4 8-4"/>',
  vm: '<rect x="3.5" y="4.5" width="17" height="11.5" rx="1.6"/><path d="M8.5 20h7M12 16v4"/>',
  disk: '<rect x="3.5" y="13" width="17" height="6.5" rx="1.6"/><path d="M5 13l2.5-7.5h9L19 13M16.5 16.3h.01"/>',
  cpu: '<rect x="6.5" y="6.5" width="11" height="11" rx="1.6"/><path d="M9.5 3v3.5M14.5 3v3.5M9.5 17.5V21M14.5 17.5V21M3 9.5h3.5M3 14.5h3.5M17.5 9.5H21M17.5 14.5H21"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="1.6"/><path d="M15.5 8.5v-3a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3"/>',
  link: '<path d="M14 4.5h5.5V10M19.5 4.5L11 13"/><path d="M18 14v4.5a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1H10"/>',
  snap: '<path d="M4 8.5a1 1 0 0 1 1-1h2.8l1.5-2.5h5.4l1.5 2.5H19a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><circle cx="12" cy="13" r="3.3"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  warn: '<path d="M12 4.5l8.5 15h-17z"/><path d="M12 10v4.5M12 17.2h.01"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8h.01"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12L19.5 3.5M16 7l2.5 2.5M14 9l2 2"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.6 3.6 5.4 3.6 8.5s-1.2 5.9-3.6 8.5c-2.4-2.6-3.6-5.4-3.6-8.5s1.2-5.9 3.6-8.5z"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5h4"/>',
  folder: '<path d="M3.5 7a1 1 0 0 1 1-1H9l2 2h8.5a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z"/>',
  download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>',
  more: '<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="3"/>',
  wand: '<path d="M4 20L15 9M13 7l4 4"/><path d="M18 3v3M16.5 4.5h3M20 9v2M19 10h2M10 3v2M9 4h2"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  dn: '<path d="M12 5v14M6.5 13.5L12 19l5.5-5.5"/>',
  up: '<path d="M12 19V5M6.5 10.5L12 5l5.5 5.5"/>',
  temp: '<path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z"/><path d="M12 17v-6"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>',
  bolt: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  shield: '<path d="M12 3.5l7 3v5.5c0 4.2-3 7.3-7 8.5-4-1.2-7-4.3-7-8.5V6.5z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="1.6"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  net: '<path d="M8 20V5M4.5 8.5L8 5l3.5 3.5M16 4v15M12.5 15.5L16 19l3.5-3.5"/>',
  doc: '<path d="M7 3.5h7l4 4v12.5a.5.5 0 0 1-.5.5h-10.5a.5.5 0 0 1-.5-.5v-16a.5.5 0 0 1 .5-.5z"/><path d="M14 3.5V8h4"/>'
};
function ic(name, cls){ return '<svg class="i' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || "") + '</svg>'; }
function el(tag, cls, html){ var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function txt(tag, cls, t){ var e = document.createElement(tag); if (cls) e.className = cls; e.textContent = t == null ? "" : String(t); return e; }

// ---------- languages ----------
// Text on the page is written in English; when another language is picked, every text node and placeholder /
// label is looked up in its dictionary (exact text first, then patterns like "{n} updates"). Names the user typed,
// logs and the compose editor are left as they are (translate="no", .nm, pre, textarea ...).
var L10N = window.L10N_INIT || { lang: "en", dict: null };
var L10N_PATS = [], L10N_MEMO = {}, L10N_MN = 0, L10N_ORIG = new WeakMap(), L10N_AORIG = new WeakMap(), L10N_PR = null, l10nObs = null;
var L10N_ATTRS = ["placeholder", "aria-label", "title"];
var L10N_SKIP = "pre,textarea,script,style,[translate=no],.nm,#title,.notr,.mono,.grph b,.pft b,.pl-model,.u";
function l10nPlural(o, n){
  try { if (!L10N_PR) L10N_PR = new Intl.PluralRules(L10N.lang); var c = L10N_PR.select(Number(String(n).replace(",", "."))); if (o[c] != null) return o[c]; } catch (e) {}
  return o.other != null ? o.other : o.many != null ? o.many : o.one;
}
function l10nCompile(){
  L10N_PATS = [];
  L10N_MEMO = {};
  L10N_MN = 0;
  L10N_PR = null;
  var d = L10N.dict;
  if (!d) return;
  Object.keys(d).forEach(function(k){
    if (k.indexOf("{") < 0) return;
    var parts = k.split(/\{(\w+)\}/), re = "^", names = [], lit = 0;
    for (var i = 0; i < parts.length; i++) {
      if (i % 2 === 0) { re += parts[i].replace(/[.*+?^()|[\]\\$]/g, "\\$&"); lit += parts[i].replace(/\s/g, "").length; }
      else { names.push(parts[i]); re += /^n\d?$|^count$|^pct$/.test(parts[i]) ? "(-?\\d+(?:[.,]\\d+)?)" : "(.+?)"; }
    }
    if (lit < 2) return;
    try { L10N_PATS.push({ re: new RegExp(re + "$"), names: names, key: k, lit: lit }); } catch (e) {}
  });
  // the most specific pattern first
  L10N_PATS.sort(function(a, b){ return b.lit - a.lit; });
}
// translate a text and fill in {placeholders}: tr("{n} updates", { n: 3 })
function tr(k, v){
  var d = L10N.dict, t = d && d[k] != null ? d[k] : k;
  if (t && typeof t === "object") t = l10nPlural(t, v && v.n != null ? v.n : 1);
  t = String(t);
  if (v) t = t.replace(/\{(\w+)\}/g, function(m, n){ return v[n] != null ? String(v[n]) : m; });
  return t;
}
function l10nLookup(t){
  var d = L10N.dict, r = d[t];
  if (typeof r === "string") return r;
  if (r && typeof r === "object") return l10nPlural(r, 1);
  for (var i = 0; i < L10N_PATS.length; i++) {
    var p = L10N_PATS[i], m = p.re.exec(t);
    if (!m) continue;
    var v = {};
    for (var j = 0; j < p.names.length; j++) {
      var x = m[j + 1];
      // a filled-in part that is itself a known text ("Pick from {what}") is translated too
      v[p.names[j]] = typeof d[x] === "string" ? d[x] : x;
    }
    return tr(p.key, v);
  }
  return null;
}
function l10nText(s){
  var t = s.trim();
  if (!t || t.length > 700 || !/[A-Za-z]{2}/.test(t)) return null;
  var m = L10N_MEMO[t];
  if (m === undefined) {
    m = l10nLookup(t);
    if (++L10N_MN > 4000) { L10N_MEMO = {}; L10N_MN = 0; }
    L10N_MEMO[t] = m;
  }
  return m == null || m === t ? null : s.replace(t, m);
}
function l10nNode(n){
  var p = n.parentNode;
  if (!p || p.nodeType !== 1) return;
  var cur = n.data, rec = L10N_ORIG.get(n);
  if (rec && rec[1] === cur) return;
  var out = l10nText(cur);
  if (out == null) { if (rec) L10N_ORIG.delete(n); return; }
  if (p.closest(L10N_SKIP)) return;
  L10N_ORIG.set(n, [cur, out]);
  n.data = out;
}
function l10nAttr(e, a){
  var v = e.getAttribute(a);
  if (v == null) return;
  var recs = L10N_AORIG.get(e) || {};
  if (recs[a] && recs[a][1] === v) return;
  var out = l10nText(v);
  if (out == null) return;
  recs[a] = [v, out];
  L10N_AORIG.set(e, recs);
  e.setAttribute(a, out);
}
function l10nWalk(root){
  if (!L10N.dict || !root) return;
  if (root.nodeType === 3) { l10nNode(root); return; }
  if (root.nodeType !== 1 || /^(SCRIPT|STYLE|PRE|TEXTAREA)$/.test(root.tagName)) return;
  for (var a = 0; a < L10N_ATTRS.length; a++) if (root.hasAttribute(L10N_ATTRS[a])) l10nAttr(root, L10N_ATTRS[a]);
  var w = document.createTreeWalker(root, 5, null), n;
  while ((n = w.nextNode())) {
    if (n.nodeType === 3) l10nNode(n);
    else for (var b = 0; b < L10N_ATTRS.length; b++) if (n.hasAttribute(L10N_ATTRS[b])) l10nAttr(n, L10N_ATTRS[b]);
  }
}
// another language picked (Settings or the setup guide): every text goes back to English, then to the new one
function l10nSet(o){
  var all = document.createTreeWalker(document.body, 5, null), n;
  while ((n = all.nextNode())) {
    if (n.nodeType === 3) { var r = L10N_ORIG.get(n); if (r && n.data === r[1]) n.data = r[0]; L10N_ORIG.delete(n); }
    else { var ra = L10N_AORIG.get(n); if (ra) { for (var k in ra) if (n.getAttribute(k) === ra[k][1]) n.setAttribute(k, ra[k][0]); L10N_AORIG.delete(n); } }
  }
  L10N = o || { lang: "en", dict: null };
  document.documentElement.lang = L10N.lang || "en";
  l10nCompile();
  l10nStart();
}
function l10nStart(){
  if (l10nObs) { l10nObs.disconnect(); l10nObs = null; }
  if (!L10N.dict) return;
  l10nWalk(document.body);
  l10nObs = new MutationObserver(function(ms){
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      if (m.type === "characterData") l10nNode(m.target);
      else if (m.type === "attributes") l10nAttr(m.target, m.attributeName);
      else for (var j = 0; j < m.addedNodes.length; j++) l10nWalk(m.addedNodes[j]);
    }
  });
  l10nObs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: L10N_ATTRS });
}
// a number in the language's own way (1.8 / 1,8)
function nf(v, d){ try { return Number(v).toLocaleString(L10N.lang || "en", { maximumFractionDigits: d == null ? 1 : d, minimumFractionDigits: 0 }); } catch (e) { return String(v); } }

// ---------- tabs: Overview, Control, Servers ----------
var TAB = "home", tabTop = {};
function tabsBuild(){
  var nav = el("nav");
  nav.id = "tabbar";
  nav.setAttribute("role", "tablist");
  nav.setAttribute("aria-label", "Sections");
  [["home", "gauge", "Overview"], ["ctl", "sliders", "Control"], ["srv", "rack", "Servers"]].forEach(function(t){
    var b = el("button", "", ic(t[1]) + "<span></span>");
    b.type = "button";
    b.dataset.tab = t[0];
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", t[0] === "home" ? "true" : "false");
    b.querySelector("span").textContent = t[2];
    if (t[0] === "ctl") b.appendChild(el("span", "bdg"));
    b.onclick = function(){ showTab(t[0]); };
    nav.appendChild(b);
  });
  document.body.appendChild(nav);
  ["vctl", "vsrv"].forEach(function(id){
    var v = el("section", "tabv");
    v.id = id;
    v.setAttribute("role", "tabpanel");
    document.body.insertBefore(v, nav);
  });
}
function scrollEl(){ return document.scrollingElement || document.body; }
function showTab(t){
  if (t === TAB) {
    // the tab again: back to the top
    try { window.scrollTo({ top: 0, behavior: RM ? "auto" : "smooth" }); } catch (e) { scrollEl().scrollTop = 0; }
    return;
  }
  tabTop[TAB] = scrollEl().scrollTop;
  TAB = t;
  togglePmenu(false);
  var b = document.body.classList;
  b.toggle("t-ctl", t === "ctl");
  b.toggle("t-srv", t === "srv");
  var bs = document.querySelectorAll("#tabbar button");
  for (var i = 0; i < bs.length; i++) bs[i].setAttribute("aria-selected", bs[i].dataset.tab === t ? "true" : "false");
  var v = t === "ctl" ? document.getElementById("vctl") : t === "srv" ? document.getElementById("vsrv") : document.querySelector("main");
  if (v && !RM) { v.classList.remove("tin"); void v.offsetWidth; v.classList.add("tin"); }
  scrollEl().scrollTop = tabTop[t] || 0;
  if (t === "ctl" && typeof ctlShow === "function") ctlShow();
  if (t === "srv" && typeof srvShow === "function") srvShow();
}
function tabBadge(n){
  var b = document.querySelector('#tabbar button[data-tab="ctl"] .bdg');
  if (b) b.textContent = n > 0 ? String(n) : "";
}

// ---------- the rating plate (Graphite look): the server's facts and ratings ----------
var PL = { f: null, at: 0, s: null, rk: {}, uptT: null };
function plateBuild(){
  var p = el("section", "plate");
  p.id = "plate";
  p.setAttribute("aria-label", "Server plate");
  p.innerHTML = '<i class="scr a"></i><i class="scr b"></i><i class="scr c"></i><i class="scr d"></i>'
    + '<div class="pl-top"><b class="pl-model" id="plModel"></b><span class="pl-os" id="plOs"></span></div>'
    + '<dl class="pl-facts" id="plFacts"></dl>'
    + '<div class="pl-rates" id="plRates"></div>'
    + '<div class="pl-net" id="plNet"><span class="nl">Network</span><span class="dn">' + ic("dn") + '<b id="plDn">-</b></span><span class="up">' + ic("up") + '<b id="plUp">-</b></span></div>'
    + '<div class="pl-note" id="plNote" hidden></div>';
  var rates = p.querySelector("#plRates");
  [["cpu", "CPU"], ["ram", "RAM"], ["disk", "Disk"]].forEach(function(r){
    var b = el("button", "rate", '<span class="rl"></span><span class="rbar"><i></i></span><span class="rv"><b>-</b><small>%</small></span>');
    b.type = "button";
    b.dataset.k = r[0];
    b.querySelector(".rl").textContent = r[1];
    b.onclick = function(){ plateTap(r[0]); };
    rates.appendChild(b);
  });
  var mw = document.querySelector(".monwrap");
  mw.parentNode.insertBefore(p, mw);
  plateFactsDraw();
}
function stampIn(e){
  if (RM || !e) return;
  e.classList.remove("stamp");
  void e.offsetWidth;
  e.classList.add("stamp");
}
function fmtUp(sec){
  if (sec == null || !isFinite(sec)) return "";
  sec = Math.max(0, Math.floor(sec));
  var d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60);
  return d ? tr("{d} d {h} h", { d: d, h: h }) : h ? tr("{h} h {m} min", { h: h, m: m }) : tr("{m} min", { m: m });
}
function gb(b){ if (!b) return ""; var g = b / 1073741824; return g >= 1000 ? nf(g / 1024, 1) + " TB" : g >= 10 ? Math.round(g) + " GB" : nf(g, 1) + " GB"; }
function plateFactsDraw(){
  var f = PL.f || {}, dl = document.getElementById("plFacts");
  if (!dl) return;
  var model = document.getElementById("plModel"), os = document.getElementById("plOs");
  var mt = f.model || (st && st.platforms && st.platforms[UI.platform] ? st.platforms[UI.platform].name : "") || "-board";
  if (model.textContent !== mt) { model.textContent = mt; stampIn(model); }
  os.textContent = f.os || "";
  var rows = [["Address", f.address || (st && st.host) || "", "mono"]];
  var up = f.uptime != null ? f.uptime + (Date.now() - PL.at) / 1000 : null;
  rows.push(["Uptime", up != null ? fmtUp(up) : f.wait ? null : ""]);
  rows.push(["Processor", f.cpu ? f.cpu + (f.cores ? " \u00B7 " + tr("{n} cores", { n: f.cores }) : "") : f.cores ? tr("{n} cores", { n: f.cores }) : f.wait ? null : ""]);
  rows.push(["Memory", f.mem ? gb(f.mem) : f.wait ? null : ""]);
  var html = rows.filter(function(r){ return r[1] !== ""; });
  dl.innerHTML = "";
  html.forEach(function(r){
    var d = el("div");
    d.appendChild(txt("dt", "", r[0]));
    var dd = el("dd", r[2] || "");
    if (r[1] == null) dd.innerHTML = '<span class="skel"></span>';
    else { dd.textContent = r[1]; dd.setAttribute("translate", "no"); }
    d.appendChild(dd);
    dl.appendChild(d);
  });
  clearTimeout(PL.uptT);
  if (up != null) PL.uptT = setTimeout(plateFactsDraw, 60000);
}
// facts from Scriptable: { model, os, address, uptime (s), cpu, cores, mem (bytes), wait }
function plate(f){
  PL.f = f || {};
  PL.at = Date.now();
  plateFactsDraw();
}
function rateSet(k, v){
  var b = document.querySelector('#plRates .rate[data-k="' + k + '"]');
  if (!b) return;
  if (v == null || !isFinite(v)) { b.hidden = true; return; }
  b.hidden = false;
  var p = Math.max(0, Math.min(100, v)), r = Math.round(p);
  b.querySelector(".rbar i").style.width = "calc(" + p.toFixed(1) + "% - 2px)";
  b.classList.toggle("w", p >= 80 && p < 92);
  b.classList.toggle("c", p >= 92);
  var vb = b.querySelector(".rv b");
  if (PL.rk[k] !== r) { vb.textContent = r; if (PL.rk[k] != null) stampIn(vb); PL.rk[k] = r; }
  b.setAttribute("aria-label", tr("{what} {n} percent", { what: b.querySelector(".rl").textContent, n: r }));
}
function plateStats(s){
  PL.s = s;
  var p = document.getElementById("plate");
  if (!p) return;
  p.classList.remove("stale");
  rateSet("cpu", s.cpu);
  rateSet("ram", s.ram);
  rateSet("disk", s.storage ? s.storage.percent : null);
  document.getElementById("plDn").textContent = fmt(s.net ? s.net.down : 0);
  document.getElementById("plUp").textContent = fmt(s.net ? s.net.up : 0);
  plateNote();
}
function plateTap(k){
  if (UI.monitoring === false) return;
  var on = expanded === k;
  var rs = document.querySelectorAll("#plRates .rate");
  for (var i = 0; i < rs.length; i++) rs[i].classList.toggle("on", !on && rs[i].dataset.k === k);
  if (on) { toggleCardRaw(k); if (monOpen) toggleMon(); return; }
  openCard(k);
  setTimeout(function(){ var c = cards[k] && cards[k].el; if (c) c.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "nearest" }); }, 380);
}
function plateStatus(ok){
  var p = document.getElementById("plate");
  if (p) p.classList.toggle("off", !ok);
  plateNote();
}
var plGl = true;
function plateNote(){
  var n = document.getElementById("plNote"), p = document.getElementById("plate");
  if (!n || !p) return;
  p.classList.toggle("nomon", UI.monitoring === false);
  var t = "";
  if (UI.monitoring !== false && !plGl) t = "Monitoring: Glances isn't answering. Check it in Settings > This server.";
  n.textContent = t;
  n.hidden = !t;
}

// ---------- sheets: rise from the bottom; one can open another (Back returns to it) ----------
var SH = null, SHSTACK = [];
function shOverlay(){
  var v = document.getElementById("shv");
  if (!v) {
    v = el("div");
    v.id = "shv";
    v.addEventListener("click", function(e){ if (e.target === v && SH && SH.o.tapOut !== false) sheetClose(); });
    document.body.appendChild(v);
  }
  return v;
}
// o: { title, sub (text), subHtml, icon (html), full, foot: [[label, cls, fn]], onClose, tapOut }
function sheetOpen(o){
  var v = shOverlay();
  if (SH) { SHSTACK.push(SH); SH.el.style.display = "none"; }
  var s = el("div", "sheet" + (o.full ? " full" : ""));
  s.setAttribute("role", "dialog");
  s.setAttribute("aria-modal", "true");
  s.appendChild(el("div", "grab"));
  var hd = el("div", "shh");
  if (SHSTACK.length) {
    var bk = el("button", "ibtn x", ic("chevl"));
    bk.type = "button";
    bk.setAttribute("aria-label", "Back");
    bk.onclick = function(){ sheetClose(); };
    hd.appendChild(bk);
  }
  if (o.icon) hd.appendChild(el("div", "shi", o.icon));
  var tt = el("div", "sht");
  var tb = txt("b", "", o.title || "");
  if (o.userTitle) tb.setAttribute("translate", "no");
  tt.appendChild(tb);
  var sub = el("span");
  if (o.subHtml) sub.innerHTML = o.subHtml; else sub.textContent = o.sub || "";
  tt.appendChild(sub);
  hd.appendChild(tt);
  var x = el("button", "ibtn x", ic("x"));
  x.type = "button";
  x.setAttribute("aria-label", "Close");
  x.onclick = function(){ sheetClose(true); };
  hd.appendChild(x);
  s.appendChild(hd);
  var body = el("div", "shb");
  s.appendChild(body);
  var foot = null;
  if (o.foot && o.foot.length) {
    foot = el("div", "shf");
    o.foot.forEach(function(f){ var b = txt("button", "b4 " + (f[1] || ""), f[0]); b.type = "button"; b.onclick = f[2]; foot.appendChild(b); });
    s.appendChild(foot);
  }
  v.appendChild(s);
  var me = { el: s, body: body, head: hd, sub: sub, title: tb, foot: foot, o: o, gen: 0 };
  SH = me;
  v.className = "show" + (o.top ? " top" : "");
  if (v.classList.contains("on") && SHSTACK.length) { s.style.transition = "none"; s.style.transform = "none"; }
  else requestAnimationFrame(function(){ requestAnimationFrame(function(){ v.classList.add("on"); }); });
  return me;
}
function sheetClose(all){
  if (!SH) return;
  var v = shOverlay();
  var done = function(s){ if (s.o.onClose) try { s.o.onClose(); } catch (e) {} if (s.el.parentNode) s.el.parentNode.removeChild(s.el); };
  if (!all && SHSTACK.length) {
    var old = SH;
    done(old);
    SH = SHSTACK.pop();
    SH.el.style.display = "";
    if (SH.o.onBack) SH.o.onBack();
    return;
  }
  var list = SHSTACK.concat([SH]);
  SHSTACK = [];
  SH = null;
  v.classList.remove("on");
  setTimeout(function(){ if (!SH) { v.className = ""; list.forEach(done); } }, RM ? 0 : 300);
}
function sheetBusy(s, on){ if (s && s.el) s.el.classList.toggle("sbusy", !!on); }
// an inset group: { title, note, rows: element[] } -> element
function group(title, note){
  var g = el("div", "grp4");
  if (title) g.appendChild(txt("h3", "", title));
  var l = el("div", "lst");
  g.appendChild(l);
  if (note) g.appendChild(txt("p", "note", note));
  g.list = l;
  return g;
}
// a list row: { icon (name or html), iconCls, title, sub, value, chevron, cls, fn, user (title is the user's text) }
function row(o){
  var r = el(o.fn ? "button" : "div", "row" + (o.icon ? " ico" : "") + (o.cls ? " " + o.cls : ""));
  if (o.fn) { r.type = "button"; r.onclick = o.fn; }
  if (o.icon) r.appendChild(el("span", "ic2" + (o.iconCls ? " " + o.iconCls : ""), o.icon.charAt(0) === "<" ? o.icon : ic(o.icon, "s")));
  var t = el("span", "rt");
  var b = txt("b", o.user ? "u" : "", o.title || "");
  if (o.user) b.setAttribute("translate", "no");
  t.appendChild(b);
  if (o.sub) { var sp = txt("span", o.subCls || "", o.sub); if (o.subNo) sp.setAttribute("translate", "no"); t.appendChild(sp); }
  r.appendChild(t);
  if (o.value != null) { var vv = txt("span", "rv" + (o.valCls ? " " + o.valCls : ""), o.value); if (o.valNo) vv.setAttribute("translate", "no"); r.appendChild(vv); }
  if (o.tag) r.appendChild(o.tag);
  if (o.chevron) r.appendChild(el("span", "chev", ic("chevr", "s")));
  return r;
}
function tag(text, cls){ return txt("span", "tag" + (cls ? " " + cls : ""), text); }
function skelRows(n){ var f = document.createDocumentFragment(); for (var i = 0; i < (n || 3); i++) f.appendChild(el("div", "skrow", '<span class="skel c"></span><span style="flex:1;display:flex;flex-direction:column;gap:7px"><span class="skel" style="width:' + (45 + (i * 17) % 35) + '%"></span><span class="skel" style="width:' + (25 + (i * 13) % 30) + '%;height:9px"></span></span>')); return f; }
// a button that needs a second tap within 4 s (Stop, Delete ...)
function armTile(b, label2, fn){
  var t = null, l1 = b.innerHTML;
  b.onclick = function(){
    if (b.classList.contains("armed")) { clearTimeout(t); b.classList.remove("armed"); b.innerHTML = l1; fn(); return; }
    b.classList.add("armed");
    b.textContent = label2;
    t = setTimeout(function(){ b.classList.remove("armed"); b.innerHTML = l1; }, 4000);
  };
  return b;
}
function tile(icon, label, cls, fn){
  var b = el("button", "atile" + (cls ? " " + cls : ""), ic(icon) + "<span></span>");
  b.type = "button";
  b.querySelector("span").textContent = label;
  if (fn) b.onclick = fn;
  return b;
}

// ---------- toasts: a banner above the tab bar, with a lamp for how it went ----------
function toast(m, ms, act){
  var t = document.getElementById("toast");
  clearTimeout(tT);
  if (!m) { t.className = "toast t4"; return; }
  var bad = /didn't|couldn't|can't|could not|failed|refused|error|not (accepted|answering|reachable|found|saved)|no answer|wrong/i.test(m);
  var good = !bad && /saved|started|stopped|restarted|added|deleted|done|installed|uninstalled|updated|copied|back|connected|created|removed|taken|rolled|sent|is updating|paused|resumed|redeployed|shared|disconnected/i.test(m);
  var busy = !bad && !good && /\.\.\.$|\u2026$/.test(m);
  t.innerHTML = "";
  t.appendChild(el("span", "lamp " + (bad ? "stop" : good ? "ok" : busy ? "warn" : "info")));
  t.appendChild(txt("span", "tx", m));
  if (act && act.label) {
    var ab = txt("button", "tact", act.label);
    ab.type = "button";
    ab.onclick = function(e){ e.stopPropagation(); clearTimeout(tT); t.className = "toast t4"; act.fn(); };
    t.appendChild(ab);
  }
  t.className = "toast t4 show";
  tT = setTimeout(function(){ t.className = "toast t4"; }, ms || 2600);
}

// ---------- hold a button: an action sheet (open, app / container controls, stack, edit, delete) ----------
function hostLine(sv){ var m = /^https?:\/\/([^\/?#]+)/i.exec(sv.url || ""); return m ? m[1] : ""; }
function showMenu(sv){
  if (sv.kind === "group") { openStack(sv); return; }
  cur = sv;
  var lg = st.logos && st.logos[sv.id];
  var s = sheetOpen({ title: sv.name, userTitle: true, icon: lg ? '<img alt="" src="data:image/png;base64,' + lg + '">' : '<span class="ic" style="font-size:22px">' + esc(sv.icon || "") + '</span>', subHtml: '<span class="mono" translate="no">' + esc(hostLine(sv)) + '</span>' });
  var body = s.body;
  var top = el("div", "atiles");
  top.appendChild(tile("link", "Open", "blue", function(){ sheetClose(true); go("open://go?u=" + encodeURIComponent(sv.url)); }));
  body.appendChild(top);
  var ctrBox = el("div", "grp4");
  body.appendChild(ctrBox);
  var g = group(null);
  g.list.appendChild(row({ icon: "stack", title: sv.group ? "Change stack" : "Add to stack", chevron: true, fn: function(){ sheetClose(true); openPick(sv); } }));
  g.list.appendChild(row({ icon: "edit", title: "Edit button", chevron: true, fn: function(){ sheetClose(true); openAdd(sv); } }));
  var del = row({ icon: "trash", iconCls: "stop", title: "Delete button", cls: "red" });
  del.onclick = function(){
    if (!del.classList.contains("armed")) { del.classList.add("armed"); del.querySelector("b").textContent = tr("Tap again to delete"); setTimeout(function(){ if (del.isConnected) { del.classList.remove("armed"); del.querySelector("b").textContent = tr("Delete button"); } }, 4000); return; }
    sheetClose(true);
    go("del://go?id=" + encodeURIComponent(sv.id));
    toast(tr("{name} deleted", { name: sv.name }), 6000, { label: "Undo", fn: function(){
      rpc({ op: "undoDelete", id: sv.id }, function(r){ toast(r.msg || (r.ok ? "Button is back" : "Couldn't undo"), 2500); });
    } });
  };
  g.list.appendChild(del);
  body.appendChild(g);
  menuCtr4(sv, ctrBox, top, s);
}
// the app / container behind the button: status, Start / Stop / Restart / Logs / Update, Details
function menuCtr4(sv, box, top, s, force){
  if (!ctrOn() || (isZima() && !st.hasLogin)) return;
  box.innerHTML = "";
  box.appendChild(el("div", "lst", "")).appendChild(skelRows(1));
  var gen = ++s.gen;
  rpc({ op: "ctrFor", id: sv.id, force: !!force }, function(r){
    if (gen !== s.gen || SH !== s) return;
    box.innerHTML = "";
    if (r.none) return;
    if (!r.ok) { ctrProblem(box, r.err, isZima() ? "App controls" : "Start, Stop and Logs", function(){ sheetClose(true); }, function(){ menuCtr4(sv, box, top, s, true); }); return; }
    var c = r.c;
    if (!c) {
      if (isZima()) return;
      var gp = group(null);
      gp.list.appendChild(row({ icon: "cube", title: "Pick its container", chevron: true, fn: function(){ sheetClose(true); openCtrPick(sv); } }));
      box.appendChild(gp);
      return;
    }
    var st0 = c.running ? tag("Running", "ok") : tag(c.status && !/exit|stop|dead|created/i.test(c.status) ? c.status : "Stopped", "");
    s.sub.innerHTML = "";
    s.sub.appendChild(st0);
    if (c.update) s.sub.appendChild(tag("Update", "blue"));
    var h0 = hostLine(sv);
    if (h0) { var hs = txt("span", "mono", h0); hs.setAttribute("translate", "no"); s.sub.appendChild(hs); }
    if (c.controllable) {
      if (!c.known || c.running) {
        top.appendChild(armTile(tile("stop", "Stop", "stop"), tr("Tap again"), function(){ ctrRun4(c, "stop"); }));
        top.appendChild(tile("restart", "Restart", "", function(){ ctrRun4(c, "restart"); }));
      } else top.appendChild(tile("play", "Start", "ok", function(){ ctrRun4(c, "start"); }));
    }
    top.appendChild(tile("logs", "Logs", "", function(){ openLogs(c); }));
    var g = group(null);
    if (c.update) g.list.appendChild(row({ icon: "update", iconCls: "blue", title: "Update", sub: "Get the newest version", fn: function(){ sheetClose(true); ctrRun4(c, "update"); } }));
    if (typeof ctlDetail === "function") g.list.appendChild(row({ icon: "info", title: isZima() ? "Details and compose file" : "Details", chevron: true, fn: function(){ ctlDetail({ id: c.id, name: c.name, title: c.title, running: c.running, zima: isZima(), icon: c.icon }); } }));
    if (UI.platform === "proxmox" && c.controllable && c.running) g.list.appendChild(armRow(row({ icon: "bolt", iconCls: "stop", title: "Force stop", sub: "Like pulling the plug", cls: "red" }), "Tap again to force stop", function(){ ctrRun4(c, "kill"); }));
    if (!isZima()) g.list.appendChild(row({ icon: "cube", title: sv.ctr ? "Change container" : "Not this one? Pick another", chevron: true, fn: function(){ sheetClose(true); openCtrPick(sv); } }));
    if (isZima() && c.controllable) g.list.appendChild(row({ icon: "trash", iconCls: "stop", title: "Uninstall app", cls: "red", chevron: true, fn: function(){ zUninstallSheet(c, sv); } }));
    box.appendChild(g);
  });
}
function armRow(r, label2, fn){
  var b = r.querySelector("b"), l1 = b.textContent, t = null;
  r.onclick = function(){
    if (r.classList.contains("armed")) { clearTimeout(t); r.classList.remove("armed"); b.textContent = l1; fn(); return; }
    r.classList.add("armed");
    b.textContent = tr(label2);
    t = setTimeout(function(){ r.classList.remove("armed"); b.textContent = l1; }, 4000);
  };
  return r;
}
var RUN_WORD = { start: "Starting {name}...", stop: "Stopping {name}...", restart: "Restarting {name}...", kill: "Force stopping {name}...", update: "Updating {name}..." };
function ctrRun4(c, action){
  sheetClose(true);
  toast(tr(RUN_WORD[action] || "{name}...", { name: c.name }), 120000);
  rpc({ op: "ctrAction", cid: c.id, action: action }, function(r){
    toast(r.msg || (r.ok ? "Done" : "The server didn't accept the command"), 4000);
    if (isZima()) checkUpdates(true);
    if (typeof ctlDirty === "function") ctlDirty();
  });
}
// ZimaOS: Uninstall, optionally with its data (a sheet of its own)
function zUninstallSheet(c, sv){
  var s = sheetOpen({ title: tr("Uninstall {name}?", { name: c.name }), sub: "ZimaOS removes the app. Its button is deleted too." });
  var keep = true;
  var g = group(null, "Off: the app's folder in /DATA/AppData is deleted as well. This can't be undone.");
  var sw = el("div", "sw on", "<i></i>");
  sw.setAttribute("role", "switch");
  sw.setAttribute("aria-checked", "true");
  var r0 = row({ title: "Keep its data" });
  r0.appendChild(sw);
  r0.onclick = function(){ keep = !keep; sw.className = keep ? "sw on" : "sw"; sw.setAttribute("aria-checked", keep ? "true" : "false"); };
  r0.classList.add("tap");
  g.list.appendChild(r0);
  s.body.appendChild(g);
  var b = txt("button", "b4 red wide", "Uninstall");
  b.type = "button";
  b.onclick = function(){
    sheetClose(true);
    toast(tr("Uninstalling {name}...", { name: c.name }), 120000);
    rpc({ op: "zUninstall", cid: c.id, data: !keep, id: sv ? sv.id : "" }, function(r){ toast(r.msg || (r.ok ? "Uninstalled" : "ZimaOS didn't uninstall it"), 4000); if (typeof ctlDirty === "function") ctlDirty(); });
  };
  s.body.appendChild(b);
}

// ---------- logs: search, how many lines, refresh, copy ----------
function openLogs(c, src){
  var s = sheetOpen({ title: c.name, userTitle: true, sub: "Logs", full: true });
  var lines = 300, q = "", text = "";
  var bar = el("div", "lgbar");
  var inw = el("div", "in");
  var inp = el("input");
  inp.type = "search";
  inp.placeholder = "Find in logs";
  inp.setAttribute("autocapitalize", "none");
  inp.setAttribute("autocorrect", "off");
  inp.spellcheck = false;
  inw.appendChild(inp);
  bar.appendChild(inw);
  var nb = el("button", "ibtn", "");
  nb.type = "button";
  nb.style.cssText = "width:auto;padding:0 12px;border-radius:12px;font:600 13px/1 -apple-system,system-ui,sans-serif";
  var setN = function(){ nb.textContent = tr("{n} lines", { n: lines }); };
  setN();
  nb.onclick = function(){ lines = lines === 100 ? 300 : lines === 300 ? 1000 : 100; setN(); load(); };
  bar.appendChild(nb);
  var rb = el("button", "ibtn", ic("restart"));
  rb.type = "button";
  rb.setAttribute("aria-label", "Refresh");
  rb.onclick = function(){ load(); };
  bar.appendChild(rb);
  var cb = el("button", "ibtn", ic("copy"));
  cb.type = "button";
  cb.setAttribute("aria-label", "Copy");
  cb.onclick = function(){ rpc({ op: "p.copy", text: text }, function(r){ toast(r.ok ? "Logs copied" : "Couldn't copy", 1800); }); };
  bar.appendChild(cb);
  s.body.appendChild(bar);
  var pre = el("pre", "lg4");
  pre.setAttribute("translate", "no");
  s.body.appendChild(pre);
  var draw = function(){
    var ls = text.split("\n"), out = [], ql = q.toLowerCase();
    for (var i = 0; i < ls.length; i++) {
      var l = ls[i];
      if (ql && l.toLowerCase().indexOf(ql) < 0) continue;
      var h = esc(l);
      if (ql) h = h.replace(new RegExp(ql.replace(/[.*+?^$()|[\]\\{}]/g, "\\$&"), "gi"), function(m){ return "<mark>" + m + "</mark>"; });
      var cls = /\b(error|err|fatal|panic|exception|failed)\b/i.test(l) ? "le" : /\b(warn|warning)\b/i.test(l) ? "lw" : "";
      out.push(cls ? '<span class="' + cls + '">' + h + "</span>" : h);
    }
    pre.innerHTML = out.length ? out.join("\n") : esc(ql ? tr("No line has \u201C{q}\u201D", { q: q }) : text);
    if (!ql) s.body.scrollTop = s.body.scrollHeight;
  };
  inp.oninput = function(){ q = inp.value.trim(); draw(); };
  var load = function(){
    pre.textContent = tr("Loading...");
    rb.disabled = true;
    rpc(src ? { op: "p.logs", src: src, id: c.id, lines: lines } : { op: "p.logs", cid: c.id, lines: lines }, function(r){
      rb.disabled = false;
      if (SH !== s) return;
      text = r.text || (r.ok ? "" : r.msg || "Couldn't read the logs");
      pre.classList.toggle("bad", !r.ok);
      draw();
    });
  };
  load();
}

// ---------- the dashboard head: search button; Graphite gets the plate ----------
function headBuild(){
  var hr = document.querySelector("header .hr");
  if (hr) {
    var sb = el("button", "gear ibtn", ic("search"));
    sb.type = "button";
    sb.setAttribute("aria-label", "Search");
    sb.onclick = function(){ if (typeof palOpen === "function") palOpen(); };
    hr.insertBefore(sb, hr.querySelector(".gear"));
  }
  // the + button's label in Graphite comes from CSS; give it a name for VoiceOver too
}
// a new payload from Scriptable (buttons, look, server): what 4.0 keeps from it
function proPayload(p){
  if (p && p.plate) plate(p.plate);
  if (p && p.snap && !PL.s) { plateStats(p.snap); var pe = document.getElementById("plate"); if (pe) pe.classList.add("stale"); }
  plateNote();
  if (typeof srvPayload === "function") srvPayload(p);
}
// another server is on screen: drop what was shown for the last one
function proServer(){
  PL.f = { wait: true };
  PL.s = null;
  PL.rk = {};
  plGl = true;
  plateFactsDraw();
  ["cpu", "ram", "disk"].forEach(function(k){ rateSet(k, 0); var b = document.querySelector('#plRates .rate[data-k="' + k + '"] .rv b'); if (b) b.textContent = "-"; });
  if (typeof ctlServer === "function") ctlServer();
}
function proBuild(){
  tabsBuild();
  plateBuild();
  headBuild();
  // the first-run card opens the setup guide
  var sb = document.querySelector("#setupc .btns button");
  if (sb) sb.onclick = function(){ wzOpen({ first: true }); };
  document.documentElement.lang = L10N.lang || "en";
  l10nCompile();
  l10nStart();
}


// ==================== Control tab: apps, containers, stacks, guests, system, storage ====================
var CTL = { caps: null, sec: null, data: {}, gen: 0, filter: "all", q: "", at: 0, dirty: false, busy: false };
function ctlView(){ return document.getElementById("vctl"); }
function ctlShow(){ if (!CTL.caps || CTL.dirty || Date.now() - CTL.at > 90000) ctlLoad(); else ctlRender(); }
function ctlServer(){ CTL.caps = null; CTL.data = {}; CTL.sec = null; CTL.q = ""; CTL.filter = "all"; if (TAB === "ctl") ctlLoad(); else ctlView().innerHTML = ""; }
function ctlDirty(){ CTL.dirty = true; if (TAB === "ctl" && CTL.sec) setTimeout(function(){ ctlLoadSec(true); }, 600); }
function ctlSecObj(){ var s = CTL.caps && CTL.caps.sections; if (!s) return null; for (var i = 0; i < s.length; i++) if (s[i].id === CTL.sec) return s[i]; return null; }
function ctlLoad(){
  var g = ++CTL.gen;
  CTL.at = Date.now();
  CTL.dirty = false;
  ctlFrame();
  var b = document.getElementById("ctlBody");
  b.innerHTML = "";
  var l = el("div", "lst");
  l.appendChild(skelRows(4));
  b.appendChild(l);
  rpc({ op: "p.caps" }, function(r){
    if (g !== CTL.gen) return;
    if (!r.ok) { ctlError(r); return; }
    CTL.caps = r.caps;
    var ids = (r.caps.sections || []).map(function(x){ return x.id; });
    if (ids.indexOf(CTL.sec) < 0) CTL.sec = ids[0] || null;
    ctlRender();
    ctlLoadSec();
  });
}
function ctlFrame(){
  var v = ctlView();
  v.innerHTML = "";
  var hd = el("div", "vhd");
  var t = el("div");
  t.style.minWidth = "0";
  t.appendChild(txt("h2", "", "Control"));
  var sub = txt("span", "sub", (document.getElementById("title").textContent || "") + (CTL.caps && CTL.caps.name ? " \u00B7 " + CTL.caps.name : ""));
  sub.setAttribute("translate", "no");
  t.appendChild(sub);
  hd.appendChild(t);
  var acts = el("div", "acts");
  if (st.servers && st.servers.length > 1) {
    var sv = el("button", "ibtn", ic("rack"));
    sv.type = "button";
    sv.setAttribute("aria-label", "Change server");
    sv.onclick = serverPick;
    acts.appendChild(sv);
  }
  var rf = el("button", "ibtn", ic("restart"));
  rf.type = "button";
  rf.setAttribute("aria-label", "Refresh");
  rf.onclick = function(){ if (CTL.caps) ctlLoadSec(); else ctlLoad(); };
  acts.appendChild(rf);
  hd.appendChild(acts);
  v.appendChild(hd);
  var seg = el("div", "segc");
  seg.id = "ctlSeg";
  seg.setAttribute("role", "tablist");
  v.appendChild(seg);
  var body = el("div");
  body.id = "ctlBody";
  body.style.cssText = "display:flex;flex-direction:column;gap:18px";
  v.appendChild(body);
}
function ctlRender(){
  if (!document.getElementById("ctlBody")) ctlFrame();
  var v = ctlView();
  var sub = v.querySelector(".vhd .sub");
  if (sub) sub.textContent = (document.getElementById("title").textContent || "") + (CTL.caps && CTL.caps.name ? " \u00B7 " + CTL.caps.name : "");
  var seg = document.getElementById("ctlSeg");
  seg.innerHTML = "";
  var secs = (CTL.caps && CTL.caps.sections) || [];
  seg.style.display = secs.length > 1 ? "" : "none";
  secs.forEach(function(s){
    var b = txt("button", "", s.label);
    b.type = "button";
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", s.id === CTL.sec ? "true" : "false");
    b.onclick = function(){ if (CTL.sec === s.id) return; CTL.sec = s.id; CTL.q = ""; CTL.filter = "all"; ctlRender(); ctlLoadSec(); };
    seg.appendChild(b);
  });
  var on = seg.querySelector('[aria-selected="true"]');
  if (on && on.scrollIntoView) try { on.scrollIntoView({ block: "nearest", inline: "center" }); } catch (e) {}
  ctlBodyDraw();
}
function ctlError(r, box){
  var b = box || document.getElementById("ctlBody");
  b.innerHTML = "";
  var e = el("div", "lst");
  var em = el("div", "empty4", ic("warn"));
  em.appendChild(txt("div", "", r.msg || "Something went wrong."));
  e.appendChild(em);
  b.appendChild(e);
  var fx = r.fix;
  var acts = el("div", "brow");
  if (fx === "login" || fx === "loginAgain") acts.appendChild(btn4("Enter login", "pri", function(){ openSetup(fx); }));
  else if (fx === "helper" || fx === "helperAgain" || fx === "helperOld") acts.appendChild(btn4("Set up the helper", "pri", function(){ openSetup(fx); }));
  else if (fx === "portainer") acts.appendChild(btn4("Portainer settings", "pri", ptSheet));
  acts.appendChild(btn4("Try again", "", function(){ ctlLoadSec(); }));
  b.appendChild(acts);
}
function btn4(label, cls, fn){ var b = txt("button", "b4" + (cls ? " " + cls : ""), label); b.type = "button"; b.onclick = fn; return b; }
function ctlLoadSec(quiet){
  var s = ctlSecObj();
  var b = document.getElementById("ctlBody");
  if (!s || !b) { ctlBodyDraw(); return; }
  var g = ++CTL.gen, key = s.id;
  if (!quiet || !CTL.data[key]) { CTL.data[key] = null; ctlBodyDraw(); }
  var done = function(r){
    if (g !== CTL.gen) return;
    CTL.dirty = false;
    CTL.data[key] = r;
    ctlBodyDraw();
    if (key === "apps" || key === "ctrs") tabBadge(r.ok && r.list ? r.list.filter(function(x){ return x.update; }).length : 0);
  };
  if (s.id === "apps" || s.id === "ctrs" || s.id === "guests") rpc({ op: "p.list", src: s.src }, done);
  else if (s.id === "stacks") { if (s.src === "helperOld") done({ ok: false, msg: "Stacks need the newer -board helper (v4). Copy the setup command in Settings > This server and run it on the server again.", fix: "helperOld" }); else rpc({ op: "p.stacks", src: s.src }, done); }
  else if (s.id === "sys") rpc({ op: "p.sys", src: s.src }, done);
  else if (s.id === "stor") rpc({ op: "p.storage", src: s.src }, done);
  else if (s.id === "shares") rpc({ op: "p.z", what: "shares" }, function(r){ if (!r.ok) { done(r); return; } rpc({ op: "p.z", what: "conns" }, function(r2){ done({ ok: true, shares: r.v || [], conns: r2.ok ? r2.v || [] : null }); }); });
  else if (s.id === "notes") rpc({ op: "p.z", what: "events" }, done);
}
function ctlBodyDraw(){
  var b = document.getElementById("ctlBody");
  if (!b) return;
  b.innerHTML = "";
  var caps = CTL.caps;
  if (!caps) return;
  if (caps.need) ctlNeed(b, caps.need);
  var s = ctlSecObj();
  if (!s) { ctlNone(b); return; }
  var r = CTL.data[s.id];
  if (!r) { var l = el("div", "lst"); l.appendChild(skelRows(s.id === "sys" ? 5 : 4)); b.appendChild(l); return; }
  if (!r.ok) { ctlError(r, b); return; }
  if (s.id === "apps" || s.id === "ctrs") ctlListDraw(b, r.list || [], s);
  else if (s.id === "guests") ctlGuestsDraw(b, r.list || [], s);
  else if (s.id === "stacks") ctlStacksDraw(b, r.list || [], s);
  else if (s.id === "sys") ctlSysDraw(b, r.sys || {}, s);
  else if (s.id === "stor") ctlStorDraw(b, r.st || {}, s);
  else if (s.id === "shares") ctlSharesDraw(b, r);
  else if (s.id === "notes") ctlNotesDraw(b, r.v || []);
  // Portainer: set up or change, at the bottom of the container sections
  if ((s.id === "ctrs" || s.id === "stacks" || s.id === "apps") && caps.platform !== "zimaos" || (s.id === "apps" && caps.ptReady)) ptRow(b);
}
function ctlNeed(b, need){
  var t = need === "login" ? tr("Enter your {what} login to control apps and the system.", { what: CTL.caps.name || "server" }) : "Set up the -board helper on the server to control its containers and stacks.";
  var g = group(null);
  g.list.appendChild(row({ icon: need === "login" ? "key" : "wand", iconCls: "warn", title: need === "login" ? "Login needed" : "Helper needed", sub: t, subCls: "wrap", chevron: true, fn: function(){ openSetup(need); } }));
  b.appendChild(g);
}
function ctlNone(b){
  var e = el("div", "lst");
  var em = el("div", "empty4", ic("sliders"));
  var caps = CTL.caps || {};
  em.appendChild(txt("div", "", caps.platform && caps.platform !== "none" ? "Connect Portainer to control containers and stacks on this server." : "Pick your server type in Settings > This server to control it from here."));
  e.appendChild(em);
  b.appendChild(e);
  b.appendChild(btn4(caps.platform && caps.platform !== "none" ? "Connect Portainer" : "Open Settings", "pri wide", caps.platform && caps.platform !== "none" ? ptSheet : function(){ openSettings(); }));
}
function ptRow(b){
  var c = CTL.caps;
  var g = group(null, c.ptReady ? null : "Portainer gives full control of containers and stacks (compose files) on any server type.");
  g.list.appendChild(row({ icon: "layers", title: c.ptReady ? "Portainer" : "Connect Portainer", sub: c.ptReady ? "Connected" : "Optional", chevron: true, fn: ptSheet }));
  b.appendChild(g);
}

// ---------- the app / container list ----------
function ctlIcon(x){
  if (x.icon || x.logo) return '<img alt="" src="' + esc(x.icon || x.logo) + '" onerror="this.parentNode.innerHTML=ICON_CUBE">';
  return ic(x.kind === "qemu" ? "vm" : "cube", "s");
}
var ICON_CUBE = ic("cube", "s");
function stateTag(x){
  if (x.paused) return tag("Paused", "warn");
  if (x.running) return tag("Running", "ok");
  if (x.state === "restarting") return tag("Restarting", "warn");
  if (/dead/i.test(x.state || "")) return tag("Dead", "stop");
  if (/created/i.test(x.state || "")) return tag("Created", "");
  return tag("Stopped", "");
}
function ctlListDraw(b, list, s){
  var top = el("div", "grp4");
  var sw = el("div", "in");
  sw.style.cssText = "height:42px;border-radius:12px";
  sw.innerHTML = ic("search", "s");
  var q = el("input");
  q.type = "search";
  q.placeholder = s.id === "apps" ? "Search apps" : "Search containers";
  q.value = CTL.q;
  q.setAttribute("autocapitalize", "none");
  q.setAttribute("autocorrect", "off");
  q.spellcheck = false;
  q.style.marginLeft = "8px";
  sw.appendChild(q);
  top.appendChild(sw);
  var ups = list.filter(function(x){ return x.update; }).length;
  var chips = el("div", "chips");
  [["all", "All"], ["run", "Running"], ["stop", "Stopped"]].concat(ups ? [["upd", "Updates"]] : []).forEach(function(c){
    var k = txt("button", "", c[1]);
    k.type = "button";
    k.setAttribute("aria-pressed", CTL.filter === c[0] ? "true" : "false");
    k.onclick = function(){ CTL.filter = c[0]; draw(); var ks = chips.querySelectorAll("button"); for (var i = 0; i < ks.length; i++) ks[i].setAttribute("aria-pressed", ks[i] === k ? "true" : "false"); };
    chips.appendChild(k);
  });
  top.appendChild(chips);
  b.appendChild(top);
  if (s.src === "zima") {
    var zg = group(null);
    if (ups) zg.list.appendChild(row({ icon: "update", iconCls: "blue", title: tr(ups === 1 ? "Update {n} app" : "Update all {n} apps", { n: ups }), sub: "Get the newest versions from the App Store", fn: zUpdateAll }));
    zg.list.appendChild(row({ icon: "bag", title: "App Store", sub: "Browse and install apps", chevron: true, fn: function(){ openStore(); } }));
    b.appendChild(zg);
  }
  var lg = group(null);
  b.appendChild(lg);
  var cnt = txt("p", "note", "");
  lg.appendChild(cnt);
  function draw(){
    lg.list.innerHTML = "";
    var qq = CTL.q.toLowerCase(), n = 0;
    list.forEach(function(x){
      if (CTL.filter === "run" && !x.running) return;
      if (CTL.filter === "stop" && x.running) return;
      if (CTL.filter === "upd" && !x.update) return;
      if (qq && (x.name + " " + (x.image || "") + " " + (x.project || "")).toLowerCase().indexOf(qq) < 0) return;
      n++;
      var subp = [];
      if (x.image) subp.push(x.image.replace(/^docker\.io\//, "").replace(/^library\//, ""));
      if (x.ports && x.ports.length) subp.push(x.ports.slice(0, 2).join(", "));
      if (x.cpu != null && x.running) subp.push(nf(x.cpu, 1) + "% CPU");
      var r0 = row({ icon: ctlIcon(x), title: x.name, user: true, sub: subp.join(" \u00B7 ") || (x.kind === "system" ? "System app" : ""), subNo: true, tag: x.update ? tag("Update", "blue") : stateTag(x), fn: function(){ ctlDetail(x, s.src); } });
      lg.list.appendChild(r0);
    });
    if (!n) lg.list.appendChild(el("div", "empty4", ic(qq ? "search" : "cube") + "<div></div>")).querySelector("div").textContent = tr(qq ? "Nothing matches \u201C{q}\u201D" : "Nothing here", { q: CTL.q });
    cnt.textContent = tr(list.length === 1 ? "{n} in all" : "{n} in all", { n: list.length });
  }
  q.oninput = function(){ CTL.q = q.value.trim(); draw(); };
  draw();
}
function zUpdateAll(){
  toast("Updating apps...", 120000);
  rpc({ op: "p.z", what: "updateAll" }, function(r){ toast(r.ok ? r.v && r.v.msg || "Updates started" : r.msg, 5000); ctlDirty(); checkUpdates(true); });
}

// ---------- one app / container ----------
function ctlDetail(x, src){
  src = src || (x.zima ? "zima" : (ctlSecObj() || {}).src);
  var s = sheetOpen({ title: x.name, userTitle: true, icon: x.icon || x.logo ? '<img alt="" src="' + esc(x.icon || x.logo) + '" onerror="this.parentNode.innerHTML=ICON_CUBE">' : ic(x.kind === "qemu" ? "vm" : "cube"), subHtml: "", full: true });
  var head = function(d){
    s.sub.innerHTML = "";
    s.sub.appendChild(stateTag(x));
    if (x.update) s.sub.appendChild(tag("Update", "blue"));
    var im = (d && d.image) || x.image;
    if (im) { var m = txt("span", "mono", im); m.setAttribute("translate", "no"); s.sub.appendChild(m); }
  };
  head(null);
  var tiles = el("div", "atiles");
  s.body.appendChild(tiles);
  var rest = el("div");
  rest.style.cssText = "display:flex;flex-direction:column;gap:18px";
  s.body.appendChild(rest);
  rest.appendChild(el("div", "lst")).appendChild(skelRows(3));
  var act = function(a, label){
    sheetClose(true);
    toast(tr(RUN_WORD[a] || "{name}...", { name: x.name }), 120000);
    rpc({ op: "p.act", src: src, id: x.id, name: x.name, action: a }, function(r){ toast(r.msg || (r.ok ? "Done" : "The server didn't accept the command"), 4500); ctlDirty(); if (src === "zima") checkUpdates(true); });
  };
  var drawTiles = function(acts){
    tiles.innerHTML = "";
    var A = acts || ["start", "stop", "restart"];
    if (x.paused && A.indexOf("unpause") >= 0) tiles.appendChild(tile("play", "Resume", "ok", function(){ act("unpause"); }));
    else if (!x.running && A.indexOf("start") >= 0) tiles.appendChild(tile("play", "Start", "ok", function(){ act("start"); }));
    if (x.running && !x.paused && A.indexOf("stop") >= 0) tiles.appendChild(armTile(tile("stop", "Stop", "stop"), tr("Tap again"), function(){ act("stop"); }));
    if (x.running && A.indexOf("restart") >= 0) tiles.appendChild(tile("restart", "Restart", "", function(){ act("restart"); }));
    if (x.running && !x.paused && A.indexOf("pause") >= 0) tiles.appendChild(tile("pause", "Pause", "", function(){ act("pause"); }));
    tiles.appendChild(tile("logs", "Logs", "", function(){ openLogs({ id: x.id, name: x.name }, src); }));
    if (x.update && A.indexOf("update") >= 0) tiles.appendChild(tile("update", "Update", "blue", function(){ act("update"); }));
  };
  drawTiles(null);
  rpc({ op: "p.detail", src: src, id: x.id }, function(r){
    if (SH !== s && SHSTACK.indexOf(s) < 0) return;
    rest.innerHTML = "";
    if (!r.ok) { ctlError(r, rest); return; }
    var d = r.d || {};
    head(d);
    drawTiles(d.actions);
    // open its web page
    var url = x.url || (x.port ? (/^(443|5001|8443|9443)$/.test(String(x.port)) ? "https://" : "http://") + (st.host || "") + ":" + x.port : "");
    var g0 = group(null);
    if (url) g0.list.appendChild(row({ icon: "link", iconCls: "blue", title: "Open web page", sub: url.replace(/^https?:\/\//, ""), subNo: true, fn: function(){ go("open://go?u=" + encodeURIComponent(url)); } }));
    if (d.compose) g0.list.appendChild(row({ icon: "code", title: src === "zima" ? "Edit compose file" : "Edit its stack's compose file", sub: src === "zima" ? "Change image, ports, folders, settings" : d.stack ? tr("Stack {name}", { name: d.stack.name }) : "", chevron: true,
      fn: function(){ if (src === "zima") openEditor({ src: "zima", id: x.id, name: x.name }); else openEditor({ src: d.stack.src, id: d.stack.id, name: d.stack.name }); } }));
    if (!x.inDash && (x.port || x.url)) g0.list.appendChild(row({ icon: "plus", title: "Add as a button", sub: "On the dashboard", fn: function(){ rpc({ op: "p.addCtr", items: [{ name: x.name, port: x.port, url: x.url, logo: x.logo, icon: x.icon, image: x.image, id: x.id, src: src }] }, function(rr){ toast(rr.msg || (rr.ok ? "Added" : "Couldn't add it"), 2500); }); } }));
    if (g0.list.children.length) rest.appendChild(g0);
    if (d.old) rest.appendChild(group(null, "Details, pause and remove need the newer -board helper (v4): copy the setup command in Settings > This server and run it on the server again."));
    var kvs = [];
    if (d.state) kvs.push(["State", d.state + (d.health ? " \u00B7 " + d.health : "")]);
    if (d.status) kvs.push(["State", d.status]);
    if (d.created) kvs.push(["Created", fmtDate(d.created)]);
    if (d.started && /^\d{4}/.test(d.started) && !/^0001/.test(d.started)) kvs.push(["Started", fmtDate(d.started)]);
    if (d.restart) kvs.push(["Restart", d.restart]);
    if (d.project) kvs.push(["Stack", d.project + (d.service ? " \u00B7 " + d.service : "")]);
    if (d.networks && d.networks.length) kvs.push(["Networks", d.networks.join(", ")]);
    if (d.cmd) kvs.push(["Command", d.cmd]);
    if (d.main) kvs.push(["Main service", d.main]);
    if (kvs.length) rest.appendChild(kvGroup("Details", kvs));
    if (d.ports && d.ports.length) rest.appendChild(listGroup("Ports", d.ports));
    var vols = d.mounts || d.folders;
    if (vols && vols.length) rest.appendChild(listGroup("Folders", vols));
    if (d.containers && d.containers.length) {
      var cg = group("Containers");
      d.containers.forEach(function(c){ cg.list.appendChild(row({ icon: "cube", title: c.name, user: true, sub: c.image, subNo: true, tag: /running/i.test(c.state) ? tag(c.health || "Running", "ok") : tag(c.state || "Stopped", "") })); });
      rest.appendChild(cg);
    }
    if (d.env && d.env.length) rest.appendChild(envGroup(d.env));
    // remove / uninstall
    var dz = group(null);
    if (src === "zima" && x.controllable) dz.list.appendChild(row({ icon: "trash", iconCls: "stop", title: "Uninstall app", cls: "red", chevron: true, fn: function(){ zUninstallSheet({ id: x.id, name: x.name }, null); } }));
    if ((d.actions || []).indexOf("remove") >= 0 && !x.running) dz.list.appendChild(armRow(row({ icon: "trash", iconCls: "stop", title: "Remove container", sub: "Its volumes stay", cls: "red" }), "Tap again to remove", function(){ act("remove"); }));
    if (dz.list.children.length) rest.appendChild(dz);
  });
}
function fmtDate(v){
  var d = typeof v === "number" ? new Date(v) : new Date(String(v));
  if (isNaN(d.getTime())) return String(v);
  try { return d.toLocaleString(L10N.lang || "en", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }); } catch (e) { return d.toISOString().slice(0, 16).replace("T", " "); }
}
function kvGroup(title, kvs){
  var g = el("div", "grp4");
  if (title) g.appendChild(txt("h3", "", title));
  var l = el("dl", "lst kv");
  kvs.forEach(function(k){ var r = el("div"); r.appendChild(txt("dt", "", k[0])); var dd = txt("dd", "", k[1]); dd.setAttribute("translate", "no"); r.appendChild(dd); l.appendChild(r); });
  g.appendChild(l);
  return g;
}
function listGroup(title, items){
  var g = el("div", "grp4");
  g.appendChild(txt("h3", "", title));
  var l = el("div", "lst kv");
  items.forEach(function(x){ var r = el("div"); var dd = txt("dd", "mono", x); dd.setAttribute("translate", "no"); r.appendChild(dd); l.appendChild(r); });
  g.appendChild(l);
  return g;
}
function envGroup(env){
  var g = el("div", "grp4");
  g.appendChild(txt("h3", "", "Environment"));
  var l = el("dl", "lst kv");
  env.forEach(function(e){
    var k = e[0], v = e[1], secret = e[2];
    var r = el("div");
    var dt = txt("dt", "mono", k);
    dt.setAttribute("translate", "no");
    r.appendChild(dt);
    var dd = txt("dd", "mono", secret ? "\u2022\u2022\u2022\u2022\u2022\u2022  " : v);
    dd.setAttribute("translate", "no");
    if (secret) {
      var sb = el("button", "", ic("eye", "xs"));
      sb.type = "button";
      sb.style.cssText = "border:0;background:none;color:var(--acc);padding:0 4px;vertical-align:middle";
      sb.setAttribute("aria-label", "Show value");
      sb.onclick = function(){ dd.textContent = v; };
      dd.appendChild(sb);
    }
    r.appendChild(dd);
    l.appendChild(r);
  });
  g.appendChild(l);
  return g;
}

// ---------- stacks ----------
function ctlStacksDraw(b, list, s){
  var top = group(null);
  top.list.appendChild(row({ icon: "plus", iconCls: "blue", title: "New stack", sub: "From a compose file", chevron: true, fn: function(){ openNewStack(s.src); } }));
  b.appendChild(top);
  var g = group(tr(list.length === 1 ? "{n} stack" : "{n} stacks", { n: list.length }));
  list.forEach(function(k){
    var sub = (k.total ? tr("{n} of {m} running", { n: k.up || 0, m: k.total }) : k.status || "") + (k.path ? " \u00B7 " + k.path : "");
    g.list.appendChild(row({ icon: "layers", title: k.name, user: true, sub: sub, subNo: true, tag: k.running ? tag("Running", "ok") : tag("Stopped", ""), fn: function(){ stackSheet(k, s.src); } }));
  });
  if (!list.length) g.list.appendChild(el("div", "empty4", ic("layers") + "<div>No stacks yet.</div>"));
  b.appendChild(g);
}
function stackSheet(k, src){
  var s = sheetOpen({ title: k.name, userTitle: true, icon: ic("layers"), sub: k.total ? tr("{n} of {m} running", { n: k.up || 0, m: k.total }) : k.status || "", full: true });
  var run = function(a){
    sheetClose(true);
    toast(tr(a === "pull" ? "Updating {name}..." : a === "stop" || a === "down" ? "Stopping {name}..." : a === "restart" ? "Restarting {name}..." : a === "remove" ? "Removing {name}..." : "Starting {name}...", { name: k.name }), 600000);
    rpc({ op: "p.stackAct", src: src, id: k.id, name: k.name, action: a }, function(r){ toast(r.msg || (r.ok ? "Done" : "It didn't work"), 5000); ctlDirty(); });
  };
  var t = el("div", "atiles");
  if (!k.running) t.appendChild(tile("play", "Start", "ok", function(){ run("start"); }));
  else {
    t.appendChild(armTile(tile("stop", "Stop", "stop"), tr("Tap again"), function(){ run("stop"); }));
    t.appendChild(tile("restart", "Restart", "", function(){ run("restart"); }));
  }
  if (k.can && k.can.pull) t.appendChild(tile("update", "Update", "blue", function(){ run("pull"); }));
  if (k.can && k.can.logs) t.appendChild(tile("logs", "Logs", "", function(){ openLogs({ id: k.id, name: k.name }, "stack-helper"); }));
  s.body.appendChild(t);
  var g = group(null, k.can && k.can.pull ? "Update pulls the newest images and recreates the containers that changed. Data in volumes stays." : null);
  if (k.can && k.can.edit) g.list.appendChild(row({ icon: "code", title: "Edit compose file", sub: k.path || "", subNo: true, chevron: true, fn: function(){ openEditor({ src: src, id: k.id, name: k.name }); } }));
  if (k.git) g.list.appendChild(row({ icon: "info", title: "From a Git repository", sub: "Change its file in the repository" }));
  if (g.list.children.length) s.body.appendChild(g);
  if (k.services && k.services.length) {
    var sg = group("Containers");
    k.services.forEach(function(c){ sg.list.appendChild(row({ icon: "cube", title: c.name, user: true, sub: c.image, subNo: true, tag: c.running ? tag("Running", "ok") : tag("Stopped", ""), fn: function(){ ctlDetail({ id: c.id, name: c.name, image: c.image, running: c.running }, src); } })); });
    s.body.appendChild(sg);
  }
  var dz = group(null);
  if (src === "helper") dz.list.appendChild(armRow(row({ icon: "stop", iconCls: "stop", title: "Stop and remove containers", sub: "docker compose down \u00B7 volumes and the file stay", cls: "red" }), "Tap again to remove", function(){ run("down"); }));
  if (k.can && k.can.remove) dz.list.appendChild(armRow(row({ icon: "trash", iconCls: "stop", title: "Delete stack", sub: "Portainer removes the stack and its containers", cls: "red" }), "Tap again to delete", function(){ run("remove"); }));
  if (dz.list.children.length) s.body.appendChild(dz);
}

// ---------- Proxmox guests ----------
function ctlGuestsDraw(b, list, s){
  var g = group(tr(list.length === 1 ? "{n} guest" : "{n} guests", { n: list.length }));
  list.forEach(function(x){
    var parts = [(x.kind === "qemu" ? "VM " : "LXC ") + x.vmid];
    if (x.cores) parts.push(tr("{n} cores", { n: x.cores }));
    if (x.maxmem) parts.push(gb(x.maxmem));
    if (x.running && x.cpu != null) parts.push(nf(x.cpu, 1) + "% CPU");
    g.list.appendChild(row({ icon: ic(x.kind === "qemu" ? "vm" : "cube", "s"), title: x.name, user: true, sub: parts.join(" \u00B7 "), subNo: true, tag: stateTag(x), fn: function(){ guestSheet(x); } }));
  });
  if (!list.length) g.list.appendChild(el("div", "empty4", ic("vm") + "<div>No guests on this Proxmox.</div>"));
  b.appendChild(g);
}
function guestSheet(x){
  var s = sheetOpen({ title: x.name, userTitle: true, icon: ic(x.kind === "qemu" ? "vm" : "cube"), sub: (x.kind === "qemu" ? "VM " : "LXC ") + x.vmid + " \u00B7 " + x.node, full: true });
  var tiles = el("div", "atiles");
  s.body.appendChild(tiles);
  var rest = el("div");
  rest.style.cssText = "display:flex;flex-direction:column;gap:18px";
  rest.appendChild(el("div", "lst")).appendChild(skelRows(3));
  s.body.appendChild(rest);
  var act = function(a){
    sheetClose(true);
    toast(tr(RUN_WORD[a] || "{name}...", { name: x.name }), 120000);
    rpc({ op: "p.guestAct", id: x.id, name: x.name, action: a }, function(r){ toast(r.msg || (r.ok ? "Done" : "Proxmox didn't accept the command"), 4500); ctlDirty(); });
  };
  RUN_WORD.shutdown = "Shutting down {name}...";
  RUN_WORD.reboot = "Restarting {name}...";
  RUN_WORD.suspend = "Suspending {name}...";
  RUN_WORD.resume = "Resuming {name}...";
  rpc({ op: "p.detail", src: "pve", id: x.id }, function(r){
    if (SH !== s && SHSTACK.indexOf(s) < 0) return;
    rest.innerHTML = "";
    if (!r.ok) { ctlError(r, rest); return; }
    var d = r.d || {};
    tiles.innerHTML = "";
    var A = d.actions || [];
    if (A.indexOf("start") >= 0) tiles.appendChild(tile("play", "Start", "ok", function(){ act("start"); }));
    if (A.indexOf("resume") >= 0) tiles.appendChild(tile("play", "Resume", "ok", function(){ act("resume"); }));
    if (A.indexOf("shutdown") >= 0) tiles.appendChild(armTile(tile("power", "Shut down", "stop"), tr("Tap again"), function(){ act("shutdown"); }));
    if (A.indexOf("reboot") >= 0) tiles.appendChild(tile("restart", "Reboot", "", function(){ act("reboot"); }));
    if (A.indexOf("suspend") >= 0) tiles.appendChild(tile("moon", "Suspend", "", function(){ act("suspend"); }));
    tiles.appendChild(tile("logs", "Tasks", "", function(){ openLogs({ id: x.id, name: x.name }, "pve"); }));
    var kvs = (d.rows || []).slice();
    if (d.uptime) kvs.unshift(["Uptime", fmtUp(d.uptime)]);
    kvs.unshift(["State", d.state || ""]);
    if (d.onboot) kvs.push(["Start at boot", tr("Yes")]);
    rest.appendChild(kvGroup("Details", kvs));
    if (d.disks && d.disks.length) rest.appendChild(listGroup("Disks", d.disks));
    if (d.nets && d.nets.length) rest.appendChild(listGroup("Network", d.nets));
    var sg = group("Snapshots", (d.snaps || []).length ? "Roll back puts the guest back to how it was then. Newer changes are lost." : null);
    sg.list.appendChild(row({ icon: "snap", iconCls: "blue", title: "Take snapshot", chevron: true, fn: function(){ snapTake(x); } }));
    (d.snaps || []).forEach(function(n){
      sg.list.appendChild(row({ icon: "undo", title: n.name, user: true, sub: (n.time ? fmtDate(n.time) : "") + (n.desc ? " \u00B7 " + n.desc : "") + (n.vmstate ? " \u00B7 RAM" : ""), subNo: true, chevron: true, fn: function(){ snapSheet(x, n); } }));
    });
    rest.appendChild(sg);
    if (A.indexOf("kill") >= 0) {
      var dz = group(null);
      dz.list.appendChild(armRow(row({ icon: "bolt", iconCls: "stop", title: "Force stop", sub: "Like pulling the plug", cls: "red" }), "Tap again to force stop", function(){ act("kill"); }));
      rest.appendChild(dz);
    }
  });
}
function snapTake(x){
  var s = sheetOpen({ title: "Take snapshot", sub: x.name });
  var f1 = field("Name", "", "e.g. before-update");
  var f2 = field("Note (optional)", "", "");
  s.body.appendChild(f1.box);
  s.body.appendChild(f2.box);
  var ram = false, sw = null;
  if (x.kind === "qemu" && x.running) {
    var g = group(null, "Also saves what's in memory, so a roll back resumes it running. Takes longer.");
    sw = el("div", "sw", "<i></i>");
    var r0 = row({ title: "Include RAM" });
    r0.classList.add("tap");
    r0.appendChild(sw);
    r0.onclick = function(){ ram = !ram; sw.className = ram ? "sw on" : "sw"; };
    g.list.appendChild(r0);
    s.body.appendChild(g);
  }
  var err = txt("div", "edmsg bad", "");
  err.hidden = true;
  s.body.appendChild(err);
  var go2 = btn4("Take snapshot", "pri wide", function(){
    var nm = f1.input.value.trim();
    if (!/^[A-Za-z][A-Za-z0-9_-]{1,39}$/.test(nm)) { err.hidden = false; err.textContent = tr("Snapshot names start with a letter and use letters, digits, - and _ (2 to 40)."); return; }
    go2.classList.add("busy");
    rpc({ op: "p.snap", action: "take", id: x.id, name: nm, desc: f2.input.value.trim(), vmstate: ram }, function(r){
      go2.classList.remove("busy");
      if (!r.ok) { err.hidden = false; err.textContent = r.msg; return; }
      sheetClose(true);
      toast(r.msg, 4000);
    });
  });
  s.body.appendChild(go2);
  setTimeout(function(){ f1.input.focus(); }, 350);
}
function snapSheet(x, n){
  var s = sheetOpen({ title: n.name, userTitle: true, sub: x.name + (n.time ? " \u00B7 " + fmtDate(n.time) : "") });
  if (n.desc) s.body.appendChild(txt("p", "note", n.desc));
  var g = group(null, "Roll back stops the guest and puts back its disks (and RAM, when saved) as they were in this snapshot.");
  g.list.appendChild(armRow(row({ icon: "undo", iconCls: "warn", title: "Roll back to this snapshot", cls: "" }), "Tap again to roll back", function(){ sheetClose(true); toast(tr("Rolling back to {name}...", { name: n.name }), 60000); rpc({ op: "p.snap", action: "rollback", id: x.id, snap: n.name }, function(r){ toast(r.msg, 5000); ctlDirty(); }); }));
  g.list.appendChild(armRow(row({ icon: "trash", iconCls: "stop", title: "Delete snapshot", cls: "red" }), "Tap again to delete", function(){ sheetClose(true); rpc({ op: "p.snap", action: "delete", id: x.id, snap: n.name }, function(r){ toast(r.msg, 4000); }); }));
  s.body.appendChild(g);
}
// a labelled input for sheets and the setup guide
function field(label, value, ph, o){
  o = o || {};
  var box = el("div", "fld");
  var lb = txt("label", "", label);
  box.appendChild(lb);
  var w = el("div", "in");
  var i = el("input");
  i.type = o.type || "text";
  i.value = value || "";
  if (ph) i.placeholder = ph;
  if (o.mode) i.setAttribute("inputmode", o.mode);
  i.setAttribute("autocapitalize", o.cap ? "sentences" : "none");
  i.setAttribute("autocorrect", "off");
  i.spellcheck = false;
  if (o.max) i.maxLength = o.max;
  w.appendChild(i);
  box.appendChild(w);
  var hint = null;
  if (o.hint) { hint = txt("div", "fhint", o.hint); box.appendChild(hint); }
  return { box: box, input: i, wrap: w, hint: hint };
}

// ---------- system ----------
function ctlSysDraw(b, d, s){
  var P = UI.platform;
  if (d.kind === "zima") {
    var i = d.info || {};
    var kv = [];
    if (i.deviceName) kv.push(["Device", i.deviceName]);
    if (i.model) kv.push(["Model", i.model]);
    if (i.version) kv.push(["ZimaOS", String(i.version).replace(/^v/i, "")]);
    if (i.cores) kv.push(["Processor", tr("{n} cores", { n: i.cores }) + (i.cpuPct != null ? " \u00B7 " + nf(i.cpuPct, 0) + "%" : "") + (i.cpuTemp ? " \u00B7 " + Math.round(i.cpuTemp) + " \u00B0C" : "")]);
    if (i.watts != null) kv.push(["Power draw", nf(i.watts, 1) + " W"]);
    if (i.memTotal) kv.push(["Memory", gb(i.memUsed) + " / " + gb(i.memTotal)]);
    if (i.arch) kv.push(["Architecture", i.arch]);
    (i.nets || []).slice(0, 3).forEach(function(n){ kv.push(["Network " + n.name, n.state || ""]); });
    (i.extra || []).forEach(function(e){ kv.push(e); });
    b.appendChild(kvGroup("This ZimaOS", kv));
    var o = d.ota || {};
    var og = group("ZimaOS update", o.err ? o.err : o.available ? "ZimaOS downloads the update, installs it and restarts. Apps stop for a few minutes." : null);
    if (!o.err) {
      og.list.appendChild(row({ icon: "info", title: o.available ? tr("Version {v} is ready", { v: String(o.latest || "").replace(/^v/i, "") }) : "Up to date", sub: tr("Installed: {v}", { v: String(o.current || "").replace(/^v/i, "") }), subNo: false }));
      if (o.notes) { var nr = row({ title: "What's new", sub: o.notes.slice(0, 600), subCls: "wrap" }); og.list.appendChild(nr); }
      if (o.installing) og.list.appendChild(row({ icon: "update", iconCls: "warn", title: "Installing the update...", sub: "ZimaOS restarts when it's done" }));
      else if (o.available) og.list.appendChild(armRow(row({ icon: "download", iconCls: "blue", title: "Install update", cls: "blue" }), "Tap again to install", function(){ toast("Starting the ZimaOS update...", 60000); rpc({ op: "p.z", what: "otaInstall" }, function(r){ toast(r.ok ? "ZimaOS is installing the update. It restarts when it's done." : r.msg, 6000); ctlLoadSec(true); }); }));
    }
    b.appendChild(og);
  } else if (d.kind === "pve") {
    var m = d.mem || {}, rf = d.root || {};
    var kv2 = [["Node", d.node], ["Proxmox VE", d.version + (d.release ? " (" + d.release + ")" : "")]];
    if (d.kernel) kv2.push(["Kernel", String(d.kernel).split(" ").slice(0, 2).join(" ")]);
    if (d.cpu) kv2.push(["Processor", d.cpu + (d.cores ? " \u00B7 " + tr("{n} cores", { n: d.cores }) : "")]);
    if (m.total) kv2.push(["Memory", gb(m.used) + " / " + gb(m.total)]);
    if (rf.total) kv2.push(["Root disk", gb(rf.used) + " / " + gb(rf.total)]);
    if (d.load && d.load.length) kv2.push(["Load", d.load.join("  ")]);
    if (d.uptime) kv2.push(["Uptime", fmtUp(d.uptime)]);
    if (d.updates != null) kv2.push(["Updates", d.updates ? tr(d.updates === 1 ? "{n} package" : "{n} packages", { n: d.updates }) : tr("Up to date")]);
    b.appendChild(kvGroup("This node", kv2));
  } else if (d.kind === "helper") {
    var kv3 = [];
    if (d.host) kv3.push(["Host name", d.host]);
    if (d.model) kv3.push(["Model", d.model]);
    if (d.os) kv3.push(["System", d.os]);
    if (d.kernel) kv3.push(["Kernel", d.kernel]);
    if (d.cpu) kv3.push(["Processor", d.cpu + (d.cores ? " \u00B7 " + tr("{n} cores", { n: d.cores }) : "")]);
    if (d.mem) kv3.push(["Memory", (d.memAvail != null ? gb(d.mem - d.memAvail) + " / " : "") + gb(d.mem)]);
    if (d.load && d.load.length) kv3.push(["Load", d.load.map(function(x){ return nf(x, 2); }).join("  ")]);
    if (d.uptime) kv3.push(["Uptime", fmtUp(d.uptime)]);
    if (d.engine) kv3.push(["Containers", d.engine + (d.compose ? " \u00B7 Compose" : "")]);
    kv3.push(["-board helper", "v" + (d.version || "?")]);
    b.appendChild(kvGroup("This server", kv3));
  } else {
    var f = d.facts || {};
    var kv4 = [];
    if (f.os) kv4.push(["System", f.os]);
    if (f.host) kv4.push(["Host name", f.host]);
    if (f.cpu) kv4.push(["Processor", f.cpu + (f.cores ? " \u00B7 " + tr("{n} cores", { n: f.cores }) : "")]);
    if (f.mem) kv4.push(["Memory", gb(f.mem)]);
    if (f.uptime != null) kv4.push(["Uptime", fmtUp(f.uptime)]);
    if (kv4.length) b.appendChild(kvGroup("This server", kv4));
  }
  if (UI.power) {
    var pg = group("Power");
    pg.list.appendChild(row({ icon: "restart", iconCls: "warn", title: "Reboot", chevron: true, fn: function(){ openPower("restart"); } }));
    pg.list.appendChild(row({ icon: "power", iconCls: "stop", title: "Shut down", cls: "red", chevron: true, fn: function(){ openPower("off"); } }));
    b.appendChild(pg);
  }
}

// ---------- storage ----------
function usageBar(used, size, health){
  var p = size ? Math.max(0, Math.min(100, used / size * 100)) : 0;
  var w = el("div");
  w.style.cssText = "display:flex;flex-direction:column;gap:6px;padding:12px 16px";
  return { w: w, p: p };
}
function ctlStorDraw(b, d){
  if (d.kind === "none") { b.appendChild(group(null, "Turn Monitoring on in Settings > This server to see the drives here.")); return; }
  var g = group(tr((d.list || []).length === 1 ? "{n} storage" : "{n} storages", { n: (d.list || []).length }));
  (d.list || []).forEach(function(x){
    var p = x.size ? Math.max(0, Math.min(100, x.used / x.size * 100)) : null;
    var r = el("div", "row");
    r.style.cssText = "flex-direction:column;align-items:stretch;gap:7px;padding:12px 16px";
    var top = el("div");
    top.style.cssText = "display:flex;align-items:center;gap:10px";
    top.appendChild(el("span", "lamp " + (x.health === "bad" ? "stop" : x.health === "warn" || x.health === "busy" ? "warn" : x.health === "ok" ? "ok" : "")));
    var nm = txt("b", "", x.name || x.dir);
    nm.setAttribute("translate", "no");
    nm.style.cssText = "flex:1;min-width:0;font-size:16px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
    top.appendChild(nm);
    if (p != null) { var pv = txt("span", "tn", Math.round(p) + "%"); pv.style.cssText = "font:600 15px/1 var(--disp);color:var(--ink2)"; top.appendChild(pv); }
    r.appendChild(top);
    if (p != null) {
      var bar = el("div", "", "<i></i>");
      bar.style.cssText = "height:8px;border-radius:2px;background:var(--well);overflow:hidden;box-shadow:inset 0 1px 2px rgba(0,0,0,.6)";
      bar.firstChild.style.cssText = "display:block;height:100%;width:" + p.toFixed(1) + "%;background:" + (p >= 92 ? "var(--stop)" : p >= 80 ? "var(--warn)" : "var(--ink2)") + ";border-radius:2px";
      r.appendChild(bar);
    }
    var info = [x.dir || ""];
    if (x.size) info.push(gb(x.used) + " / " + gb(x.size));
    if (x.state && x.state !== "ok") info.push(x.state + (x.progress != null ? " " + Math.round(x.progress) + "%" : ""));
    if (x.level != null) info.push("RAID " + x.level);
    var sub = txt("span", "", info.filter(Boolean).join(" \u00B7 "));
    sub.style.cssText = "font-size:12.5px;color:var(--ink2)";
    sub.setAttribute("translate", "no");
    r.appendChild(sub);
    (x.drives || []).forEach(function(dv){
      var dl = txt("span", "", (dv.healthy === false ? "\u26A0 " : "") + [dv.name, dv.model, dv.size ? gb(dv.size) : "", dv.temp ? Math.round(dv.temp) + " \u00B0C" : "", dv.hours ? tr("{n} h on", { n: dv.hours }) : "", dv.missing ? tr("missing") : ""].filter(Boolean).join(" \u00B7 "));
      dl.style.cssText = "font-size:12px;color:" + (dv.healthy === false || dv.missing ? "var(--stop)" : "var(--ink3)") + ";font-family:var(--mono)";
      dl.setAttribute("translate", "no");
      r.appendChild(dl);
    });
    g.list.appendChild(r);
  });
  b.appendChild(g);
  if (d.disks && d.disks.length) {
    var dg = group("Drives");
    d.disks.forEach(function(x){ dg.list.appendChild(row({ icon: "disk", iconCls: x.healthy ? "ok" : "stop", title: x.model || x.name, user: true, sub: [x.name, x.type, x.size ? gb(x.size) : "", x.health ? "SMART " + x.health : "", x.wear != null ? tr("wear {n}%", { n: 100 - Number(x.wear) }) : ""].filter(Boolean).join(" \u00B7 "), subNo: true })); });
    b.appendChild(dg);
  }
}

// ---------- ZimaOS: shares and network drives ----------
function ctlSharesDraw(b, r){
  var g = group("Shared folders", "Other computers reach them over SMB, e.g. smb://" + (st.host || "server") + "/Media");
  (r.shares || []).forEach(function(x){
    g.list.appendChild(armRow(row({ icon: "folder", title: x.name || x.path.split("/").pop(), user: true, sub: x.path + (x.anonymous ? " \u00B7 " + tr("anyone on the network") : ""), subNo: true, value: tr("Remove"), valCls: "red" }), "Tap again to stop sharing", function(){ rpc({ op: "p.z", what: "shareDel", a: { id: x.id } }, function(rr){ toast(rr.ok ? "Share removed" : rr.msg, 3000); ctlLoadSec(true); }); }));
  });
  g.list.appendChild(row({ icon: "plus", iconCls: "blue", title: "Share a folder", chevron: true, fn: shareAdd }));
  b.appendChild(g);
  if (r.conns) {
    var c = group("Network drives", "Folders of other computers that ZimaOS shows in its Files.");
    r.conns.forEach(function(x){
      c.list.appendChild(armRow(row({ icon: "net", title: x.host, user: true, sub: (x.user ? x.user + " \u00B7 " : "") + x.mount, subNo: true, value: tr("Remove"), valCls: "red" }), "Tap again to disconnect", function(){ rpc({ op: "p.z", what: "connDel", a: { id: x.id } }, function(rr){ toast(rr.ok ? "Disconnected" : rr.msg, 3000); ctlLoadSec(true); }); }));
    });
    c.list.appendChild(row({ icon: "plus", iconCls: "blue", title: "Connect a network drive", chevron: true, fn: connAdd }));
    b.appendChild(c);
  }
}
function shareAdd(){
  var s = sheetOpen({ title: "Share a folder", sub: "ZimaOS shares it over SMB" });
  var f = field("Folder", "/DATA/", "/DATA/Media", { hint: "A folder on the server, e.g. /DATA/Media" });
  s.body.appendChild(f.box);
  var err = txt("div", "edmsg bad", "");
  err.hidden = true;
  s.body.appendChild(err);
  var b = btn4("Share", "pri wide", function(){
    var p = f.input.value.trim();
    if (!/^\/\S+/.test(p)) { err.hidden = false; err.textContent = tr("Type a folder that starts with /"); return; }
    b.classList.add("busy");
    rpc({ op: "p.z", what: "shareAdd", a: { path: p } }, function(r){ b.classList.remove("busy"); if (!r.ok) { err.hidden = false; err.textContent = r.msg; return; } sheetClose(true); toast("Folder shared", 3000); ctlLoadSec(true); });
  });
  s.body.appendChild(b);
}
function connAdd(){
  var s = sheetOpen({ title: "Connect a network drive", sub: "A shared folder of another computer (SMB)" });
  var h = field("Computer", "", "192.168.1.30", { mode: "url" }), p = field("Port", "445", "445", { mode: "numeric", max: 5 }), u = field("User name", "", ""), pw = field("Password", "", "", { type: "password" });
  [h, p, u, pw].forEach(function(x){ s.body.appendChild(x.box); });
  var err = txt("div", "edmsg bad", "");
  err.hidden = true;
  s.body.appendChild(err);
  var b = btn4("Connect", "pri wide", function(){
    if (!h.input.value.trim()) { err.hidden = false; err.textContent = tr("Type the computer's address."); return; }
    b.classList.add("busy");
    rpc({ op: "p.z", what: "connAdd", a: { host: h.input.value.trim(), port: p.input.value.trim(), user: u.input.value.trim(), pass: pw.input.value } }, function(r){ b.classList.remove("busy"); if (!r.ok) { err.hidden = false; err.textContent = r.msg; return; } sheetClose(true); toast("Network drive connected", 3000); ctlLoadSec(true); });
  });
  s.body.appendChild(b);
}

// ---------- ZimaOS notices ----------
function ctlNotesDraw(b, list){
  var g = group(null);
  if (!list.length) g.list.appendChild(el("div", "empty4", ic("bell") + "<div>No notices from ZimaOS.</div>"));
  list.forEach(function(x){
    var r0 = row({ icon: "bell", iconCls: x.progress != null ? "blue" : "", title: x.title, sub: (x.message || "") + (x.progress != null ? " \u00B7 " + Math.round(x.progress) + "%" : ""), subCls: "wrap", value: x.uuid ? tr("Dismiss") : null, valCls: "blue" });
    if (x.uuid) { r0.classList.add("tap"); r0.onclick = function(){ rpc({ op: "p.z", what: "eventDel", a: { uuid: x.uuid, ysk: x.ysk } }, function(rr){ if (rr.ok) r0.remove(); else toast(rr.msg, 3000); }); }; }
    g.list.appendChild(r0);
  });
  b.appendChild(g);
}

// ---------- Portainer settings (a sheet; also from Settings > This server) ----------
function ptSheet(){
  var c = (CTL.caps || {});
  var s = sheetOpen({ title: "Portainer", sub: "Containers and stacks on any server type" });
  s.body.appendChild(group(null, "In Portainer: My account > Access tokens > Add access token. Paste it here. The token is kept in the iOS Keychain."));
  var u = field("Portainer address", c.ptUrl || "", "https://" + (st.host || "192.168.1.10") + ":9443", { mode: "url" });
  var t = field("Access token", "", c.ptReady ? tr("(saved \u2013 leave empty to keep it)") : "ptr_...", { type: "password" });
  s.body.appendChild(u.box);
  s.body.appendChild(t.box);
  var msg = txt("div", "edmsg", "");
  msg.hidden = true;
  s.body.appendChild(msg);
  var b = btn4("Check and save", "pri wide", function(){
    b.classList.add("busy");
    msg.hidden = false;
    msg.className = "edmsg";
    msg.textContent = tr("Checking...");
    rpc({ op: "p.ptSetup", url: u.input.value.trim(), token: t.input.value.trim() }, function(r){
      b.classList.remove("busy");
      msg.className = "edmsg " + (r.ok ? "ok" : "bad");
      msg.textContent = r.msg;
      if (r.ok) setTimeout(function(){ sheetClose(true); ctlLoad(); }, 900);
    });
  });
  s.body.appendChild(b);
  if (c.ptReady || c.portainer) {
    var g = group(null);
    g.list.appendChild(armRow(row({ icon: "x", iconCls: "stop", title: "Disconnect Portainer", cls: "red" }), "Tap again to disconnect", function(){ rpc({ op: "p.ptForget" }, function(r){ toast(r.msg, 2500); sheetClose(true); ctlLoad(); }); }));
    s.body.appendChild(g);
  }
  rpc({ op: "p.ptUrl" }, function(r){ if (r.ok && r.url && !u.input.value) u.input.value = r.url; });
}

// ---------- pick another server (Control and Servers) ----------
function serverPick(){
  var s = sheetOpen({ title: "Servers", sub: "Show another server" });
  var g = group(null);
  (st.servers || []).forEach(function(x){
    g.list.appendChild(row({ icon: "rack", iconCls: x.id === st.cur ? "blue" : "", title: x.title, user: true, tag: x.id === st.cur ? tag("On screen", "blue") : null, fn: function(){ sheetClose(true); if (x.id !== st.cur) goServer(x.id, 0); } }));
  });
  s.body.appendChild(g);
}


// ==================== the compose file editor ====================
// A textarea over a coloured copy of the text (the textarea's own text is transparent), line numbers, a key row for
// what the iOS keyboard lacks (Tab, Shift-Tab, # comment ...), checks before saving, and the server's own check after.
function yEsc(t){ return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function yVal(v){
  if (!v) return "";
  var m = /^(\s*)(.*?)(\s+#.*)?$/.exec(v);
  var lead = m[1], body = m[2], cm = m[3] || "";
  var cls = /^(["']).*\1$/.test(body) ? "y-s" : /^(true|false|yes|no|on|off|null|~)$/i.test(body) || /^-?\d+(\.\d+)?$/.test(body) ? "y-n" : /^[&*!]/.test(body) ? "y-a" : /^[|>][-+]?$/.test(body) ? "y-p" : "y-v";
  return lead + (body ? '<span class="' + cls + '">' + yEsc(body) + "</span>" : "") + (cm ? '<span class="y-c">' + yEsc(cm) + "</span>" : "");
}
function yLine(l){
  var m;
  if (/^\s*#/.test(l)) return '<span class="y-c">' + yEsc(l) + "</span>";
  if ((m = /^(\s*)(- )?((?:"[^"]*"|'[^']*'|[^\s#:'"][^:#]*?))(:)(\s.*|$)/.exec(l))) return m[1] + (m[2] ? '<span class="y-p">- </span>' : "") + '<span class="y-k">' + yEsc(m[3]) + '</span><span class="y-p">:</span>' + yVal(m[5]);
  if ((m = /^(\s*)(- )(.*)$/.exec(l))) return m[1] + '<span class="y-p">- </span>' + yVal(m[3]);
  if (/^\s*---\s*$/.test(l)) return '<span class="y-p">' + yEsc(l) + "</span>";
  return yVal(l);
}
// simple checks before sending: tabs, quotes, duplicate keys, a services: section, odd indentation
function yLint(text, isCompose){
  var out = [], lines = text.split("\n"), stack = [], hasSvc = false, blockInd = -1;
  for (var i = 0; i < lines.length; i++) {
    var l = lines[i];
    if (blockInd >= 0) { var ind0 = /^(\s*)/.exec(l)[1].length; if (!l.trim() || ind0 > blockInd) continue; blockInd = -1; }
    if (/\t/.test(/^(\s*)/.exec(l)[1])) out.push({ line: i + 1, msg: tr("Line {n}: a tab is used for indenting. YAML needs spaces.", { n: i + 1 }), bad: true });
    var t = l.replace(/\s+#.*$/, "");
    if (!t.trim() || /^\s*#/.test(l)) continue;
    var dq = (t.replace(/\\"/g, "").match(/"/g) || []).length;
    var sq = t.indexOf('"') < 0 ? (t.match(/'/g) || []).length : 0;
    if (dq % 2 || (sq % 2 && !/\w'\w/.test(t))) out.push({ line: i + 1, msg: tr("Line {n}: a quote isn't closed.", { n: i + 1 }), bad: true });
    var ind = /^(\s*)/.exec(l)[1].length;
    var m = /^(\s*)(?:- )?((?:"[^"]*"|'[^']*'|[^\s#:'"-][^:#]*?)):(\s|$)/.exec(l);
    if (ind === 0 && /^services:/.test(l)) hasSvc = true;
    if (m) {
      var key = m[2].replace(/^["']|["']$/g, "");
      var depth = ind + (/^\s*- /.test(l) ? 2 : 0);
      while (stack.length && stack[stack.length - 1].ind > depth) stack.pop();
      var top = stack.length && stack[stack.length - 1].ind === depth ? stack[stack.length - 1] : null;
      if (/^\s*- /.test(l)) { while (stack.length && stack[stack.length - 1].ind >= depth) stack.pop(); top = null; }
      if (!top) { top = { ind: depth, keys: {} }; stack.push(top); }
      if (top.keys[key] && !/^\s*- /.test(l)) out.push({ line: i + 1, msg: tr("Line {n}: \u201C{k}\u201D is there twice at the same level.", { n: i + 1, k: key }), bad: true });
      top.keys[key] = true;
      if (/[|>][-+]?\s*$/.test(t)) blockInd = ind;
    }
  }
  if (isCompose && !hasSvc) out.push({ line: 0, msg: tr("A compose file needs a services: section."), bad: true });
  return out;
}
// o: { src, id, name, isNew }
function openEditor(o){
  var s = sheetOpen({ title: o.isNew ? "New stack" : o.name, userTitle: !o.isNew, sub: o.isNew ? "Compose file" : "Compose file", full: true, tapOut: false });
  var meta = { etag: "", v2: true, orig: "" };
  var nameF = null;
  if (o.isNew) {
    nameF = field("Stack name", "", "e.g. media", { hint: "Lowercase letters, digits, - and _" });
    s.body.appendChild(nameF.box);
  }
  var bar = el("div", "edbar");
  var ed = el("div", "ed");
  ed.innerHTML = '<div class="ar"><div class="gut" aria-hidden="true"></div><div class="code"><pre aria-hidden="true"></pre><textarea autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" wrap="off" aria-label="Compose file"></textarea></div></div>';
  var gut = ed.querySelector(".gut"), ar = ed.querySelector(".ar"), pre = ed.querySelector("pre"), ta = ed.querySelector("textarea");
  ta.setAttribute("translate", "no");
  var msg = txt("div", "edmsg", "");
  msg.hidden = true;
  s.body.appendChild(bar);
  s.body.appendChild(ed);
  s.body.appendChild(msg);
  s.body.style.gap = "10px";
  s.body.appendChild(txt("p", "note", o.src === "zima" ? "Saving sends the file to ZimaOS, which recreates the app with it. Its data stays." : o.isNew ? "Create checks the file and starts the stack." : "Save checks the file, then recreates what changed. Data in volumes stays."));
  var bad = {};
  var draw = function(){
    var v = ta.value;
    var ls = v.split("\n");
    pre.innerHTML = ls.map(yLine).join("\n") + "\n";
    var g = "";
    for (var i = 1; i <= ls.length; i++) g += '<b' + (bad[i] ? ' class="bad"' : "") + ">" + i + "</b>";
    gut.innerHTML = g;
    ta.style.height = "auto";
    ta.style.height = Math.max(ar.clientHeight, ta.scrollHeight) + "px";
    ta.style.width = "auto";
    ta.style.width = Math.max(ar.clientWidth - gut.offsetWidth, ta.scrollWidth, pre.scrollWidth) + "px";
    pre.style.width = ta.style.width;
  };
  var fixQuotes = function(){
    if (!/[\u201C\u201D\u2018\u2019]/.test(ta.value)) return;
    var a = ta.selectionStart, b = ta.selectionEnd;
    ta.value = ta.value.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");
    ta.setSelectionRange(a, b);
  };
  ta.addEventListener("input", function(){ fixQuotes(); bad = {}; msg.hidden = true; draw(); });
  // the key row
  var edit = function(fn){
    var v = ta.value, a = ta.selectionStart, b = ta.selectionEnd;
    var ls = v.slice(0, a).split("\n").length - 1, le = v.slice(0, b).split("\n").length - 1;
    var lines = v.split("\n");
    var r = fn(lines, ls, le, a, b);
    ta.value = lines.join("\n");
    ta.focus();
    ta.setSelectionRange(r[0], r[1]);
    draw();
  };
  var startOf = function(lines, n){ var p = 0; for (var i = 0; i < n; i++) p += lines[i].length + 1; return p; };
  var key = function(label, aria, fn){ var b = txt("button", "", label); b.type = "button"; b.setAttribute("aria-label", tr(aria)); b.onmousedown = function(e){ e.preventDefault(); }; b.onclick = fn; bar.appendChild(b); };
  key("\u21E5", "Indent", function(){ edit(function(L, s0, e0, a, b){ for (var i = s0; i <= e0; i++) L[i] = "  " + L[i]; return [a + 2, b + 2 * (e0 - s0 + 1)]; }); });
  key("\u21E4", "Outdent", function(){ edit(function(L, s0, e0, a, b){ var rm = 0, first = 0; for (var i = s0; i <= e0; i++) { var k = /^ {1,2}/.exec(L[i]); if (k) { L[i] = L[i].slice(k[0].length); rm += k[0].length; if (i === s0) first = k[0].length; } } return [Math.max(startOf(L, s0), a - first), Math.max(startOf(L, s0), b - rm)]; }); });
  key("#", "Comment or uncomment", function(){ edit(function(L, s0, e0, a, b){ var all = true, i; for (i = s0; i <= e0; i++) if (L[i].trim() && !/^\s*# ?/.test(L[i])) all = false; var d = 0; for (i = s0; i <= e0; i++) { if (!L[i].trim()) continue; if (all) { var n0 = L[i].length; L[i] = L[i].replace(/^(\s*)# ?/, "$1"); d += L[i].length - n0; } else { L[i] = L[i].replace(/^(\s*)/, "$1# "); d += 2; } } return [a, Math.max(a, b + d)]; }); });
  ["-", ":", '"', "'", "{", "}", "[", "]", "$"].forEach(function(c){ key(c, c, function(){ edit(function(L, s0, e0, a, b){ var v = L.join("\n"); var nv = v.slice(0, a) + c + v.slice(b); var NL = nv.split("\n"); L.length = 0; for (var i = 0; i < NL.length; i++) L.push(NL[i]); return [a + 1, a + 1]; }); }); });
  key("\u2315", "Find", function(){
    var q = prompt(tr("Find"), ed.lastFind || "");
    if (!q) return;
    ed.lastFind = q;
    var from = ta.selectionEnd || 0, v = ta.value.toLowerCase(), i = v.indexOf(q.toLowerCase(), from);
    if (i < 0) i = v.indexOf(q.toLowerCase());
    if (i < 0) { toast(tr("\u201C{q}\u201D isn't in the file", { q: q }), 2000); return; }
    ta.focus();
    ta.setSelectionRange(i, i + q.length);
    var line = ta.value.slice(0, i).split("\n").length - 1;
    ar.scrollTop = Math.max(0, line * 19.4 - ar.clientHeight / 3);
  });
  var check = function(){
    var issues = yLint(ta.value, true);
    bad = {};
    issues.forEach(function(x){ if (x.line) bad[x.line] = true; });
    draw();
    if (issues.length) {
      msg.hidden = false;
      msg.className = "edmsg bad";
      msg.textContent = issues.slice(0, 4).map(function(x){ return x.msg; }).join("\n") + (issues.length > 4 ? "\n" + tr("and {n} more", { n: issues.length - 4 }) : "");
      var first = issues.filter(function(x){ return x.line; })[0];
      if (first) ar.scrollTop = Math.max(0, (first.line - 3) * 19.4);
    }
    return issues;
  };
  var saveB = null;
  var save = function(){
    if (check().length) return;
    if (o.isNew) {
      var nm = nameF.input.value.trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9_-]{0,62}$/.test(nm)) { msg.hidden = false; msg.className = "edmsg bad"; msg.textContent = tr("Use lowercase letters, digits, - and _ for the name (it must start with a letter or digit)."); return; }
    } else if (ta.value === meta.orig) { msg.hidden = false; msg.className = "edmsg"; msg.textContent = tr("Nothing changed yet."); return; }
    saveB.classList.add("busy");
    msg.hidden = false;
    msg.className = "edmsg";
    msg.textContent = tr(o.isNew ? "Creating the stack. Pulling images can take a few minutes..." : "Saving and redeploying. Pulling images can take a few minutes...");
    var req = o.isNew ? { op: "p.stackNew", src: o.src, name: nameF.input.value.trim().toLowerCase(), text: ta.value } : { op: "p.composeSave", src: o.src, id: o.id, name: o.name, text: ta.value, etag: meta.etag, v2: meta.v2 };
    rpc(req, function(r){
      saveB.classList.remove("busy");
      msg.className = "edmsg " + (r.ok ? "ok" : "bad");
      msg.textContent = r.msg || (r.ok ? tr("Saved") : tr("It wasn't saved."));
      if (r.ok) {
        meta.orig = ta.value;
        toast(r.msg || "Saved", 4500);
        if (typeof ctlDirty === "function") ctlDirty();
        setTimeout(function(){ if (SH === s) sheetClose(true); }, 1100);
      } else {
        // the server's own message often names the line ("line 12: ...")
        var ln = /line (\d+)/i.exec(r.msg || "");
        if (ln) { bad = {}; bad[Number(ln[1])] = true; draw(); }
      }
    });
  };
  var foot = el("div", "shf");
  var cb = btn4("Cancel", "", function(){
    if (ta.value !== meta.orig && !o.isNew) { askConfirm(tr("Discard changes?"), tr("The compose file has changes that aren't saved."), tr("Discard"), function(){ sheetClose(); }, tr("Keep editing")); return; }
    sheetClose();
  });
  saveB = btn4(o.isNew ? "Create" : "Save and deploy", "pri", save);
  foot.appendChild(cb);
  foot.appendChild(saveB);
  s.el.appendChild(foot);
  var start = function(text){
    ta.value = text;
    meta.orig = text;
    draw();
    setTimeout(draw, 60);
  };
  if (o.isNew) { start(o.text || "services:\n  app:\n    image: nginx:alpine\n    container_name: app\n    restart: unless-stopped\n    ports:\n      - \"8080:80\"\n    volumes:\n      - ./html:/usr/share/nginx/html\n"); setTimeout(function(){ nameF.input.focus(); }, 380); return; }
  pre.textContent = tr("Loading...");
  ta.disabled = true;
  rpc({ op: "p.compose", src: o.src, id: o.id }, function(r){
    ta.disabled = false;
    if (!r.ok) { pre.textContent = ""; msg.hidden = false; msg.className = "edmsg bad"; msg.textContent = r.msg || tr("Couldn't read the compose file."); saveB.disabled = true; return; }
    meta.etag = r.etag || "";
    meta.v2 = r.v2 !== false;
    if (r.path) s.sub.textContent = r.path;
    start(String(r.text || ""));
  });
}
function openNewStack(src){ openEditor({ src: src, isNew: true }); }


// ==================== the setup guide ====================
// wzOpen({ first: true })  first run;  wzOpen({ mode: "add" })  another server;  wzOpen({ again: true })  set up this one again
var WZ = null;
var WZ_LOGO = { zimaos: "zimaos", proxmox: "proxmox", truenas: "truenas-scale", unraid: "unraid", synology: "synology", omv: "openmediavault", linux: "linux" };
var WZ_TYPES = ["zimaos", "proxmox", "truenas", "unraid", "synology", "omv", "linux"];
var WZ_SUB = {
  zimaos: "ZimaBoard, ZimaCube, ZimaOS on a PC",
  proxmox: "Virtual machines and LXC containers",
  truenas: "TrueNAS SCALE / Community Edition, CORE",
  unraid: "Unraid server",
  synology: "DiskStation (DSM)",
  omv: "OpenMediaVault NAS",
  linux: "Debian, Ubuntu, Fedora, Raspberry Pi OS ..."
};
function wzEl(){
  var w = document.getElementById("wz");
  if (!w) {
    w = el("div");
    w.id = "wz";
    w.setAttribute("role", "dialog");
    w.setAttribute("aria-modal", "true");
    w.innerHTML = '<div class="wzt"><div class="steps"></div><button class="ibtn" type="button" aria-label="Close" id="wzx">' + ic("x") + '</button></div><div class="wzb" id="wzb"></div><div class="wzf" id="wzf"></div>';
    document.body.appendChild(w);
    w.querySelector("#wzx").onclick = function(){ wzClose(); };
  }
  return w;
}
function wzOpen(o){
  o = o || {};
  togglePmenu(false);
  WZ = { o: o, step: o.mode === "add" ? "type" : "hello", d: { platform: "", host: "", scheme: "", port: "", name: "", failoverHost: "" }, back: [], probe: null, glances: 0, added: false, saved: false };
  var w = wzEl();
  w.className = "show";
  document.body.classList.add("nav-hide");
  if (o.again || (!o.first && o.mode !== "add")) {
    rpc({ op: "p.wzState" }, function(r){
      if (r.ok && r.s) { var s = r.s; WZ.d = { platform: s.platform === "none" ? "" : s.platform, host: s.host || "", scheme: s.scheme || "", port: s.port || "", name: s.name || "", failoverHost: s.failoverHost || "" }; WZ.state = s; }
      wzDraw(0);
    });
  } else wzDraw(0);
}
function wzClose(){
  var w = document.getElementById("wz");
  if (w) w.className = "";
  document.body.classList.remove("nav-hide");
  if (WZ && WZ.saved) rpc({ op: "refresh" }, function(){});
  WZ = null;
}
function wzOrder(){
  var P = WZ.d.platform;
  var a = WZ.o.mode === "add" ? ["type", "addr"] : ["hello", "type", "addr"];
  if (P && P !== "linux" && st.platforms && st.platforms[P] && st.platforms[P].login) a.push("login");
  if (P === "linux") a.push("helper");
  a.push("mon");
  if (P) a.push("apps");
  if (WZ.o.mode !== "add") a.push("look");
  a.push("widgets", "done");
  return a;
}
function wzGo(step, dir){
  WZ.back.push(WZ.step);
  WZ.step = step;
  wzDraw(dir || 1);
}
function wzNext(){
  var a = wzOrder(), i = a.indexOf(WZ.step);
  wzGo(a[Math.min(a.length - 1, i + 1)], 1);
}
function wzBack(){
  if (!WZ.back.length) return;
  WZ.step = WZ.back.pop();
  wzDraw(-1);
}
// the frame of a step: title, lead, body, footer buttons
function wzFrame(title, lead, foot){
  var a = wzOrder(), i = a.indexOf(WZ.step);
  var steps = document.querySelector("#wz .steps");
  steps.innerHTML = "";
  for (var k = 0; k < a.length; k++) { var s = el("i"); if (k <= i) s.className = "on"; steps.appendChild(s); }
  steps.setAttribute("aria-label", tr("Step {n} of {m}", { n: i + 1, m: a.length }));
  var b = document.getElementById("wzb");
  b.innerHTML = "";
  b.scrollTop = 0;
  b.appendChild(txt("h2", "", title));
  if (lead) b.appendChild(txt("p", "lead", lead));
  var f = document.getElementById("wzf");
  f.innerHTML = "";
  (foot || []).forEach(function(x){ if (!x) return; var bt = btn4(x[0], x[1], x[2]); if (x[3]) bt.id = x[3]; f.appendChild(bt); });
  f.style.display = foot && foot.length ? "" : "none";
  return b;
}
function wzDraw(dir){
  var b = document.getElementById("wzb");
  if (b && !RM) { b.classList.remove("wzin", "wzback"); void b.offsetWidth; b.classList.add(dir < 0 ? "wzback" : "wzin"); }
  var f = window["wz_" + WZ.step];
  if (f) f();
}
var backBtn = function(){ return WZ.back.length ? ["Back", "ghost", wzBack] : null; };

// ---- 1. hello + language ----
function wz_hello(){
  var b = wzFrame(WZ.o.first ? "Hello. Let's set up your server." : "Set up this server", "-board shows whether your home server is up, how busy it is, and lets you control its apps, containers and system from here. It takes about two minutes.",
    [["Start", "pri", function(){ wzNext(); }]]);
  var g = el("div", "grp4");
  g.appendChild(txt("h3", "", "Language"));
  var l = el("div", "langs");
  var names = (L10N && L10N.names) || { en: "English" };
  var cur = (WZ.state && WZ.state.language) || "auto";
  [["auto", "Automatic"]].concat(Object.keys(names).map(function(k){ return [k, names[k]]; })).forEach(function(x){
    var bt = txt("button", "", x[1]);
    bt.type = "button";
    if (x[0] !== "auto") bt.setAttribute("translate", "no");
    bt.setAttribute("aria-pressed", x[0] === cur ? "true" : "false");
    bt.onclick = function(){
      cur = x[0];
      var all = l.querySelectorAll("button");
      for (var i = 0; i < all.length; i++) all[i].setAttribute("aria-pressed", all[i] === bt ? "true" : "false");
      rpc({ op: "p.lang", lang: x[0] }, function(r){ if (r.ok && r.l10n) { l10nSet(r.l10n); if (WZ) WZ.state = Object.assign(WZ.state || {}, { language: x[0] }); } });
    };
    l.appendChild(bt);
  });
  g.appendChild(l);
  b.appendChild(g);
}
// ---- 2. server type (and Find my server) ----
function wzLogo(k){
  var u = (st.cdn || "https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/png/") + WZ_LOGO[k] + ".png";
  var m = st.platforms && st.platforms[k] ? (st.platforms[k].short || st.platforms[k].name).slice(0, 2) : "?";
  return '<img alt="" data-m="' + esc(m) + '" src="' + u + '" onerror="imgMono(this)">';
}
// a logo that didn't load: its first letters instead
function imgMono(img){
  var b = document.createElement("b");
  b.textContent = img.getAttribute("data-m") || "";
  b.style.cssText = "font:700 15px/1 var(--disp);letter-spacing:.02em";
  if (img.parentNode) img.parentNode.replaceChild(b, img);
}
function wz_type(){
  var b = wzFrame("What does your server run?", "This decides how -board reaches it for Reboot, Shut down, apps and containers. Monitoring works the same on all of them.", [backBtn()]);
  var g = group(null);
  WZ_TYPES.forEach(function(k){
    var P = st.platforms && st.platforms[k];
    if (!P) return;
    var r0 = row({ icon: wzLogo(k), title: P.name, sub: WZ_SUB[k], chevron: true, fn: function(){ WZ.d.platform = k; wzNext(); } });
    if (WZ.d.platform === k) r0.appendChild(tag("Picked", "blue"));
    g.list.appendChild(r0);
  });
  b.appendChild(g);
  var fg = group(null, "Looks for servers on your home network by the names they usually have (e.g. zimaos.local).");
  var fr = row({ icon: "search", iconCls: "blue", title: "Find my server", fn: function(){
    fr.classList.add("dis");
    fr.querySelector("b").textContent = tr("Looking on your network...");
    rpc({ op: "p.wzFind" }, function(r){
      if (!WZ || WZ.step !== "type") return;
      fr.classList.remove("dis");
      fr.querySelector("b").textContent = tr("Find my server");
      var list = r.ok ? r.list || [] : [];
      var box = document.getElementById("wzfound");
      if (!box) { box = el("div", "found"); box.id = "wzfound"; fg.appendChild(box); }
      box.innerHTML = "";
      if (!list.length) { box.appendChild(txt("p", "note", "Nothing found by name. Type its address on the next step (it's in your router's list of devices).")); return; }
      var fl = el("div", "lst");
      list.forEach(function(x){
        fl.appendChild(row({ icon: x.type ? wzLogo(x.type) : "rack", title: x.host, user: true, sub: x.type && st.platforms[x.type] ? st.platforms[x.type].name : x.glances ? tr("Glances answers") : tr("Answers"), chevron: true,
          fn: function(){ WZ.d.host = x.host; WZ.d.scheme = ""; WZ.d.port = ""; if (x.type) { WZ.d.platform = x.type; wzGo("addr"); } else toast("Now pick what it runs", 2500); } }));
      });
      box.appendChild(fl);
    });
  } });
  fg.list.appendChild(fr);
  b.appendChild(fg);
}
// ---- 3. name and address (checked, then saved) ----
function wz_addr(){
  var P = st.platforms[WZ.d.platform] || {};
  var nm = field("Name", WZ.d.name || (WZ.o.mode === "add" ? "" : document.getElementById("title").textContent || ""), "e.g. HOME SERVER", { max: 20, cap: true });
  var ad = field("Address", WZ.d.host, "192.168.1.10", { mode: "url", hint: tr("Its IP address or name, with :port only if it isn't the usual one{p}.", { p: P.ports && P.ports.http ? " (" + P.ports.http + ")" : "" }) });
  var sc = el("div", "segc");
  sc.style.cssText = "flex:none;margin-right:8px";
  var scheme = WZ.d.scheme || P.scheme || "http";
  ["http", "https"].forEach(function(x){ var bt = txt("button", "", x); bt.type = "button"; bt.setAttribute("aria-selected", x === scheme ? "true" : "false"); bt.onclick = function(){ scheme = x; var all = sc.querySelectorAll("button"); for (var i = 0; i < all.length; i++) all[i].setAttribute("aria-selected", all[i] === bt ? "true" : "false"); }; sc.appendChild(bt); });
  ad.wrap.insertBefore(sc, ad.input);
  if (WZ.d.port) ad.input.value = WZ.d.host + ":" + WZ.d.port;
  var b = wzFrame(tr("Where is your {name} server?", { name: P.short || P.name || "" }), null, [backBtn(), ["Check and continue", "pri", function(){ go2(false); }, "wzgo"]]);
  b.appendChild(nm.box);
  b.appendChild(ad.box);
  var fo = field("Failover address (optional)", WZ.d.failoverHost, "e.g. 100.64.0.5", { mode: "url", hint: "A second address of the same server, used when the first doesn't answer (e.g. home network IP + VPN address)." });
  b.appendChild(fo.box);
  var msg = txt("div", "edmsg", "");
  msg.hidden = true;
  b.appendChild(msg);
  var parse = function(){
    var v = ad.input.value.trim().replace(/^https?:\/\//i, function(m){ scheme = m.toLowerCase().indexOf("https") === 0 ? "https" : "http"; return ""; }).replace(/\/.*$/, "");
    var m = /^([^:\[\]]+)(?::(\d{1,5}))?$/.exec(v);
    return m ? { host: m[1], port: m[2] || "" } : null;
  };
  var go2 = function(anyway){
    var a = parse();
    if (!a || !a.host) { msg.hidden = false; msg.className = "edmsg bad"; msg.textContent = tr("Type your server's IP address or name."); return; }
    WZ.d.host = a.host; WZ.d.port = a.port; WZ.d.scheme = scheme === (P.scheme || "http") ? "" : scheme; WZ.d.name = nm.input.value.trim(); WZ.d.failoverHost = fo.input.value.trim().replace(/^https?:\/\//i, "").replace(/[\/:].*$/, "");
    var bt = document.getElementById("wzgo");
    var save = function(){
      rpc({ op: "p.wzSave", mode: WZ.o.mode === "add" && !WZ.added ? "add" : "edit", name: WZ.d.name, host: WZ.d.host, scheme: WZ.d.scheme, port: WZ.d.port, platform: WZ.d.platform, failoverHost: WZ.d.failoverHost }, function(r){
        bt.classList.remove("busy");
        if (!r.ok) { msg.hidden = false; msg.className = "edmsg bad"; msg.textContent = r.msg; return; }
        WZ.saved = true;
        if (r.server) WZ.added = true;
        if (r.title) document.getElementById("title").textContent = r.title;
        wzNext();
      });
    };
    if (anyway) { bt.classList.add("busy"); save(); return; }
    bt.classList.add("busy");
    msg.hidden = false;
    msg.className = "edmsg";
    msg.textContent = tr("Checking {host}...", { host: a.host });
    rpc({ op: "p.wzProbe", host: WZ.d.host, scheme: WZ.d.scheme, port: WZ.d.port, platform: WZ.d.platform }, function(r){
      if (!WZ || WZ.step !== "addr") return;
      WZ.probe = r;
      WZ.glances = r.glances || 0;
      if (!r.ok || !r.answered) {
        bt.classList.remove("busy");
        msg.className = "edmsg bad";
        msg.textContent = r.msg || tr("Nothing answers at {host}. Check the address, and that your iPhone is on the same network (or on your VPN).", { host: a.host });
        var any = btn4("Use it anyway", "", function(){ any.remove(); go2(true); });
        msg.appendChild(document.createElement("br"));
        msg.appendChild(any);
        any.style.marginTop = "10px";
        return;
      }
      if (r.type && r.type !== WZ.d.platform && st.platforms[r.type]) {
        bt.classList.remove("busy");
        msg.className = "edmsg";
        msg.textContent = tr("This looks like {found}, not {picked}.", { found: st.platforms[r.type].name, picked: P.name });
        var sw = btn4(tr("Use {found}", { found: st.platforms[r.type].short || st.platforms[r.type].name }), "pri", function(){ WZ.d.platform = r.type; bt.classList.add("busy"); save(); });
        var keep = btn4(tr("Keep {picked}", { picked: P.short || P.name }), "", function(){ bt.classList.add("busy"); save(); });
        var row2 = el("div", "brow");
        row2.style.marginTop = "10px";
        row2.appendChild(sw);
        row2.appendChild(keep);
        msg.appendChild(row2);
        return;
      }
      msg.className = "edmsg ok";
      msg.textContent = tr("{host} answers.", { host: a.host });
      save();
    });
  };
  setTimeout(function(){ if (!ad.input.value) ad.input.focus(); }, 380);
}
// ---- 4. login (types with a login) ----
function wz_login(){
  var P = st.platforms[WZ.d.platform] || {};
  var b = wzFrame(tr("Your {name} login", { name: P.login || P.name }), tr("Used for Reboot / Shut down and to control apps and containers. It's checked with the server, then kept in the iOS Keychain."), [backBtn(), ["Skip for now", "", function(){ wzNext(); }], ["Check login", "pri", function(){ chk(); }, "wzgo"]]);
  var u = field("User name", "", P.userPh || "admin", {});
  var p = field("Password", "", "", { type: "password" });
  b.appendChild(u.box);
  b.appendChild(p.box);
  var note = { proxmox: "e.g. root@pam. Accounts with two-factor login can't be used.", truenas: "truenas_admin (root on older versions).", synology: "An administrator account without two-factor login.", unraid: "root and its password.", omv: "admin by default.", zimaos: "The account you log in to ZimaOS with." }[WZ.d.platform];
  if (note) b.appendChild(txt("p", "lead", note)).style.fontSize = "14px";
  var msg = txt("div", "edmsg", "");
  msg.hidden = true;
  b.appendChild(msg);
  var chk = function(){
    var bt = document.getElementById("wzgo");
    bt.classList.add("busy");
    msg.hidden = false;
    msg.className = "edmsg";
    msg.textContent = tr("Checking...");
    rpc({ op: "p.wzLogin", user: u.input.value, pass: p.input.value }, function(r){
      bt.classList.remove("busy");
      if (!WZ || WZ.step !== "login") return;
      msg.className = "edmsg " + (r.ok ? "ok" : "bad");
      msg.textContent = r.ok ? tr("Login checked and saved.") : r.msg;
      if (r.ok) { st.hasLogin = true; setTimeout(function(){ if (WZ && WZ.step === "login") wzNext(); }, 700); }
    });
  };
  setTimeout(function(){ u.input.focus(); }, 380);
}
// ---- 4b. Linux: the helper ----
function wz_helper(){
  var b = wzFrame("Set up the -board helper", "Linux has no web API for Reboot and containers, so a tiny helper runs on the server (one Python file, protected by a secret key).", [backBtn(), ["Skip for now", "", function(){ wzNext(); }], ["Check helper", "pri", function(){ chk(); }, "wzgo"]]);
  var g = el("div", "chk lst");
  ["Tap Copy setup command.", "Open an SSH session to the server (e.g. ssh you@" + (WZ.d.host || "server") + ").", "Paste, press Enter, and type your password if sudo asks.", "Come back and tap Check helper."].forEach(function(t, i){
    var r = el("div");
    r.appendChild(txt("b", "", String(i + 1)));
    r.appendChild(txt("span", "", t));
    g.appendChild(r);
  });
  b.appendChild(g);
  var pre = el("pre", "cmd");
  pre.hidden = true;
  pre.setAttribute("translate", "no");
  b.appendChild(btn4("Copy setup command", "wide", function(){
    var a = new Uint8Array(24);
    crypto.getRandomValues(a);
    var k = Array.prototype.map.call(a, function(x){ return ("0" + x.toString(16)).slice(-2); }).join("");
    rpc({ op: "p.wzHelper", key: k }, function(r){ if (!r.ok) { toast(r.msg, 3000); return; } pre.hidden = false; pre.textContent = r.head; toast("Setup command copied", 2500); });
  }));
  b.appendChild(pre);
  var msg = txt("div", "edmsg", "");
  msg.hidden = true;
  b.appendChild(msg);
  var chk = function(){
    var bt = document.getElementById("wzgo");
    bt.classList.add("busy");
    rpc({ op: "p.wzHelperCheck" }, function(r){
      bt.classList.remove("busy");
      msg.hidden = false;
      msg.className = "edmsg " + (r.ok ? "ok" : "bad");
      msg.textContent = r.msg;
      if (r.ok) setTimeout(function(){ if (WZ && WZ.step === "helper") wzNext(); }, 700);
    });
  };
}
// ---- 5. Monitoring (Glances) ----
function wz_mon(){
  var gl = WZ.glances;
  var b = wzFrame("Monitoring", gl ? tr("Glances answers on this server (API {n}). CPU, memory, storage, network and temperatures will show on the plate and the widget.", { n: gl }) : "CPU, memory, storage and network come from Glances, a small monitoring app on the server. It isn't answering yet.",
    [backBtn(), ["Continue", "pri", function(){ rpc({ op: "p.wzMon", on: on, api: gl || 4 }, function(){ wzNext(); }); }]]);
  var on = !!gl || !WZ.probe;
  var g = group(null, gl ? null : "Turn it off if you don't want to run Glances: the plate then shows the server's facts and status only.");
  var sw = el("div", on ? "sw on" : "sw", "<i></i>");
  var r0 = row({ icon: "gauge", iconCls: gl ? "ok" : "", title: "Monitoring", sub: gl ? tr("Glances API {n}", { n: gl }) : "Glances on port 61208" });
  r0.classList.add("tap");
  r0.appendChild(sw);
  r0.onclick = function(){ on = !on; sw.className = on ? "sw on" : "sw"; };
  g.list.appendChild(r0);
  b.appendChild(g);
  if (!gl) {
    var h = el("div", "grp4");
    h.appendChild(txt("h3", "", "Run Glances with Docker"));
    var cmd = 'docker run -d --name glances --restart unless-stopped -p 61208:61208 --pid host -e GLANCES_OPT="-w" -v /var/run/docker.sock:/var/run/docker.sock:ro nicolargo/glances';
    var pre = el("pre", "cmd");
    pre.textContent = cmd;
    pre.setAttribute("translate", "no");
    h.appendChild(pre);
    var br = el("div", "brow");
    br.appendChild(btn4("Copy command", "", function(){ rpc({ op: "p.copy", text: cmd }, function(){ toast("Command copied", 1800); }); }));
    br.appendChild(btn4("Check again", "", function(){
      rpc({ op: "p.wzProbe", host: WZ.d.host, scheme: WZ.d.scheme, port: WZ.d.port, platform: WZ.d.platform }, function(r){ WZ.glances = r.glances || 0; if (WZ.glances) { toast("Glances answers", 2000); wz_mon(); } else toast("Glances isn't answering yet", 2500); });
    }));
    h.appendChild(br);
    h.appendChild(txt("p", "note", WZ.d.platform === "zimaos" ? "On ZimaOS you can also install Glances from the App Store." : WZ.d.platform === "unraid" ? "On Unraid: Community Apps > Glances." : WZ.d.platform === "truenas" ? "On TrueNAS: Apps > Discover > Glances, or a custom app with the image above." : "Without Docker: sudo apt install glances, then run glances -w."));
    b.appendChild(h);
  }
}
// ---- 6. pick apps / containers as buttons ----
function wz_apps(){
  var b = wzFrame("Add your apps", "Pick what should get a button on the dashboard and the widget. You can add more later with +.", [backBtn(), ["Skip", "", function(){ wzNext(); }], ["Add", "pri", function(){ add(); }, "wzgo"]]);
  var box = el("div", "lst");
  box.appendChild(skelRows(4));
  b.appendChild(box);
  var picked = {}, list = [];
  var addB = document.getElementById("wzgo");
  addB.disabled = true;
  var upd = function(){ var n = Object.keys(picked).length; addB.disabled = !n; addB.textContent = n ? tr(n === 1 ? "Add {n} button" : "Add {n} buttons", { n: n }) : tr("Add"); };
  rpc({ op: "ctrList" }, function(r){
    if (!WZ || WZ.step !== "apps") return;
    box.innerHTML = "";
    if (!r.ok) { var e = el("div", "empty4", ic("info") + "<div></div>"); e.querySelector("div").textContent = r.err && r.err.msg ? r.err.msg : tr("Couldn't list the apps. Add them later with + > Pick from."); box.appendChild(e); return; }
    list = (r.list || []).filter(function(x){ return !x.has; });
    if (!list.length) { box.appendChild(el("div", "empty4", ic("cube") + "<div>Nothing new to add.</div>")); return; }
    var all = row({ icon: "check", title: "Select all", fn: function(){ var on = Object.keys(picked).length < list.length; picked = {}; if (on) list.forEach(function(x){ picked[x.id] = true; }); draw(); upd(); } });
    box.appendChild(all);
    var rows = el("div");
    box.appendChild(rows);
    var draw = function(){
      rows.innerHTML = "";
      list.forEach(function(x){
        var rr = row({ icon: x.icon ? '<img alt="" src="' + esc(x.icon) + '" onerror="this.parentNode.innerHTML=ICON_CUBE">' : "cube", title: x.title || x.name, user: true, sub: x.running ? tr("Running") + (x.where ? " \u00B7 " + x.where : "") : tr("Stopped"), subNo: false,
          fn: function(){ if (picked[x.id]) delete picked[x.id]; else picked[x.id] = true; draw(); upd(); } });
        rr.appendChild(el("span", "chev", picked[x.id] ? '<span style="color:var(--acc)">' + ic("check") + "</span>" : ""));
        rows.appendChild(rr);
      });
    };
    list.filter(function(x){ return x.running; }).forEach(function(x){ picked[x.id] = true; });
    draw();
    upd();
  });
  var add = function(){
    var ids = Object.keys(picked);
    if (!ids.length) { wzNext(); return; }
    addB.classList.add("busy");
    rpc({ op: "ctrAdd", ids: ids }, function(r){ addB.classList.remove("busy"); toast(r.ok ? tr(r.n === 1 ? "{n} button added" : "{n} buttons added", { n: r.n }) : r.msg || "Couldn't add them", 2500); wzNext(); });
  };
}
// ---- 7. the look ----
function wz_look(){
  var b = wzFrame("Pick a look", "You can change it any time in Settings > Appearance.", [backBtn(), ["Continue", "pri", function(){ wzNext(); }]]);
  var cur = (WZ.state && WZ.state.style) || (UI.look && UI.look.style) || "plate";
  var g = group(null);
  [["plate", "Graphite", "Machined metal with the server's rating plate. New in 4.0."], ["classic", "Classic", "The plain -board look with colour glows."], ["glass", "Liquid Glass", "iOS 26 style glass and springy motion."]].forEach(function(x){
    var r0 = row({ icon: x[0] === "plate" ? "gauge" : x[0] === "glass" ? "layers" : "stack", title: x[1], sub: x[2], fn: function(){
      cur = x[0];
      rpc({ op: "p.wzLook", style: x[0] }, function(){});
      if (UI.look) { UI.look.style = x[0]; applyLook(UI.look, UI); }
      var rs = g.list.querySelectorAll(".row");
      for (var i = 0; i < rs.length; i++) { var c = rs[i].querySelector(".chev"); if (c) c.innerHTML = rs[i] === r0 ? '<span style="color:var(--acc)">' + ic("check") + "</span>" : ""; }
    } });
    r0.appendChild(el("span", "chev", x[0] === cur ? '<span style="color:var(--acc)">' + ic("check") + "</span>" : ""));
    g.list.appendChild(r0);
  });
  b.appendChild(g);
}
// ---- 8. widgets and alerts ----
function wz_widgets(){
  var b = wzFrame("Widgets and alerts", null, [backBtn(), ["Continue", "pri", function(){ rpc({ op: "p.wzAlerts", on: on }, function(){ wzNext(); }); }]]);
  var on = !!(WZ.state && WZ.state.alerts);
  var g = group(null, "A notification when this server goes offline or comes back, or its storage fills up. Checked when the widget refreshes.");
  var sw = el("div", on ? "sw on" : "sw", "<i></i>");
  var r0 = row({ icon: "bell", title: "Alerts for this server" });
  r0.classList.add("tap");
  r0.appendChild(sw);
  r0.onclick = function(){ on = !on; sw.className = on ? "sw on" : "sw"; };
  g.list.appendChild(r0);
  b.appendChild(g);
  var steps = [["Home Screen", "Touch and hold the Home Screen, tap Edit, Add Widget, pick Scriptable, then the large size. Touch and hold the new widget, Edit Widget, and choose this script."],
    ["Lock Screen", "Touch and hold the Lock Screen, Customize, Lock Screen, tap the widget area and add Scriptable. Tap it, choose this script, and type cpu, ram, disk or up under Parameter."],
    ["Several servers", "Type a server's name or number (1, 2 ...) under Parameter, or all for every server."]];
  steps.forEach(function(x){ var w = group(x[0], x[1]); w.querySelector(".lst").remove(); b.appendChild(w); });
}
// ---- 9. done: the plate stamps in ----
function wz_done(){
  var b = wzFrame("All set", null, [["Open the dashboard", "pri", function(){ rpc({ op: "p.wzDone" }, function(){}); wzClose(); }]]);
  var p = el("section", "plate");
  p.style.display = "block";
  p.innerHTML = '<i class="scr a"></i><i class="scr b"></i><i class="scr c"></i><i class="scr d"></i><div class="pl-top"><b class="pl-model"></b><span class="pl-os"></span></div><dl class="pl-facts"></dl>';
  var P = st.platforms[WZ.d.platform] || {};
  p.querySelector(".pl-model").textContent = WZ.d.name || document.getElementById("title").textContent || "";
  p.querySelector(".pl-os").textContent = P.name || "";
  var dl = p.querySelector(".pl-facts");
  var facts = [["Address", WZ.d.host + (WZ.d.port ? ":" + WZ.d.port : "")], ["Monitoring", WZ.glances ? tr("Glances API {n}", { n: WZ.glances }) : tr("Off")], ["Login", st.hasLogin ? tr("Saved") : tr("Not saved")], ["Status", WZ.probe && WZ.probe.answered ? tr("Answers") : tr("Not checked")]];
  b.appendChild(p);
  facts.forEach(function(f, i){
    setTimeout(function(){
      var d = el("div");
      d.appendChild(txt("dt", "", f[0]));
      var dd = txt("dd", i === 0 ? "mono" : "", f[1]);
      dd.setAttribute("translate", "no");
      d.appendChild(dd);
      dl.appendChild(d);
      stampIn(dd);
    }, RM ? 0 : 260 + i * 230);
  });
  b.appendChild(txt("p", "lead", "Tap a service to open it. Hold it for Start, Stop, Logs and more. Control has every app, container and stack."));
}


// ==================== search: buttons, apps, servers, settings and actions in one place ====================
var PAL = { sel: 0, items: [] };
var pageNext = null;
function openSettingsAt(page){ pageNext = page; openSettings(); }
function palFold(t){ try { return String(t || "").normalize("NFD").replace(/[\u0300-\u036F]/g, "").toLowerCase(); } catch (e) { return String(t || "").toLowerCase(); } }
function palItems(){
  var out = [];
  var add = function(sec, icon, title, sub, fn, user, extra){ out.push({ sec: sec, icon: icon, title: title, sub: sub || "", fn: fn, user: !!user, hay: palFold(title + " " + tr(title) + " " + (sub || "") + " " + (extra || "")) }); };
  // buttons (and the ones in stacks)
  (st.dash || []).forEach(function(x){
    var one = function(sv){ add("Services", st.logos && st.logos[sv.id] ? '<img alt="" src="data:image/png;base64,' + st.logos[sv.id] + '">' : "link", sv.name, hostLine(sv), function(){ palClose(); go("open://go?u=" + encodeURIComponent(sv.url)); }, true); };
    if (x.kind === "group") (x.members || []).forEach(one); else one(x);
  });
  // apps and containers the Control tab has loaded
  ["apps", "ctrs", "guests"].forEach(function(k){
    var r = CTL.data && CTL.data[k];
    var sec = (CTL.caps && CTL.caps.sections || []).filter(function(x){ return x.id === k; })[0];
    if (!r || !r.ok || !sec) return;
    (r.list || []).forEach(function(x){ add(k === "guests" ? "Guests" : k === "apps" ? "Apps" : "Containers", x.icon || x.logo ? '<img alt="" src="' + esc(x.icon || x.logo) + '" onerror="this.parentNode.innerHTML=ICON_CUBE">' : (k === "guests" ? "vm" : "cube"), x.name, x.running ? tr("Running") : tr("Stopped"), function(){ palClose(); showTab("ctl"); CTL.sec = k; ctlRender(); if (k === "guests") guestSheet(x); else ctlDetail(x, sec.src); }, true, x.image || ""); });
  });
  (CTL.data && CTL.data.stacks && CTL.data.stacks.ok ? CTL.data.stacks.list || [] : []).forEach(function(k){
    var sec = (CTL.caps && CTL.caps.sections || []).filter(function(x){ return x.id === "stacks"; })[0];
    if (sec) add("Stacks", "layers", k.name, k.running ? tr("Running") : tr("Stopped"), function(){ palClose(); showTab("ctl"); stackSheet(k, sec.src); }, true);
  });
  // servers
  (st.servers || []).forEach(function(s){ add("Servers", "rack", s.title, s.id === st.cur ? tr("On screen") : "", function(){ palClose(); showTab("home"); if (s.id !== st.cur) goServer(s.id, 0); }, true); });
  // actions
  add("Actions", "restart", "Refresh now", "", function(){ palClose(); checkNow(); });
  add("Actions", "plus", "Add a service", "button", function(){ palClose(); showTab("home"); openAdd(); });
  add("Actions", "rack", "Add a server", "", function(){ palClose(); wzOpen({ mode: "add" }); });
  add("Actions", "wand", "Setup guide", "set up again", function(){ palClose(); wzOpen({ again: true }); });
  add("Actions", "sliders", "Control", "apps containers stacks", function(){ palClose(); showTab("ctl"); });
  add("Actions", "stack", "Widget layout", "", function(){ palClose(); showTab("home"); if (mode !== "widget") toggleMode(); });
  if (UI.platform === "zimaos") add("Actions", "bag", "App Store", "ZimaOS install apps", function(){ palClose(); openStore(); });
  if (UI.power) {
    add("Actions", "restart", "Reboot", "restart server", function(){ palClose(); openPower("restart"); });
    add("Actions", "power", "Shut down", "power off", function(){ palClose(); openPower("off"); });
  }
  // Settings pages
  [["server", "This server", "address type login monitoring portainer"], ["widget", "Widget", "lock screen rows refresh"], ["alerts", "Alerts", "notifications offline"], ["buttons", "Buttons", "logos columns checks"], ["look", "Appearance", "style theme accent language font graphite"], ["backup", "Backup", "export import"], ["about", "About", "version diagnostics"]].forEach(function(p){
    add("Settings", "sliders", p[1], "Settings", function(){ palClose(); openSettingsAt(p[0]); }, false, p[2]);
  });
  return out;
}
function palOpen(){
  var v = document.getElementById("pal");
  if (!v) {
    v = el("div");
    v.id = "pal";
    v.setAttribute("role", "dialog");
    v.setAttribute("aria-modal", "true");
    v.innerHTML = '<div class="pbox"><div class="pin">' + ic("search", "s") + '<input type="search" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Search services, apps, settings"><button class="ibtn" type="button" aria-label="Close" style="width:36px;height:36px">' + ic("x", "s") + '</button></div><div class="pres"></div></div>';
    document.body.appendChild(v);
    v.addEventListener("click", function(e){ if (e.target === v) palClose(); });
    v.querySelector(".pin button").onclick = palClose;
    var inp = v.querySelector("input");
    inp.oninput = palDraw;
    inp.addEventListener("keydown", function(e){
      if (e.key === "Enter") { e.preventDefault(); var it = PAL.shown && PAL.shown[PAL.sel]; if (it) it.fn(); }
      else if (e.key === "ArrowDown") { PAL.sel = Math.min((PAL.shown || []).length - 1, PAL.sel + 1); palMark(); }
      else if (e.key === "ArrowUp") { PAL.sel = Math.max(0, PAL.sel - 1); palMark(); }
      else if (e.key === "Escape") palClose();
    });
  }
  PAL.items = palItems();
  v.className = "show";
  var i = v.querySelector("input");
  i.value = "";
  palDraw();
  setTimeout(function(){ i.focus(); }, 60);
  // the Control tab's list, so apps and containers can be found too
  if (!CTL.caps) rpc({ op: "p.caps" }, function(r){ if (r.ok) { CTL.caps = r.caps; var s = r.caps.sections && r.caps.sections[0]; if (s && (s.id === "apps" || s.id === "ctrs" || s.id === "guests")) rpc({ op: "p.list", src: s.src }, function(x){ CTL.data[s.id] = x; if (document.getElementById("pal").className === "show") { PAL.items = palItems(); palDraw(); } }); } });
}
function palClose(){ var v = document.getElementById("pal"); if (v) v.className = ""; }
function palDraw(){
  var v = document.getElementById("pal"), q = palFold(v.querySelector("input").value.trim()), box = v.querySelector(".pres");
  var words = q.split(/\s+/).filter(Boolean);
  var hits = PAL.items.filter(function(x){ return words.every(function(w){ return x.hay.indexOf(w) >= 0; }); });
  if (!words.length) hits = hits.filter(function(x){ return x.sec === "Services" || x.sec === "Actions"; }).slice(0, 14);
  hits = hits.slice(0, 40);
  PAL.shown = hits;
  PAL.sel = 0;
  box.innerHTML = "";
  var sec = "";
  hits.forEach(function(x, i){
    if (x.sec !== sec) { sec = x.sec; box.appendChild(txt("h4", "", sec)); }
    var r = row({ icon: x.icon, title: x.title, user: x.user, sub: x.sub, subNo: x.user, fn: x.fn });
    r.dataset.i = i;
    box.appendChild(r);
  });
  if (!hits.length) { var e = el("div", "empty4", ic("search") + "<div></div>"); e.querySelector("div").textContent = tr("Nothing matches \u201C{q}\u201D", { q: v.querySelector("input").value.trim() }); box.appendChild(e); }
  palMark();
}
function palMark(){ var rs = document.querySelectorAll("#pal .pres .row"); for (var i = 0; i < rs.length; i++) rs[i].classList.toggle("sel", Number(rs[i].dataset.i) === PAL.sel); }


// ==================== Servers tab: every server at a glance ====================
var SRV = { list: null, at: 0, busy: false };
function srvShow(){
  srvFrame();
  if (!SRV.list) rpc({ op: "overview" }, function(r){ if (r.ok) { SRV.list = r.list; srvDraw(); } srvLive(); });
  else { srvDraw(); if (Date.now() - SRV.at > 30000) srvLive(); }
}
function srvLive(){
  if (SRV.busy) return;
  SRV.busy = true;
  var b = document.getElementById("srvRefresh");
  if (b) b.disabled = true;
  rpc({ op: "overview", live: true }, function(r){
    SRV.busy = false;
    var bb = document.getElementById("srvRefresh");
    if (bb) bb.disabled = false;
    if (r.ok) { SRV.list = r.list; SRV.at = Date.now(); if (TAB === "srv") srvDraw(); }
  });
}
function srvPayload(p){ if (SRV.list && p && p.servers && p.servers.length !== SRV.list.length) { SRV.list = null; if (TAB === "srv") srvShow(); } }
function srvFrame(){
  var v = document.getElementById("vsrv");
  if (v.querySelector(".vhd")) return;
  v.innerHTML = "";
  var hd = el("div", "vhd");
  var t = el("div");
  t.appendChild(txt("h2", "", "Servers"));
  t.appendChild(el("span", "sub"));
  hd.appendChild(t);
  var acts = el("div", "acts");
  var rf = el("button", "ibtn", ic("restart"));
  rf.type = "button";
  rf.id = "srvRefresh";
  rf.setAttribute("aria-label", "Check all now");
  rf.onclick = srvLive;
  acts.appendChild(rf);
  var ad = el("button", "ibtn", ic("plus"));
  ad.type = "button";
  ad.setAttribute("aria-label", "Add a server");
  ad.onclick = function(){ wzOpen({ mode: "add" }); };
  acts.appendChild(ad);
  hd.appendChild(acts);
  v.appendChild(hd);
  var body = el("div");
  body.id = "srvBody";
  body.style.cssText = "display:flex;flex-direction:column;gap:18px";
  v.appendChild(body);
}
function srvDraw(){
  srvFrame();
  var v = document.getElementById("vsrv"), b = document.getElementById("srvBody");
  var list = SRV.list || [];
  v.querySelector(".vhd .sub").textContent = tr(list.length === 1 ? "{n} server" : "{n} servers", { n: list.length });
  b.innerHTML = "";
  var g = group(null);
  list.forEach(function(x){
    var r = el("button", "row ico");
    r.type = "button";
    r.style.cssText = "align-items:flex-start;padding:14px 16px;gap:12px";
    var lamp = el("span", "lamp " + (x.reach === true ? "ok" : x.reach === false ? "stop" : ""));
    lamp.style.marginTop = "6px";
    r.appendChild(lamp);
    var t = el("span", "rt");
    var nm = txt("b", "u", x.title);
    nm.setAttribute("translate", "no");
    nm.style.fontFamily = "var(--disp)";
    nm.style.fontSize = "18px";
    t.appendChild(nm);
    var sub = txt("span", "mono", (x.host || tr("Not set up")) + (x.failover ? " \u00B7 " + tr("failover") : ""));
    sub.setAttribute("translate", "no");
    t.appendChild(sub);
    if (x.stats) {
      var bars = el("span");
      bars.style.cssText = "display:flex;gap:12px;margin-top:6px;font:600 12px/1 var(--disp);letter-spacing:.06em;color:var(--ink2);white-space:nowrap";
      [["CPU", x.stats.cpu], ["RAM", x.stats.ram], ["DISK", x.stats.disk]].forEach(function(k){
        if (k[1] == null) return;
        var s = el("span");
        s.textContent = tr(k[0]) + " " + Math.round(k[1]) + "%";
        if (k[1] >= 92) s.style.color = "var(--stop)"; else if (k[1] >= 80) s.style.color = "var(--warn)";
        bars.appendChild(s);
      });
      t.appendChild(bars);
    } else if (x.reach === false && x.seen) t.appendChild(txt("span", "", x.seen));
    if (x.hist && x.hist.day != null) { var hs = txt("span", "", tr("{n}% up in the last 24 h", { n: x.hist.day })); hs.style.color = "var(--ink3)"; t.appendChild(hs); }
    r.appendChild(t);
    if (x.id === st.cur) r.appendChild(tag("On screen", "blue"));
    r.appendChild(el("span", "chev", ic("chevr", "s")));
    r.onclick = function(){ showTab("home"); if (x.id !== st.cur) goServer(x.id, 0); };
    g.list.appendChild(r);
  });
  b.appendChild(g);
  var a = group(null, "Each server keeps its own address, login, Monitoring and buttons. Swipe the server name on Overview to switch too.");
  a.list.appendChild(row({ icon: "plus", iconCls: "blue", title: "Add a server", chevron: true, fn: function(){ wzOpen({ mode: "add" }); } }));
  b.appendChild(a);
}
// the old Add server popup becomes the setup guide
function openAddServer(){ wzOpen({ mode: "add" }); }

// build the 4.0 parts of the page (the tab bar, the plate, the search button) and start translating
proBuild();
`;
// ==================== end of 4.0 additions ====================

// ---------- Run ----------
if (config.runsInWidget) {
  Script.setWidget(await buildWidget());
  // the alerts (Settings > Alerts) use what the widget just saw
  await widgetAlerts();
} else if (config.runsWithSiri) {
  // Siri or a Shortcuts "Run Script" action: a short status as text (and the alert checks with "check")
  try {
    await runShortcut();
  } catch (e) {
    logError("shortcut", e);
    Script.setShortcutOutput("-board couldn't check the servers: " + ((e && e.message) || e));
  }
} else if (PREVIEW_WIDGET_IN_APP) {
  await (await buildWidget()).presentMedium();
} else {
  // 4.0: an install from before switches to the Graphite look once (Liquid Glass stays Liquid Glass)
  NEW_LOOK = migrate40();
  // the settings file had to be restored (or couldn't be read): say so once
  readDataFile();
  if (LOAD_NOTE) {
    const a = new Alert();
    a.title = "-board";
    a.message = T(LOAD_NOTE);
    a.addAction("OK");
    await a.presentAlert();
  }
  const qp = args.queryParameters || {};
  await showLiveDashboard(qp.stack || null, ["cpu", "ram", "disk"].includes(qp.card) ? qp.card : null, qp.page || null);
}
Script.complete();
