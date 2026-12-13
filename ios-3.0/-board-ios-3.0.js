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
// the feature level of this script
const BOARD_VERSION = "3.0";
// Settings that belong to one server (everything else in Settings is shared by all servers), and the parts
// of the data file each server has for itself (see "Servers" below)
const SERVER_SETTING_KEYS = [
  "serverHost", "serverScheme", "serverPort", "failover", "failoverHost", "monitoring", "baseUrl", "apiVersion", "username", "platform", "zimaUrl", "proxmoxUrl", "proxmoxNode",
  "truenasUrl", "unraidUrl", "synologyUrl", "omvUrl", "helperUrl", "showPower", "diskMounts", "maxDisks",
  "networkInterface", "monitoringOpen", "monitoringFixed", "tempLimits", "liveSeconds",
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
  style: "classic",                // classic (the plain -board look) / glass (Liquid Glass: iOS 26 style glass and motion)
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
  pick("style", ["classic", "glass"]);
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
# board-power: lets the -board app reboot or shut down this server, and start / stop / restart its
# Docker or Podman containers and show their logs.
# Remove it with: systemctl disable --now board-power; rm /usr/local/bin/board-power /etc/board-power.key /etc/systemd/system/board-power.service
import hmac, json, os, re, shutil, socket, subprocess, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlsplit

VERSION = 3
KEY = open("/etc/board-power.key").read().strip()
if not KEY:
    raise SystemExit("board-power: /etc/board-power.key is empty. Run the setup command from -board again.")
PORT = int(os.environ.get("BOARD_POWER_PORT", "61209"))
CMDS = {"/reboot": ["systemctl", "reboot"], "/shutdown": ["systemctl", "poweroff"]}
NAME = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$")
ACTIONS = ("start", "stop", "restart")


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


def containers():
    e = need_engine()
    r = subprocess.run([e, "ps", "-a", "--no-trunc", "--format", "{{json .}}"], capture_output=True, text=True, timeout=30)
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
        out.append({
            "id": name, "name": name, "state": str(j.get("State") or "").lower(),
            "status": j.get("Status") or "", "image": j.get("Image") or "", "ports": sorted(set(pl)),
        })
    return out


def name_of(part):
    n = unquote(part)
    if not NAME.match(n):
        raise Err("not a container name")
    return n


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

    def do_GET(self):
        u = urlsplit(self.path)
        parts = [p for p in u.path.split("/") if p]
        if u.path == "/health":
            if self.authed():
                e = engine()
                self.reply(200, {"ok": True, "host": socket.gethostname(), "version": VERSION, "containers": os.path.basename(e) if e else None})
            return
        if parts[:1] != ["containers"] or len(parts) not in (1, 3) or (len(parts) == 3 and parts[2] != "logs"):
            return self.reply(404, {"ok": False})
        if not self.authed():
            return
        try:
            if len(parts) == 1:
                return self.reply(200, {"ok": True, "containers": containers()})
            name = name_of(parts[1])
            try:
                lines = max(1, min(2000, int(parse_qs(u.query).get("lines", ["300"])[0])))
            except ValueError:
                lines = 300
            r = subprocess.run([need_engine(), "logs", "--tail", str(lines), name], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=30)
            text = r.stdout.decode("utf-8", "replace")
            if r.returncode:
                raise Err(text.strip() or "docker logs failed")
            self.reply(200, {"ok": True, "text": text})
        except Err as e:
            self.reply(200, {"ok": False, "error": str(e)})
        except subprocess.TimeoutExpired:
            self.reply(200, {"ok": False, "error": "the server took too long to answer"})

    def do_POST(self):
        u = urlsplit(self.path)
        cmd = CMDS.get(u.path)
        if cmd:
            if self.authed():
                self.reply(200, {"ok": True})
                threading.Timer(1.0, subprocess.run, [cmd]).start()
            return
        parts = [p for p in u.path.split("/") if p]
        if len(parts) != 3 or parts[0] != "containers" or parts[2] not in ACTIONS:
            return self.reply(404, {"ok": False})
        if not self.authed():
            return
        try:
            r = subprocess.run([need_engine(), parts[2], name_of(parts[1])], capture_output=True, text=True, timeout=110)
            if r.returncode:
                raise Err(r.stderr.strip() or "docker %s failed" % parts[2])
            self.reply(200, {"ok": True})
        except Err as e:
            self.reply(200, {"ok": False, "error": str(e)})
        except subprocess.TimeoutExpired:
            self.reply(200, {"ok": False, "error": "the container took too long to %s" % parts[2]})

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
  }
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
    acc: own ? a.c : t.acc, ink: own ? a.ink : t.ink,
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
  sRadio(c, "STYLE", "style", [["classic", "Classic"], ["glass", "Liquid Glass"]], function(){ sChanged("style"); sRender(); });
  sHint(c, f.style === "glass"
    ? "Liquid Glass: iOS 26 style glass cards with a bright rim, a third background glow, springy animation on every press, menu and sheet, and glass rings on the widget."
    : "Classic: the plain -board look. Switch to Liquid Glass for glass cards and animations.");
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
  var c = sSec(b, "-BOARD");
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
          if (r && r.reload) {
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
  const bodyCls = [SET.style === "glass" ? "glass" : "", SET.splash ? "splashon" : ""].join(" ").trim();
  // (a function as replacement: "$" in the page code is then taken as it is)
  // every font size follows the text size setting (--ts, set by the page)
  const html = LIVE_HTML.replace("<body>", () => `<body class="${bodyCls}">`)
    .replace("</script></body>", () => LIVE_EXTRA + "</script></body>")
    .replace(/font-size:(\d+(?:\.\d+)?)px/g, (m, n) => `font-size:calc(${n}px * var(--ts,1))`);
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
  // first run: no server yet, so go straight to Settings
  // (after the startup screen, when it's on)
  if (!serverHostOf(SET)) await wv.evaluateJavaScript(`setTimeout(openSettings, ${SET.splash ? 1700 : 400})`, false);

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
  while (open) {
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
  var sm = showMenu;
  showMenu = function(sv){ sm(sv); if (sv && sv.kind !== "group") menuCtr(sv); };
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
  // the settings file had to be restored (or couldn't be read): say so once
  readDataFile();
  if (LOAD_NOTE) {
    const a = new Alert();
    a.title = "-board";
    a.message = LOAD_NOTE;
    a.addAction("OK");
    await a.presentAlert();
  }
  const qp = args.queryParameters || {};
  await showLiveDashboard(qp.stack || null, ["cpu", "ram", "disk"].includes(qp.card) ? qp.card : null, qp.page || null);
}
Script.complete();
