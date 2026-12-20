/* Aman renderer — boot */
(function () {
  "use strict";
  window.addEventListener("error", function (e) {
    if (window.A && window.A.toast) {
      // Surfaced in devtools too; avoid crashing silently.
      console.error("window error", e.message || e);
    }
  });
  window.addEventListener("unhandledrejection", function (e) {
    console.error("unhandled rejection", e.reason);
  });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { window.A.boot(); });
  } else {
    window.A.boot();
  }
})();
