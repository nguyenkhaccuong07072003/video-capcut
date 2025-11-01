import { ipcMain, dialog } from 'electron'
import path from 'path'
import fs from 'fs'
import { getFolderStats } from '../shared/file-handlers.js'
import { getMediaDuration } from '../../../../common/project/project.utils.js'

const mimeTypes = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.bmp': 'image/bmp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.avi': 'video/x-msvideo',
  '.mkv': 'video/x-matroska',
  '.wmv': 'video/x-ms-wmv',
  '.flv': 'video/x-flv',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.aac': 'audio/aac',
  '.flac': 'audio/flac',
  '.m4a': 'audio/m4a'
}

export function registerFileDialogHandlers(mainWindow) {
  ipcMain.handle('open-file-dialog', async () => {
    try {
      const result = await dialog.showOpenDialog({
        properties: ['openFile', 'multiSelections'],
        filters: [
          {
            name: 'Media Files',
            extensions: [
              'jpg',
              'jpeg',
              'png',
              'gif',
              'webp',
              'bmp',
              'svg',
              'mp4',
              'mov',
              'avi',
              'mkv',
              'wmv',
              'flv',
              'webm',
              'mp3',
              'wav',
              'ogg',
              'aac',
              'flac',
              'm4a'
            ]
          }
        ]
      })

      if (result.canceled) return { canceled: true }
      return { canceled: false, filePaths: result.filePaths }
    } catch (error) {
      console.error('Main: Error opening file dialog:', error)
      throw error
    }
  })

  ipcMain.handle('read-file', async (event, filePath) => {
    try {
      if (!filePath) throw new Error('File path is required')
      const normalizedPath = path.normalize(filePath)
      if (!fs.existsSync(normalizedPath)) throw new Error(`File not found: ${normalizedPath}`)
      const data = await fs.promises.readFile(normalizedPath)
      const ext = path.extname(normalizedPath).toLowerCase()
      const fileName = path.basename(normalizedPath)
      const fileStats = await fs.promises.stat(normalizedPath)
      const mimeType = mimeTypes[ext] || 'application/octet-stream'
      const base64Data = `data:${mimeType};base64,${data.toString('base64')}`
      let duration
      if (
        [
          '.mp4',
          '.mov',
          '.avi',
          '.mkv',
          '.wmv',
          '.flv',
          '.webm',
          '.mp3',
          '.wav',
          '.ogg',
          '.aac',
          '.flac'
        ].includes(ext)
      ) {
        duration = await getMediaDuration(normalizedPath)
      }
      return {
        path: normalizedPath,
        base64: base64Data,
        name: fileName,
        size: fileStats.size,
        type: ext,
        lastModified: fileStats.mtime.toISOString(),
        duration
      }
    } catch (error) {
      console.error('Main: Error reading file:', error)
      throw error
    }
  })

  ipcMain.handle('get-folder-stats', async (event, folderPath) => {
    return await getFolderStats(folderPath)
  })

  ipcMain.on('select-folder', async (event, data) => {
    const result = await dialog.showOpenDialog(mainWindow, { properties: ['openDirectory'] })
    if (!result.canceled) {
      mainWindow.webContents.send('folder-selected', {
        path: result.filePaths[0],
        inputId: data.inputId
      })
    }
  })
}
