const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electron', {
    pickFile: () => ipcRenderer.invoke('pick-file'),
    openFile: (filePath) => ipcRenderer.invoke('open-file', filePath),
    // Add more methods here as needed
});
