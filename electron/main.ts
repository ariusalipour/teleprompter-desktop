import { app, BrowserWindow, ipcMain } from 'electron'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const isDev = process.env.VITE_DEV_SERVER_URL !== undefined

let editorWindow: BrowserWindow | null = null
let teleprompterWindow: BrowserWindow | null = null
const viteDevServerUrl = process.env.VITE_DEV_SERVER_URL

async function loadWindow(window: BrowserWindow, hash = '') {
  if (isDev) {
    if (viteDevServerUrl === undefined) {
      throw new Error('VITE_DEV_SERVER_URL is not available in development mode.')
    }

    const devUrl = hash.length > 0 ? `${viteDevServerUrl}#${hash}` : viteDevServerUrl
    await window.loadURL(devUrl)
    return
  }

  await window.loadFile(path.join(__dirname, '../dist/index.html'), {
    hash,
  })
}

function createEditorWindow() {
  editorWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1100,
    minHeight: 760,
    backgroundColor: '#111114',
    title: 'Teleprompter Desktop',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    },
  })

  void loadWindow(editorWindow)

  editorWindow.on('closed', () => {
    editorWindow = null
    if (teleprompterWindow !== null && !teleprompterWindow.isDestroyed()) {
      teleprompterWindow.close()
    }
  })
}

function createTeleprompterWindow() {
  if (teleprompterWindow !== null && !teleprompterWindow.isDestroyed()) {
    teleprompterWindow.focus()
    return
  }

  teleprompterWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#050505',
    title: 'Teleprompter View',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    },
  })

  void loadWindow(teleprompterWindow, 'view=teleprompter')

  teleprompterWindow.on('closed', () => {
    teleprompterWindow = null
  })
}

app.whenReady().then(() => {
  createEditorWindow()

  ipcMain.handle('teleprompter:open', () => {
    createTeleprompterWindow()
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createEditorWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
