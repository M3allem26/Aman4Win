/* Aman — full-screen prayer reminder logic */
(function () {
  "use strict";
  const V = window.AMAN_VERSES, Q = window.AMAN_QURAN;
  const params = new URLSearchParams(location.search);
  const $ = (id) => document.getElementById(id);
  const key = params.get("key") || "fajr";
  const dateKey = params.get("dateKey") || "";
  const isTest = params.get("test") === "1";
  const name = params.get("name") || "Prayer";
  const arabic = params.get("arabic") || "";
  const time = params.get("time") || "";

  $("prayer-ar").textContent = isTest ? "الفجر" : arabic;
  $("prayer-name").textContent = isTest ? "Fajr · preview" : name;
  $("prayer-time").textContent = time ? "at " + time : "";
  $("prayer-time").style.display = time ? "" : "none";
  $("eyebrow").textContent = isTest ? "Preview · full-screen prayer reminder" : "It's time to pray";

  // Resolve a verse / hadith from the shared pools
  const pool = V.overlayPool();
  const item = pool[Math.floor(Math.random() * pool.length)];
  const r = V.resolveItem(Q, item);
  $("verse-ar").textContent = r.ar || "";
  $("verse-en").textContent = r.en || "";
  $("verse-ref").textContent = r.ref || "";

  const prayedBtn = $("btn-prayed"), snoozeBtn = $("btn-snooze"), laterBtn = $("btn-later");
  const hintEl = $("auto-hint"), footNote = $("foot-note");
  let left = 5 * 60, timer = null;

  if (isTest) {
    prayedBtn.textContent = "Close preview";
    snoozeBtn.style.display = "none";
    laterBtn.style.display = "none";
    footNote.textContent = "Preview only — nothing is logged or changed";
    prayedBtn.addEventListener("click", () => window.amanDialog.close());
  } else {
    prayedBtn.addEventListener("click", () => {
      if (dateKey) window.amanDialog.prayDone(key, dateKey);
      else window.amanDialog.close();
    });
    snoozeBtn.addEventListener("click", () => {
      if (dateKey) window.amanDialog.snooze(key, dateKey, 10);
      else window.amanDialog.close();
    });
    if (dateKey) {
      snoozeBtn.textContent = "Remind me in 10 min";
    }
  }
  laterBtn.addEventListener("click", () => window.amanDialog.close());
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") window.amanDialog.close(); });

  function tick() {
    left = Math.max(0, left - 1);
    const m = Math.floor(left / 60), s = left % 60;
    hintEl.textContent = left > 0 ? "Closes automatically in " + m + ":" + String(s).padStart(2, "0") : "Closing…";
  }
  timer = setInterval(tick, 1000);
  window.addEventListener("beforeunload", () => clearInterval(timer));
})();
