import { app, BrowserWindow } from 'electron'
import fs from 'fs'
import path from 'path'
import http from 'http'
import mime from 'mime'
import { URL } from 'url'
import { DIST, APP_ICON_PATH } from './constants.js'
import {
  registerFileDialogHandlers,
  registerProjectHandlers,
  registerDatabaseHandlers,
  registerAutomationHandlers,
  registerTemplateHandlers,
  registerExportHandlers,
  registerMiscHandlers,
  registerWishlistHandlers
} from './utils/index.js'

let mainWindow

// Ensure single instance; focus existing window on subsequent launches
const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      if (!mainWindow.isVisible()) mainWindow.show()
      mainWindow.focus()
    }
  })
}

function createWindow() {
  if (process.env.NODE_ENV === 'development') {
    mainWindow = new BrowserWindow({
      width: 1800,
      height: 800,
      icon: APP_ICON_PATH,
      webPreferences: {
        preload: path.join(__dirname, '../preload/index.cjs'),
        sandbox: true
      }
    })
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow = new BrowserWindow({
      width: 1800,
      height: 800,
      icon: APP_ICON_PATH,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        preload: path.join(__dirname, '../preload/index.cjs'),
        sandbox: false
      }
    })
    mainWindow.loadFile(path.join(DIST, 'index.html'))
  }

  mainWindow.removeMenu()

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
if (gotTheLock) {
  app.whenReady().then(() => {
    createWindow()
    startVideoServer()

    // Register IPC handlers
    registerFileDialogHandlers(mainWindow)
    registerProjectHandlers(mainWindow)
    registerDatabaseHandlers()
    registerAutomationHandlers()
    registerTemplateHandlers(mainWindow)
    registerExportHandlers(mainWindow)
    registerMiscHandlers()
    registerWishlistHandlers()

    app.on('activate', function () {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
// Inline file dialog handlers removed; handled in ./utils/file-dialog-handlers.js

const VIDEO_SERVER_PORT = 34567

let videoServer
function startVideoServer() {
  if (videoServer) return
  try {
    videoServer = http.createServer((req, res) => {
      try {
        const url = new URL(req.url, `http://localhost:${VIDEO_SERVER_PORT}`)
        const filePath = url.searchParams.get('path')
        if (!filePath) {
          res.writeHead(400)
          res.end('Missing path')
          return
        }
        if (!fs.existsSync(filePath)) {
          res.writeHead(404)
          res.end('Not found')
          return
        }
        const stat = fs.statSync(filePath)
        const mimeType = mime.getType(filePath) || 'application/octet-stream'
        res.writeHead(200, {
          'Content-Type': mimeType,
          'Content-Length': stat.size,
          'Accept-Ranges': 'bytes'
        })
        fs.createReadStream(filePath).pipe(res)
      } catch (err) {
        res.writeHead(500)
        res.end('Internal server error')
      }
    })
    videoServer.on('error', (err) => {
      if (err && err.code === 'EADDRINUSE') {
        console.warn(`Video server port ${VIDEO_SERVER_PORT} already in use; skipping start`)
      } else {
        console.error('Video server error:', err)
      }
    })
    videoServer.listen(VIDEO_SERVER_PORT, () => {
      console.log('Video server running on port', VIDEO_SERVER_PORT)
    })
  } catch (e) {
    console.error('Failed to start video server:', e)
  }
}
