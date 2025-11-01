import { ipcMain, shell } from 'electron'
import os from 'os'
import fs from 'fs'
import path from 'path'
import { readDirectory, isDirectory, readTextFile } from '../shared/file-handlers.js'

// Re-implement the functions locally to avoid import path issues
let hasLoggedSystemInfo = false

function logSystemInfoOnce() {
  if (hasLoggedSystemInfo) return
  hasLoggedSystemInfo = true
  
  try {
    const userInfo = os.userInfo()
    const systemInfo = {
      username: userInfo.username,
      pcName: os.hostname(),
      homedir: os.homedir(),
    }
    
    console.log('Username:', systemInfo.username)
    console.log('PC Name:', systemInfo.pcName)
    console.log('Home Directory:', systemInfo.homedir)
    
    // Log CapCut paths
    const paths = getCapCutPaths()
    console.log('1. CapCut Path:', paths.capcutPath)
    console.log('2. Default Path:', paths.defaultPath)
    console.log('3. Target Path:', paths.targetPath)
    console.log('4. Template Path:', paths.templatePath)
    console.log('5. Effect Path:', paths.effectPath)
  } catch (error) {
    console.error('Error logging system info:', error)
  }
}

function getCurrentUsername() {
  try {
    return os.userInfo().username
  } catch (error) {
    console.error('Error getting username:', error)
    return 'Admin' 
  }
}

function getCapCutPaths(username = null) {
  const currentUser = username || getCurrentUsername()

  const paths = {
    capcutPath: process.env.CAPCUT_PATH || `C:\\Users\\${currentUser}\\AppData\\Local\\CapCut\\Apps\\CapCut.exe`,
    defaultPath: process.env.DEFAULT_PATH || `C:\\Users\\${currentUser}\\Desktop\\clone`,
    targetPath: process.env.TARGET_PATH || `C:\\Users\\${currentUser}\\AppData\\Local\\CapCut\\User Data\\Projects\\com.lveditor.draft`,
    templatePath: process.env.TEMPLATE_PATH || `C:\\Template Capcut`,
    effectPath: process.env.EFFECT_PATH || `C:\\Users\\${currentUser}\\AppData\\Local\\CapCut\\User Data\\Cache\\effect`
  }

  
  return paths
}



function getSystemInfo() {
  try {
    const userInfo = os.userInfo()
    const systemInfo = {
      username: userInfo.username,
      pcName: os.hostname(),
      platform: os.platform(),
      arch: os.arch(),
      homedir: os.homedir(),
      tempdir: os.tmpdir()
    }
    
    return systemInfo
  } catch (error) {
    console.error('Error getting system info:', error)
    const fallbackInfo = {
      username: 'Admin',
      pcName: 'Unknown',
      platform: 'win32',
      homedir: 'C:\\Users\\Admin',
    }
    
    return fallbackInfo
  }
}

export function registerMiscHandlers() {
  // System info handler
  ipcMain.handle('get-system-info', async () => {
    try {
      logSystemInfoOnce() 
      return getSystemInfo()
    } catch (error) {
      console.error('Error getting system info:', error)
      throw error
    }
  })

  // CapCut paths handlers
  ipcMain.handle('get-capcut-paths', async (event, username = null) => {
    try {
      return getCapCutPaths(username)
    } catch (error) {
      console.error('Error getting CapCut paths:', error)
      throw error
    }
  })



  ipcMain.handle('get-capcut-cache-path', (event, effectPathInput) => {
    if (!effectPathInput) {
      const homeDir = os.homedir()
      return path.join(homeDir, 'AppData', 'Local', 'CapCut', 'User Data', 'Cache', 'effect')
    }
    return effectPathInput
  })

  ipcMain.handle('read-directory', async (event, dirPath) => {
    return await readDirectory(dirPath)
  })

  ipcMain.handle('is-directory', async (event, filePath) => {
    return await isDirectory(filePath)
  })

  ipcMain.handle('read-text-file', async (event, filePath) => {
    return await readTextFile(filePath)
  })

  ipcMain.handle('get-folder-info', async (event, { basePath, folderName }) => {
    try {
      const folderPath = path.join(basePath, folderName)
      const isDir = await isDirectory(folderPath)
      if (!isDir) return null
      const files = await readDirectory(folderPath)
      const imageFile = files.find((file) =>
        ['.jpg', '.jpeg', '.png', '.gif'].includes(path.extname(file).toLowerCase())
      )
      if (imageFile) {
        const imagePath = path.join(folderPath, imageFile)
        const imageBuffer = await fs.promises.readFile(imagePath)
        const base64Image = `data:image/${path.extname(imageFile).slice(1)};base64,${imageBuffer.toString('base64')}`
        return { isDirectory: true, imagePath: base64Image }
      }
      return { isDirectory: true, imagePath: null }
    } catch (error) {
      console.error('Error getting folder info:', error)
      return null
    }
  })

  ipcMain.handle('play-video', async (event, { basePath, folderName }) => {
    try {
      const fullPath = path.join(basePath, folderName)
      const files = fs.readdirSync(fullPath)
      const videoFile = files.find((file) =>
        ['.mp4', '.mov', '.avi', '.mkv'].includes(path.extname(file).toLowerCase())
      )
      if (!videoFile)
        return { success: false, message: 'Video file not found in folder ' + folderName }
      const videoPath = path.join(fullPath, videoFile)
      await shell.openPath(videoPath)
      return { success: true, message: 'Playing video' }
    } catch (error) {
      console.error('Error playing video:', error)
      return { success: false, message: 'Cannot play video: ' + error.message }
    }
  })
}
