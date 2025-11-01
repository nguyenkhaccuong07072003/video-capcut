import path from 'path'
import fs from 'fs'
import { app } from 'electron'
import { is } from '@electron-toolkit/utils'

import { PROJECT_PATH } from '../../constants.js'

// Return absolute path to automation script (PowerShell)
export function getAutomationScriptPath(scriptName) {
  return path.join(PROJECT_PATH, 'common', 'automation', scriptName)
}

// Return caption images directory depending on environment
export function getCaptionDir() {
  if (is.dev) {
    return path.join(app.getAppPath(), 'common', 'automation', 'caption')
  }
  return path.join(process.resourcesPath, 'common', 'automation', 'caption')
}

// Return wishlist database path; ensure directory exists in production
export function getWishlistDbPath() {
  if (is.dev) {
    return path.join(
      app.getAppPath(),
      'src',
      'renderer',
      'src',
      'data',
      'database',
      'wishlist.json'
    )
  }
  const dbPath = path.join(process.resourcesPath, 'data', 'database', 'wishlist.json')
  const dbDir = path.dirname(dbPath)
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true })
  }
  return dbPath
}
