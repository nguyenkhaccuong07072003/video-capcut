import { ipcMain, dialog } from 'electron'
import fs from 'fs'
import path from 'path'
import { PROJECT_PATH } from '../../constants.js'

export function registerTemplateHandlers(mainWindow) {
  // Open template folder and read draft_content.json
  ipcMain.on('open-template-folder', async (event, data) => {
    try {
      const { templatePath } = data

      const result = await dialog.showOpenDialog({
        properties: ['openDirectory'],
        defaultPath: templatePath,
        title: 'Select template folder'
      })

      if (result.canceled) {
        mainWindow.webContents.send('folder-open-result', {
          success: false,
          message: 'Folder selection cancelled'
        })
        return
      }

      const selectedPath = result.filePaths[0]
      const files = await fs.promises.readdir(selectedPath)
      const draftFile = files.find((file) => file.toLowerCase() === 'draft_content.json')
      if (!draftFile) {
        mainWindow.webContents.send('folder-open-result', {
          success: false,
          message: 'draft_content.json file not found in selected directory'
        })
        return
      }

      const draftContentPath = path.join(selectedPath, draftFile)
      try {
        await fs.promises.access(draftContentPath, fs.constants.R_OK)
        const content = await fs.promises.readFile(draftContentPath, 'utf-8')
        const draftData = JSON.parse(content)

        mainWindow.webContents.send('folder-open-result', {
          success: true,
          message: 'Successfully read draft_content.json file',
          path: selectedPath,
          draftData: draftData,
          folderName: path.basename(selectedPath)
        })
      } catch (error) {
        console.error('Error reading draft_content.json:', error)
        mainWindow.webContents.send('folder-open-result', {
          success: false,
          message: `Error reading draft_content.json file: ${error.message}`
        })
      }
    } catch (error) {
      console.error('Error handling folder open request:', error)
      mainWindow.webContents.send('folder-open-result', {
        success: false,
        message: `Error opening template folder: ${error.message}`
      })
    }
  })

  // Update template version
  ipcMain.handle('update-template-version', async (event, { newTemplatePath, templatePath }) => {
    try {
      const { updateTemplate, updateAllTemplates } = await import(
        '../../../../common/updateVerisonCapcut/index.js'
      )
      const { resolveTemplatePath } = await import(
        '../../../../common/updateVerisonCapcut/templatePathChecker.js'
      )

      // Keep path resolution consistent with original main process
      const oldTemplatePath = path.join(
        PROJECT_PATH,
        '/common/project/capcut-export/draft_content_default.json'
      )

      const outputPath = oldTemplatePath

      if (!fs.existsSync(oldTemplatePath)) {
        throw new Error(`Template file not found: ${oldTemplatePath}`)
      }

      const resolved = await resolveTemplatePath(newTemplatePath)
      const result = await updateTemplate(oldTemplatePath, resolved.filePath, outputPath)

      // Optional mass update in template directory
      let templateUpdateResult = null
      try {
        const templateDir = templatePath
        const newTemplateData = JSON.parse(await fs.promises.readFile(resolved.filePath, 'utf8'))
        templateUpdateResult = await updateAllTemplates(templateDir, newTemplateData)
      } catch (templateError) {
        console.warn('Template files update failed:', templateError.message)
      }

      return {
        success: true,
        message: 'Template version updated and file overwritten successfully',
        data: {
          ...result,
          detectedFile: resolved.detectedFile,
          isDirectory: resolved.isDirectory,
          templateFilesUpdated: templateUpdateResult
            ? {
                totalFiles: templateUpdateResult.totalFiles,
                successCount: templateUpdateResult.successCount,
                errorCount: templateUpdateResult.errorCount,
                results: templateUpdateResult.results
              }
            : null
        }
      }
    } catch (error) {
      console.error('❌ Main: Error updating template version:', error)
      return {
        success: false,
        message: `Error updating template version: ${error.message}`,
        error: error.message
      }
    }
  })
}
