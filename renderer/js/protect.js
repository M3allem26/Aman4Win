/* Aman renderer — Protect view: hosts-file site blocking, commitment lock, focus sessions, app pausing */
(function () {
  "use strict";
  const A = window.A;
  const esc = A.esc, icon = A.icon;
  const CAT_META = {
    adult: { ico: "heart" },
    gambling: { ico: "dice" },
    social: { ico: "globe" },
    safesearch: { ico: "search" },
  };

  function ui() { return A.ui.protect; }
  function applied() { return A.normalizeCats(A.S.protection.applied); }
  function desired() { return A.normalizeCats(A.S.protection.desired); }
  function focus() { return A.S.protection.focus || (A.S.protection.focus = { activeUntil: null, minutes: 25, blockApps: true, blockSocial: false, prevApplied: null }); }
  function focusActive(nowMs) { const f = focus(); return !!(f.activeUntil && f.activeUntil > (nowMs || Date.now())); }
  function lockPending(nowMs) { const t = A.S.protection.lockPendingUntil; return !!(t && t > (nowMs || Date.now())); }
  function compareBase() {
    const f = focus();
    if (focusActive() && f.prevApplied) return A.normalizeCats(f.prevApplied);
    return applied();
  }
  function pendingCount() {
    const d = desired(), b = compareBase();
    let n = 0;
    for (const k of A.CAT_KEYS) if (d[k] !== b[k]) n++;
    n += d.custom.filter((x) => !b.custom.includes(x)).length + b.custom.filter((x) => !d.custom.includes(x)).length;
    return n;
  }
  function hasPending() { return pendingCount() > 0; }
  function busy() { return ui().busy; }
  function blockedLowerSet() { return new Set((A.S.protection.blockedApps || []).map((x) => String(x).toLowerCase())); }
  function customLowerSet() { return new Set((A.S.protection.customApps || []).map((x) => String(x).toLowerCase())); }

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  function renderView() {
    const S = A.S, p = S.protection;
    const nowMs = Date.now();
    const now = new Date(nowMs);
    const d = desired(), ap = applied();
    const f = focus();
    const foc = focusActive(nowMs);
    const lockPend = lockPending(nowMs);
    const hostOn = A.HOSTS.active;
    const bsy = busy();
    const pendN = pendingCount();
    const pend = pendN > 0;
    const socialBlockedByFocus = !!(foc && f.blockSocial);

    // Hero
    let heroCls = "", shieldCls = "", heroTitle, heroSub;
    if (foc) {
      heroCls = "focus"; shieldCls = "focus";
      heroTitle = "Focus session in progress";
      heroSub = A.fmtMinWords(f.activeUntil - nowMs) + " remaining · distracting apps are paused" + (f.blockSocial ? " · social media is temporarily blocked" : "");
    } else if (hostOn) {
      heroCls = "on"; shieldCls = "on";
      heroTitle = "You are protected";
      const names = A.CAT_KEYS.filter((k) => ap[k]).map((k) => A.BL.labels[k].name);
      if (ap.custom.length) names.push(ap.custom.length + " custom website" + (ap.custom.length === 1 ? "" : "s"));
      heroSub = (names.length ? names.join(" · ") : "Hosts rules are active") + " · " + A.HOSTS.entries + " entries live in your Windows hosts file.";
    } else {
      heroTitle = "Protection is off";
      heroSub = "Choose what to block below, then turn protection on. Windows will show an administrator (UAC) prompt to update your hosts file.";
    }

    const chips = [];
    if (foc && f.blockSocial) chips.push('<span class="chip gold">' + icon("globe") + "Social sites blocked by focus</span>");
    if (hostOn) {
      if (!foc) {
        for (const k of A.CAT_KEYS) if (ap[k]) chips.push('<span class="chip accent">' + icon("check") + esc(A.BL.labels[k].name) + "</span>");
        if (ap.custom.length) chips.push('<span class="chip accent">' + icon("globe") + ap.custom.length + " custom</span>");
      }
      chips.push('<span class="chip accent">' + icon("shield") + A.HOSTS.entries + " hosts entries</span>");
    } else {
      chips.push('<span class="chip">' + icon("file-text") + "Hosts file unmodified</span>");
    }
    if (pend && !foc) chips.push('<span class="chip gold">' + icon("info") + pendN + " unapplied change" + (pendN === 1 ? "" : "s") + "</span>");

    const applyDisabled = bsy || foc || !pend || lockPend || (hostOn ? false : !A.hasAnyCats(d));
    let applyLabel, applyIcon;
    if (bsy === "apply") { applyLabel = "Applying… approve UAC"; applyIcon = '<span class="spin-ico" style="display:inline-flex">' + icon("refresh") + "</span>"; }
    else if (hostOn && pend) { applyLabel = "Apply changes"; applyIcon = icon("shield"); }
    else if (hostOn) { applyLabel = "Protection up to date"; applyIcon = icon("check"); }
    else { applyLabel = "Turn on protection"; applyIcon = icon("shield"); }

    let heroActions =
      '<button class="btn ' + (hostOn && !pend ? "ghost" : "primary") + '" data-action="apply-protection" ' + (applyDisabled ? "disabled" : "") + ">" + applyIcon + " " + applyLabel + "</button>";
    if (foc) {
      heroActions += '<div class="pending-tag">' + icon("timer") + "End the focus session to change protection</div>";
    } else if (lockPend) {
      heroActions += '<div class="pending-tag">' + icon("lock") + "Protection pause scheduled</div>";
    } else if (hostOn) {
      heroActions +=
        '<button class="btn danger" data-action="turn-off-protection" ' + (bsy ? "disabled" : "") + ">" +
        (bsy === "off" ? '<span class="spin-ico" style="display:inline-flex">' + icon("refresh") + "</span> Turning off…" : icon("power") + " Turn off protection") +
        "</button>";
    }

    const lockBanner = lockPend
      ? '<div class="lock-banner" style="margin-bottom:16px">' +
        '<div class="lock-ico">' + icon("lock") + "</div>" +
        '<div class="lock-text"><div class="lock-title">Protection pause scheduled</div><div class="lock-sub">The commitment lock is holding your protection for a little while longer. You can still cancel.</div></div>' +
        '<div class="lock-count" id="lock-count">' + A.fmtMS(p.lockPendingUntil - nowMs) + "</div>" +
        '<button class="btn sm ghost" data-action="cancel-lock-pending">Cancel</button>' +
        "</div>"
      : "";

    // Categories card
    const catsDisabled = foc || bsy || lockPend;
    const catRows = A.CAT_KEYS.map((k) => {
      const meta = CAT_META[k];
      const forcedByFocus = k === "social" && socialBlockedByFocus;
      const shownOn = forcedByFocus ? true : !!d[k];
      const appliedPendingRemoval = hostOn && !foc && (compareBase()[k] && !d[k]);
      const count = k === "safesearch" ? A.BL.safesearch.length + " rules" : A.BL[k].length + " domains";
      return (
        '<div class="toggle-row">' +
        '<div class="t-ico">' + icon(meta.ico) + "</div>" +
        '<div class="t-body"><div class="t-name">' + esc(A.BL.labels[k].name) +
        (forcedByFocus ? ' <span class="chip gold">focus</span>' : "") +
        (appliedPendingRemoval ? ' <span class="chip gold">applied — pending removal</span>' : "") +
        '</div><div class="t-desc">' + esc(A.BL.labels[k].desc) + "</div></div>" +
        '<div class="t-side"><span class="t-count">' + count + "</span>" +
        '<button class="switch ' + (shownOn ? "on" : "") + '" data-action="toggle-category" data-key="' + k + '" role="switch" aria-checked="' + (shownOn ? "true" : "false") + '" aria-label="' + esc(A.BL.labels[k].name) + '" ' + (catsDisabled || forcedByFocus ? "disabled" : "") + "></button>" +
        "</div></div>"
      );
    }).join("");

    const customBox =
      '<div style="margin-top:14px">' +
      '<div class="form-label" style="margin-bottom:6px">Custom websites</div>' +
      '<textarea class="textarea" id="custom-domains" data-change="custom-domains" rows="4" spellcheck="false" autocomplete="off" placeholder="One domain per line, e.g.&#10;example.com&#10;games.example.org" ' +
      (catsDisabled ? "disabled" : "") + ">" + esc(d.custom.join("\n")) + "</textarea>" +
      '<div class="card-sub" style="margin-top:7px">' + (d.custom.length ? d.custom.length + " custom website" + (d.custom.length === 1 ? "" : "s") + " ready. " : "") +
      "Aman blocks each domain and its <b>www.</b> subdomain. Subdomains other than www are not included. Some apps and VPNs use their own DNS; see “How protection works”.</div>" +
      "</div>";

    // Commitment lock card
    const lockOpts = [5, 10, 15, 30, 60]
      .map((m) => '<option value="' + m + '" ' + ((parseInt(p.lockMinutes, 10) || 10) === m ? "selected" : "") + ">" + m + " minutes</option>")
      .join("");
    const lockCard =
      '<div class="lock-row">' +
      '<div class="t-ico">' + icon("lock") + "</div>" +
      '<div class="t-body"><div class="t-name">Commitment lock</div><div class="t-desc">When you turn protection off, Aman waits for the chosen time before applying it — space to reconsider an impulse. You can cancel while the countdown runs.</div></div>' +
      '<div class="t-side">' +
      '<select class="select sm" data-change="lock-minutes" aria-label="Lock duration" ' + (p.lockEnabled && !lockPend && !bsy ? "" : "disabled") + ">" + lockOpts + "</select>" +
      '<button class="switch gold ' + (p.lockEnabled ? "on" : "") + '" data-action="toggle-lock" role="switch" aria-checked="' + (p.lockEnabled ? "true" : "false") + '" aria-label="Commitment lock" ' + (lockPend || bsy ? "disabled" : "") + "></button>" +
      "</div></div>";

    // Focus card
    let focusBody;
    if (foc) {
      const left = f.activeUntil - nowMs;
      const totalMs = Math.max(1, (parseInt(f.minutes, 10) || 25) * 60000);
      const pct = Math.max(0, Math.min(100, (left / totalMs) * 100));
      const activeApps = [...blockedLowerSet()].length;
      focusBody =
        '<div class="focus-panel"><div><div class="focus-count" id="focus-count">' + A.fmtHMS(left) + '</div><div class="card-sub" style="margin-top:5px">remaining of ' + (parseInt(f.minutes, 10) || 25) + " minutes</div></div></div>" +
        '<div class="focus-bar"><div class="focus-bar-inner" id="focus-bar-inner" style="width:' + pct + '%"></div></div>' +
        '<div class="opt-row"><div><div class="t-name">Distracting apps paused</div><div class="t-desc">' + (activeApps ? activeApps + " selected app" + (activeApps === 1 ? "" : "s") + " will be minimized with a reminder overlay." : "No distracting apps are selected in the card beside this one.") + "</div></div><span class=\"chip accent\">Always on</span></div>" +
        '<div class="opt-row"><div><div class="t-name">Social media & streaming sites</div><div class="t-desc">' + (f.blockSocial ? "Temporarily added to your hosts file for this session. They are removed when the session ends." : "Not blocked for this session.") + "</div></div>" + (f.blockSocial ? '<span class="chip gold">Blocked</span>' : '<span class="chip">Off</span>') + "</div>" +
        '<button class="btn gold wide" style="margin-top:14px" data-action="stop-focus" ' + (bsy ? "disabled" : "") + ">" +
        (bsy === "focus-stop" ? '<span class="spin-ico" style="display:inline-flex">' + icon("refresh") + "</span> Ending session…" : icon("square") + " End focus session") +
        "</button>";
    } else {
      const mins = [15, 25, 45, 60, 90];
      const pref = Math.max(5, Math.min(180, parseInt(A.ui.focusMinutes, 10) || 25));
      focusBody =
        '<div class="pill-group">' + mins.map((m) => '<button class="pill-btn ' + (pref === m ? "on" : "") + '" data-action="focus-minutes" data-minutes="' + m + '" ' + (bsy ? "disabled" : "") + ">" + m + " min</button>").join("") + "</div>" +
        '<div class="opt-row"><div><div class="t-name">Pause distracting apps</div><div class="t-desc">Selected apps are minimized when they open and replaced with a reminder overlay with a verse.</div></div><span class="chip accent">Always on</span></div>' +
        '<div class="opt-row"><div><div class="t-name">Also block social media & streaming sites</div><div class="t-desc">Temporarily adds social platforms to your hosts file for this session. Windows asks for administrator approval when the session starts and when it ends.</div></div>' +
        '<button class="switch gold ' + (f.blockSocial ? "on" : "") + '" data-action="toggle-focus-social" role="switch" aria-checked="' + (f.blockSocial ? "true" : "false") + '" aria-label="Also block social sites during focus" ' + (bsy ? "disabled" : "") + "></button></div>" +
        '<button class="btn gold wide" style="margin-top:14px" data-action="start-focus" ' + (bsy ? "disabled" : "") + ">" +
        (bsy === "focus-start" ? '<span class="spin-ico" style="display:inline-flex">' + icon("refresh") + "</span> Starting session…" : icon("timer") + " Start focus · " + pref + " min") +
        "</button>";
    }

    // Apps card
    const appOn = !!p.appBlockEnabled || foc;
    const bSet = blockedLowerSet();
    const cSet = customLowerSet();
    const presetRows = A.APPS.presets
      .map((a) => {
        const on = bSet.has(a.exe.toLowerCase());
        return (
          '<button class="app-chip ' + (on ? "on" : "") + '" data-action="toggle-app" data-exe="' + esc(a.exe) + '" aria-pressed="' + (on ? "true" : "false") + '">' +
          '<span class="app-emoji">' + a.emoji + '</span><span class="app-name">' + esc(a.name) + '</span><span class="tick">' + icon("check") + "</span></button>"
        );
      })
      .join("");
    const customApps = p.customApps || [];
    const customAppList = customApps.length
      ? '<div class="custom-app-list">' + customApps.map((exe) => {
          const preset = A.APPS.presets.find((x) => x.exe.toLowerCase() === String(exe).toLowerCase());
          const label = preset ? preset.emoji + " " + preset.name : String(exe).replace(/\.exe$/i, "");
          return '<span class="custom-app-chip">' + esc(label) + '<button data-action="remove-custom-app" data-exe="' + esc(exe) + '" title="Remove ' + esc(label) + '" aria-label="Remove app">' + icon("x") + "</button></span>";
        }).join("") + "</div>"
      : "";

    return (
      '<div class="view-head">' +
      '<div><h1 class="view-title">Protection</h1><div class="view-sub">Block haram websites system-wide through your Windows hosts file, pause distracting apps and protect your time with focus sessions.</div></div>' +
      '<div class="view-actions"><span class="chip ' + (hostOn ? "accent" : "") + '">' + icon(hostOn ? "shield" : "shield-off") + (hostOn ? "Hosts active" : "Hosts inactive") + "</span></div>" +
      "</div>" +

      '<section class="protect-hero ' + heroCls + '">' +
      '<div class="shield-wrap ' + shieldCls + '">' + icon(foc ? "timer" : hostOn ? "shield" : "shield-off") + "</div>" +
      '<div class="protect-hero-body"><div class="protect-hero-title">' + esc(heroTitle) + '</div><div class="protect-hero-sub">' + esc(heroSub) + '</div><div class="protect-hero-chips">' + chips.join("") + "</div></div>" +
      '<div class="protect-hero-actions">' + heroActions + "</div>" +
      "</section>" +
      lockBanner +

      '<div class="protect-grid">' +
      '<div class="protect-col">' +

      // What to block
      '<article class="card">' +
      '<div class="card-head"><div class="card-title"><span class="ct-ico">' + icon("shield") + '</span>What to block</div><span class="card-sub">' + (foc ? "Locked during focus" : "Changes apply after you approve UAC") + "</span></div>" +
      catRows + customBox +
      "</article>" +

      // Commitment lock
      '<article class="card">' +
      '<div class="card-head"><div class="card-title"><span class="ct-ico gold">' + icon("lock") + "</span>Commitment lock</div>" + (p.lockEnabled ? '<span class="chip gold">On · ' + (parseInt(p.lockMinutes, 10) || 10) + " min delay</span>" : '<span class="chip">Off</span>') + "</div>" +
      lockCard +
      "</article>" +

      // Focus
      '<article class="card">' +
      '<div class="card-head"><div class="card-title"><span class="ct-ico ' + (foc ? "gold" : "") + '">' + icon("timer") + "</span>Focus session</div>" + (foc ? '<span class="chip gold">' + icon("timer") + "Active</span>" : '<span class="card-sub">Deep work, Quran or study</span>') + "</div>" +
      focusBody +
      "</article>" +

      "</div>" +
      '<div class="protect-col">' +

      // Distracting apps
      '<article class="card">' +
      '<div class="card-head"><div class="card-title"><span class="ct-ico">' + icon("monitor") + '</span>Distracting apps</div><span class="card-sub">' + (appOn ? (foc && !p.appBlockEnabled ? "Paused during focus" : "Pausing active") : "Off") + "</span></div>" +
      '<div class="lock-row" style="margin-bottom:4px">' +
      '<div class="t-ico">' + icon("bell-off") + "</div>" +
      '<div class="t-body"><div class="t-name">Pause distracting apps</div><div class="t-desc">While on, Aman checks for these apps every few seconds and minimizes them when they open, then shows a verse over the screen. “Close it for me” force-quits the app.</div></div>' +
      '<button class="switch ' + (appOn ? "on" : "") + '" data-action="toggle-appblock" role="switch" aria-checked="' + (appOn ? "true" : "false") + '" aria-label="Pause distracting apps" ' + (foc ? "disabled" : "") + "></button>" +
      "</div>" +
      '<div class="card-sub" style="margin:10px 0 8px">Selected apps · ' + bSet.size + " of " + A.APPS.presets.length + "</div>" +
      '<div class="app-grid">' + presetRows + "</div>" +
      '<div class="custom-app-row">' +
      '<input class="input" id="custom-app-input" type="text" placeholder="Add another app process, e.g. slack.exe" spellcheck="false" autocomplete="off" />' +
      '<button class="btn sm" data-action="add-custom-app">' + icon("plus") + "Add</button>" +
      "</div>" +
      customAppList +
      '<div class="note" style="margin-top:14px">' + icon("info") + "<div>During an active focus session, the selected apps above are paused even if this switch is off. Aman must be running (it can stay in the system tray).</div></div>" +
      "</article>" +

      // How it works
      '<article class="card">' +
      '<div class="card-head"><div class="card-title"><span class="ct-ico gold">' + icon("info") + "</span>How protection works</div></div>" +
      '<ul class="how-list">' +
      '<li><span class="hl-ico">' + icon("globe") + "</span><div><b>Websites — Windows hosts file.</b> Aman writes the selected domains as <code>0.0.0.0</code> entries between two marker lines in <code>" + esc(A.INFO && A.INFO.hostsPath ? A.INFO.hostsPath : "C:\\Windows\\System32\\drivers\\etc\\hosts") + "</code>. Existing lines are preserved, and turning protection off removes only Aman's block. Changing the hosts file needs administrator permission (UAC).</div></li>" +
      '<li><span class="hl-ico">' + icon("wifi") + "</span><div><b>Secure DNS (DoH) can bypass hosts filtering.</b> If a browser uses its own encrypted DNS, turn off “Use secure DNS” in that browser's settings, and disable any VPN or DoH app, so the hosts rules take effect.</div></li>" +
      '<li><span class="hl-ico">' + icon("monitor") + "</span><div><b>Apps — local watch.</b> Aman reads the running-process list every ~2.5 seconds. No browsing history, keystrokes or personal files are read, and nothing is uploaded.</div></li>" +
      '<li><span class="hl-ico">' + icon("lock") + "</span><div><b>Honest limits.</b> The hosts file is a strong speed bump, not a tamper-proof firewall. Someone with administrator rights can undo it. Aman's goal is to help you pause and choose deliberately.</div></li>" +
      "</ul>" +
      '<div class="preview-row"><button class="btn sm ghost" data-action="preview-overlay">' + icon("eye") + "Preview block overlay</button></div>" +
      "</article>" +

      "</div></div>"
    );
  }

  A.views.protect = renderView;

  // -------------------------------------------------------------------------
  // Hosts operations
  // -------------------------------------------------------------------------
  async function applyProtection() {
    const p = A.S.protection;
    if (busy()) return;
    if (focusActive()) { A.toast("Protection is locked while a focus session is running.", "info"); return; }
    if (lockPending()) { A.toast("A protection pause is already scheduled. Cancel it before applying changes.", "info"); return; }
    const cats = A.normalizeCats(p.desired);
    if (!A.hasAnyCats(cats)) {
      if (A.HOSTS.active) { A.actions["turn-off-protection"](); return; }
      A.toast("Choose at least one category or add a custom website first.", "info");
      return;
    }
    if (p.lockEnabled && A.HOSTS.active && A.isReduction(p.applied, cats)) {
      A.toast("Commitment lock is on. Adding protection is allowed, but removing blocked categories is not — use “Turn off protection” and wait for the countdown.", "info");
      return;
    }
    ui().busy = "apply";
    A.render();
    let res;
    try { res = await window.aman.applyHosts({ enabled: true, categories: cats }); }
    catch (e) { res = { ok: false, error: e.message }; }
    ui().busy = null;
    if (res && res.ok) {
      A.S.protection.desired = cats;
      A.S.protection.applied = A.normalizeCats(res.applied || (res.status && res.status.active ? cats : A.emptyCats()));
      A.S.protection.appliedAt = Date.now();
      A.S.protection.lockPendingUntil = null;
      A.HOSTS = res.status || { active: false, entries: 0 };
      await A.saveNow();
      A.render();
      if (A.HOSTS.active) A.toast("Protection applied · " + A.HOSTS.entries + " entries are now blocked in your hosts file.", "ok");
      else A.toast("The hosts file did not report any Aman entries after applying. Nothing is being blocked — check permissions and try again.", "err");
    } else {
      A.render();
      if (res && res.cancelled) A.toast("Administrator permission was cancelled. Nothing was changed.", "info");
      else A.toast("Could not apply protection: " + ((res && res.error) || "unknown error"), "err");
    }
  }

  async function performTurnOff() {
    if (ui().busy === "off") return;
    ui().busy = "off";
    A.render();
    let res;
    try { res = await window.aman.restoreHosts(); }
    catch (e) { res = { ok: false, error: e.message }; }
    ui().busy = null;
    const p = A.S.protection;
    if (res && res.ok) {
      A.HOSTS = res.status || { active: false, entries: 0 };
      p.applied = A.emptyCats();
      p.appliedAt = null;
      p.lockPendingUntil = null;
      p.desired = A.emptyCats();
      await A.saveNow();
      A.render();
      A.toast("Protection turned off. Your hosts file is restored.", "info");
    } else {
      p.lockPendingUntil = null;
      try { A.HOSTS = await window.aman.hostsStatus(); } catch (e) {}
      await A.saveNow();
      A.render();
      if (res && res.cancelled) A.toast("Administrator permission was cancelled. Protection is still on.", "err");
      else A.toast("Could not turn off protection: " + ((res && res.error) || "unknown error"), "err");
    }
  }

  A.actions["apply-protection"] = applyProtection;
  A.actions["turn-off-protection"] = function () {
    if (busy()) return;
    if (!A.HOSTS.active) { A.toast("Protection is already off.", "info"); return; }
    if (focusActive()) { A.toast("End the focus session before turning protection off.", "info"); return; }
    if (lockPending()) { A.toast("A protection pause is already scheduled. Cancel it first.", "info"); return; }
    const p = A.S.protection;
    if (p.lockEnabled) {
      const mins = Math.max(1, Math.min(180, parseInt(p.lockMinutes, 10) || 10));
      p.lockPendingUntil = Date.now() + mins * 60000;
      A.saveNow();
      A.render();
      A.toast("Commitment lock: protection will turn off in " + A.fmtMinWords(mins * 60000) + ". You can cancel during the wait.", "info");
      return;
    }
    performTurnOff();
  };
  A.actions["cancel-lock-pending"] = function () {
    if (busy()) return;
    A.S.protection.lockPendingUntil = null;
    A.saveNow();
    A.render();
    A.toast("Scheduled pause cancelled. Protection stays on.", "ok");
  };
  A.actions["toggle-lock"] = function () {
    if (busy() || lockPending()) return;
    const p = A.S.protection;
    p.lockEnabled = !p.lockEnabled;
    A.saveNow();
    A.render();
    A.toast(p.lockEnabled ? "Commitment lock on. Turning protection off will now wait " + (parseInt(p.lockMinutes, 10) || 10) + " minutes." : "Commitment lock off.", "info");
  };
  A.changes["lock-minutes"] = function (val) {
    if (lockPending()) return;
    A.S.protection.lockMinutes = Math.max(1, Math.min(180, parseInt(val, 10) || 10));
    A.saveNow();
    A.render();
  };

  // -------------------------------------------------------------------------
  // Categories
  // -------------------------------------------------------------------------
  A.actions["toggle-category"] = function (el) {
    if (busy() || focusActive() || lockPending()) return;
    const k = el.dataset.key;
    if (!A.CAT_KEYS.includes(k)) return;
    const p = A.S.protection;
    p.desired = desired();
    p.desired[k] = !p.desired[k];
    A.save();
    A.render();
  };
  A.changes["custom-domains"] = function (val) {
    if (busy() || focusActive() || lockPending()) return;
    const rawList = String(val || "").split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean);
    const valid = [], seen = new Set();
    let invalid = 0;
    for (const raw of rawList) {
      const d = A.normalizeDomain(raw);
      if (!d) { invalid++; continue; }
      if (!seen.has(d)) { seen.add(d); valid.push(d); }
    }
    valid.sort();
    const p = A.S.protection;
    p.desired = desired();
    p.desired.custom = valid;
    A.save();
    A.render();
    if (invalid) A.toast("Ignored " + invalid + " invalid line" + (invalid === 1 ? "" : "s") + ". Enter plain domains like example.com.", "info");
  };

  // -------------------------------------------------------------------------
  // Apps
  // -------------------------------------------------------------------------
  A.actions["toggle-appblock"] = function () {
    if (focusActive()) return;
    const p = A.S.protection;
    p.appBlockEnabled = !p.appBlockEnabled;
    A.saveNow();
    A.render();
    A.toast(p.appBlockEnabled ? "App pausing on. Selected apps will be minimized when they open." : "App pausing off.", "info");
  };
  A.actions["toggle-app"] = function (el) {
    const p = A.S.protection;
    const exe = String(el.dataset.exe || "");
    const low = exe.toLowerCase();
    const list = Array.isArray(p.blockedApps) ? p.blockedApps.slice() : [];
    const idx = list.findIndex((x) => String(x).toLowerCase() === low);
    if (idx >= 0) list.splice(idx, 1);
    else {
      const preset = A.APPS.presets.find((a) => a.exe.toLowerCase() === low);
      list.push(preset ? preset.exe : exe);
    }
    p.blockedApps = list;
    A.save();
    A.render();
  };
  A.actions["add-custom-app"] = function () {
    const input = document.getElementById("custom-app-input");
    const raw = input ? input.value : "";
    const exe = A.normalizeExe(raw);
    if (!exe) { A.toast("Enter an app process name, for example slack.exe.", "info"); return; }
    if (["electron.exe", "aman.exe"].includes(exe)) { A.toast("Aman will not pause itself or its own runtime.", "info"); return; }
    const p = A.S.protection;
    const all = new Set([...(p.blockedApps || []), ...(p.customApps || [])].map((x) => String(x).toLowerCase()));
    if (all.has(exe)) { A.toast(exe + " is already in the list.", "info"); return; }
    p.customApps = [...(p.customApps || []), exe];
    A.saveNow();
    A.render();
    A.toast("Added " + exe + " to distracting apps.", "ok");
  };
  A.actions["remove-custom-app"] = function (el) {
    const exe = String(el.dataset.exe || "").toLowerCase();
    const p = A.S.protection;
    p.customApps = (p.customApps || []).filter((x) => String(x).toLowerCase() !== exe);
    A.saveNow();
    A.render();
  };

  // -------------------------------------------------------------------------
  // Focus session
  // -------------------------------------------------------------------------
  A.actions["focus-minutes"] = function (el) {
    if (busy() || focusActive()) return;
    const m = parseInt(el.dataset.minutes, 10) || 25;
    A.ui.focusMinutes = Math.max(5, Math.min(180, m));
    A.S.protection.focus.minutes = m;
    A.save();
    A.render();
  };
  A.actions["toggle-focus-social"] = function () {
    if (busy() || focusActive()) return;
    const f = focus();
    f.blockSocial = !f.blockSocial;
    A.saveNow();
    A.render();
  };

  async function endFocus() {
    if (A.focusFinishing) return;
    A.focusFinishing = true;
    const p = A.S.protection;
    const f = p.focus || (p.focus = {});
    const prev = f.prevApplied ? A.normalizeCats(f.prevApplied) : null;
    const hadPrev = !!prev;
    f.activeUntil = null;
    f.prevApplied = null;
    ui().busy = hadPrev ? "focus-stop" : null;
    await A.saveNow();
    if (A.ui.view !== "quran") A.render();
    if (hadPrev) {
      let res, err = null;
      try {
        if (A.hasAnyCats(prev)) res = await window.aman.applyHosts({ enabled: true, categories: prev });
        else res = await window.aman.restoreHosts();
      } catch (e) { err = e; res = { ok: false, error: e.message }; }
      ui().busy = null;
      // Clear again in case a broadcast arrived mid-flight.
      A.S.protection.focus.activeUntil = null;
      A.S.protection.focus.prevApplied = null;
      if (res && res.ok) {
        if (res.applied) A.S.protection.applied = A.normalizeCats(res.applied);
        else if (!A.hasAnyCats(prev)) A.S.protection.applied = A.emptyCats();
        if (res.status) A.HOSTS = res.status;
        else { try { A.HOSTS = await window.aman.hostsStatus(); } catch (e) {} }
        await A.saveNow();
        A.toast("Focus session complete. Well done — may Allah reward your discipline.", "ok");
      } else {
        try { A.HOSTS = await window.aman.hostsStatus(); } catch (e) {}
        await A.saveNow();
        if (res && res.cancelled) A.toast("Focus session ended, but administrator permission was cancelled — temporary site blocking may still be active. Review protection below.", "err");
        else A.toast("Focus session ended, but restoring protection failed: " + ((res && res.error) || (err && err.message) || "unknown error"), "err");
      }
    } else {
      await A.saveNow();
      A.toast("Focus session complete. Well done.", "ok");
    }
    A.focusFinishing = false;
    if (A.ui.view !== "quran") A.render();
  }

  A.actions["start-focus"] = async function () {
    if (busy() || A.focusFinishing) return;
    const p = A.S.protection, f = focus();
    if (f.activeUntil && f.activeUntil > Date.now()) return;
    const mins = Math.max(5, Math.min(180, parseInt(A.ui.focusMinutes, 10) || 25));
    const wantSocial = !!f.blockSocial;
    const baseApplied = applied();
    const needApply = wantSocial && !(A.HOSTS.active && baseApplied.social);
    f.minutes = mins;
    f.activeUntil = Date.now() + mins * 60000;
    f.blockApps = true;
    f.blockSocial = wantSocial;
    f.prevApplied = needApply ? A.clone(baseApplied) : null;
    ui().busy = "focus-start";
    await A.saveNow();
    if (needApply) {
      A.render();
      const target = A.unionCats(baseApplied, { social: true });
      let res;
      try { res = await window.aman.applyHosts({ enabled: true, categories: target }); }
      catch (e) { res = { ok: false, error: e.message }; }
      if (!res || !res.ok) {
        f.activeUntil = null;
        f.prevApplied = null;
        ui().busy = null;
        try { A.HOSTS = await window.aman.hostsStatus(); } catch (e) {}
        await A.saveNow();
        A.render();
        if (res && res.cancelled) A.toast("Focus session not started — administrator permission is needed to block social sites. Turn off “Also block social media” or try again.", "info");
        else A.toast("Could not start the focus session: " + ((res && res.error) || "unknown error"), "err");
        return;
      }
      A.HOSTS = res.status || { active: false, entries: 0 };
      A.S.protection.applied = A.normalizeCats(res.applied || target);
    } else {
      A.render();
    }
    ui().busy = null;
    await A.saveNow();
    A.render();
    A.toast("Focus session started · " + mins + " minutes. " + (needApply ? "Social sites are temporarily blocked." : "Distracting apps will be paused."), "ok");
    if (window.aman.notify) window.aman.notify("Focus session started", mins + " minutes — stay present, stay intentional.").catch(() => {});
  };

  A.actions["stop-focus"] = function () {
    if (busy() || A.focusFinishing) return;
    if (!focusActive()) return;
    endFocus();
  };

  A.protect = A.protect || {};
  A.protect.finishFromMain = async function () {
    if (A.focusFinishing) return;
    const f = A.S.protection.focus || {};
    if (!f.prevApplied) {
      const wasActive = !!(f.activeUntil && f.activeUntil > Date.now());
      if (!f.activeUntil && !wasActive) {
        // Main cleared an expired/stopped session that had no temporary hosts change.
        if (!f._notified) {
          f._notified = true;
          A.toast("Focus session complete. Well done.", "ok");
        }
      }
      if (A.ui.view !== "quran") A.render();
      return;
    }
    await endFocus();
  };

  A.protect.tick = function (now) {
    const p = A.S.protection;
    const nowMs = now.getTime();
    const f = p.focus || {};
    if (f.activeUntil && nowMs >= f.activeUntil && !A.focusFinishing) {
      endFocus().catch((e) => { A.focusFinishing = false; console.error(e); });
      return;
    }
    if (f.activeUntil && f.activeUntil > nowMs) {
      const el = document.getElementById("focus-count");
      if (el) el.textContent = A.fmtHMS(f.activeUntil - nowMs);
      const bar = document.getElementById("focus-bar-inner");
      if (bar) bar.style.width = Math.max(0, Math.min(100, ((f.activeUntil - nowMs) / Math.max(1, (parseInt(f.minutes, 10) || 25) * 60000)) * 100)) + "%";
    }
    const t = p.lockPendingUntil;
    if (t && nowMs >= t && !A.lockExpiring && !ui().busy) {
      A.lockExpiring = true;
      performTurnOff().finally(() => { A.lockExpiring = false; });
    } else if (t && t > nowMs) {
      const lc = document.getElementById("lock-count");
      if (lc) lc.textContent = A.fmtMS(t - nowMs);
    }
  };

  A.actions["preview-overlay"] = function () {
    if (window.aman.testOverlay) window.aman.testOverlay();
  };

  // -------------------------------------------------------------------------
  // Init: keyboard shortcuts for custom app input + startup recovery
  // -------------------------------------------------------------------------
  A.protect.init = async function () {
    document.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target && e.target.id === "custom-app-input") {
        e.preventDefault();
        A.actions["add-custom-app"]();
      }
    });
    const p = A.S.protection;
    const f = p.focus || {};
    const expired = !!(f.activeUntil && f.activeUntil <= Date.now());
    const orphanPrev = !!(f.prevApplied && !f.activeUntil);
    if (expired || orphanPrev) {
      if (f.prevApplied) await endFocus();
      else {
        p.focus.activeUntil = null;
        p.focus.prevApplied = null;
        await A.saveNow();
      }
    } else if (p.lockPendingUntil && p.lockPendingUntil <= Date.now()) {
      A.lockExpiring = true;
      try { await performTurnOff(); } finally { A.lockExpiring = false; }
    }
  };
})();
