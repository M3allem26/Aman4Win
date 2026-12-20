/*
 * Aman — Muslim Digital Protector for Windows
 * Electron main process: window + tray, persistent store, hosts-file website
 * blocking (elevated), distracting-app watcher, prayer & habit reminders.
 */
const { app, BrowserWindow, Tray, Menu, Notification, ipcMain, nativeImage, shell } = require("electron");
const path = require("path");
const fs = require("fs");
const { execFile } = require("child_process");

const PrayerTimes = require("./shared/prayer.js");
const Blocklist = require("./shared/blocklist.js");
const Apps = require("./shared/apps.js");
const cities = require("./renderer/data/cities.json");

const IS_SMOKE = process.argv.includes("--smoke");
app.setAppUserModelId("dev.aman.windows");

// ---------------------------------------------------------------------------
// Single instance
// ---------------------------------------------------------------------------
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => showMainWindow());
}

// ---------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------
const ASSETS = path.join(__dirname, "assets");
const USER_DATA = app.getPath("userData");
const STORE_PATH = path.join(USER_DATA, "aman-store.json");
const HOSTS_PATH = path.join(process.env.SystemRoot || "C:\\Windows", "System32", "drivers", "etc", "hosts");
const WORK_DIR = path.join(USER_DATA, "system");
const PS_APPLY = path.join(WORK_DIR, "apply-hosts.ps1");
const PS_MINIMIZE = path.join(WORK_DIR, "minimize-app.ps1");
const BLOCK_FILE = path.join(WORK_DIR, "aman-block.txt");

const HOSTS_START = "# >>> AMAN PROTECTION >>>";
const HOSTS_END = "# <<< AMAN PROTECTION <<<";

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------
function defaultStore() {
  return {
    version: 1,
    profile: { name: "" },
    settings: {
      cityId: null,
      method: "MWL",
      asr: "Standard",
      theme: "dark",
      notifications: true,
      perPrayer: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
      fullscreenReminder: true,
      chime: true,
      closeToTray: true,
      startWithWindows: false,
      quranFontSize: 34,
      showTranslation: true,
      autoContinueAudio: true,
    },
    prayerLog: {},
    quran: { lastRead: null, bookmarks: [], readDays: {}, fontScale: 1 },
    habits: [],
    dhikr: { preset: "subhanallah", count: 0, day: null, totalToday: 0 },
    protection: {
      desired: { adult: false, gambling: true, social: false, safesearch: false, custom: [] },
      applied: { adult: false, gambling: false, social: false, safesearch: false, custom: [] },
      appliedAt: null,
      lockEnabled: false,
      lockMinutes: 10,
      lockPendingUntil: null,
      appBlockEnabled: false,
      blockedApps: [...Apps.defaultBlocked],
      customApps: [],
      focus: { activeUntil: null, minutes: 25, blockApps: true, blockSocial: false, prevApplied: null },
    },
    fired: {},
    habitNotified: {},
    createdAt: Date.now(),
  };
}

function deepMerge(base, extra) {
  if (Array.isArray(base)) return Array.isArray(extra) ? extra : base;
  if (base && typeof base === "object") {
    const out = { ...base };
    if (extra && typeof extra === "object") {
      for (const k of Object.keys(extra)) {
        out[k] = k in base ? deepMerge(base[k], extra[k]) : extra[k];
      }
    }
    return out;
  }
  return extra === undefined ? base : extra;
}

let store = defaultStore();

const PREFERRED_DEFAULT_CITIES = [
  "tunis-tn", "algiers-dz", "casablanca-ma", "cairo-eg", "makkah-sa", "riyadh-sa", "dubai-ae",
  "doha-qa", "amman-jo", "jerusalem-ps", "beirut-lb", "damascus-sy", "baghdad-iq", "istanbul-tr",
  "tehran-ir", "karachi-pk", "lahore-pk", "new-delhi-in", "dhaka-bd", "kabul-af", "jakarta-id",
  "kuala-lumpur-my", "singapore-sg", "manila-ph", "bangkok-th", "tashkent-uz", "almaty-kz",
  "baku-az", "moscow-ru", "london-gb", "paris-fr", "brussels-be", "berlin-de", "vienna-at",
  "zurich-ch", "madrid-es", "rome-it", "stockholm-se", "oslo-no", "copenhagen-dk", "helsinki-fi",
  "sarajevo-ba", "tirana-al", "pristina-xk", "new-york-us", "chicago-us", "toronto-ca",
  "montreal-ca", "dakar-sn", "lagos-ng", "nairobi-ke", "dar-es-salaam-tz", "johannesburg-za",
  "sydney-au", "auckland-nz",
];

function defaultCityId() {
  let tz = "UTC";
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch (e) {}
  const matches = cities.filter((c) => c.tz === tz);
  if (matches.length) {
    for (const id of PREFERRED_DEFAULT_CITIES) {
      const m = matches.find((c) => c.id === id);
      if (m) return m.id;
    }
    return matches[0].id;
  }
  return "makkah-sa";
}

function getCity() {
  const id = store.settings.cityId;
  return cities.find((c) => c.id === id) || cities.find((c) => c.id === defaultCityId()) || cities[0];
}

function loadStore() {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = JSON.parse(fs.readFileSync(STORE_PATH, "utf8"));
      store = deepMerge(defaultStore(), raw);
    }
  } catch (e) {
    console.error("Failed to read store, starting fresh:", e.message);
    store = defaultStore();
  }
  if (!store.settings.cityId || !cities.some((c) => c.id === store.settings.cityId)) {
    store.settings.cityId = defaultCityId();
  }
}

let saveTimer = null;
function saveStore() {
  try {
    fs.mkdirSync(USER_DATA, { recursive: true });
    const tmp = STORE_PATH + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(store, null, 2), "utf8");
    fs.renameSync(tmp, STORE_PATH);
  } catch (e) {
    console.error("Failed to save store:", e.message);
  }
}

// ---------------------------------------------------------------------------
// Windows & tray
// ---------------------------------------------------------------------------
let mainWindow = null;
let tray = null;
let overlayWindow = null;
let overlayTimer = null;
let reminderWindow = null;
let reminderTimer = null;
let quitting = false;

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 1000,
    minHeight: 680,
    show: false,
    backgroundColor: "#06130f",
    title: "Aman — Muslim Digital Protector",
    icon: path.join(ASSETS, "icon.ico"),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
      spellcheck: false,
    },
  });
  mainWindow.loadFile(path.join(__dirname, "renderer", "index.html"));
  mainWindow.once("ready-to-show", () => {
    if (!IS_SMOKE) mainWindow.show();
  });
  mainWindow.on("close", (e) => {
    if (!quitting && store.settings.closeToTray !== false) {
      e.preventDefault();
      mainWindow.hide();
    }
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
  mainWindow.webContents.on("render-process-gone", (_e, details) => {
    console.error("Renderer gone:", JSON.stringify(details));
  });
  mainWindow.webContents.on("console-message", (event) => {
    const lvl = event && event.level;
    const msg = event && event.message;
    const src = event && event.sourceId;
    const ln = event && event.lineNumber;
    const isErr = typeof lvl === "string" ? /warning|error/i.test(lvl) : Number(lvl) >= 2;
    if (isErr) console.error("[renderer]", msg, src ? `(${path.basename(src)}:${ln})` : "");
  });
}

function showMainWindow() {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function sendToWindow(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

function broadcastStore() {
  sendToWindow("store-updated", store);
}

function formatCountdown(ms) {
  if (ms < 0) ms = 0;
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function protectionSummary() {
  const st = readHostsStatus();
  const p = store.protection;
  if (!st.active) return "Protection is off";
  const cats = [];
  for (const k of ["adult", "gambling", "social", "safesearch"]) if (p.applied[k]) cats.push(Blocklist.labels[k].name);
  if (p.applied.custom && p.applied.custom.length) cats.push(p.applied.custom.length + " custom");
  return `Protected · ${cats.join(", ") || st.entries + " rules"}`;
}

function updateTrayMenu() {
  if (!tray) return;
  try {
    const city = getCity();
    const sched = PrayerTimes.getSchedule(city, new Date(), {
      method: store.settings.method,
      asr: store.settings.asr,
    });
    const nextTxt = `${sched.next.name} ${PrayerTimes.formatTime(sched.next.date, city.tz)} · in ${formatCountdown(sched.msLeft)}`;
    const focus = store.protection.focus;
    const focusActive = focus.activeUntil && focus.activeUntil > Date.now();
    const items = [
      { label: "Open Aman", click: () => showMainWindow() },
      { label: `Next prayer: ${nextTxt}`, enabled: false },
      { label: protectionSummary(), enabled: false },
      { type: "separator" },
    ];
    if (focusActive) {
      items.push({
        label: `Focus session — ${Math.ceil((focus.activeUntil - Date.now()) / 60000)} min left`,
        click: () => {
          showMainWindow();
          sendToWindow("navigate", "protect");
        },
      });
      items.push({ label: "Stop focus session", click: () => stopFocus() });
    } else {
      for (const m of [15, 25, 45]) {
        items.push({ label: `Start focus session · ${m} min`, click: () => startFocus(m) });
      }
    }
    items.push({ type: "separator" });
    items.push({
      label: "Quit Aman",
      click: () => {
        quitting = true;
        app.quit();
      },
    });
    tray.setContextMenu(Menu.buildFromTemplate(items));
    tray.setToolTip(`Aman — ${nextTxt}`);
  } catch (e) {
    console.error("tray update failed", e.message);
  }
}

function createTray() {
  const icon = nativeImage.createFromPath(path.join(ASSETS, "tray.png"));
  tray = new Tray(icon);
  tray.on("click", () => showMainWindow());
  tray.on("double-click", () => showMainWindow());
  updateTrayMenu();
}

function startFocus(minutes) {
  store.protection.focus = {
    activeUntil: Date.now() + minutes * 60000,
    minutes,
    blockApps: true,
    blockSocial: false,
  };
  saveStore();
  broadcastStore();
  updateTrayMenu();
  showNotification("Focus session started", `${minutes} minutes. Distracting apps will be paused.`, "focus");
}

function stopFocus() {
  store.protection.focus.activeUntil = null;
  saveStore();
  broadcastStore();
  sendToWindow("protection:recalc");
  updateTrayMenu();
  showNotification("Focus session ended", "Well done. Take a breath and keep going.", "focus");
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------
function showNotification(title, body, kind) {
  if (IS_SMOKE) return;
  try {
    if (!Notification.isSupported()) return;
    const n = new Notification({
      title,
      body,
      icon: path.join(ASSETS, "icon.png"),
      silent: true,
      toastXml: undefined,
    });
    n.on("click", () => showMainWindow());
    n.show();
  } catch (e) {
    console.error("notification failed:", e.message);
  }
}

// ---------------------------------------------------------------------------
// Hosts file blocking (elevated via UAC)
// ---------------------------------------------------------------------------
function normalizeDomain(input) {
  if (typeof input !== "string") return "";
  let d = input.trim().toLowerCase();
  d = d.replace(/^[a-z]+:\/\//, "").replace(/^www\./, "");
  d = d.split(/[/?#]/)[0].split(":")[0];
  if (!d || d.length > 253) return "";
  if (!/^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?)+$/.test(d)) return "";
  if (/^\d+\.\d+\.\d+\.\d+$/.test(d)) return "";
  return d;
}

function normalizeCategorySet(cats) {
  const custom = [];
  const seen = new Set();
  for (const d of Array.isArray(cats && cats.custom) ? cats.custom : []) {
    const n = normalizeDomain(d);
    if (n && !seen.has(n)) {
      seen.add(n);
      custom.push(n);
    }
  }
  return {
    adult: !!(cats && cats.adult),
    gambling: !!(cats && cats.gambling),
    social: !!(cats && cats.social),
    safesearch: !!(cats && cats.safesearch),
    custom,
  };
}

function buildHostsLines(cats) {
  const lines = [];
  const seen = new Set();
  const addDomain = (domain) => {
    const d = normalizeDomain(domain);
    if (!d) return;
    const hosts = [d, "www." + d];
    for (const h of hosts) {
      if (seen.has(h)) continue;
      seen.add(h);
      lines.push("0.0.0.0 " + h);
    }
  };
  if (cats.adult) Blocklist.adult.forEach(addDomain);
  if (cats.gambling) Blocklist.gambling.forEach(addDomain);
  if (cats.social) Blocklist.social.forEach(addDomain);
  (cats.custom || []).forEach(addDomain);
  if (cats.safesearch) {
    for (const entry of Blocklist.safesearch) {
      const host = entry.split(/\s+/)[1];
      if (!host || seen.has(host)) continue;
      seen.add(host);
      lines.push(entry);
    }
  }
  return lines;
}

function readHostsStatus() {
  try {
    const content = fs.readFileSync(HOSTS_PATH, "utf8");
    let inside = false;
    let active = false;
    let entries = 0;
    for (const line of content.split(/\r?\n/)) {
      const t = line.trim();
      if (t === HOSTS_START) {
        inside = true;
        active = true;
        continue;
      }
      if (t === HOSTS_END) {
        inside = false;
        continue;
      }
      if (inside && t && !t.startsWith("#")) entries++;
    }
    return { active, entries };
  } catch (e) {
    return { active: false, entries: 0, error: e.message };
  }
}

const PS_APPLY_SCRIPT = `$ErrorActionPreference = 'Stop'
$hosts = '${HOSTS_PATH.replace(/'/g, "''")}'
$blockFile = '${BLOCK_FILE.replace(/'/g, "''")}'
$backup = '${path.join(WORK_DIR, "hosts.aman-backup").replace(/'/g, "''")}'
$start = '${HOSTS_START}'
$end = '${HOSTS_END}'
try {
  if (-not (Test-Path -LiteralPath $backup)) {
    Copy-Item -LiteralPath $hosts -Destination $backup -Force -ErrorAction SilentlyContinue
  }
  $raw = ''
  if (Test-Path -LiteralPath $hosts) { $raw = [System.IO.File]::ReadAllText($hosts) }
  $lines = $raw -split "\`r?\`n"
  $out = New-Object System.Collections.Generic.List[string]
  $inside = $false
  foreach ($line in $lines) {
    $t = $line.Trim()
    if ($t -eq $start) { $inside = $true; continue }
    if ($t -eq $end) { $inside = $false; continue }
    if (-not $inside) { $out.Add($line) }
  }
  while ($out.Count -gt 0 -and $out[$out.Count - 1].Trim() -eq '') { $out.RemoveAt($out.Count - 1) }
  $body = ($out -join "\`r\`n")
  $block = ''
  if (Test-Path -LiteralPath $blockFile) { $block = [System.IO.File]::ReadAllText($blockFile) }
  if ($block.Trim().Length -gt 0) {
    if ($body.Length -gt 0) { $body += "\`r\`n" }
    $body += $start + "\`r\`n" + $block.Trim() + "\`r\`n" + $end + "\`r\`n"
  } elseif ($body.Length -gt 0) { $body += "\`r\`n" }
  [System.IO.File]::WriteAllText($hosts, $body, (New-Object System.Text.ASCIIEncoding))
  & ipconfig /flushdns | Out-Null
  exit 0
} catch {
  [System.IO.File]::WriteAllText('${path.join(WORK_DIR, "apply-error.txt").replace(/'/g, "''")}', $_.Exception.Message)
  exit 1
}
`;

const PS_MINIMIZE_SCRIPT = `param([string]$Name)
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class AmanWin32 {
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
}
"@
Get-Process -Name $Name -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | ForEach-Object { [AmanWin32]::ShowWindow($_.MainWindowHandle, 6) | Out-Null }
exit 0
`;

let hostsBusy = false;

function ensureHelperFiles() {
  fs.mkdirSync(WORK_DIR, { recursive: true });
  // Only rewrite when content changed, so elevation scripts stay stable.
  if (!fs.existsSync(PS_APPLY) || fs.readFileSync(PS_APPLY, "utf8") !== "\ufeff" + PS_APPLY_SCRIPT) {
    fs.writeFileSync(PS_APPLY, "\ufeff" + PS_APPLY_SCRIPT, "utf8");
  }
  if (!fs.existsSync(PS_MINIMIZE) || fs.readFileSync(PS_MINIMIZE, "utf8") !== "\ufeff" + PS_MINIMIZE_SCRIPT) {
    fs.writeFileSync(PS_MINIMIZE, "\ufeff" + PS_MINIMIZE_SCRIPT, "utf8");
  }
}

function runElevatedPowerShell(ps1Path) {
  return new Promise((resolve) => {
    const inner = `$p = Start-Process -FilePath "$env:SystemRoot\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -Verb RunAs -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-WindowStyle','Hidden','-File','${ps1Path.replace(/'/g, "''")}') -Wait -PassThru; Write-Output $p.ExitCode`;
    const encoded = Buffer.from(inner, "utf16le").toString("base64");
    execFile(
      "powershell.exe",
      ["-NoProfile", "-ExecutionPolicy", "Bypass", "-EncodedCommand", encoded],
      { windowsHide: true, timeout: 180000 },
      (err, stdout, stderr) => {
        const out = String(stdout || "").trim();
        if (err) {
          const cancelled = /canceled|cancelled|1223/i.test(String(stderr || "") + err.message);
          resolve({ ok: false, cancelled, error: err.message });
          return;
        }
        const code = parseInt(out.split(/\r?\n/).pop(), 10);
        if (code === 0) resolve({ ok: true });
        else resolve({ ok: false, error: "Elevated helper exited with code " + (isNaN(code) ? "?" : code) });
      }
    );
  });
}

async function applyHosts({ enabled, categories }) {
  if (hostsBusy) return { ok: false, busy: true, error: "Another change is being applied." };
  hostsBusy = true;
  try {
    ensureHelperFiles();
    const cats = normalizeCategorySet(categories || {});
    let lines = enabled ? buildHostsLines(cats) : [];
    fs.writeFileSync(BLOCK_FILE, lines.join("\r\n") + (lines.length ? "\r\n" : ""), "ascii");
    try {
      fs.unlinkSync(path.join(WORK_DIR, "apply-error.txt"));
    } catch (e) {}
    const res = await runElevatedPowerShell(PS_APPLY);
    if (!res.ok) {
      let detail = res.error;
      try {
        const t = fs.readFileSync(path.join(WORK_DIR, "apply-error.txt"), "utf8");
        if (t) detail = t;
      } catch (e) {}
      return {
        ok: false,
        cancelled: res.cancelled,
        error: res.cancelled ? "Administrator permission is needed to change the hosts file." : detail,
        status: readHostsStatus(),
      };
    }
    const status = readHostsStatus();
    // Trust the hosts file, not the request.
    if (status.active) {
      store.protection.applied = {
        adult: enabled && cats.adult,
        gambling: enabled && cats.gambling,
        social: enabled && cats.social,
        safesearch: enabled && cats.safesearch,
        custom: enabled ? cats.custom : [],
      };
      store.protection.appliedAt = Date.now();
    } else {
      store.protection.applied = { adult: false, gambling: false, social: false, safesearch: false, custom: [] };
      store.protection.appliedAt = null;
    }
    saveStore();
    broadcastStore();
    updateTrayMenu();
    return { ok: true, status, applied: store.protection.applied };
  } catch (e) {
    return { ok: false, error: e.message };
  } finally {
    hostsBusy = false;
  }
}

async function restoreHosts() {
  ensureHelperFiles();
  const before = readHostsStatus();
  if (!before.active) return { ok: true, noop: true };
  fs.writeFileSync(BLOCK_FILE, "", "ascii");
  const res = await runElevatedPowerShell(PS_APPLY);
  if (!res.ok) {
    let detail = res.error;
    try {
      const t = fs.readFileSync(path.join(WORK_DIR, "apply-error.txt"), "utf8");
      if (t) detail = t;
    } catch (e) {}
    return { ok: false, cancelled: res.cancelled, error: detail };
  }
  return res;
}

// ---------------------------------------------------------------------------
// Blocked distracting apps
// ---------------------------------------------------------------------------
const SELF_EXES = new Set(["electron.exe", "aman.exe", path.basename(process.execPath).toLowerCase()]);

function normalizeExe(exe) {
  let e = String(exe || "").trim().toLowerCase();
  e = e.replace(/^.*[\\/]/, "");
  if (!/^[a-z0-9._-]+$/.test(e)) return "";
  if (!e.endsWith(".exe")) e += ".exe";
  if (e === ".exe") return "";
  return e;
}

function labelForExe(exe) {
  const p = Apps.presets.find((x) => x.exe.toLowerCase() === exe.toLowerCase());
  return p ? `${p.emoji} ${p.name}` : exe.replace(/\.exe$/i, "");
}

function getActiveBlockedApps() {
  const p = store.protection;
  const focusActive = !!(p.focus.activeUntil && p.focus.activeUntil > Date.now());
  const enabled = p.appBlockEnabled || (focusActive && p.focus.blockApps !== false);
  if (!enabled) return null;
  const set = new Map();
  for (const raw of [...(p.blockedApps || []), ...(p.customApps || [])]) {
    const exe = normalizeExe(raw);
    if (!exe || SELF_EXES.has(exe)) continue;
    set.set(exe, labelForExe(exe));
  }
  return set.size ? set : null;
}

let watcherBusy = false;
const lastBlockedAt = new Map();

function pollBlockedApps() {
  if (IS_SMOKE || watcherBusy) return;
  const blocked = getActiveBlockedApps();
  if (!blocked) return;
  watcherBusy = true;
  execFile("tasklist.exe", ["/FO", "CSV", "/NH"], { windowsHide: true, maxBuffer: 2 * 1024 * 1024 }, (err, stdout) => {
    watcherBusy = false;
    if (err || !stdout) return;
    const now = Date.now();
    for (const line of String(stdout).split(/\r?\n/)) {
      const m = line.match(/^"([^"]+)"/);
      if (!m) continue;
      const exe = m[1].toLowerCase();
      if (!blocked.has(exe)) continue;
      const last = lastBlockedAt.get(exe) || 0;
      if (now - last < 90000) continue;
      lastBlockedAt.set(exe, now);
      handleBlockedApp(exe, blocked.get(exe));
      break;
    }
  });
}

function handleBlockedApp(exe, label) {
  ensureHelperFiles();
  try {
    execFile(
      "powershell.exe",
      ["-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-File", PS_MINIMIZE, exe.replace(/\.exe$/i, "")],
      { windowsHide: true, timeout: 20000 },
      () => {}
    );
  } catch (e) {}
  showOverlay(label, exe);
}

function showOverlay(appLabel, exe, verseIdx) {
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.webContents.send("overlay:update", { appLabel, exe });
    if (!overlayWindow.isVisible()) overlayWindow.show();
    overlayWindow.focus();
    resetOverlayTimer();
    return;
  }
  overlayWindow = new BrowserWindow({
    fullscreen: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: false,
    show: false,
    backgroundColor: "#06130f",
    title: "Aman — A reminder",
    icon: path.join(ASSETS, "icon.ico"),
    webPreferences: {
      preload: path.join(__dirname, "overlay-preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  overlayWindow.setAlwaysOnTop(true, "screen-saver");
  const query = { app: appLabel || "a distracting app", exe: exe || "" };
  if (verseIdx !== undefined) query.verse = String(verseIdx);
  overlayWindow.loadFile(path.join(__dirname, "renderer", "overlay.html"), { query });
  overlayWindow.once("ready-to-show", () => {
    if (overlayWindow && !overlayWindow.isDestroyed()) overlayWindow.show();
  });
  resetOverlayTimer();
  overlayWindow.on("closed", () => {
    clearTimeout(overlayTimer);
    overlayTimer = null;
    overlayWindow = null;
  });
}

function resetOverlayTimer() {
  clearTimeout(overlayTimer);
  overlayTimer = setTimeout(() => {
    if (overlayWindow && !overlayWindow.isDestroyed()) overlayWindow.close();
  }, 40000);
}

// ---------------------------------------------------------------------------
// Prayer reminder window
// ---------------------------------------------------------------------------
function showReminderWindow(prayer, dateKey, isTest) {
  if (reminderWindow && !reminderWindow.isDestroyed()) reminderWindow.close();
  const city = getCity();
  reminderWindow = new BrowserWindow({
    fullscreen: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: false,
    show: false,
    backgroundColor: "#06130f",
    title: "Aman — Prayer time",
    icon: path.join(ASSETS, "icon.ico"),
    webPreferences: {
      preload: path.join(__dirname, "overlay-preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  reminderWindow.setAlwaysOnTop(true, "screen-saver");
  reminderWindow.loadFile(path.join(__dirname, "renderer", "reminder.html"), {
    query: {
      key: prayer.key || "fajr",
      name: prayer.name,
      arabic: prayer.arabic,
      time: PrayerTimes.formatTime(prayer.date, city.tz),
      dateKey: dateKey || PrayerTimes.dateKey(new Date(), city.tz),
      test: isTest ? "1" : "",
    },
  });
  reminderWindow.once("ready-to-show", () => {
    if (reminderWindow && !reminderWindow.isDestroyed()) reminderWindow.show();
  });
  clearTimeout(reminderTimer);
  reminderTimer = setTimeout(() => {
    if (reminderWindow && !reminderWindow.isDestroyed()) reminderWindow.close();
  }, 5 * 60 * 1000);
  reminderWindow.on("closed", () => {
    reminderWindow = null;
    clearTimeout(reminderTimer);
  });
}

// ---------------------------------------------------------------------------
// Schedulers (prayer / habits / focus)
// ---------------------------------------------------------------------------
function triggerPrayer(p, dateKey) {
  const s = store.settings;
  const city = getCity();
  const timeText = PrayerTimes.formatTime(p.date, city.tz);
  if (s.notifications !== false && (!s.perPrayer || s.perPrayer[p.key] !== false)) {
    showNotification(`It's time for ${p.name} ${p.arabic}`, "Hayya 'alas-salah — come to prayer. Tap to open Aman.", "prayer");
  }
  sendToWindow("prayer:time", { key: p.key, name: p.name, arabic: p.arabic, timeText, dateKey });
  if (s.chime !== false) sendToWindow("play-chime", { kind: "athan" });
  if (s.fullscreenReminder !== false) showReminderWindow(p, dateKey);
}

function checkPrayers() {
  if (IS_SMOKE) return;
  const s = store.settings;
  const city = getCity();
  const now = new Date();
  const sched = PrayerTimes.getSchedule(city, now, { method: s.method, asr: s.asr });
  const dk = sched.today.dateKey;
  let changed = false;
  for (const p of sched.today.list) {
    if (p.info) continue;
    const diff = now.getTime() - p.date.getTime();
    if (diff < 0 || diff > 90000) continue;
    const key = dk + ":" + p.key;
    if (store.fired[key]) continue;
    store.fired[key] = Date.now();
    changed = true;
    triggerPrayer(p, dk);
  }
  // prune very old fired keys
  const cutoff = Date.now() - 4 * 24 * 3600 * 1000;
  for (const k of Object.keys(store.fired)) {
    if (store.fired[k] < cutoff) {
      delete store.fired[k];
      changed = true;
    }
  }
  if (changed) saveStore();
}

function systemDateKey(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

function checkHabits() {
  if (IS_SMOKE) return;
  if (store.settings.notifications === false) return;
  const now = new Date();
  const hhmm = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
  const weekday = now.getDay();
  const dk = systemDateKey(now);
  let changed = false;
  for (const h of store.habits || []) {
    const reminder = (h && (h.time || h.reminder)) || "";
    if (!/^\d{2}:\d{2}/.test(reminder)) continue;
    if (Array.isArray(h.days) && h.days.length && !h.days.includes(weekday)) continue;
    if (h.log && h.log[dk]) continue;
    if (reminder.slice(0, 5) !== hhmm) continue;
    const key = h.id + ":" + dk;
    if (store.habitNotified[key]) continue;
    store.habitNotified[key] = Date.now();
    changed = true;
    showNotification(`Habit reminder: ${h.emoji || "✅"} ${h.name}`, "A small, consistent deed is beloved to Allah. Open Aman to mark it done.", "habit");
  }
  const cutoff = Date.now() - 4 * 24 * 3600 * 1000;
  for (const k of Object.keys(store.habitNotified)) {
    if (store.habitNotified[k] < cutoff) {
      delete store.habitNotified[k];
      changed = true;
    }
  }
  if (changed) saveStore();
}

function checkFocus() {
  if (IS_SMOKE) return;
  const f = store.protection.focus;
  if (f.activeUntil && Date.now() >= f.activeUntil) {
    f.activeUntil = null;
    saveStore();
    broadcastStore();
    sendToWindow("protection:recalc");
    updateTrayMenu();
    showNotification("Focus session complete", "Well done — you protected your time. Keep the momentum going.", "focus");
  }
}

// ---------------------------------------------------------------------------
// Startup with Windows
// ---------------------------------------------------------------------------
function applyStartup(enabled) {
  try {
    if (app.isPackaged) {
      app.setLoginItemSettings({ openAtLogin: !!enabled });
    } else {
      app.setLoginItemSettings({
        openAtLogin: !!enabled,
        path: process.execPath,
        args: [app.getAppPath()],
      });
    }
    return app.getLoginItemSettings().openAtLogin;
  } catch (e) {
    console.error("startup setting failed:", e.message);
    return false;
  }
}

// ---------------------------------------------------------------------------
// IPC
// ---------------------------------------------------------------------------
function registerIpc() {
  ipcMain.handle("store:get", () => ({
    store,
    hosts: readHostsStatus(),
    info: {
      version: app.getVersion(),
      isPackaged: app.isPackaged,
      userData: USER_DATA,
      hostsPath: HOSTS_PATH,
      electron: process.versions.electron,
      startup: (() => {
        try {
          return app.getLoginItemSettings().openAtLogin;
        } catch (e) {
          return false;
        }
      })(),
    },
    defaultCityId: defaultCityId(),
    system: {
      tz: (() => {
        try {
          return Intl.DateTimeFormat().resolvedOptions().timeZone;
        } catch (e) {
          return "UTC";
        }
      })(),
    },
  }));

  ipcMain.handle("store:set", (_e, incoming) => {
    if (!incoming || typeof incoming !== "object") return { ok: false };
    const incomingProt = incoming.protection && typeof incoming.protection === "object" ? incoming.protection : {};
    const merged = deepMerge(defaultStore(), incoming);
    // Preserve fields only the main process may change.
    merged.fired = store.fired;
    merged.habitNotified = store.habitNotified;
    merged.createdAt = store.createdAt;
    merged.protection.applied = store.protection.applied;
    merged.protection.appliedAt = store.protection.appliedAt;
    merged.protection.focus = incomingProt.focus && typeof incomingProt.focus === "object" ? incomingProt.focus : store.protection.focus;
    // Keep city valid.
    if (!merged.settings.cityId || !cities.some((c) => c.id === merged.settings.cityId)) {
      merged.settings.cityId = getCity().id;
    }
    // Sanitize habit list lightly.
    if (Array.isArray(merged.habits)) {
      merged.habits = merged.habits.slice(0, 100);
    }
    store = merged;
    saveStore();
    updateTrayMenu();
    return { ok: true };
  });

  ipcMain.handle("hosts:status", () => readHostsStatus());
  ipcMain.handle("hosts:apply", (_e, payload) => applyHosts(payload || {}));
  ipcMain.handle("hosts:restore", async () => {
    const res = await restoreHosts();
    if (res.ok) {
      store.protection.applied = { adult: false, gambling: false, social: false, safesearch: false, custom: [] };
      store.protection.appliedAt = null;
      store.protection.lockPendingUntil = null;
      saveStore();
      broadcastStore();
      updateTrayMenu();
    }
    return { ...res, status: readHostsStatus() };
  });

  ipcMain.handle("app:startup", (_e, enabled) => ({ openAtLogin: applyStartup(enabled) }));
  ipcMain.handle("app:open-external", (_e, url) => {
    if (typeof url === "string" && /^https:\/\//i.test(url)) shell.openExternal(url);
  });
  ipcMain.handle("app:quit", () => {
    quitting = true;
    app.quit();
  });
  ipcMain.handle("app:reset", async () => {
    const restored = await restoreHosts().catch((e) => ({ ok: false, error: e.message }));
    if (!restored || !restored.ok) {
      return {
        ok: false,
        cancelled: !!(restored && restored.cancelled),
        error: (restored && restored.error) || "Could not restore the hosts file",
      };
    }
    const fresh = defaultStore();
    fresh.settings.cityId = defaultCityId();
    const keepCity = store.settings.cityId;
    fresh.settings.cityId = cities.some((c) => c.id === keepCity) ? keepCity : fresh.settings.cityId;
    store = fresh;
    saveStore();
    broadcastStore();
    updateTrayMenu();
    return { ok: true, store, status: readHostsStatus() };
  });
  ipcMain.handle("notify", (_e, payload) => {
    if (payload && payload.title) showNotification(String(payload.title), String(payload.body || ""), "app");
    return true;
  });
  ipcMain.handle("overlay:test", () => {
    showOverlay("Steam (preview)", "");
    return true;
  });
  ipcMain.handle("reminder:test", () => {
    const city = getCity();
    const sched = PrayerTimes.getSchedule(city, new Date(), { method: store.settings.method, asr: store.settings.asr });
    showReminderWindow(
      { key: "fajr", name: "Fajr", arabic: "الفجر", date: sched.today.times.fajr },
      sched.today.dateKey,
      true
    );
    return true;
  });
  ipcMain.handle("renderer:ready", (_e, info) => {
    if (IS_SMOKE) {
      console.log("SMOKE_READY " + JSON.stringify(info || {}));
      setTimeout(() => app.exit(0), 400);
    }
    return true;
  });
  ipcMain.handle("renderer:error", (_e, msg) => {
    console.error("[renderer-error]", msg);
    return true;
  });

  // Overlay / reminder actions
  ipcMain.handle("dialog:close", (e) => {
    const win = BrowserWindow.fromWebContents(e.sender);
    if (win && !win.isDestroyed()) win.close();
    return true;
  });
  ipcMain.handle("overlay:quit-app", (e, exe) => {
    const win = BrowserWindow.fromWebContents(e.sender);
    const safeExe = normalizeExe(exe);
    if (safeExe && !SELF_EXES.has(safeExe)) {
      execFile("taskkill.exe", ["/IM", safeExe, "/F"], { windowsHide: true }, () => {});
    }
    if (win && !win.isDestroyed()) win.close();
    return true;
  });
  ipcMain.handle("prayer:done", (e, payload) => {
    const { key, dateKey } = payload || {};
    if (key && dateKey && /^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      if (!store.prayerLog[dateKey]) store.prayerLog[dateKey] = {};
      store.prayerLog[dateKey][key] = true;
      saveStore();
      broadcastStore();
    }
    const win = BrowserWindow.fromWebContents(e.sender);
    if (win && !win.isDestroyed()) win.close();
    return true;
  });
  ipcMain.handle("prayer:snooze", (e, payload) => {
    const { key, dateKey, minutes } = payload || {};
    const win = BrowserWindow.fromWebContents(e.sender);
    if (win && !win.isDestroyed()) win.close();
    const city = getCity();
    const sched = PrayerTimes.getSchedule(city, new Date(), { method: store.settings.method, asr: store.settings.asr });
    const prayer = sched.today.list.find((p) => p.key === key) || { key, name: "Prayer", arabic: "", date: new Date() };
    const mins = Math.max(1, Math.min(60, parseInt(minutes, 10) || 10));
    setTimeout(() => {
      showNotification(`Reminder: ${prayer.name}`, "It's time to pray. Tap to open Aman.", "prayer");
      sendToWindow("play-chime", { kind: "athan" });
      showReminderWindow(prayer, dateKey, false);
    }, mins * 60000);
    return true;
  });
}

// ---------------------------------------------------------------------------
// App lifecycle
// ---------------------------------------------------------------------------
app.on("before-quit", () => {
  quitting = true;
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.whenReady().then(() => {
  try {
    fs.mkdirSync(USER_DATA, { recursive: true });
  } catch (e) {}
  loadStore();
  saveStore();
  ensureHelperFiles();
  registerIpc();
  createMainWindow();
  createTray();

  // Schedulers
  setInterval(checkPrayers, 15000);
  setInterval(checkHabits, 20000);
  setInterval(checkFocus, 10000);
  setInterval(updateTrayMenu, 30000);
  setInterval(pollBlockedApps, 2500);

  // Run one prayer check shortly after startup
  setTimeout(checkPrayers, 3000);

  // Sync "start with Windows" with the stored preference (dev path differs, so skip in smoke)
  if (!IS_SMOKE) {
    try {
      const actual = app.getLoginItemSettings().openAtLogin;
      if (!!store.settings.startWithWindows !== !!actual) applyStartup(!!store.settings.startWithWindows);
    } catch (e) {}
  }
});

app.on("activate", () => {
  if (!mainWindow) createMainWindow();
  else showMainWindow();
});
