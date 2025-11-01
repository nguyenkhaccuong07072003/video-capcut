import { ipcMain } from 'electron'
import fs from 'fs'
import path from 'path'
import { is } from '@electron-toolkit/utils'
import { createProject, saveFileToProject } from '../../../../common/project/project.utils.js'

export function registerProjectHandlers(mainWindow) {
  ipcMain.on('create-project', async (event, data) => {
    try {
      const { projectName, defaultPath, targetPath } = data
      const result = createProject(projectName, defaultPath, targetPath)
      mainWindow.webContents.send('project-created', { success: true, message: result.message })
    } catch (error) {
      console.error('Error creating project:', error)
      mainWindow.webContents.send('project-created', { success: false, message: error.message })
    }
  })

  ipcMain.handle('delete-project', async (event, data) => {
    const { projectPath, projectName } = data
    if (fs.existsSync(projectPath)) {
      const projectDir = path.join(projectPath, projectName)
      if (fs.existsSync(projectDir)) {
        fs.rmSync(projectDir, { recursive: true, force: true })
      }
    } else {
      console.error('Project folder does not exist:', projectPath)
    }
  })

  ipcMain.handle('save-json-file', async (event, { projectPath, fileName, content }) => {
    try {
      let filePath
      if (is.dev) {
        const rootPath = path.join(__dirname, '..', '..')
        filePath = path.join(rootPath, projectPath, fileName)
      } else {
        filePath = path.join(process.resourcesPath, 'data/database', fileName)
      }
      const dirPath = path.dirname(filePath)
      if (!fs.existsSync(dirPath)) {
        await fs.promises.mkdir(dirPath, { recursive: true })
      }
      await fs.promises.writeFile(filePath, content, 'utf8')
      return { success: true, message: `File ${fileName} saved successfully` }
    } catch (error) {
      console.error(`Error saving file ${fileName}:`, error)
      throw error
    }
  })

  ipcMain.on('save-project-file', (event, data) => {
    try {
      const { projectPath, fileName, content } = data
      const result = saveFileToProject(projectPath, fileName, content)
      mainWindow.webContents.send('save-file-result', {
        success: true,
        message: `File saved successfully to: ${result.path}`
      })
    } catch (error) {
      console.error('Error saving project file:', error)
      mainWindow.webContents.send('save-file-result', { success: false, message: error.message })
    }
  })
}
