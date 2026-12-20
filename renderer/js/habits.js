/* Aman renderer — Habits view: daily habits, streaks, week grid, Quran-linked habits */
(function () {
  "use strict";
  const A = window.A;
  const esc = A.esc, icon = A.icon;
  const EMOJIS = ["📖", "📿", "🤲", "🕌", "🌅", "🌙", "💧", "🚶", "💪", "📚", "✍️", "🍽️", "😊", "🧹", "💰", "📵", "🧘", "🌿", "⭐", "❤️"];
  const DAY_SHORT = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  const SUGGESTIONS = [
    { key: "quran", name: "Read Quran", emoji: "📖", time: "", days: [], quranLinked: true },
    { key: "morning", name: "Morning adhkar", emoji: "🌅", time: "07:00", days: [], quranLinked: false },
    { key: "evening", name: "Evening adhkar", emoji: "🌙", time: "18:30", days: [], quranLinked: false },
    { key: "duha", name: "Duha prayer", emoji: "🕌", time: "", days: [], quranLinked: false },
    { key: "water", name: "Drink water", emoji: "💧", time: "", days: [], quranLinked: false },
    { key: "walk", name: "Walk 15 minutes", emoji: "🚶", time: "", days: [], quranLinked: false },
    { key: "nophone", name: "No phone after Isha", emoji: "📵", time: "", days: [], quranLinked: false },
    { key: "istighfar", name: "100 istighfar", emoji: "📿", time: "", days: [], quranLinked: false },
  ];

  function ui() { return A.ui.habits; }
  function scheduleLabel(h) {
    if (!Array.isArray(h.days) || !h.days.length || h.days.length >= 7) return "Every day";
    return h.days.slice().sort((a, b) => a - b).map((i) => A.DAY_NAMES[i]).join(" · ");
  }

  function captureForm() {
    const fm = ui().form;
    const nameEl = document.getElementById("habit-name-input");
    const timeEl = document.getElementById("habit-time-input");
    if (nameEl) fm.name = nameEl.value;
    if (timeEl) fm.time = timeEl.value;
  }

  function addHabit(data) {
    const name = String(data.name || "").trim().slice(0, 80);
    if (!name) return false;
    let days = Array.isArray(data.days) ? data.days.map((x) => parseInt(x, 10)).filter((x) => x >= 0 && x <= 6) : [];
    days = Array.from(new Set(days)).sort((a, b) => a - b);
    if (days.length === 7) days = [];
    const time = /^\d{2}:\d{2}/.test(data.time || "") ? String(data.time).slice(0, 5) : "";
    const h = {
      id: "h-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6),
      name,
      emoji: data.emoji || "📖",
      time,
      days,
      quranLinked: !!data.quranLinked,
      createdAt: Date.now(),
      log: {},
    };
    if (!Array.isArray(A.S.habits)) A.S.habits = [];
    A.S.habits.push(h);
    return h;
  }

  function habitCard(h, now, dk) {
    const done = !!(h.log && h.log[dk]);
    const streak = A.habitStreak(h, now);
    const dueToday = A.habitDue(h, now);
    const dots = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 12);
      const k = A.localDateKey(d);
      const isDone = !!(h.log && h.log[k]);
      const isToday = k === dk;
      dots.push(
        '<div class="day-col"><div class="day-dot ' + (isDone ? "done" : "") + (isToday ? " today" : "") + '" title="' + esc(k) + (isDone ? " · done" : "") + '">' + icon("check") + '</div><div class="day-label">' + DAY_SHORT[d.getDay()] + "</div></div>"
      );
    }
    return (
      '<div class="habit-card ' + (done ? "done" : "") + '">' +
      '<div class="habit-emoji">' + esc(h.emoji || "✅") + "</div>" +
      '<div class="habit-main">' +
      '<div class="habit-name">' + esc(h.name) +
      (streak > 0 ? '<span class="habit-streak">' + icon("flame") + streak + " day" + (streak === 1 ? "" : "s") + " streak</span>" : "") +
      "</div>" +
      '<div class="habit-tags">' +
      '<span class="chip">' + icon("calendar") + esc(scheduleLabel(h)) + "</span>" +
      (h.time ? '<span class="chip">' + icon("clock") + esc(A.fmtHHMM(h.time)) + "</span>" : "") +
      (h.quranLinked ? '<span class="chip gold">' + icon("book") + "Quran-linked</span>" : "") +
      (!dueToday ? '<span class="chip">Rest day</span>' : "") +
      "</div></div>" +
      '<div class="habit-week">' + dots.join("") + "</div>" +
      '<button class="habit-check ' + (done ? "on" : "") + '" data-action="toggle-habit" data-id="' + esc(h.id) + '" title="' + (done ? "Mark as not done today" : "Mark done today") + '" aria-label="Toggle ' + esc(h.name) + '" aria-pressed="' + (done ? "true" : "false") + '">' + icon("check") + "</button>" +
      '<button class="icon-btn del" data-action="delete-habit" data-id="' + esc(h.id) + '" title="Delete habit" aria-label="Delete habit">' + icon("trash") + "</button>" +
      "</div>"
    );
  }

  function formHtml() {
    const fm = ui().form;
    return (
      '<article class="card habit-form">' +
      '<div class="card-head"><div class="card-title"><span class="ct-ico">' + icon("plus") + '</span>New habit</div><button class="icon-btn" data-action="habit-cancel" title="Close form" aria-label="Close form">' + icon("x") + "</button></div>" +
      '<div class="form-row">' +
      '<div class="form-field" style="flex:2;min-width:220px"><label class="form-label" for="habit-name-input">Habit name</label><input class="input" id="habit-name-input" type="text" maxlength="80" placeholder="e.g. Read one page of Quran" value="' + esc(fm.name) + '" autocomplete="off" spellcheck="false" data-input="habit-name" /></div>' +
      '<div class="form-field" style="flex:0 1 180px;min-width:160px"><label class="form-label" for="habit-time-input">Reminder (optional)</label><input class="input" id="habit-time-input" type="time" value="' + esc(fm.time) + '" data-change="habit-time" /></div>' +
      "</div>" +
      '<div class="form-field" style="margin-top:14px"><span class="form-label">Icon</span><div class="emoji-row">' +
      EMOJIS.map((e) => '<button class="emoji-btn ' + (fm.emoji === e ? "on" : "") + '" data-action="habit-emoji" data-emoji="' + e + '" aria-label="Choose ' + e + '" aria-pressed="' + (fm.emoji === e ? "true" : "false") + '">' + e + "</button>").join("") +
      "</div></div>" +
      '<div class="form-field" style="margin-top:14px"><span class="form-label">Reminder days <span style="text-transform:none;letter-spacing:0;font-weight:500">— leave empty for every day</span></span><div class="day-row">' +
      A.DAY_NAMES.map((d, i) => '<button class="day-btn ' + (fm.days.includes(i) ? "on" : "") + '" data-action="habit-day" data-day="' + i + '" aria-pressed="' + (fm.days.includes(i) ? "true" : "false") + '">' + d + "</button>").join("") +
      "</div></div>" +
      '<div class="opt-row" style="margin-top:14px"><div><div class="t-name">Quran-linked habit</div><div class="t-desc">Automatically mark this habit done on any day you read, listen to or mark a last-read ayah in Aman.</div></div>' +
      '<button class="switch gold ' + (fm.quranLinked ? "on" : "") + '" data-action="habit-link-toggle" role="switch" aria-checked="' + (fm.quranLinked ? "true" : "false") + '" aria-label="Quran-linked habit"></button></div>' +
      '<div class="form-actions"><button class="btn primary" data-action="habit-save">' + icon("check") + 'Add habit</button><button class="btn ghost" data-action="habit-cancel">Cancel</button></div>' +
      "</article>"
    );
  }

  function suggestionsHtml(presentNames) {
    const avail = SUGGESTIONS.filter((s) => !presentNames.has(s.name.toLowerCase()));
    if (!avail.length) return "";
    return (
      '<article class="card" style="margin-top:16px">' +
      '<div class="card-head"><div class="card-title"><span class="ct-ico gold">' + icon("sparkles") + '</span>Add in one click</div><span class="card-sub">Simple, consistent deeds</span></div>' +
      '<div class="suggest-row" style="margin-top:0">' +
      avail.map((s) => '<button class="suggest-btn" data-action="suggest-habit" data-key="' + s.key + '">' + icon("plus") + s.emoji + " " + esc(s.name) + "</button>").join("") +
      "</div></article>"
    );
  }

  A.views.habits = function () {
    const S = A.S;
    const now = new Date();
    const dk = A.habitDayKey();
    const bsy = false;
    const list = S.habits || [];
    const due = list.filter((h) => A.habitDue(h, now));
    const doneDue = due.filter((h) => h.log && h.log[dk]);
    const pct = due.length ? Math.round((doneDue.length / due.length) * 100) : 0;

    let headline, subline;
    if (!list.length) { headline = "Start with one small habit"; subline = "The Prophet ﷺ said the most beloved deeds to Allah are the most consistent, even if they are small. Pick one below or create your own."; }
    else if (due.length && doneDue.length === due.length) { headline = "Masha'Allah — all done today"; subline = "Every habit due today is complete. Consistency is built one day at a time."; }
    else if (!due.length) { headline = "A rest day from habits"; subline = "Nothing is scheduled for today. You can still mark an extra deed if you wish."; }
    else { headline = doneDue.length + " of " + due.length + " habits complete"; subline = "Small steps add up. Tick each habit as you finish it — your streak grows with every consistent day."; }

    // Week overview (last 7 days ending today)
    const wo = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i, 12);
      const k = A.localDateKey(d);
      const dueOn = list.filter((h) => A.habitDue(h, d));
      const doneOn = dueOn.filter((h) => h.log && h.log[k]).length;
      const p = dueOn.length ? Math.round((doneOn / dueOn.length) * 100) : 0;
      wo.push(
        '<div class="wo-col ' + (k === dk ? "today" : "") + '" title="' + esc(k) + " · " + doneOn + "/" + dueOn.length + ' complete">' +
        '<div class="wo-bar">' + (doneOn > 0 || p > 0 ? '<div class="wo-bar-fill" style="height:' + Math.max(8, p) + '%"></div>' : "") + "</div>" +
        '<div class="wo-label">' + DAY_SHORT[d.getDay()] + "</div></div>"
      );
    }

    const cards = list.map((h) => habitCard(h, now, dk)).join("");
    const present = new Set(list.map((h) => String(h.name).trim().toLowerCase()));
    const headerAction = ui().adding
      ? '<button class="btn ghost sm" data-action="habit-cancel">' + icon("x") + "Close form</button>"
      : '<button class="btn primary sm" data-action="habit-add-open">' + icon("plus") + "New habit</button>";

    return (
      '<div class="view-head">' +
      '<div><h1 class="view-title">Habits</h1><div class="view-sub">Build steady daily worship and good routines. Reminders arrive as Windows notifications at the times you choose.</div></div>' +
      '<div class="view-actions">' + headerAction + "</div>" +
      "</div>" +
      (ui().adding ? formHtml() : "") +
      '<div class="habits-top">' +
      '<article class="card"><div class="habit-summary">' +
      '<div class="ring" style="--pct:' + pct + '"><div class="ring-inner"><span class="ring-num">' + doneDue.length + "/" + due.length + '</span><span class="ring-cap">today</span></div></div>' +
      '<div class="habit-summary-text"><div class="habit-summary-title">' + esc(headline) + '</div><div class="habit-summary-sub">' + esc(subline) + "</div></div>" +
      "</div></article>" +
      '<article class="card"><div class="card-head"><div class="card-title"><span class="ct-ico">' + icon("calendar") + '</span>Last 7 days</div><span class="card-sub">' + (list.length ? "Completion rate" : "No habits yet") + "</span></div>" +
      '<div class="week-overview">' + wo.join("") + "</div></article>" +
      "</div>" +
      (list.length ? '<div class="habit-list">' + cards + "</div>" : "") +
      suggestionsHtml(present)
    );
  };

  A.habits = { init() {} };

  // -------------------------------------------------------------------------
  // Inputs & actions
  // -------------------------------------------------------------------------
  A.inputs["habit-name"] = function (val) { ui().form.name = val; };
  A.changes["habit-time"] = function (val) { ui().form.time = val; };

  A.actions["habit-add-open"] = function () {
    ui().adding = true;
    ui().form = { emoji: "📖", days: [], name: "", time: "", quranLinked: false };
    A.render();
    setTimeout(() => { const el = document.getElementById("habit-name-input"); if (el) el.focus(); }, 40);
  };
  A.actions["habit-cancel"] = function () {
    ui().adding = false;
    A.render();
  };
  A.actions["habit-emoji"] = function (el) {
    captureForm();
    ui().form.emoji = el.dataset.emoji;
    A.render();
    const nameEl = document.getElementById("habit-name-input");
    if (nameEl && ui().form.name) nameEl.focus();
  };
  A.actions["habit-day"] = function (el) {
    captureForm();
    const i = parseInt(el.dataset.day, 10);
    const fm = ui().form;
    if (fm.days.includes(i)) fm.days = fm.days.filter((x) => x !== i);
    else fm.days = [...fm.days, i].sort((a, b) => a - b);
    A.render();
  };
  A.actions["habit-link-toggle"] = function () {
    captureForm();
    ui().form.quranLinked = !ui().form.quranLinked;
    A.render();
  };
  A.actions["habit-save"] = function () {
    captureForm();
    const fm = ui().form;
    if (!String(fm.name || "").trim()) {
      A.toast("Give your habit a name first.", "info");
      const el = document.getElementById("habit-name-input");
      if (el) el.focus();
      return;
    }
    const h = addHabit(fm);
    if (!h) return;
    ui().adding = false;
    A.saveNow();
    A.render();
    A.toast("Habit added: " + h.name, "ok");
  };
  A.actions["suggest-habit"] = function (el) {
    const s = SUGGESTIONS.find((x) => x.key === el.dataset.key);
    if (!s) return;
    if ((A.S.habits || []).some((h) => String(h.name).trim().toLowerCase() === s.name.toLowerCase())) {
      A.toast("You already have that habit.", "info");
      return;
    }
    const h = addHabit({ name: s.name, emoji: s.emoji, time: s.time, days: s.days.slice(), quranLinked: s.quranLinked });
    if (!h) return;
    A.saveNow();
    A.render();
    A.toast("Habit added: " + h.name, "ok");
  };
  A.actions["toggle-habit"] = function (el) {
    const h = (A.S.habits || []).find((x) => x.id === el.dataset.id);
    if (!h) return;
    const dk = A.habitDayKey();
    if (!h.log) h.log = {};
    const wasDone = !!h.log[dk];
    if (wasDone) delete h.log[dk];
    else h.log[dk] = true;
    A.save();
    A.render();
    if (!wasDone) {
      const now = new Date();
      const due = (A.S.habits || []).filter((x) => A.habitDue(x, now));
      if (due.length && due.every((x) => x.log && x.log[dk])) A.toast("All habits complete today, masha'Allah!", "ok");
    }
  };
  A.actions["delete-habit"] = function (el) {
    const h = (A.S.habits || []).find((x) => x.id === el.dataset.id);
    if (!h) return;
    A.confirm({
      title: "Delete this habit?",
      body: "Remove <b>" + esc(h.name) + "</b> and its completion history? This cannot be undone.",
      confirmLabel: "Delete habit",
      danger: true,
      onConfirm: async function () {
        A.S.habits = (A.S.habits || []).filter((x) => x.id !== h.id);
        await A.saveNow();
        A.render();
        A.toast("Habit removed.", "info");
      },
    });
  };
})();
