const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("amanDialog", {
  close: () => ipcRenderer.invoke("dialog:close"),
  quitApp: (exe) => ipcRenderer.invoke("overlay:quit-app", exe),
  prayDone: (key, dateKey) => ipcRenderer.invoke("prayer:done", { key, dateKey }),
  snooze: (key, dateKey, minutes) => ipcRenderer.invoke("prayer:snooze", { key, dateKey, minutes }),
  onUpdate: (cb) => {
    ipcRenderer.on("overlay:update", (_e, payload) => cb(payload));
  },
});
