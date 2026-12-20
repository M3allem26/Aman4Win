/* Aman — app-block overlay logic */
(function () {
  "use strict";
  const V = window.AMAN_VERSES, Q = window.AMAN_QURAN;
  const params = new URLSearchParams(location.search);
  const $ = (id) => document.getElementById(id);
  const appEl = $("app-label"), arEl = $("verse-ar"), enEl = $("verse-en"), refEl = $("verse-ref");
  const closeBtn = $("btn-close-app"), dismissBtn = $("btn-dismiss"), hintEl = $("auto-hint");
  let currentExe = params.get("exe") || "";
  let left = 40, timer = null;

  function pickVerse() {
    const pool = V.overlayPool();
    const vp = params.get("verse");
    let idx = vp != null && /^\d+$/.test(vp) ? parseInt(vp, 10) % pool.length : Math.floor(Math.random() * pool.length);
    const r = V.resolveItem(Q, pool[idx]);
    arEl.textContent = r.ar || "";
    enEl.textContent = r.en || "";
    refEl.textContent = r.ref || "";
  }
  function setApp(label) {
    appEl.textContent = label || "a distracting app";
  }
  function refreshCloseButton() {
    const canClose = !!currentExe && !/preview/i.test(currentExe);
    closeBtn.style.display = canClose ? "" : "none";
  }
  function updateHint() {
    hintEl.textContent = left > 0 ? "Closes automatically in " + left + "s" : "Closing…";
  }
  function startCountdown() {
    clearInterval(timer);
    left = 40;
    updateHint();
    timer = setInterval(() => {
      left--;
      if (left <= 0) { clearInterval(timer); updateHint(); return; }
      updateHint();
    }, 1000);
  }

  closeBtn.addEventListener("click", () => {
    if (currentExe && !/preview/i.test(currentExe)) window.amanDialog.quitApp(currentExe);
    else window.amanDialog.close();
  });
  dismissBtn.addEventListener("click", () => window.amanDialog.close());
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") window.amanDialog.close(); });

  if (window.amanDialog && window.amanDialog.onUpdate) {
    window.amanDialog.onUpdate((payload) => {
      if (!payload) return;
      currentExe = payload.exe || "";
      setApp(payload.appLabel);
      refreshCloseButton();
      pickVerse();
      startCountdown();
    });
  }

  setApp(params.get("app"));
  refreshCloseButton();
  pickVerse();
  startCountdown();
})();
