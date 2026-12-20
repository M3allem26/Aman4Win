const { contextBridge, ipcRenderer } = require("electron");

function on(channel, cb) {
  const listener = (_event, payload) => cb(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld("aman", {
  getState: () => ipcRenderer.invoke("store:get"),
  setStore: (store) => ipcRenderer.invoke("store:set", store),
  applyHosts: (payload) => ipcRenderer.invoke("hosts:apply", payload),
  restoreHosts: () => ipcRenderer.invoke("hosts:restore"),
  hostsStatus: () => ipcRenderer.invoke("hosts:status"),
  setStartup: (enabled) => ipcRenderer.invoke("app:startup", enabled),
  openExternal: (url) => ipcRenderer.invoke("app:open-external", url),
  quit: () => ipcRenderer.invoke("app:quit"),
  resetData: () => ipcRenderer.invoke("app:reset"),
  notify: (title, body) => ipcRenderer.invoke("notify", { title, body }),
  testOverlay: () => ipcRenderer.invoke("overlay:test"),
  testReminder: () => ipcRenderer.invoke("reminder:test"),
  ready: (info) => ipcRenderer.invoke("renderer:ready", info),
  reportError: (msg) => ipcRenderer.invoke("renderer:error", msg),

  onStoreUpdated: (cb) => on("store-updated", cb),
  onPlayChime: (cb) => on("play-chime", cb),
  onPrayerTime: (cb) => on("prayer:time", cb),
  onNavigate: (cb) => on("navigate", cb),
  onRecalc: (cb) => on("protection:recalc", cb),
});
