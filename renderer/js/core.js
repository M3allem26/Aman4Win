/* Aman renderer — core: icons, state, saving, theme, router, ticker, toasts, modal */
(function () {
  "use strict";

  const A = (window.A = {});
  const PT = window.PrayerTimes;
  const CITIES = window.AMAN_CITIES || [];
  const QURAN = window.AMAN_QURAN || [];
  const BL = window.AMAN_BLOCKLIST;
  const APPS = window.AMAN_APPS;
  const VERSES = window.AMAN_VERSES;

  Object.assign(A, { PT, CITIES, QURAN, BL, APPS, VERSES });
  A.views = {};
  A.afterRender = {};
  A.actions = {};
  A.inputs = {};
  A.changes = {};
  A.CAT_KEYS = ["adult", "gambling", "social", "safesearch"];
  A.DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  let S = null;
  let HOSTS = { active: false, entries: 0 };
  Object.defineProperty(A, "S", { get: () => S, set: (v) => { S = v; } });
  Object.defineProperty(A, "HOSTS", { get: () => HOSTS, set: (v) => { HOSTS = v; } });
  A.INFO = null;
  A.DEFAULT_CITY = null;
  A.ui = {
    view: "home",
    quran: { openSurah: null, scrollAyah: null, filter: "all", query: "", hide: false, revealed: {}, playing: null, loading: false, auto: false },
    protect: { busy: null },
    focusMinutes: 25,
    habits: { adding: false, form: { emoji: "📖", days: [], name: "", time: "", quranLinked: false } },
    pendingConfirm: null,
  };
  A.focusFinishing = false;
  A.lockExpiring = false;

  // -------------------------------------------------------------------------
  // Icons (inline SVG paths)
  // -------------------------------------------------------------------------
  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
    book: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    "shield-off": '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9.5 9.5 5 5"/><path d="m14.5 9.5-5 5"/>',
    "check-circle": '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>',
    sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/>',
    "bell-off": '<path d="M8.7 3.6A6 6 0 0 1 18 8c0 3.2.6 5.3 1.4 6.6"/><path d="M6 8c0 7-3 8-3 8h13"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/><path d="m2 2 20 20"/>',
    volume: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
    volume2: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/>',
    pause: '<rect x="6" y="4" width="4.2" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="13.8" y="4" width="4.2" height="16" rx="1" fill="currentColor" stroke="none"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
    square: '<rect x="5" y="5" width="14" height="14" rx="3"/>',
    bookmark: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/>',
    "bookmark-filled": '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" fill="currentColor"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    "chevron-left": '<path d="m15 18-6-6 6-6"/>',
    "chevron-right": '<path d="m9 18 6-6-6-6"/>',
    "arrow-left": '<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',
    "arrow-right": '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/>',
    check: '<path d="m4.5 12.5 5 5 10-11"/>',
    sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8 6 18M18 6l1.8-1.8"/>',
    moon: '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11Z"/>',
    "moon-star": '<path d="M19 14.5A8 8 0 1 1 9.5 5a6.5 6.5 0 0 0 9.5 9.5Z"/><path d="M18 3v4M16 5h4"/>',
    monitor: '<rect x="2.5" y="4" width="19" height="13" rx="2.5"/><path d="M8 21h8M12 17v4"/>',
    sparkles: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    unlock: '<rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>',
    timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 10v3.5l2.5 2M9 2.5h6M12 2.5V6"/>',
    flame: '<path d="M12 22c4 0 7-2.9 7-7 0-3-1.8-5.4-4.2-7.6-.4 1.6-1.3 2.8-2.8 3.6C12 8 10.5 5 8 2c-.2 3.2-1.8 5.2-3 7.2C4.3 10.5 5 12.3 5 15c0 4.1 3 7 7 7Z"/>',
    star: '<path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.3L12 17.1l-5.7 3.1 1.2-6.3L2.8 9.5l6.4-.8z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.2"/>',
    alert: '<path d="M10.3 3.8 2.2 17.5A2 2 0 0 0 4 20.5h16a2 2 0 0 0 1.8-3L13.7 3.8a2 2 0 0 0-3.4 0Z"/><path d="M12 9.5v4.5M12 17.2v.2"/>',
    heart: '<path d="M12 20.5s-8-4.8-8-10.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 3.1c0 5.6-8 10.4-8 10.4Z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18Z"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 15.5-6.3L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 21v-5h5"/>',
    external: '<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/>',
    sunrise: '<path d="M12 3v5M5.6 10.6 7 12M18.4 10.6 17 12M2 18h20M4.5 14.5a7.5 7.5 0 0 1 15 0"/><path d="m9 6 3-3 3 3"/>',
    sunset: '<path d="M12 8V3M5.6 10.6 7 12M18.4 10.6 17 12M2 18h20M4.5 14.5a7.5 7.5 0 0 1 15 0"/><path d="m9 5 3 3 3-3"/>',
    headphones: '<path d="M4 14a8 8 0 0 1 16 0"/><path d="M4 14v4a2 2 0 0 0 2 2h1v-6H6a2 2 0 0 0-2 2Zm16 0v4a2 2 0 0 1-2 2h-1v-6h1a2 2 0 0 1 2 2Z"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    "eye-off": '<path d="M3 3l18 18"/><path d="M10.6 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.5 6.7C3.6 8.7 2 12 2 12s3.6 7 10 7a9.8 9.8 0 0 0 4-.8"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h11l-1.8 3.5L16 11H5"/>',
    "map-pin": '<path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.1" fill="currentColor"/><circle cx="16" cy="16" r="1.1" fill="currentColor"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/>',
    power: '<path d="M12 3v9"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0"/>',
    "file-text": '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    "volume-x": '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m16 9 5 5M21 9l-5 5"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="m7 22-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
    wifi: '<path d="M2 8.5a16 16 0 0 1 20 0"/><path d="M5.5 12.5a10.5 10.5 0 0 1 13 0"/><path d="M9 16.5a5.2 5.2 0 0 1 6 0"/><circle cx="12" cy="20" r="1" fill="currentColor"/>',
    "check-square": '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 12 2.8 2.8L16 9"/>',
  };
  A.icon = function (name, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra ? " " + extra : "") + ">" + (ICONS[name] || "") + "</svg>";
  };
  A.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  };
  A.clone = (o) => JSON.parse(JSON.stringify(o));

  // -------------------------------------------------------------------------
  // Store helpers
  // -------------------------------------------------------------------------
  A.emptyCats = () => ({ adult: false, gambling: false, social: false, safesearch: false, custom: [] });
  A.normalizeDomain = function (input) {
    if (typeof input !== "string") return "";
    let d = input.trim().toLowerCase().replace(/^[a-z]+:\/\//, "").replace(/^www\./, "");
    d = d.split(/[/?#]/)[0].split(":")[0];
    if (!d || d.length > 253) return "";
    if (!/^[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?)+$/.test(d)) return "";
    if (/^\d+\.\d+\.\d+\.\d+$/.test(d)) return "";
    return d;
  };
  A.normalizeCats = function (c) {
    const out = A.emptyCats();
    c = c || {};
    for (const k of A.CAT_KEYS) out[k] = !!c[k];
    const seen = new Set();
    for (const raw of Array.isArray(c.custom) ? c.custom : []) {
      const d = A.normalizeDomain(raw);
      if (d && !seen.has(d)) { seen.add(d); out.custom.push(d); }
    }
    out.custom.sort();
    return out;
  };
  A.normalizeExe = function (raw) {
    let e = String(raw || "").trim().toLowerCase().replace(/^.*[\\/]/, "");
    if (!e) return "";
    if (!e.endsWith(".exe")) e += ".exe";
    if (!/^[a-z0-9._-]+\.exe$/.test(e) || e === ".exe") return "";
    return e;
  };
  A.hasAnyCats = (c) => !!c && (A.CAT_KEYS.some((k) => c[k]) || (Array.isArray(c.custom) && c.custom.length > 0));
  A.sameCats = function (a, b) {
    a = A.normalizeCats(a); b = A.normalizeCats(b);
    return A.CAT_KEYS.every((k) => a[k] === b[k]) && a.custom.join(",") === b.custom.join(",");
  };
  A.unionCats = function (a, b) {
    a = A.normalizeCats(a); b = A.normalizeCats(b);
    const out = A.emptyCats();
    for (const k of A.CAT_KEYS) out[k] = a[k] || b[k];
    out.custom = Array.from(new Set([...a.custom, ...b.custom])).sort();
    return out;
  };
  A.isReduction = function (from, to) {
    from = A.normalizeCats(from); to = A.normalizeCats(to);
    if (A.CAT_KEYS.some((k) => from[k] && !to[k])) return true;
    return from.custom.some((d) => !to.custom.includes(d));
  };

  // -------------------------------------------------------------------------
  // Cities, date and time formatting
  // -------------------------------------------------------------------------
  A.city = function () {
    const id = S && S.settings && S.settings.cityId;
    return CITIES.find((c) => c.id === id) || CITIES.find((c) => c.id === A.DEFAULT_CITY) || CITIES[0];
  };
  A.tz = () => A.city().tz || "UTC";
  A.pad = (n) => String(n).padStart(2, "0");
  A.localDateKey = (d) => d.getFullYear() + "-" + A.pad(d.getMonth() + 1) + "-" + A.pad(d.getDate());
  A.habitDayKey = () => A.localDateKey(new Date());
  A.cityDateKey = (d) => PT.dateKey(d || new Date(), A.tz());
  A.schedule = function (now) {
    const s = S.settings;
    return PT.getSchedule(A.city(), now || new Date(), { method: s.method, asr: s.asr });
  };
  A.fmtTime = (date) => PT.formatTime(date, A.tz());
  A.fmtHMS = function (ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
    return A.pad(h) + ":" + A.pad(m) + ":" + A.pad(s);
  };
  A.fmtMS = function (ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
    return (h > 0 ? h + "h " + A.pad(m) + "m" : m + "m " + A.pad(s) + "s");
  };
  A.fmtCompact = function (ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60);
    if (h > 0) return h + "h " + m + "m";
    if (m > 0) return m + "m";
    return total + "s";
  };
  A.fmtMinWords = function (ms) {
    const min = Math.max(1, Math.ceil(ms / 60000));
    if (min >= 60) {
      const h = Math.floor(min / 60), m = min % 60;
      return h + " hour" + (h > 1 ? "s" : "") + (m ? " " + m + " min" : "");
    }
    return min + " minute" + (min > 1 ? "s" : "");
  };
  A.fmtHHMM = function (hhmm) {
    const m = /^(\d{1,2}):(\d{2})/.exec(String(hhmm || ""));
    if (!m) return "";
    let h = parseInt(m[1], 10);
    const min = m[2];
    const ap = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return h + ":" + min + " " + ap;
  };
  A.dayNameFull = (i) => ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][i];

  A.habitDue = function (h, date) {
    if (!h) return false;
    if (!Array.isArray(h.days) || h.days.length === 0) return true;
    return h.days.includes((date || new Date()).getDay());
  };
  A.habitStreak = function (h, now) {
    const base = now ? new Date(now.getTime()) : new Date();
    base.setHours(12, 0, 0, 0);
    const log = (h && h.log) || {};
    let streak = 0;
    if (!log[A.localDateKey(base)]) base.setDate(base.getDate() - 1);
    for (let i = 0; i < 3660; i++) {
      if (log[A.localDateKey(base)]) { streak++; base.setDate(base.getDate() - 1); }
      else break;
    }
    return streak;
  };

  // -------------------------------------------------------------------------
  // Theme
  // -------------------------------------------------------------------------
  A.applyTheme = function () {
    const pref = (S && S.settings.theme) || "dark";
    let resolved = pref;
    if (pref === "auto") {
      resolved = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    }
    document.documentElement.dataset.theme = resolved === "light" ? "light" : "dark";
  };
  if (window.matchMedia) {
    try {
      window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => {
        if (S && S.settings.theme === "auto") A.applyTheme();
      });
    } catch (e) {}
  }

  // -------------------------------------------------------------------------
  // Saving
  // -------------------------------------------------------------------------
  let saveTimer = null;
  A.save = function () {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { A.saveNow(); }, 160);
  };
  A.saveNow = async function () {
    clearTimeout(saveTimer);
    saveTimer = null;
    if (!S) return { ok: false };
    try {
      return await window.aman.setStore(S);
    } catch (e) {
      console.error("save failed", e);
      return { ok: false, error: String(e) };
    }
  };

  // -------------------------------------------------------------------------
  // Toasts
  // -------------------------------------------------------------------------
  A.toast = function (msg, kind) {
    const root = document.getElementById("toast-root");
    if (!root) return;
    kind = kind || "ok";
    const el = document.createElement("div");
    el.className = "toast " + (kind === "err" ? "err" : kind === "info" ? "info" : "");
    el.innerHTML = A.icon(kind === "err" ? "alert" : kind === "info" ? "info" : "check-circle") + "<div>" + A.esc(msg) + "</div>";
    root.appendChild(el);
    while (root.children.length > 4) root.removeChild(root.firstChild);
    setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 240);
    }, 4200);
  };

  // -------------------------------------------------------------------------
  // Modal
  // -------------------------------------------------------------------------
  A.closeModal = function () {
    const root = document.getElementById("modal-root");
    if (root) root.innerHTML = "";
    A.ui.pendingConfirm = null;
  };
  A.modal = function (innerHtml) {
    const root = document.getElementById("modal-root");
    if (!root) return;
    root.innerHTML = '<div class="modal-backdrop" data-action="modal-backdrop"><div class="modal" role="dialog" aria-modal="true">' + innerHtml + "</div></div>";
  };
  A.confirm = function ({ title, body, confirmLabel, danger, onConfirm }) {
    A.ui.pendingConfirm = onConfirm || null;
    A.modal(
      '<div class="modal-title">' + A.esc(title) + "</div>" +
      '<div class="modal-body">' + body + "</div>" +
      '<div class="modal-actions">' +
      '<button class="btn ghost" data-action="modal-close">Cancel</button>' +
      '<button class="btn ' + (danger ? "danger" : "primary") + '" data-action="modal-confirm">' + A.esc(confirmLabel || "Confirm") + "</button>" +
      "</div>"
    );
  };
  A.actions["modal-close"] = () => A.closeModal();
  A.actions["modal-backdrop"] = (el, e) => { if (e.target === el) A.closeModal(); };
  A.actions["modal-confirm"] = async () => {
    const fn = A.ui.pendingConfirm;
    A.closeModal();
    if (fn) await fn();
  };

  // -------------------------------------------------------------------------
  // Views / router
  // -------------------------------------------------------------------------
  A.render = function (opts) {
    opts = opts || {};
    const main = document.getElementById("main");
    const view = document.getElementById("view");
    if (!main || !view) return;
    const prevScroll = main.scrollTop;
    const fn = A.views[A.ui.view] || A.views.home;
    view.innerHTML = fn();
    document.querySelectorAll("#nav .nav-item").forEach((b) => {
      b.classList.toggle("active", b.dataset.view === A.ui.view);
    });
    const sv = document.getElementById("side-version");
    if (sv && A.INFO) sv.textContent = A.INFO.version || "1.0.0";
    A.updateSideCard();
    main.scrollTop = opts.top ? 0 : prevScroll;
    if (opts.scrollAyah) {
      const target = document.getElementById("ayah-" + opts.scrollAyah);
      if (target) setTimeout(() => target.scrollIntoView({ block: "center" }), 30);
    }
    const after = A.afterRender[A.ui.view];
    if (after) after(opts);
  };

  A.navigate = function (view, opts) {
    opts = opts || {};
    if (A.ui.view === "quran" && view !== "quran" && A.quran && A.quran.stopAll) A.quran.stopAll();
    A.ui.view = view;
    A.render(Object.assign({ top: true }, opts));
  };

  A.actions.nav = function (el) {
    const view = el.dataset.view;
    if (view === "quran") {
      if (A.quran && A.quran.stopAll) A.quran.stopAll();
      A.ui.quran.openSurah = null;
      A.ui.quran.scrollAyah = null;
    }
    if (view !== "quran" && A.ui.view === "quran" && A.quran && A.quran.stopAll) A.quran.stopAll();
    A.navigate(view);
  };

  // -------------------------------------------------------------------------
  // Sidebar live card
  // -------------------------------------------------------------------------
  A.updateSideCard = function (now) {
    const box = document.getElementById("side-next");
    if (!box || !S) return;
    now = now || new Date();
    try {
      const sched = A.schedule(now);
      const next = sched.next;
      const p = S.protection;
      const focusActive = !!(p.focus && p.focus.activeUntil && p.focus.activeUntil > now.getTime());
      const lockPending = !!(p.lockPendingUntil && p.lockPendingUntil > now.getTime());
      let cls = "", status = "Protection off";
      if (focusActive) { cls = "focus"; status = "Focus session · " + A.fmtCompact(p.focus.activeUntil - now.getTime()); }
      else if (lockPending) { cls = "warn"; status = "Pause scheduled · " + A.fmtCompact(p.lockPendingUntil - now.getTime()); }
      else if (HOSTS.active) { cls = "on"; status = "Protection active"; }
      box.innerHTML =
        '<div class="side-next-label"><span>Next prayer</span><span>' + (next.day === "tomorrow" ? "Tomorrow" : "Today") + "</span></div>" +
        '<div class="side-next-name"><b>' + A.esc(next.name) + '</b><span class="ar">' + A.esc(next.arabic) + "</span></div>" +
        '<div class="side-next-row"><span class="side-next-time">' + A.esc(A.fmtTime(next.date)) + " · " + A.esc(next.hint) + '</span><span class="side-countdown">' + A.fmtCompact(sched.msLeft) + "</span></div>" +
        '<div class="side-status ' + cls + '"><span class="side-status-dot"></span><span>' + A.esc(status) + "</span></div>";
    } catch (e) {
      box.innerHTML = "";
    }
  };

  // -------------------------------------------------------------------------
  // Chime (Web Audio — soft bell, no external files needed)
  // -------------------------------------------------------------------------
  let audioCtx = null;
  A.playChime = function () {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = audioCtx || new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const t0 = audioCtx.currentTime + 0.03;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const start = t0 + i * 0.22;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.16, start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.5);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + 1.6);
      });
    } catch (e) {}
  };

  // -------------------------------------------------------------------------
  // Global event delegation
  // -------------------------------------------------------------------------
  document.addEventListener("click", (e) => {
    const el = e.target.closest && e.target.closest("[data-action]");
    if (!el) return;
    const action = el.dataset.action;
    const fn = A.actions[action];
    if (!fn) return;
    if (el.tagName === "A") e.preventDefault();
    try {
      const r = fn(el, e);
      if (r && typeof r.catch === "function") r.catch((err) => { console.error(action, err); A.toast("Something went wrong: " + err.message, "err"); });
    } catch (err) {
      console.error(action, err);
      A.toast("Something went wrong: " + err.message, "err");
    }
  });
  document.addEventListener("input", (e) => {
    const el = e.target;
    if (!el || !el.dataset) return;
    const key = el.dataset.input;
    if (key && A.inputs[key]) {
      try { A.inputs[key](el.value, el, e); } catch (err) { console.error("input " + key, err); }
    }
  });
  document.addEventListener("change", (e) => {
    const el = e.target;
    if (!el || !el.dataset) return;
    const key = el.dataset.change;
    if (key && A.changes[key]) {
      try { A.changes[key](el.value, el, e); } catch (err) { console.error("change " + key, err); A.toast("Something went wrong: " + err.message, "err"); }
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (document.getElementById("modal-root") && document.getElementById("modal-root").children.length) { A.closeModal(); return; }
    }
    if ((e.key === "Enter" || e.key === " ") && e.target && e.target.matches && e.target.matches('[role="button"][data-action]')) {
      e.preventDefault();
      e.target.click();
    }
  });

  // -------------------------------------------------------------------------
  // Main ticker
  // -------------------------------------------------------------------------
  function tick() {
    if (!S) return;
    const now = new Date();
    A.updateSideCard(now);
    if (A.ui.view === "home" && A.home && A.home.tick) A.home.tick(now);
    if (A.protect && A.protect.tick) A.protect.tick(now);
  }

  // -------------------------------------------------------------------------
  // Boot
  // -------------------------------------------------------------------------
  A.boot = async function () {
    try {
      const state = await window.aman.getState();
      S = state.store;
      HOSTS = state.hosts || { active: false, entries: 0 };
      A.INFO = state.info || {};
      A.DEFAULT_CITY = state.defaultCityId || null;
      if (!S.protection.desired) S.protection.desired = A.normalizeCats({ gambling: true });
      S.protection.desired = A.normalizeCats(S.protection.desired);
      if (!S.protection.focus) S.protection.focus = { activeUntil: null, minutes: 25, blockApps: true, blockSocial: false, prevApplied: null };
      if (!S.protection.focus.prevApplied) S.protection.focus.prevApplied = null;
      A.ui.focusMinutes = Math.max(5, Math.min(180, parseInt(S.protection.focus.minutes, 10) || 25));
      A.applyTheme();
      document.querySelectorAll(".nav-ico[data-ico]").forEach((el) => { el.innerHTML = A.icon(el.dataset.ico); });

      // Sync current hosts state with store's applied snapshot.
      if (!HOSTS.active && A.hasAnyCats(S.protection.applied)) {
        S.protection.applied = A.emptyCats();
        S.protection.appliedAt = null;
        A.save();
      }

      if (window.aman.onStoreUpdated) {
        window.aman.onStoreUpdated((remote) => {
          if (!remote) return;
          if (A.focusFinishing) return;
          S = remote;
          if (!S.protection.desired) S.protection.desired = A.normalizeCats({ gambling: true });
          S.protection.desired = A.normalizeCats(S.protection.desired);
          if (!S.protection.focus) S.protection.focus = { activeUntil: null, minutes: 25, blockApps: true, blockSocial: false, prevApplied: null };
          if (!S.protection.focus.prevApplied) S.protection.focus.prevApplied = null;
          if (!S.protection.focus.minutes) S.protection.focus.minutes = 25;
          A.ui.focusMinutes = Math.max(5, Math.min(180, parseInt(S.protection.focus.minutes, 10) || 25));
          A.applyTheme();
          const ae = document.activeElement;
          const typing = ae && (ae.tagName === "TEXTAREA" || (ae.tagName === "INPUT" && !["button", "checkbox", "radio", "range"].includes(ae.type)));
          if (!typing && !document.querySelector("#modal-root .modal")) A.render();
        });
      }
      if (window.aman.onPlayChime) window.aman.onPlayChime(() => A.playChime());
      if (window.aman.onPrayerTime) {
        window.aman.onPrayerTime((info) => {
          if (!info) return;
          A.toast("It's time for " + info.name + " " + (info.arabic || "") + " · " + (info.timeText || ""), "info");
          if (A.ui.view === "home") A.render();
        });
      }
      if (window.aman.onNavigate) window.aman.onNavigate((view) => { if (A.views[view]) A.navigate(view); });
      if (window.aman.onRecalc) {
        window.aman.onRecalc(() => {
          if (A.protect && A.protect.finishFromMain) A.protect.finishFromMain();
        });
      }

      if (A.quran && A.quran.init) A.quran.init();
      if (A.habits && A.habits.init) A.habits.init();
      if (A.protect && A.protect.init) await A.protect.init();

      A.render({ top: true });
      tick();
      setInterval(tick, 1000);

      if (window.aman.ready) window.aman.ready({ view: A.ui.view, surahs: QURAN.length, cities: CITIES.length, hosts: HOSTS.active });
    } catch (e) {
      console.error("boot failed", e);
      if (window.aman && window.aman.reportError) window.aman.reportError("boot failed: " + (e && e.stack ? e.stack : e));
      const view = document.getElementById("view");
      if (view) view.innerHTML = '<div class="empty-state">' + A.icon("alert") + "<b>Could not start Aman</b><span>" + A.esc(e && e.message ? e.message : String(e)) + "</span></div>";
    }
  };
})();
