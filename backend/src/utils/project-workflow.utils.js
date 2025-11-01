import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import {
  runAutomationScript,
  runCaptionAutomationScript,
  uploadExportedVideo,
  cleanupTemporaryFiles
} from './automation.utils.js'
import { createProject, saveFileToProject } from '../../../common/project/project.utils.js'
import { config } from '../../config/app.config.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

/**
 * Validate caption template
 * @param {string} captionName - Name of the caption template
 * @returns {Object} - Validation result with valid flag and error message
 */
export function validateCaptionTemplate(captionName) {
  try {
    const captionDir = path.join(__dirname, '..', '..', '..', 'common', 'automation', 'caption')
    const captionDirAbsolute = path.resolve(captionDir)

    if (!fs.existsSync(captionDirAbsolute)) {
      return {
        valid: false,
        error: 'Caption template directory not found'
      }
    }

    const templateFileName = captionName.endsWith('.png') ? captionName : `${captionName}.png`
    const templatePath = path.join(captionDirAbsolute, templateFileName)

    if (!fs.existsSync(templatePath)) {
      try {
        const availableTemplates = fs
          .readdirSync(captionDirAbsolute)
          .filter((file) => file.endsWith('.png'))
          .map((file) => file.replace('.png', ''))

        return {
          valid: false,
          error: `Caption template '${templateFileName}' not found. Available templates: ${availableTemplates.join(', ')}`
        }
      } catch (dirError) {
        return {
          valid: false,
          error: `Caption template '${templateFileName}' not found and could not list available templates`
        }
      }
    }

    return {
      valid: true,
      templatePath: templatePath,
      templateFileName: templateFileName
    }
  } catch (error) {
    return {
      valid: false,
      error: `Error validating caption template: ${error.message}`
    }
  }
}

/**
 * Execute project workflow with automation and export
 * @param {string} projectName - Name of the project
 * @param {string} projectDir - Project directory path
 * @param {string} caption - Optional caption template name
 * @returns {Promise<string>} - Video URL
 */
export async function executeProjectWorkflow(projectName, projectDir, caption = null) {
  try {
    // Run automation
    if (caption && caption !== '') {
      const captionValidation = validateCaptionTemplate(caption)
      if (!captionValidation.valid) {
        throw new Error(`Caption template validation failed: ${captionValidation.error}`)
      }
      await runCaptionAutomationScript(projectName, captionValidation.templateFileName)
    } else {
      await runAutomationScript(projectName)
    }

    // Upload exported video
    const videoUrl = await uploadExportedVideo(projectName)
    return videoUrl
  } finally {
    // Cleanup
    if (projectDir) {
      try {
        await cleanupTemporaryFiles(projectDir, projectName)
      } catch (cleanupError) {
        // Silent cleanup error
      }
    }
  }
}

/**
 * Create project with standard configuration
 * @param {string} projectName - Name of the project
 * @param {string} sourcePath - Source path for project creation
 * @param {string} targetPath - Target path for project creation
 * @returns {Object} - Project creation result with path
 */
export function createStandardProject(projectName, sourcePath = null, targetPath = null) {
  const defaultSourcePath = sourcePath || config.capcut.defaultPath
  const defaultTargetPath = targetPath || config.capcut.targetPath

  return createProject(projectName, defaultSourcePath, defaultTargetPath)
}

/**
 * Save JSON content to project file
 * @param {string} projectDir - Project directory
 * @param {string} filename - File name to save
 * @param {Object|string} content - Content to save (object will be stringified)
 */
export function saveJsonToProject(projectDir, filename, content) {
  const jsonContent = typeof content === 'string' ? content : JSON.stringify(content, null, 2)
  saveFileToProject(projectDir, filename, jsonContent)
}
