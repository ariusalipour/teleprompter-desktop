import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('teleprompterDesktop', {
  openTeleprompter: () => ipcRenderer.invoke('teleprompter:open'),
})
