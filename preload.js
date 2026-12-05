const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('tetrio', {
  platform: process.platform,
  startOnlineServer: () => ipcRenderer.invoke('online-server-start')
});
