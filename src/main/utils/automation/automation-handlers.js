import { ipcMain } from 'electron'
import fs from 'fs'
import path from 'path'
import { getAutomationScriptPath, getCaptionDir } from '../shared/path-utils.js'
import { runAutomation, runCaptionAutomation } from '../../../../common/automation/automation.js'

export function registerAutomationHandlers() {
  ipcMain.handle('export-video-automation', async (event, { capcutPath, inputText }) => {
    const results = []
    const windowConfig = { windowWidth: 1280, windowHeight: 720 }
    const scriptPath = getAutomationScriptPath('run-automation.ps1')
    for (const projectName of inputText) {
      try {
        const result = await runAutomation({
          scriptPath,
          capcutPath,
          projectName,
          windowWidth: windowConfig.windowWidth,
          windowHeight: windowConfig.windowHeight
        })
        await new Promise((resolve) => setTimeout(resolve, 2000))
        results.push({ input: projectName, result, success: true })
      } catch (err) {
        console.error(`Failed to process project: ${projectName}`, err)
        results.push({
          input: projectName,
          error: err.error || err.message || 'Unknown error',
          success: false
        })
      }
    }
    return results
  })

  ipcMain.handle('listCaptionImages', async () => {
    const dir = getCaptionDir()
    if (!fs.existsSync(dir)) return []
    const files = fs.readdirSync(dir)
    return files
      .filter((f) => /(\.png|\.jpg|\.jpeg|\.gif)$/i.test(f))
      .map((f) => {
        const filePath = path.join(dir, f)
        const ext = path.extname(f).slice(1)
        const base64 = fs.readFileSync(filePath).toString('base64')
        return { name: f, path: filePath, url: `data:image/${ext};base64,${base64}` }
      })
  })

  ipcMain.handle('run-caption-automation', async (event, args) => {
    try {
      const { CapCutPath, ProjectName, MainWindowWidth, MainWindowHeight, CaptionTemplate } =
        args || {}
      const scriptPath = getAutomationScriptPath('caption-automation.ps1')
      return await runCaptionAutomation({
        scriptPath,
        capcutPath: CapCutPath,
        projectName: ProjectName,
        windowWidth: MainWindowWidth,
        windowHeight: MainWindowHeight,
        captionTemplate: CaptionTemplate
      })
    } catch (err) {
      return { success: false, error: err.message }
    }
  })
}
