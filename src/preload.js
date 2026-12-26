const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('retroApi', {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (patch) => ipcRenderer.invoke('settings:save', patch),
  setTheme: (themeId) => ipcRenderer.invoke('ui:setTheme', themeId),
  getCatalog: () => ipcRenderer.invoke('catalog:get'),
  fetchRooms: () => ipcRenderer.invoke('api:fetchRooms'),
  joinGame: (payload) => ipcRenderer.invoke('game:join', payload),
  createGame: (config) => ipcRenderer.invoke('game:create', config),
  getHostStatus: () => ipcRenderer.invoke('host:status'),
  joinBackgroundHost: (hostId) => ipcRenderer.invoke('host:join', hostId),
  stopBackgroundHost: (hostId) => ipcRenderer.invoke('host:stop', hostId),
  getHostLogs: (hostId) => ipcRenderer.invoke('host:getLogs', hostId),
  sendHostCommand: (hostId, cmd) => ipcRenderer.invoke('host:command', { hostId, cmd }),
  changeHostMap: (hostId, map) => ipcRenderer.invoke('host:changeMap', { hostId, map }),
  clearGameCache: () => ipcRenderer.invoke('game:clearCache'),
  openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url),
  checkForUpdate: () => ipcRenderer.invoke('update:check'),
  onHostChanged: (callback) => {
    ipcRenderer.on('host:changed', (_e, info) => callback(info));
  },
  onHostLog: (callback) => {
    ipcRenderer.on('host:log', (_e, line) => callback(line));
  },
  onGameClosed: (callback) => {
    ipcRenderer.on('game:closed', () => callback());
  }
});
