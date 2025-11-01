import { ipcMain } from 'electron'
import fs from 'fs'
import path from 'path'
import { is } from '@electron-toolkit/utils'
import { defaultTransition, defaultEffect, defaultAnimation } from './default-data.js'

function findKeyInObject(obj, targetKey) {
  if (!obj || typeof obj !== 'object') return null
  if (targetKey in obj) return obj[targetKey]
  for (const value of Object.values(obj)) {
    if (typeof value === 'object' && value !== null) {
      const foundValue = findKeyInObject(value, targetKey)
      if (foundValue) return foundValue
    }
  }
  return null
}

export function registerDatabaseHandlers() {
  ipcMain.handle('read-transition-module', async (event, filePath) => {
    try {
      if (!filePath) throw new Error('File path is required')
      const normalizedPath = path.normalize(
        is.dev ? filePath : path.join(process.resourcesPath, 'data/database/transition.json')
      )
      if (!fs.existsSync(normalizedPath)) {
        const defaultContent = { transitions: [defaultTransition] }
        await fs.promises.writeFile(
          normalizedPath,
          JSON.stringify(defaultContent, null, 2),
          'utf-8'
        )
        return defaultContent
      }
      const content = await fs.promises.readFile(normalizedPath, 'utf-8')
      const data = JSON.parse(content)
      if (!data.transitions || data.transitions.length === 0) data.transitions = [defaultTransition]
      return data
    } catch (error) {
      console.error('Main: Error reading transition module:', error)
      return { transitions: [defaultTransition] }
    }
  })

  ipcMain.handle('read-effect-module', async (event, filePath) => {
    try {
      if (!filePath) throw new Error('File path is required')
      const normalizedPath = path.normalize(
        is.dev ? filePath : path.join(process.resourcesPath, 'data/database/effect.json')
      )
      if (!fs.existsSync(normalizedPath)) {
        const defaultContent = { effects: [defaultEffect] }
        await fs.promises.writeFile(
          normalizedPath,
          JSON.stringify(defaultContent, null, 2),
          'utf-8'
        )
        return defaultContent
      }
      const content = await fs.promises.readFile(normalizedPath, 'utf-8')
      const data = JSON.parse(content)
      if (!data.effects || data.effects.length === 0) data.effects = [defaultEffect]
      return data
    } catch (error) {
      console.error('Main: Error reading effect module:', error)
      return { effects: [defaultEffect] }
    }
  })

  ipcMain.handle('read-animation-module', async (event, filePath) => {
    try {
      if (!filePath) throw new Error('File path is required')
      const normalizedPath = path.normalize(
        is.dev ? filePath : path.join(process.resourcesPath, 'data/database/animation.json')
      )
      if (!fs.existsSync(normalizedPath)) {
        const defaultContent = {
          animationIn: [defaultAnimation],
          animationOut: [{ ...defaultAnimation, type: 'out' }],
          animationCombo: [{ ...defaultAnimation, type: 'group' }]
        }
        await fs.promises.writeFile(
          normalizedPath,
          JSON.stringify(defaultContent, null, 2),
          'utf-8'
        )
        return defaultContent
      }
      const content = await fs.promises.readFile(normalizedPath, 'utf-8')
      const data = JSON.parse(content)
      if (!data.animationIn || data.animationIn.length === 0) data.animationIn = [defaultAnimation]
      if (!data.animationOut || data.animationOut.length === 0)
        data.animationOut = [{ ...defaultAnimation, type: 'out' }]
      if (!data.animationCombo || data.animationCombo.length === 0)
        data.animationCombo = [{ ...defaultAnimation, type: 'group' }]
      return data
    } catch (error) {
      console.error('Main: Error reading animation module:', error)
      return {
        animationIn: [defaultAnimation],
        animationOut: [{ ...defaultAnimation, type: 'out' }],
        animationCombo: [{ ...defaultAnimation, type: 'group' }]
      }
    }
  })

  ipcMain.handle('read-file-effect-extra-json', async (event, { basePath, fileName }) => {
    try {
      if (!basePath || !fileName) throw new Error('Base path and file name are required')
      const normalizedPath = path.normalize(path.join(basePath, fileName))
      if (!fs.existsSync(normalizedPath)) return null
      const content = await fs.promises.readFile(normalizedPath, 'utf-8')
      const data = JSON.parse(content)
      const adjustParams = findKeyInObject(data, 'effect_adjust_params')
      if (!adjustParams) return null
      return adjustParams.map((param) => ({
        default_value: param.default,
        name: param.effect_key,
        value: param.default
      }))
    } catch (error) {
      console.error('Error reading extra.json:', error)
      return null
    }
  })
}
