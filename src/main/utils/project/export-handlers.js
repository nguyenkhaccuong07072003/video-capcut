import { ipcMain } from 'electron'
import fs from 'fs'
import path from 'path'
import { PROJECT_PATH } from '../../constants.js'
import { buildCapcutJson } from '../../../../common/project/capcut-export/index.js'
import transformTemplateJson from '../../../../common/project/capcut-template/createFromTemplate.js'
import { saveFileToProject } from '../../../../common/project/project.utils.js'
import {
  processYouTubeExcelData,
  readAndParseExcelFile
} from '../../../../common/project/capcut-youtube-analysis/index.js'

export function registerExportHandlers(mainWindow) {
  ipcMain.on('export-to-capcut', async (event, args) => {
    try {
      const { mediaData, project, transitions, audioFiles } = args
      const templatePath = path.join(
        PROJECT_PATH,
        '/common/project/capcut-export/draft_content_default.json'
      )
      const templateContent = await fs.promises.readFile(templatePath, 'utf-8')
      const defaultTemplateData = JSON.parse(templateContent)
      const capcutJsonString = await buildCapcutJson({
        mediaData,
        transitions,
        audioFiles,
        defaultTemplateData,
        platform: process.platform
      })
      saveFileToProject(project.path, 'draft_content.json', capcutJsonString)
      mainWindow.webContents.send('export-to-capcut-result', {
        success: true,
        message: 'Project exported successfully!'
      })
    } catch (error) {
      console.error('Main: Error exporting to CapCut:', error)
      mainWindow.webContents.send('export-to-capcut-result', {
        success: false,
        message: `Error exporting project: ${error.message}`
      })
    }
  })

  ipcMain.on('transform-template', async (event, args) => {
    try {
      const {
        draftData,
        absolutePaths,
        nameImages,
        projectPath,
        folderNameTemplate,
        templatePathInput
      } = args
      const transformedData = transformTemplateJson(
        draftData,
        absolutePaths,
        nameImages,
        folderNameTemplate,
        templatePathInput
      )
      saveFileToProject(projectPath, 'draft_content.json', JSON.stringify(transformedData, null, 2))
      mainWindow.webContents.send('transform-template-result', {
        success: true,
        message: 'Template transformed and saved successfully!'
      })
    } catch (error) {
      console.error('Main: Error transforming template:', error)
      mainWindow.webContents.send('transform-template-result', {
        success: false,
        message: `Error transforming template: ${error.message}`
      })
    }
  })

  ipcMain.handle('select-excel-file', async (event, filePath) => {
    try {
      const processedData = readAndParseExcelFile(filePath)
      return { success: true, data: processedData }
    } catch (error) {
      console.error('Main: Error reading Excel file:', error)
      throw new Error(`Failed to read or parse the Excel file: ${error.message}`)
    }
  })

  ipcMain.handle('export-youtube-project', async (event, args) => {
    try {
      const { project, excelData, transitions } = args
      const templatePath = path.join(
        PROJECT_PATH,
        '/common/project/capcut-export/draft_content_default.json'
      )
      const templateContent = await fs.promises.readFile(templatePath, 'utf-8')
      const defaultTemplateData = JSON.parse(templateContent)
      const result = await processYouTubeExcelData(
        excelData,
        project.path,
        defaultTemplateData,
        transitions || []
      )
      return {
        success: true,
        message: 'Project exported successfully!',
        data: result.data.capcutJsonString
      }
    } catch (error) {
      console.error('Main: Error exporting YouTube project:', error)
      throw new Error(`Failed to export YouTube project: ${error.message}`)
    }
  })
}
