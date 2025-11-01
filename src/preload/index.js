const { contextBridge, ipcRenderer } = require('electron')

// Custom APIs for renderer
const api = {
  readFile: async (filePath) => {
    try {
      const result = await ipcRenderer.invoke('read-file', filePath)
      return {
        path: result.path,
        base64: result.base64,
        name: result.name,
        size: result.size,
        type: result.type,
        lastModified: result.lastModified,
        duration: result.duration
      }
    } catch (error) {
      console.error('Preload: Error reading file:', error)
      throw error
    }
  },
  openFileDialog: async () => {
    try {
      const result = await ipcRenderer.invoke('open-file-dialog')
      return result
    } catch (error) {
      console.error('Preload: Error opening file dialog:', error)
      throw error
    }
  },
  getFilePath: async (file) => {
    try {
      const result = await ipcRenderer.invoke('get-file-path', file)
      return result
    } catch (error) {
      console.error('Preload: Error getting file path:', error)
      throw error
    }
  },
  listCaptionImages: () => ipcRenderer.invoke('listCaptionImages'),
  runCaptionAutomation: (args) => ipcRenderer.invoke('run-caption-automation', args)
}

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
try {
  contextBridge.exposeInMainWorld('api', api)
} catch (error) {
  console.error('Preload: Error exposing API:', error)
}

contextBridge.exposeInMainWorld('electron', {
  send: (channel, data) => {
    // whitelist channels
    const validChannels = [
      'select-folder',
      'create-project',
      'save-project-file',
      'load-templates',
      'open-template-folder',
      'open-capcut-app',
      'export-to-capcut',
      'transform-template'
    ]
    if (validChannels.includes(channel)) {
      ipcRenderer.send(channel, data)
    }
  },
  receive: (channel, func) => {
    const validChannels = [
      'folder-selected',
      'project-created',
      'save-file-result',
      'templates-loaded',
      'folder-open-result',
      'open-capcut-app-result',
      'export-to-capcut-result',
      'transform-template-result'
    ]
    if (validChannels.includes(channel)) {
      // Remove any existing listeners
      ipcRenderer.removeAllListeners(channel)
      // Add new listener
      ipcRenderer.on(channel, (event, ...args) => func(...args))
    }
  },
  getPlatform: () => process.platform,
  selectFiles: () => ipcRenderer.invoke('select-files'),
  getFileDetails: (filePaths) => ipcRenderer.invoke('get-file-details', filePaths),
  // Thêm các IPC handlers mới
  invoke: (channel, ...args) => {
    const validChannels = [
      'get-capcut-cache-path',
      'read-directory',
      'is-directory',
      'read-text-file',
      'get-folder-stats',
      'read-file',
      'read-transition-module',
      'read-effect-module',
      'read-file-effect-extra-json',
      'save-json-file',
      'read-animation-module',
      'preview-video',
      'get-folder-info',
      'play-video',
      'export-video-automation',
      'save-wishlist',
      'update-wishlist',
      'delete-wishlist',
      'get-wishlist',
      'delete-project',

      // CapCut paths and system info
      'get-system-info',
      'get-capcut-paths',

      // analysis youtube video
      'select-excel-file',
      'export-youtube-project',
      'update-template-version'
    ]
    if (validChannels.includes(channel)) {
      return ipcRenderer.invoke(channel, ...args)
    }
    return Promise.reject(new Error(`Invalid channel: ${channel}`))
  }
})

// Log when preload script is loaded
