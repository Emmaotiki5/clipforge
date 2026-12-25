'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('clipForge', {
  list: () => ipcRenderer.invoke('clip:list'),
  copy: (text) => ipcRenderer.invoke('clip:copy', text),
  togglePin: (id) => ipcRenderer.invoke('clip:pin', id),
  remove: (id) => ipcRenderer.invoke('clip:del', id),
  clearUnpinned: () => ipcRenderer.invoke('clip:clear'),
  onUpdated: (cb) => ipcRenderer.on('clip:updated', (_e, d) => cb(d)),
});
