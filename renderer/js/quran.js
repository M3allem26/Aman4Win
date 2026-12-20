/* Aman renderer — Quran view: surah list, search, reader, bookmarks, recitation audio */
(function () {
  "use strict";
  const A = window.A;
  const esc = A.esc, icon = A.icon;
  let audio = null;
  let audioBound = false;

  function ui() { return A.ui.quran; }
  function surah(id) { return A.QURAN[id - 1]; }
  function surahBookmarked(id) { return (A.S.quran.surahBookmarks || []).includes(id); }
  function ayahBookmarked(s, a) { return (A.S.quran.bookmarks || []).some((b) => b.surah === s && b.ayah === a); }
  function isLastRead(s, a) { const lr = A.S.quran.lastRead; return !!(lr && lr.surah === s && lr.ayah === a); }
  function audioUrl(s, a) { return "https://everyayah.com/data/Alafasy_128kbps/" + String(s).padStart(3, "0") + String(a).padStart(3, "0") + ".mp3"; }

  function recordReading(surahId, ayahN) {
    const now = new Date();
    const dk = A.cityDateKey(now);
    const rd = A.S.quran.readDays[dk] || (A.S.quran.readDays[dk] = { ayahs: 0, surahs: [] });
    rd.ayahs = (parseInt(rd.ayahs, 10) || 0) + 1;
    if (!Array.isArray(rd.surahs)) rd.surahs = [];
    if (!rd.surahs.includes(surahId)) rd.surahs.push(surahId);
    const hdk = A.habitDayKey();
    const completed = [];
    for (const h of A.S.habits || []) {
      if (!h || !h.quranLinked) continue;
      if (!h.log) h.log = {};
      if (!h.log[hdk]) { h.log[hdk] = true; completed.push(h.name); }
    }
    return { rd, completed };
  }

  function stopAll(resetAuto) {
    const q = ui();
    q.playing = null;
    q.loading = false;
    q._pendingLog = null;
    if (resetAuto !== false) q.auto = false;
    if (audio) {
      try { audio.pause(); audio.removeAttribute("src"); audio.load(); } catch (e) {}
    }
  }

  function openSurah(id, ayah) {
    id = parseInt(id, 10);
    if (!surah(id)) return;
    stopAll(true);
    const q = ui();
    q.openSurah = id;
    q.hide = false;
    q.revealed = {};
    q.scrollAyah = ayah || null;
    A.navigate("quran", { scrollAyah: ayah || null });
  }

  function scrollToAyah(n) {
    const el = document.getElementById("ayah-" + n);
    if (el) setTimeout(() => { try { el.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) { el.scrollIntoView(); } }, 40);
  }

  async function playAyah(n, opts) {
    opts = opts || {};
    const q = ui();
    const sid = q.openSurah;
    if (!sid || !audio) return;
    if (q.playing === n && !q.loading) {
      // Pause
      try { audio.pause(); } catch (e) {}
      q.playing = null;
      q.loading = false;
      q._pendingLog = null;
      A.render();
      return;
    }
    q.playing = n;
    q.loading = true;
    q._pendingLog = n;
    q._sid = sid;
    A.render();
    if (opts.scroll) scrollToAyah(n);
    try {
      audio.src = audioUrl(sid, n);
      await audio.play();
    } catch (e) {
      if (q.playing === n) {
        q.playing = null;
        q.loading = false;
        q._pendingLog = null;
        A.render();
        A.toast("Could not play the recitation. Check your internet connection and try again.", "err");
      }
    }
  }

  function init() {
    audio = document.getElementById("audio");
    if (!audio || audioBound) return;
    audioBound = true;
    audio.addEventListener("play", () => {
      const q = ui();
      if (!q.playing || A.ui.view !== "quran") return;
      q.loading = false;
      const n = q.playing;
      if (q._pendingLog === n) {
        q._pendingLog = null;
        const res = recordReading(q._sid || q.openSurah, n);
        A.save();
        if (res.completed.length) A.toast("Quran habit completed: " + res.completed.join(", "), "ok");
      }
      A.render();
    });
    audio.addEventListener("ended", () => {
      const q = ui();
      if (!q.playing) return;
      const finished = q.playing;
      const sid = q._sid || q.openSurah;
      const sq = surah(sid);
      if (q.auto && sq && finished < sq.ayahs.length && A.ui.view === "quran" && q.openSurah === sid) {
        playAyah(finished + 1, { scroll: true });
        return;
      }
      if (q.auto && sq && finished >= sq.ayahs.length) {
        q.auto = false;
        A.toast("Surah complete. May Allah accept your recitation.", "ok");
      }
      q.playing = null;
      q.loading = false;
      q._pendingLog = null;
      A.render();
    });
    audio.addEventListener("error", () => {
      const q = ui();
      if (!q.playing) return;
      q.playing = null;
      q.loading = false;
      q._pendingLog = null;
      A.render();
      A.toast("Recitation could not be loaded. Please check your internet connection.", "err");
    });
  }

  // -------------------------------------------------------------------------
  // List view
  // -------------------------------------------------------------------------
  function filteredSurahs() {
    const q = ui().query.trim().toLowerCase();
    const f = ui().filter;
    return A.QURAN.filter((s) => {
      if (f === "bookmarked" && !surahBookmarked(s.id)) return false;
      if (f === "meccan" && s.type !== "Meccan") return false;
      if (f === "medinan" && s.type !== "Medinan") return false;
      if (q) {
        const hay = (s.id + " " + s.translit + " " + s.meaning + " " + s.name + " " + s.type + " surah").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function surahCards() {
    const list = filteredSurahs();
    if (!list.length) {
      return '<div class="empty-state" style="grid-column:1/-1">' + icon("search") + "<b>No surahs found</b><span>Try another name, meaning or number.</span></div>";
    }
    return list
      .map((s) => {
        const star = surahBookmarked(s.id);
        return (
          '<div class="surah-card" role="button" tabindex="0" data-action="open-surah" data-surah="' + s.id + '">' +
          '<div class="surah-num"><span>' + s.id + "</span></div>" +
          '<div class="surah-info"><div class="surah-translit">' + esc(s.translit) + '</div><div class="surah-meaning">' + esc(s.meaning) + '</div><div class="surah-meta">' + s.ayahs.length + " ayahs · " + esc(s.type) + "</div></div>" +
          '<div class="surah-ar" lang="ar" dir="rtl">' + esc(s.name) + "</div>" +
          '<button class="surah-star ' + (star ? "on" : "") + '" data-action="toggle-surah-bookmark" data-surah="' + s.id + '" title="' + (star ? "Remove bookmark" : "Bookmark surah") + '" aria-label="Bookmark surah">' + icon("star", star ? 'fill="currentColor"' : "") + "</button>" +
          "</div>"
        );
      })
      .join("");
  }

  function updateSurahGrid() {
    const grid = document.getElementById("surah-grid");
    if (grid) grid.innerHTML = surahCards();
    const count = document.getElementById("surah-count");
    if (count) {
      const n = filteredSurahs().length;
      count.textContent = n === 114 ? "All 114 surahs" : n + " surah" + (n === 1 ? "" : "s") + " shown";
    }
  }

  function listView() {
    const q = ui();
    const S = A.S;
    const lr = S.quran.lastRead;
    const dk = A.cityDateKey();
    const rd = S.quran.readDays[dk];
    const bmCount = (S.quran.bookmarks || []).length;

    // Continue banner
    let banner;
    if (lr && surah(lr.surah)) {
      const sq = surah(lr.surah);
      const pct = Math.min(100, Math.round((lr.ayah / sq.ayahs.length) * 100));
      banner =
        '<div class="continue-banner"><div class="cb-ico">' + icon("book") + "</div>" +
        '<div class="cb-body"><div class="cb-label">Continue reading</div><div class="cb-title">' + esc(sq.translit) + '<span class="ar">' + esc(sq.name) + '</span></div><div class="cb-sub">Surah ' + sq.id + " · Ayah " + lr.ayah + " of " + sq.ayahs.length + " · " + pct + "%</div></div>" +
        '<button class="btn primary sm" data-action="open-surah" data-surah="' + sq.id + '" data-ayah="' + lr.ayah + '">' + icon("play") + "Resume</button></div>";
    } else {
      banner =
        '<div class="continue-banner"><div class="cb-ico">' + icon("book") + "</div>" +
        '<div class="cb-body"><div class="cb-label">Start reading</div><div class="cb-title">The Holy Quran<span class="ar">القرآن الكريم</span></div><div class="cb-sub">114 surahs · Arabic with Saheeh International translation · Recitation by Mishary Rashid Alafasy</div></div>' +
        '<button class="btn primary sm" data-action="open-surah" data-surah="1">' + icon("book") + "Open Al-Faatiha</button></div>";
    }

    // Bookmark chips
    let bmRow = "";
    if (bmCount) {
      const list = S.quran.bookmarks.slice().sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 14);
      bmRow =
        '<div class="bookmark-row"><span class="br-label">Ayah bookmarks</span>' +
        list.map((b) => {
          const sq = surah(b.surah);
          if (!sq) return "";
          return '<button class="bm-chip" data-action="open-surah" data-surah="' + b.surah + '" data-ayah="' + b.ayah + '" title="Open ' + esc(sq.translit) + " " + b.surah + ":" + b.ayah + '">' + icon("bookmark-filled") + esc(sq.translit) + " " + b.surah + ":" + b.ayah + "</button>";
        }).join("") +
        (bmCount > list.length ? '<span class="chip">+' + (bmCount - list.length) + " more</span>" : "") +
        "</div>";
    }

    const filters = [
      ["all", "All · 114"],
      ["bookmarked", "Bookmarked · " + (S.quran.surahBookmarks || []).length],
      ["meccan", "Meccan"],
      ["medinan", "Medinan"],
    ];

    return (
      '<div class="view-head">' +
      '<div><h1 class="view-title">The Holy Quran</h1><div class="view-sub">Read, listen and reflect. Your place, bookmarks and reading days stay on this PC.</div></div>' +
      '<div class="view-actions"><span class="chip accent">' + icon("book") + (rd ? "Today: " + rd.ayahs + " ayah" + (rd.ayahs === 1 ? "" : "s") : "Not read today yet") + "</span></div>" +
      "</div>" +
      banner +
      bmRow +
      '<div class="quran-controls">' +
      '<div class="search-wrap">' + icon("search") + '<input class="input" id="surah-search" type="search" placeholder="Search surah by name, meaning or number…" value="' + esc(q.query) + '" data-input="quran-search" autocomplete="off" spellcheck="false" /></div>' +
      '<div class="filter-row">' +
      filters.map(([k, label]) => '<button class="chip-btn ' + (q.filter === k ? "on" : "") + '" data-action="quran-filter" data-filter="' + k + '">' + esc(label) + "</button>").join("") +
      "</div></div>" +
      '<div class="card-sub" id="surah-count" style="margin:-6px 0 12px"></div>' +
      '<div class="surah-grid" id="surah-grid">' + surahCards() + "</div>"
    );
  }

  // -------------------------------------------------------------------------
  // Reader view
  // -------------------------------------------------------------------------
  function readerView() {
    const q = ui();
    const S = A.S;
    const sq = surah(q.openSurah);
    if (!sq) { q.openSurah = null; return listView(); }
    const fs = Math.max(24, Math.min(56, parseInt(S.settings.quranFontSize, 10) || 34));
    const showTrans = S.settings.showTranslation !== false;
    const next = q.playing ? q.playing : null;

    let memorizeHint = "";
    if (q.hide) {
      memorizeHint = '<div class="memorize-hint">' + icon("eye-off") + "<div><b>Memorization mode.</b> Arabic text is blurred — recite from memory, then tap any ayah to reveal and check yourself.</div></div>";
    }

    const ayahs = sq.ayahs
      .map((a) => {
        const isPlaying = next === a.n;
        const last = isLastRead(sq.id, a.n);
        const bm = ayahBookmarked(sq.id, a.n);
        const hidden = q.hide && !q.revealed[a.n];
        const pIco = isPlaying && q.loading ? '<span class="spin-ico" style="display:inline-flex">' + icon("refresh") + "</span>" : icon(isPlaying ? "pause" : "play");
        const arCls = "ayah-ar" + (hidden ? " blurred" : "");
        const enCls = "ayah-en" + (hidden ? " blurred" : "");
        const arAttr = hidden ? ' data-action="ayah-reveal" data-ayah="' + a.n + '" title="Tap to reveal"' : "";
        return (
          '<div class="ayah ' + (isPlaying ? "playing " : "") + (last ? "last-read" : "") + '" id="ayah-' + a.n + '" data-ayah="' + a.n + '">' +
          '<div class="ayah-head">' +
          '<span class="ayah-num">' + sq.id + ":" + a.n + "</span>" +
          '<div class="ayah-actions">' +
          '<button class="icon-btn accent ' + (isPlaying ? "on" : "") + '" data-action="ayah-play" data-ayah="' + a.n + '" title="' + (isPlaying ? "Pause recitation" : "Play recitation (Alafasy)") + '" aria-label="Play ayah ' + a.n + '">' + pIco + "</button>" +
          '<button class="icon-btn ' + (bm ? "on" : "") + '" data-action="toggle-bookmark" data-ayah="' + a.n + '" title="' + (bm ? "Remove bookmark" : "Bookmark this ayah") + '" aria-label="Bookmark ayah">' + icon(bm ? "bookmark-filled" : "bookmark") + "</button>" +
          '<button class="icon-btn ' + (last ? "on" : "") + '" data-action="mark-read" data-ayah="' + a.n + '" title="Mark as last read and log reading for today" aria-label="Mark last read">' + icon("flag") + "</button>" +
          "</div></div>" +
          '<div class="' + arCls + '" lang="ar" dir="rtl" style="font-size:' + fs + 'px"' + arAttr + ">" + esc(a.ar) + "</div>" +
          (showTrans ? '<div class="' + enCls + '"' + arAttr + ">" + esc(a.en) + "</div>" : "") +
          "</div>"
        );
      })
      .join("");

    // Audio pill
    let pill = "";
    if (q.playing || q.auto) {
      let pillText;
      if (q.playing) {
        pillText = (q.loading ? "Loading" : "Playing") + " · Alafasy · " + sq.id + ":" + q.playing;
      } else {
        pillText = "Auto-continue is on — press play on any ayah";
      }
      pill =
        '<div class="audio-pill"><span class="audio-pill-dot"></span><span>' + esc(pillText) + "</span>" +
        (q.playing ? '<button class="icon-btn" data-action="audio-toggle" title="Pause">' + icon("pause") + "</button>" : "") +
        '<button class="icon-btn" data-action="audio-stop" title="Stop audio and turn off auto-continue">' + icon("x") + "</button></div>";
    }

    const bismillah = sq.id !== 1 && sq.id !== 9 ? '<div class="bismillah" lang="ar" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>' : "";

    return (
      '<div class="reader-toolbar">' +
      '<button class="tool-chip" data-action="quran-back">' + icon("arrow-left") + " All surahs</button>" +
      '<div class="rt-spacer"></div>' +
      '<div class="rt-group">' +
      '<button class="font-btn" data-action="quran-font-minus" title="Smaller Arabic text" aria-label="Smaller text">A−</button>' +
      '<span class="font-size-label" title="Arabic font size">' + fs + "px</span>" +
      '<button class="font-btn" data-action="quran-font-plus" title="Larger Arabic text" aria-label="Larger text">A+</button>' +
      "</div>" +
      '<button class="tool-chip ' + (showTrans ? "accent on" : "") + '" data-action="toggle-translation" title="Show or hide the English translation">' + icon("file-text") + "Translation</button>" +
      '<button class="tool-chip ' + (q.hide ? "on" : "") + '" data-action="toggle-hide" title="Hide the text to test your memorization">' + icon(q.hide ? "eye" : "eye-off") + (q.hide ? "Reveal all" : "Memorize") + "</button>" +
      '<button class="tool-chip accent ' + (q.auto ? "on" : "") + '" data-action="toggle-auto" title="Automatically play the next ayah">' + icon("repeat") + "Auto-continue</button>" +
      "</div>" +

      '<div class="surah-hero">' +
      '<div class="surah-hero-ar" lang="ar" dir="rtl">' + esc(sq.name) + "</div>" +
      '<div class="surah-hero-translit">' + esc(sq.translit) + "</div>" +
      '<div class="surah-hero-meaning">' + esc(sq.meaning) + "</div>" +
      '<div class="surah-hero-meta"><span class="chip gold">Surah ' + sq.id + '</span><span class="chip">' + esc(sq.type) + '</span><span class="chip">' + sq.ayahs.length + " ayahs</span>" + (isLastRead(sq.id, S.quran.lastRead && S.quran.lastRead.ayah) ? "" : "") + "</div>" +
      "</div>" +
      bismillah +
      memorizeHint +
      '<div class="ayahs" id="ayahs">' + ayahs + "</div>" +
      pill
    );
  }

  A.views.quran = function () { return A.ui.quran.openSurah ? readerView() : listView(); };

  A.quran = {
    init,
    stopAll,
    openSurahAt: function (s, ayah) { openSurah(s, ayah); },
    updateSurahGrid,
  };

  // -------------------------------------------------------------------------
  // Actions
  // -------------------------------------------------------------------------
  A.inputs["quran-search"] = function (val) {
    A.ui.quran.query = val;
    updateSurahGrid();
  };
  A.actions["quran-filter"] = function (el) {
    A.ui.quran.filter = el.dataset.filter;
    document.querySelectorAll('[data-action="quran-filter"]').forEach((b) => b.classList.toggle("on", b.dataset.filter === A.ui.quran.filter));
    updateSurahGrid();
  };
  A.actions["open-surah"] = function (el) {
    const id = parseInt(el.dataset.surah, 10);
    const ayah = el.dataset.ayah ? parseInt(el.dataset.ayah, 10) : null;
    openSurah(id, ayah);
  };
  A.actions["quran-back"] = function () {
    stopAll(true);
    A.ui.quran.openSurah = null;
    A.render({ top: true });
  };
  A.actions["toggle-surah-bookmark"] = function (el) {
    const id = parseInt(el.dataset.surah, 10);
    const list = A.S.quran.surahBookmarks || (A.S.quran.surahBookmarks = []);
    const i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1);
    else list.push(id);
    A.save();
    A.render();
  };
  A.actions["quran-font-minus"] = function () {
    A.S.settings.quranFontSize = Math.max(24, (parseInt(A.S.settings.quranFontSize, 10) || 34) - 2);
    A.save();
    A.render();
  };
  A.actions["quran-font-plus"] = function () {
    A.S.settings.quranFontSize = Math.min(56, (parseInt(A.S.settings.quranFontSize, 10) || 34) + 2);
    A.save();
    A.render();
  };
  A.actions["toggle-translation"] = function () {
    A.S.settings.showTranslation = !(A.S.settings.showTranslation !== false);
    A.save();
    A.render();
  };
  A.actions["toggle-hide"] = function () {
    const q = A.ui.quran;
    q.hide = !q.hide;
    q.revealed = {};
    A.render();
  };
  A.actions["ayah-reveal"] = function (el) {
    const n = parseInt(el.dataset.ayah, 10);
    A.ui.quran.revealed[n] = true;
    A.render();
  };
  A.actions["ayah-play"] = function (el) {
    playAyah(parseInt(el.dataset.ayah, 10));
  };
  A.actions["toggle-bookmark"] = function (el) {
    const sid = A.ui.quran.openSurah;
    const n = parseInt(el.dataset.ayah, 10);
    if (!sid) return;
    const list = A.S.quran.bookmarks || (A.S.quran.bookmarks = []);
    const i = list.findIndex((b) => b.surah === sid && b.ayah === n);
    if (i >= 0) list.splice(i, 1);
    else list.push({ surah: sid, ayah: n, at: Date.now() });
    A.save();
    A.render();
  };
  A.actions["mark-read"] = function (el) {
    const sid = A.ui.quran.openSurah;
    const n = parseInt(el.dataset.ayah, 10);
    if (!sid) return;
    A.S.quran.lastRead = { surah: sid, ayah: n, at: Date.now() };
    const res = recordReading(sid, n);
    A.save();
    A.render();
    A.toast(
      "Saved " + sid + ":" + n + " as your last read." + (res.completed.length ? " Quran habit completed: " + res.completed.join(", ") + "." : " Reading logged for today."),
      "ok"
    );
  };
  A.actions["toggle-auto"] = function () {
    const q = A.ui.quran;
    q.auto = !q.auto;
    A.render();
    A.toast(q.auto ? "Auto-continue on. When an ayah finishes, the next one plays." : "Auto-continue off.", "info");
  };
  A.actions["audio-toggle"] = function () {
    const q = A.ui.quran;
    if (q.playing) {
      try { audio.pause(); } catch (e) {}
      q.playing = null;
      q.loading = false;
      q._pendingLog = null;
      A.render();
    }
  };
  A.actions["audio-stop"] = function () {
    stopAll(true);
    A.render();
  };
})();
