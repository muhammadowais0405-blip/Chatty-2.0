import { app, BrowserWindow, shell } from 'electron'
import { readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { getDb, closeDb } from './db'
import { registerIpcHandlers } from './ipc/register'
import { registerAppProtocolScheme, handleAppProtocolRequests } from './attachments/serveAttachment'
import { loadWindowState, trackWindowState } from './windowState'
import { startAutoBackup } from './backup/autoBackup'

// The app is called Chatty, but the data folder keeps its original name so that
// existing libraries are never orphaned by a rename. Must run before anything reads userData.
app.setPath('userData', join(app.getPath('appData'), 'chat-archiver'))
if (process.platform === 'win32') app.setAppUserModelId('com.chatarchiver.app')

registerAppProtocolScheme() // must run before app is ready

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  const state = loadWindowState()

  mainWindow = new BrowserWindow({
    title: 'Chatty',
    width: state.width,
    height: state.height,
    x: state.x,
    y: state.y,
    minWidth: 960,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#13121b',
    // Frameless: the page draws its own top bar. Windows still draws the minimise,
    // maximise and close buttons (and keeps snap layouts) in the overlay area on the right.
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#161221', symbolColor: '#f1eff7', height: 44 },
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  if (state.maximized) mainWindow.maximize()

  // No File/Edit menu in the installed app (the dev build keeps it for reload and DevTools).
  if (app.isPackaged && process.platform !== 'darwin') mainWindow.removeMenu()

  trackWindowState(mainWindow)
  mainWindow.on('closed', () => {
    mainWindow = null
  })

  mainWindow.on('ready-to-show', () => mainWindow?.show())

  // Open external links (e.g. from an eventual "about" screen) in the
  // system browser instead of navigating the app window.
  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // electron-vite sets ELECTRON_RENDERER_URL in dev mode (vite dev server);
  // in a packaged/built app it's unset and we load the built HTML file.
  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

/** Zip imports and backup checks extract into the OS temp dir; sweep leftovers. */
function cleanupStaleTempDirs(): void {
  try {
    for (const name of readdirSync(tmpdir())) {
      if (name.startsWith('chat-archiver-')) {
        rmSync(join(tmpdir(), name), { recursive: true, force: true })
      }
    }
  } catch {
    /* ignore */
  }
}

const gotSingleInstanceLock = app.requestSingleInstanceLock()

if (!gotSingleInstanceLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  })

  app.whenReady().then(() => {
    cleanupStaleTempDirs()
    const db = getDb()
    handleAppProtocolRequests()
    registerIpcHandlers()
    startAutoBackup(db)
    createWindow()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })

  app.on('window-all-closed', () => {
    closeDb()
    if (process.platform !== 'darwin') app.quit()
  })
}
