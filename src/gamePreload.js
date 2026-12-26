const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('__retroOverlay', {
  toggleFullscreen: () => ipcRenderer.invoke('game:toggleFullscreen'),
  exitGame: () => ipcRenderer.invoke('game:exit'),
  setCrosshairEnabled: (enabled) => ipcRenderer.invoke('game:setCrosshairEnabled', enabled)
});
