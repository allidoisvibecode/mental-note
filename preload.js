const { contextBridge, ipcRenderer: r } = require('electron');
contextBridge.exposeInMainWorld('api', {
  load: () => r.sendSync('load'),
  save: s => r.send('save', s),
  saveSync: s => r.sendSync('save-sync', s),
  pick: k => r.invoke('pick', k),
  fonts: () => r.invoke('fonts'),
  read: p => r.invoke('read', p),
  min: () => r.send('min'),
  close: () => r.send('close'),
  notify: (t, b) => r.send('notify', t, b),
  bg: o => r.send('bg', o),
  onVisible: f => r.on('visible', (e, on) => f(on)),
  openFolder: () => r.send('open-folder')
});
