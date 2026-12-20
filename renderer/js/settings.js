/* Aman renderer — Settings view: profile, location, calculation, notifications, appearance, startup, data */
(function () {
  "use strict";
  const A = window.A;
  const esc = A.esc, icon = A.icon;
  const PRAYER_KEYS = [["fajr", "Fajr"], ["dhuhr", "Dhuhr"], ["asr", "Asr"], ["maghrib", "Maghrib"], ["isha", "Isha"]];
  const TRUE_BY_DEFAULT = new Set(["notifications", "fullscreenReminder", "chime", "closeToTray", "showTranslation", "autoContinueAudio"]);
  let CITY_GROUPS = null;

  function boolSetting(key) {
    const v = A.S.settings[key];
    return TRUE_BY_DEFAULT.has(key) ? v !== false : !!v;
  }
  function isOn(key) { return boolSetting(key); }

  function cityGroups() {
    if (CITY_GROUPS) return CITY_GROUPS;
    const map = new Map();
    for (const c of A.CITIES) {
      if (!map.has(c.country)) map.set(c.country, []);
      map.get(c.country).push(c);
    }
    CITY_GROUPS = Array.from(map.entries())
      .map(([country, list]) => ({ country, cities: list.slice().sort((a, b) => a.name.localeCompare(b.name)) }))
      .sort((a, b) => a.country.localeCompare(b.country));
    return CITY_GROUPS;
  }
  function cityOptions(selectedId) {
    return cityGroups()
      .map((g) => '<optgroup label="' + esc(g.country) + '">' + g.cities.map((c) => '<option value="' + esc(c.id) + '" ' + (c.id === selectedId ? "selected" : "") + ">" + esc(c.name) + "</option>").join("") + "</optgroup>")
      .join("");
  }

  function switchBtn(action, key, on, label, disabled) {
    return '<button class="switch ' + (on ? "on" : "") + '" data-action="' + action + '" data-key="' + key + '" role="switch" aria-checked="' + (on ? "true" : "false") + '" aria-label="' + esc(label) + '" ' + (disabled ? "disabled" : "") + "></button>";
  }

  function previewHtml() {
    const sched = A.schedule(new Date());
    return sched.today.list
      .map((p) => '<div class="pp-cell"><span class="pp-name">' + esc(p.name) + '</span><span class="pp-time">' + esc(A.fmtTime(p.date)) + "</span></div>")
      .join("");
  }

  A.views.settings = function () {
    const S = A.S;
    const st = S.settings;
    const city = A.city();
    const fs = Math.max(24, Math.min(52, parseInt(st.quranFontSize, 10) || 34));
    const methods = A.PT.METHODS;
    const asr = st.asr === "Hanafi" ? "Hanafi" : "Standard";
    const theme = ["auto", "dark", "light"].includes(st.theme) ? st.theme : "dark";
    const notifOn = isOn("notifications");
    const pp = st.perPrayer || {};
    const version = A.INFO && A.INFO.version ? A.INFO.version : "1.0.0";
    const electron = A.INFO && A.INFO.electron ? A.INFO.electron : "";
    const userData = A.INFO && A.INFO.userData ? A.INFO.userData : "";

    return (
      '<div class="view-head">' +
      '<div><h1 class="view-title">Settings</h1><div class="view-sub">Make Aman yours — your city, prayer calculation, reminders, appearance and this PC\'s startup behaviour.</div></div>' +
      '<div class="view-actions"><span class="chip accent">' + icon("map-pin") + esc(city.name) + "</span></div>" +
      "</div>" +
      '<div class="settings-grid">' +

      // LEFT COLUMN
      '<div class="set-col">' +

      '<article class="card">' +
      '<div class="card-head"><div class="card-title"><span class="ct-ico">' + icon("user") + '</span>Profile &amp; location</div></div>' +
      '<div class="set-field"><label class="set-label" for="profile-name">Your name</label><input class="input" id="profile-name" type="text" maxlength="40" placeholder="Used for the greeting on Home" value="' + esc(S.profile && S.profile.name ? S.profile.name : "") + '" data-input="profile-name" data-change="profile-name" autocomplete="off" spellcheck="false" /></div>' +
      '<div class="set-field"><label class="set-label" for="city-select">City for prayer times</label>' +
      '<select class="select" id="city-select" data-change="setting-city">' + cityOptions(city.id) + "</select>" +
      '<div class="set-desc">' + esc(city.name) + ", " + esc(city.country) + " · " + A.CITIES.length + " cities in " + cityGroups().length + " countries · timezone <b>" + esc(city.tz) + "</b>. Prayer times are calculated offline from your city's coordinates — no GPS or location permission is used.</div>" +
      "</div></article>" +

      '<article class="card">' +
      '<div class="card-head"><div class="card-title"><span class="ct-ico gold">' + icon("clock") + '</span>Prayer calculation</div><span class="card-sub">' + esc(city.name) + "</span></div>" +
      '<div class="set-field"><label class="set-label" for="method-select">Calculation method</label><select class="select" id="method-select" data-change="setting-method">' +
      Object.keys(methods).map((k) => '<option value="' + k + '" ' + (st.method === k ? "selected" : "") + ">" + esc(methods[k].label) + "</option>").join("") +
      "</select></div>" +
      '<div class="set-row"><div><div class="set-label">Asr juristic method</div><div class="set-desc">Hanafi uses a later Asr time (shadow twice the object\'s length).</div></div>' +
      '<div class="segmented" role="group" aria-label="Asr method">' +
      ["Standard", "Hanafi"].map((v) => '<button class="seg-btn ' + (asr === v ? "on" : "") + '" data-action="set-asr" data-value="' + v + '">' + v + "</button>").join("") +
      "</div></div>" +
      '<div class="divider"></div>' +
      '<div class="form-label" style="margin-bottom:8px">Today in ' + esc(city.name) + '</div>' +
      '<div class="prayer-preview" id="prayer-preview">' + previewHtml() + "</div>" +
      '<div class="note" style="margin-top:12px">' + icon("info") + "<div>Times are computed on your PC with standard solar equations. Small differences of a minute or two from your local mosque are normal. Fajr and Isha use the angles of the chosen method; Maghrib is sunset.</div></div>" +
      "</article>" +

      '<article class="card">' +
      '<div class="card-head"><div class="card-title"><span class="ct-ico gold">' + icon("sparkles") + '</span>Appearance &amp; Quran</div></div>' +
      '<div class="set-row"><div><div class="set-label">Theme</div><div class="set-desc">Auto follows your Windows app mode.</div></div>' +
      '<div class="segmented" role="group" aria-label="Theme">' +
      [["auto", "Auto", "monitor"], ["dark", "Dark", "moon"], ["light", "Light", "sun"]].map(([v, label, ico]) => '<button class="seg-btn ' + (theme === v ? "on" : "") + '" data-action="set-theme" data-theme="' + v + '">' + label + "</button>").join("") +
      "</div></div>" +
      '<div class="set-field"><div class="set-label">Arabic Quran font size</div>' +
      '<div class="slider-row"><button class="font-btn" data-action="quran-font-minus" aria-label="Smaller text">A−</button>' +
      '<input class="range" id="font-range" type="range" min="24" max="52" step="2" value="' + fs + '" data-input="font-size" data-change="font-size-commit" aria-label="Quran font size" />' +
      '<button class="font-btn" data-action="quran-font-plus" aria-label="Larger text">A+</button>' +
      '<span class="font-size-label" id="font-size-val">' + fs + "px</span></div>" +
      '<div style="margin-top:10px;padding:12px 16px;border-radius:14px;background:var(--surface-2);border:1px solid var(--border);text-align:center"><div id="quran-preview" lang="ar" dir="rtl" style="font-family:var(--font-arabic);font-size:' + fs + 'px;line-height:1.9;color:var(--text)">إِنَّ مَعَ الْعُسْرِ يُسْرًا</div></div>' +
      "</div>" +
      '<div class="set-row"><div><div class="set-label">Show English translation</div><div class="set-desc">Saheeh International translation under each ayah.</div></div>' + switchBtn("toggle-setting", "showTranslation", isOn("showTranslation"), "Show English translation") + "</div>" +
      '<div class="set-row"><div><div class="set-label">Auto-continue recitation</div><div class="set-desc">When an ayah finishes playing, continue to the next one (you can also toggle this in the reader).</div></div>' + switchBtn("toggle-setting", "autoContinueAudio", isOn("autoContinueAudio"), "Auto-continue recitation") + "</div>" +
      "</article>" +

      "</div>" +

      // RIGHT COLUMN
      '<div class="set-col">' +

      '<article class="card">' +
      '<div class="card-head"><div class="card-title"><span class="ct-ico">' + icon("bell") + '</span>Notifications &amp; reminders</div><span class="chip ' + (notifOn ? "accent" : "") + '">' + (notifOn ? "On" : "Off") + "</span></div>" +
      '<div class="set-row" style="padding-top:0"><div><div class="set-label">Enable prayer &amp; habit notifications</div><div class="set-desc">Windows notifications while Aman is running, including in the tray.</div></div>' + switchBtn("toggle-setting", "notifications", notifOn, "Enable notifications") + "</div>" +
      '<div class="set-field"><div class="set-label">Notify me at prayer time for</div><div class="prayer-checks">' +
      PRAYER_KEYS.map(([k, label]) => '<button class="chip-btn ' + (pp[k] !== false ? "on" : "") + '" data-action="toggle-prayer-notify" data-key="' + k + '" aria-pressed="' + (pp[k] !== false ? "true" : "false") + '">' + label + "</button>").join("") +
      "</div></div>" +
      '<div class="set-row"><div><div class="set-label">Full-screen prayer reminder</div><div class="set-desc">When a prayer arrives, open a calm full-screen reminder with a verse. Mark the prayer as prayed right from it.</div></div>' + switchBtn("toggle-setting", "fullscreenReminder", isOn("fullscreenReminder"), "Full-screen prayer reminder") + "</div>" +
      '<div class="set-row"><div><div class="set-label">Chime at prayer time</div><div class="set-desc">A soft four-note chime is synthesized on your PC — no audio files are downloaded.</div></div>' + switchBtn("toggle-setting", "chime", isOn("chime"), "Chime at prayer time") + "</div>" +
      '<div class="preview-row" style="margin-top:14px">' +
      '<button class="btn sm ghost" data-action="test-reminder">' + icon("bell") + "Test reminder</button>" +
      '<button class="btn sm ghost" data-action="test-chime">' + icon("volume") + "Play chime</button>" +
      '<button class="btn sm ghost" data-action="preview-overlay">' + icon("eye") + "Preview block overlay</button>" +
      "</div></article>" +

      '<article class="card">' +
      '<div class="card-head"><div class="card-title"><span class="ct-ico">' + icon("monitor") + '</span>System &amp; startup</div></div>' +
      '<div class="set-row" style="padding-top:0"><div><div class="set-label">Start Aman when I sign in to Windows</div><div class="set-desc">Aman opens quietly so prayer reminders and app pausing are ready.</div></div>' + switchBtn("toggle-setting", "startWithWindows", isOn("startWithWindows"), "Start with Windows") + "</div>" +
      '<div class="set-row"><div><div class="set-label">Keep running in the system tray</div><div class="set-desc">When on, closing the window hides Aman to the tray so reminders and protection keep working. Use the tray menu or the button below to quit fully.</div></div>' + switchBtn("toggle-setting", "closeToTray", isOn("closeToTray"), "Keep running in the system tray") + "</div>" +
      '<div class="set-row"><div><div class="set-label">Quit Aman completely</div><div class="set-desc">Stops reminders, app pausing and the tray icon. Hosts-file protection stays in your hosts file until you turn it off.</div></div><button class="btn sm ghost" data-action="quit-app">' + icon("power") + "Quit</button></div>" +
      "</article>" +

      '<article class="card">' +
      '<div class="card-head"><div class="card-title"><span class="ct-ico gold">' + icon("sparkles") + '</span>About &amp; data</div><span class="chip">v' + esc(version) + "</span></div>" +
      '<div class="about-text"><b>Aman</b> <span class="ar">أمان</span> — a Muslim digital protector for Windows: prayer times and reminders, the Quran with translation and recitation, dhikr, daily habits, focus sessions and hosts-file protection, all in one calm desktop app. Your data stays on this PC.</div>' +
      '<div class="divider"></div>' +
      '<div class="kv"><span>Version</span><b>' + esc(version) + "</b></div>" +
      (electron ? '<div class="kv"><span>Electron</span><b>' + esc(electron) + "</b></div>" : "") +
      '<div class="kv"><span>Quran data</span><b>114 surahs · 6,236 ayahs</b></div>' +
      '<div class="kv"><span>Text &amp; translation</span><b>Tanzil Uthmani · Saheeh International via alquran.cloud</b></div>' +
      '<div class="kv"><span>Recitation</span><b>Mishary Rashid Alafasy · everyayah.com</b></div>' +
      '<div class="kv"><span>Your data folder</span><b>' + esc(userData) + "</b></div>" +
      '<div class="preview-row" style="margin-top:8px">' +
      '<button class="btn sm ghost" data-action="open-link" data-url="https://alquran.cloud">' + icon("external") + "alquran.cloud</button>" +
      '<button class="btn sm ghost" data-action="open-link" data-url="https://everyayah.com">' + icon("external") + "everyayah.com</button>" +
      "</div>" +
      '<div class="divider"></div>' +
      '<div class="set-desc"><b>Reset all data.</b> Clears your name, settings, prayer log, reading progress, bookmarks, dhikr count, habits and protection setup, and restores the Windows hosts file. This cannot be undone.</div>' +
      '<div class="danger-zone"><button class="btn danger sm" data-action="reset-data">' + icon("trash") + "Reset all data…</button></div>" +
      "</article>" +

      "</div></div>"
    );
  };

  // -------------------------------------------------------------------------
  // Inputs & changes
  // -------------------------------------------------------------------------
  A.inputs["profile-name"] = function (val) {
    A.S.profile.name = String(val).slice(0, 40);
    A.save();
  };
  A.changes["profile-name"] = function (val) {
    A.S.profile.name = String(val).trim().slice(0, 40);
    A.saveNow();
  };
  A.changes["setting-city"] = function (val) {
    const c = A.CITIES.find((x) => x.id === val);
    if (!c) return;
    A.S.settings.cityId = c.id;
    A.saveNow();
    A.render();
    A.toast("Prayer times now use " + c.name + ", " + c.country + ".", "info");
  };
  A.changes["setting-method"] = function (val) {
    if (!A.PT.METHODS[val]) return;
    A.S.settings.method = val;
    A.saveNow();
    A.render();
  };
  A.inputs["font-size"] = function (val) {
    const fs = Math.max(24, Math.min(52, parseInt(val, 10) || 34));
    A.S.settings.quranFontSize = fs;
    const label = document.getElementById("font-size-val");
    if (label) label.textContent = fs + "px";
    const prev = document.getElementById("quran-preview");
    if (prev) prev.style.fontSize = fs + "px";
    A.save();
  };
  A.changes["font-size-commit"] = function () {
    A.saveNow();
  };

  // -------------------------------------------------------------------------
  // Actions
  // -------------------------------------------------------------------------
  A.actions["set-asr"] = function (el) {
    A.S.settings.asr = el.dataset.value === "Hanafi" ? "Hanafi" : "Standard";
    A.saveNow();
    A.render();
  };
  A.actions["set-theme"] = function (el) {
    const t = el.dataset.theme;
    if (!["auto", "dark", "light"].includes(t)) return;
    A.S.settings.theme = t;
    A.applyTheme();
    A.saveNow();
    A.render();
  };
  A.actions["toggle-setting"] = async function (el) {
    const key = el.dataset.key;
    if (key === "startWithWindows") {
      const want = !boolSetting("startWithWindows");
      let actual = want;
      try {
        const r = await window.aman.setStartup(want);
        actual = !!(r && r.openAtLogin);
      } catch (e) { actual = false; }
      A.S.settings.startWithWindows = actual;
      await A.saveNow();
      A.render();
      if (actual !== want && want) A.toast("Windows did not confirm the startup entry. It usually works once Aman is packaged as an installed app.", "info");
      return;
    }
    if (!TRUE_BY_DEFAULT.has(key)) return;
    A.S.settings[key] = !boolSetting(key);
    await A.saveNow();
    A.render();
  };
  A.actions["toggle-prayer-notify"] = function (el) {
    const key = el.dataset.key;
    if (!["fajr", "dhuhr", "asr", "maghrib", "isha"].includes(key)) return;
    const pp = A.S.settings.perPrayer || (A.S.settings.perPrayer = { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true });
    pp[key] = pp[key] === false ? true : false;
    A.saveNow();
    A.render();
  };
  A.actions["test-reminder"] = function () {
    if (window.aman.testReminder) window.aman.testReminder();
    A.toast("Opening a full-screen prayer reminder preview…", "info");
  };
  A.actions["test-chime"] = function () {
    A.playChime();
    A.toast("Playing the chime preview.", "info");
  };
  A.actions["quit-app"] = function () {
    A.toast("Quitting Aman…", "info");
    setTimeout(() => { if (window.aman.quit) window.aman.quit(); }, 250);
  };
  A.actions["open-link"] = function (el) {
    if (window.aman.openExternal) window.aman.openExternal(el.dataset.url);
  };
  A.actions["reset-data"] = function () {
    A.confirm({
      title: "Reset all data?",
      body: "This erases <b>everything</b> Aman has saved on this PC — settings, prayer log, reading progress, bookmarks, dhikr, habits and protection choices — and restores the Windows hosts file to its original state.<br><br>This cannot be undone.",
      confirmLabel: "Erase everything",
      danger: true,
      onConfirm: async function () {
        if (A.quran && A.quran.stopAll) A.quran.stopAll();
        let res;
        try { res = await window.aman.resetData(); } catch (e) { res = { ok: false, error: e.message }; }
        if (!res || !res.ok) {
          A.render();
          if (res && res.cancelled) A.toast("Administrator permission is required to restore the hosts file before resetting. Nothing was erased.", "info");
          else A.toast("Could not reset data: " + ((res && res.error) || "unknown error"), "err");
          return;
        }
        A.S = res.store;
        if (!A.S.protection.desired) A.S.protection.desired = A.normalizeCats({ gambling: true });
        A.S.protection.desired = A.normalizeCats(A.S.protection.desired);
        try { A.HOSTS = await window.aman.hostsStatus(); } catch (e) { A.HOSTS = { active: false, entries: 0 }; }
        A.ui.protect.busy = null;
        A.ui.quran.openSurah = null;
        A.ui.quran.filter = "all";
        A.ui.quran.query = "";
        A.ui.habits.adding = false;
        A.ui.habits.form = { emoji: "📖", days: [], name: "", time: "", quranLinked: false };
        A.ui.focusMinutes = 25;
        A.focusFinishing = false;
        A.lockExpiring = false;
        A.applyTheme();
        await A.saveNow();
        A.render({ top: true });
        A.toast("All data reset. Protection is off and your hosts file is restored.", "ok");
      },
    });
  };
})();
