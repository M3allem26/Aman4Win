/* Aman renderer — Home view: prayer hero, verse of the day, dhikr counter, habits, continue reading, protection */
(function () {
  "use strict";
  const A = window.A;
  const esc = A.esc, icon = A.icon;
  A.ui.dhikrCompleting = false;
  A.home = A.home || {};

  function verseOfDay(now) {
    const p = A.PT.partsInTZ(now, A.tz());
    const dayNum = Math.floor(Date.UTC(p.year, p.month - 1, p.day) / 86400000);
    const pool = A.VERSES.dailyPool();
    const idx = ((dayNum % pool.length) + pool.length) % pool.length;
    const item = pool[idx];
    const resolved = A.VERSES.resolveItem(A.QURAN, item);
    return {
      kind: item.kind,
      ar: resolved.ar,
      en: resolved.en,
      ref: resolved.ref,
      refAr: resolved.refAr,
      surah: item.kind === "verse" ? item.ref[0] : null,
      ayah: item.kind === "verse" ? item.ref[1] : null,
    };
  }

  function skyOf(now, sched) {
    const t = sched.today.times;
    const ms = now.getTime();
    if (ms < t.fajr.getTime()) return { cls: "night", ico: "moon-star", label: "Night" };
    if (ms < t.sunrise.getTime()) return { cls: "dawn", ico: "sunrise", label: "Dawn" };
    if (ms < t.maghrib.getTime()) return { cls: "day", ico: "sun", label: "Daytime" };
    if (ms < t.isha.getTime()) return { cls: "sunset", ico: "sunset", label: "Sunset" };
    return { cls: "night", ico: "moon-star", label: "Night" };
  }

  function currentPreset() {
    const list = A.VERSES.dhikrPresets;
    return list.find((p) => p.key === A.S.dhikr.preset) || list[0];
  }
  function ensureDhikrDay() {
    const dk = A.cityDateKey();
    if (!A.S.dhikr || A.S.dhikr.day !== dk) {
      A.S.dhikr = { preset: (A.S.dhikr && A.S.dhikr.preset) || "subhanallah", count: 0, day: dk, totalToday: 0 };
    }
    return dk;
  }
  function dhikrView() {
    ensureDhikrDay();
    const preset = currentPreset();
    const count = Math.max(0, parseInt(A.S.dhikr.count, 10) || 0);
    const pct = Math.min(100, Math.round((count / preset.target) * 100));
    return { preset, count, pct, total: Math.max(0, parseInt(A.S.dhikr.totalToday, 10) || 0) };
  }
  function updateDhikrDom() {
    const d = dhikrView();
    const countEl = document.getElementById("dhikr-count");
    if (countEl) countEl.textContent = String(d.count);
    const ring = document.querySelector(".dhikr-ring");
    if (ring) ring.style.setProperty("--pct", String(d.pct));
    const totalEl = document.getElementById("dhikr-total");
    if (totalEl) totalEl.textContent = String(d.total);
  }
  A.home.updateDhikrDom = updateDhikrDom;

  A.views.home = function () {
    const S = A.S;
    const now = new Date();
    const city = A.city();
    const sched = A.schedule(now);
    const next = sched.next;
    const sky = skyOf(now, sched);
    const name = (S.profile && S.profile.name ? String(S.profile.name).trim() : "");
    const hijri = A.PT.hijriDate(now, city.tz);
    const greg = A.PT.gregorianDate(now, city.tz);
    const dk = sched.today.dateKey;
    const log = S.prayerLog[dk] || {};
    const v = verseOfDay(now);
    const dh = dhikrView();
    const total = dh.preset.target;

    // Prayer strip
    const strip = sched.today.list
      .map((p) => {
        const isNext = next.key === p.key && next.day === "today";
        const check = p.info
          ? '<span class="prayer-check-spacer"></span>'
          : '<button class="prayer-check ' + (log[p.key] ? "on" : "") + '" data-action="toggle-prayer" data-key="' + p.key + '" title="' + (log[p.key] ? "Marked as prayed" : "Mark as prayed") + '" aria-label="Mark ' + p.name + ' as prayed" aria-pressed="' + (log[p.key] ? "true" : "false") + '">' + icon("check") + "</button>";
        return (
          '<div class="prayer-cell ' + (isNext ? "next" : "") + (p.info ? " info" : "") + '">' +
          '<div class="prayer-cell-ar">' + esc(p.arabic) + "</div>" +
          '<div class="prayer-cell-name">' + esc(p.name) + "</div>" +
          '<div class="prayer-cell-time">' + esc(A.fmtTime(p.date)) + "</div>" +
          check +
          "</div>"
        );
      })
      .join("");

    // Today's habits (due today)
    const habitDk = A.habitDayKey();
    const due = (S.habits || []).filter((h) => A.habitDue(h, now));
    const doneCount = due.filter((h) => h.log && h.log[habitDk]).length;
    const shown = due.slice(0, 4);
    const habitRows = shown.length
      ? shown.map((h) => {
          const done = !!(h.log && h.log[habitDk]);
          return (
            '<div class="mini-habit-row">' +
            '<span class="mini-habit-emoji">' + esc(h.emoji || "✅") + "</span>" +
            '<span class="mini-habit-name ' + (done ? "done" : "") + '">' + esc(h.name) + "</span>" +
            '<button class="mini-check ' + (done ? "on" : "") + '" data-action="toggle-habit" data-id="' + esc(h.id) + '" aria-label="Toggle ' + esc(h.name) + '" title="' + (done ? "Mark as not done" : "Mark done") + '">' + icon("check") + "</button>" +
            "</div>"
          );
        }).join("") + (due.length > shown.length ? '<div class="mini-empty" style="padding:2px 2px 0">+' + (due.length - shown.length) + " more today</div>" : "")
      : '<div class="mini-empty">' +
        (S.habits && S.habits.length ? "No habits scheduled for today — rest day." : "No habits yet. Build one small, consistent deed at a time.") +
        "</div>" +
        '<div style="margin-top:10px"><button class="btn sm ghost" data-action="nav-habits-add">' + icon("plus") + "Add a habit</button></div>";

    // Continue reading
    const lr = S.quran.lastRead;
    let contHtml = "";
    if (lr && A.QURAN[lr.surah - 1]) {
      const sq = A.QURAN[lr.surah - 1];
      const pct = Math.min(100, Math.round((lr.ayah / sq.ayahs.length) * 100));
      contHtml =
        '<div class="card-title"><span class="ct-ico">' + icon("book") + "</span>Continue reading</div>" +
        '<div class="continue-title">' + esc(sq.translit) + '<span class="ar">' + esc(sq.name) + "</span></div>" +
        '<div class="continue-sub">Surah ' + sq.id + " · Ayah " + lr.ayah + " of " + sq.ayahs.length + "</div>" +
        '<div class="focus-bar" style="margin:12px 0 14px"><div class="focus-bar-inner" style="width:' + Math.max(3, pct) + "%;background:linear-gradient(90deg,#4bd8a8,#2bb488)\"></div></div>" +
        '<button class="btn sm primary" data-action="open-last-read">' + icon("book") + "Resume at " + sq.id + ":" + lr.ayah + "</button>";
    } else {
      contHtml =
        '<div class="card-title"><span class="ct-ico">' + icon("book") + "</span>Continue reading</div>" +
        '<div class="continue-title">The Holy Quran<span class="ar">القرآن الكريم</span></div>' +
        '<div class="continue-sub">114 surahs · Arabic with Saheeh International translation. Your last position, bookmarks and reading days are saved on this PC.</div>' +
        '<div style="margin-top:14px"><button class="btn sm primary" data-action="open-surah" data-surah="1">' + icon("book") + "Open Al-Faatiha</button></div>";
    }

    // Protection summary
    const p = S.protection;
    const focusActive = !!(p.focus && p.focus.activeUntil && p.focus.activeUntil > now.getTime());
    const lockPending = !!(p.lockPendingUntil && p.lockPendingUntil > now.getTime());
    const appliedList = A.CAT_KEYS.filter((k) => p.applied && p.applied[k]).map((k) => A.BL.labels[k].name);
    if (p.applied && p.applied.custom && p.applied.custom.length) appliedList.push(p.applied.custom.length + " custom");
    let prIco = "shield-off", prCls = "", prTitle = "Protection is off", prSub = "Block adult content, gambling and more across your browsers.";
    if (focusActive) {
      prIco = "timer"; prCls = "focus";
      prTitle = "Focus session running";
      prSub = A.fmtMinWords(p.focus.activeUntil - now.getTime()) + " left · distracting apps are paused" + (p.focus.blockSocial ? " · social sites blocked" : "");
    } else if (lockPending) {
      prIco = "lock"; prCls = "warn";
      prTitle = "Protection pause scheduled";
      prSub = "Commitment lock ends in " + A.fmtMinWords(p.lockPendingUntil - now.getTime()) + ". Open Protect to cancel.";
    } else if (A.HOSTS.active) {
      prIco = "shield"; prCls = "on";
      prTitle = "You are protected";
      prSub = (appliedList.length ? appliedList.join(" · ") : "Hosts rules active") + " · " + A.HOSTS.entries + " entries live in your hosts file.";
    }

    return (
      '<div class="view-head">' +
      '<div><h1 class="view-title">' + (hijri || "Assalamu alaikum") + '</h1><div class="view-sub">' + esc(greg) + " · " + esc(city.name) + ", " + esc(city.country) + "</div></div>" +
      '<div class="view-actions"><span class="chip accent">' + icon("map-pin") + esc(city.name) + '</span><span class="chip">' + icon("moon") + "Hijri calendar</span></div>" +
      "</div>" +

      '<section class="hero sky-' + sky.cls + '" data-next="' + esc(next.key + ":" + next.day) + '" data-day="' + esc(dk) + '">' +
      '<div class="hero-stars"></div>' +
      '<div class="hero-main">' +
      '<div><div class="hero-date">' + esc(hijri) + " · " + esc(greg) + '</div><div class="hero-greet">Assalamu alaikum' + (name ? ", " + esc(name) : "") + "</div></div>" +
      '<div class="hero-next">' +
      '<div><div class="hero-label">Next prayer</div><div class="hero-prayer"><span class="hero-prayer-name">' + esc(next.name) + '</span><span class="hero-prayer-ar">' + esc(next.arabic) + '</span><span class="hero-time">' + (next.day === "tomorrow" ? "tomorrow" : "today") + " · " + esc(A.fmtTime(next.date)) + "</span></div></div>" +
      '<div><div class="hero-label">Time remaining</div><div class="hero-count" id="hero-count">' + A.fmtHMS(sched.msLeft) + "</div></div>" +
      "</div>" +
      "</div>" +
      '<div class="hero-orb"><div class="orb-ring">' + icon(sky.ico) + '</div><div class="hero-orb-cap">' + esc(sky.label) + " · " + esc(next.hint) + "</div></div>" +
      "</section>" +

      '<section class="prayer-strip" aria-label="Today\'s prayer times">' + strip + "</section>" +

      '<div class="home-grid">' +
      '<article class="card verse-card">' +
      '<div class="verse-orn">' + (v.kind === "hadith" ? "Hadith of the day" : "Verse of the day") + "</div>" +
      '<div><div class="verse-ar" lang="ar" dir="rtl">' + esc(v.ar) + '</div><div class="verse-en" style="margin-top:10px">' + esc(v.en) + "</div></div>" +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
      '<div class="verse-ref">' + esc(v.ref) + "</div>" +
      (v.kind === "verse" ? '<button class="link-btn" data-action="open-verse" data-surah="' + v.surah + '" data-ayah="' + v.ayah + '">Read in Quran ' + icon("arrow-right") + "</button>" : "") +
      "</div></article>" +

      '<article class="card dhikr-card">' +
      '<div class="dhikr-top"><div class="card-title"><span class="ct-ico gold">' + icon("sparkles") + '</span>Dhikr counter</div><span class="card-sub">Tap the circle to count</span></div>' +
      '<div class="dhikr-tap-wrap">' +
      '<div class="dhikr-ring" style="--pct:' + dh.pct + '"><button class="dhikr-btn" data-action="dhikr-tap" aria-label="Count ' + esc(dh.preset.tr) + '"><span class="dhikr-count" id="dhikr-count">' + dh.count + '</span><span class="dhikr-target">/ ' + total + "</span></button></div>" +
      '<div class="dhikr-info"><div class="dhikr-ar" lang="ar" dir="rtl">' + esc(dh.preset.ar) + '</div><div class="dhikr-tr">' + esc(dh.preset.tr) + '</div><div class="dhikr-en">' + esc(dh.preset.en) + "</div></div>" +
      "</div>" +
      '<div class="dhikr-meta"><span>Today: <b id="dhikr-total">' + dh.total + "</b> dhikr</span>" +
      '<button class="link-btn" data-action="dhikr-reset">Reset counter</button></div>' +
      '<div class="pill-group" style="margin:0">' +
      A.VERSES.dhikrPresets.map((d) => '<button class="pill-btn ' + (d.key === dh.preset.key ? "on" : "") + '" data-action="dhikr-preset" data-key="' + d.key + '">' + esc(d.tr) + "</button>").join("") +
      "</div></article>" +
      "</div>" +

      '<div class="home-grid-3">' +
      '<article class="card">' +
      '<div class="card-head"><div class="card-title"><span class="ct-ico gold">' + icon("check-circle") + '</span>Today\'s habits</div><span class="card-sub">' + (due.length ? doneCount + " / " + due.length + " done" : "No habits due") + "</span></div>" +
      '<div class="mini-list">' + habitRows + "</div>" +
      "</article>" +

      '<article class="card" style="display:flex;flex-direction:column">' + contHtml + "</article>" +

      '<article class="card">' +
      '<div class="card-title"><span class="ct-ico ' + (prCls === "focus" || prCls === "warn" ? "gold" : "") + '">' + icon("shield") + "</span>Protection</div>" +
      '<div class="mini-status-row" style="margin-top:14px"><div class="mini-status-ico ' + prCls + '">' + icon(prIco) + '</div><div style="min-width:0"><div class="mini-status-title">' + prTitle + '</div><div class="mini-status-sub">' + esc(prSub) + "</div></div></div>" +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm ghost" data-action="nav" data-view="protect">' + icon("sliders") + "Open Protect</button>" +
      (A.HOSTS.active ? '<span class="chip accent">' + icon("check") + "Hosts active</span>" : '<span class="chip">Hosts file not modified</span>') +
      "</div></article>" +
      "</div>"
    );
  };

  A.home.tick = function (now) {
    const hero = document.querySelector(".hero");
    const countEl = document.getElementById("hero-count");
    if (!hero || !countEl) return;
    if (hero.dataset.day !== A.cityDateKey(now)) { A.render(); return; }
    try {
      const sched = A.schedule(now);
      countEl.textContent = A.fmtHMS(sched.msLeft);
      if (now.getTime() >= sched.next.date.getTime() || hero.dataset.next !== sched.next.key + ":" + sched.next.day) {
        A.render();
      }
    } catch (e) {}
  };

  A.actions["toggle-prayer"] = function (el) {
    const dk = A.cityDateKey();
    if (!A.S.prayerLog[dk]) A.S.prayerLog[dk] = {};
    const key = el.dataset.key;
    if (A.S.prayerLog[dk][key]) delete A.S.prayerLog[dk][key];
    else A.S.prayerLog[dk][key] = true;
    A.save();
    A.render();
  };

  A.actions["open-verse"] = function (el) {
    if (A.quran && A.quran.openSurahAt) A.quran.openSurahAt(parseInt(el.dataset.surah, 10), parseInt(el.dataset.ayah, 10));
  };
  A.actions["open-last-read"] = function () {
    const lr = A.S.quran.lastRead;
    if (lr && A.quran && A.quran.openSurahAt) A.quran.openSurahAt(lr.surah, lr.ayah);
  };

  // Dhikr
  A.actions["dhikr-tap"] = function () {
    if (A.ui.dhikrCompleting) return;
    ensureDhikrDay();
    const preset = currentPreset();
    A.S.dhikr.count = (parseInt(A.S.dhikr.count, 10) || 0) + 1;
    A.S.dhikr.totalToday = (parseInt(A.S.dhikr.totalToday, 10) || 0) + 1;
    if (A.S.dhikr.count >= preset.target) {
      A.ui.dhikrCompleting = true;
      updateDhikrDom();
      A.save();
      const btn = document.querySelector(".dhikr-btn");
      if (btn) btn.classList.add("done");
      const keyAtStart = preset.key;
      setTimeout(() => {
        A.ui.dhikrCompleting = false;
        if (A.ui.view !== "home") return;
        const cur = currentPreset();
        if (cur.key === keyAtStart && (parseInt(A.S.dhikr.count, 10) || 0) >= preset.target) {
          A.S.dhikr.count = 0;
          updateDhikrDom();
          A.save();
        }
        const b2 = document.querySelector(".dhikr-btn");
        if (b2) b2.classList.remove("done");
      }, 520);
      return;
    }
    updateDhikrDom();
    A.save();
  };
  A.actions["dhikr-preset"] = function (el) {
    ensureDhikrDay();
    const key = el.dataset.key;
    if (A.S.dhikr.preset !== key) {
      A.S.dhikr.preset = key;
      A.S.dhikr.count = 0;
      A.ui.dhikrCompleting = false;
      A.save();
      A.render();
    }
  };
  A.actions["dhikr-reset"] = function () {
    ensureDhikrDay();
    A.S.dhikr.count = 0;
    A.S.dhikr.totalToday = 0;
    A.ui.dhikrCompleting = false;
    A.save();
    A.render();
    A.toast("Dhikr counter reset for today.", "info");
  };

  A.actions["nav-habits-add"] = function () {
    A.ui.habits.adding = true;
    A.ui.view = "habits";
    A.render({ top: true });
    setTimeout(() => {
      const inp = document.getElementById("habit-name-input");
      if (inp) inp.focus();
    }, 40);
  };
})();
