import fs from 'fs'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'
import { fileURLToPath } from 'url'
import { uploadFileExternally } from '../services/external-upload.service.js'
import { runAutomation, runCaptionAutomation } from '../../../common/automation/automation.js'

// Get __dirname equivalent for ES modules
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

/**
 * Gets the absolute path to a script in the 'common/automation' directory.
 * The path is resolved relative to this utility file's location.
 * @param {string} scriptName The name of the script (e.g., 'run-automation.ps1').
 * @returns {string} The absolute path to the script.
 */
function getAutomationScriptPath(scriptName) {
  // Resolve path from this file -> backend/src/utils -> backend/src -> backend -> root -> common/automation
  const scriptPath = path.resolve(__dirname, '..', '..', '..', 'common', 'automation', scriptName)
  return scriptPath
}

const VIDEO_EXTENSIONS = ['.mp4', '.mov', '.avi', '.mkv', '.wmv', '.flv', '.webm', '.m4v', '.3gp']

/**
 * Finds a video file within a given path that starts with the project name.
 * @param {string} searchPath The path to search (file or directory).
 * @param {string} projectName The name of the project.
 * @returns {string | null} The full path to the video file, or null if not found.
 */
function findVideoFile(searchPath, projectName) {
  if (!fs.existsSync(searchPath)) {
    return null
  }

  const stats = fs.statSync(searchPath)
  if (
    stats.isFile() &&
    path.basename(searchPath).startsWith(projectName) &&
    VIDEO_EXTENSIONS.includes(path.extname(searchPath).toLowerCase())
  ) {
    return searchPath
  } else if (stats.isDirectory()) {
    const files = fs.readdirSync(searchPath)
    for (const file of files) {
      const filePath = path.join(searchPath, file)
      if (
        fs.statSync(filePath).isFile() &&
        file.startsWith(projectName) &&
        VIDEO_EXTENSIONS.includes(path.extname(file).toLowerCase())
      ) {
        return filePath
      }
    }
  }
  return null
}

// Function to run automation script
export async function runAutomationScript(projectName) {
  const apiUrl = process.env.URL_COMPARE_IMAGE
  const capcutPath = process.env.CAPCUT_PATH
  const scriptPath = getAutomationScriptPath('run-automation.ps1')

  return runAutomation({
    scriptPath, // Pass the full script path
    capcutPath,
    projectName,
    apiUrl
  })
}

// Function to run caption automation script
export async function runCaptionAutomationScript(projectName, captionTemplate) {
  const apiUrl = process.env.URL_COMPARE_IMAGE // Let the common module handle the default
  const capcutPath = process.env.CAPCUT_PATH
  const scriptPath = getAutomationScriptPath('caption-automation.ps1')

  return runCaptionAutomation({
    scriptPath, // Pass the full script path
    capcutPath,
    projectName,
    captionTemplate,
    apiUrl
  })
}

// Upload exported video via external upload service
export async function uploadExportedVideo(projectName) {
  const exportVideoPath = process.env.EXPORT_VIDEO_PATH
  if (!exportVideoPath) {
    throw new Error('EXPORT_VIDEO_PATH environment variable not set')
  }

  const videoFilePath = findVideoFile(exportVideoPath, projectName) // Pass projectName

  if (!videoFilePath) {
    throw new Error(
      `No video file found for project "${projectName}" in export path: ${exportVideoPath}`
    )
  }

  const fileExtension = path.extname(videoFilePath)
  const originalName = `${projectName}${fileExtension}`

  const { public_url } = await uploadFileExternally(videoFilePath, originalName)
  try {
    fs.unlinkSync(videoFilePath)
  } catch (deleteError) {
    console.warn(`Could not delete local video file: ${deleteError.message}`)
  }
  return public_url
}

// Function to cleanup temporary files
export async function cleanupTemporaryFiles(projectPath, projectName) {
  // 1. Delete the temporary project directory
  if (projectPath && fs.existsSync(projectPath)) {
    try {
      fs.rmSync(projectPath, { recursive: true, force: true })
    } catch (deleteError) {
      console.warn(`Could not delete project directory ${projectPath}: ${deleteError.message}`)
    }
  }

  // 2. Delete only the specific exported video file
  const exportVideoPath = process.env.EXPORT_VIDEO_PATH
  if (projectName && exportVideoPath && fs.existsSync(exportVideoPath)) {
    try {
      // Find the specific video file for the project
      const videoFileToDelete = findVideoFile(exportVideoPath, projectName)
      if (videoFileToDelete) {
        try {
          fs.unlinkSync(videoFileToDelete)
        } catch (deleteError) {
          console.warn(
            `Could not delete exported video ${videoFileToDelete}: ${deleteError.message}`
          )
        }
      } else {
        console.warn(
          `No specific video file found for project "${projectName}" in export path to clean up.`
        )
      }
    } catch (exportError) {
      console.warn(`Could not clean export video path: ${exportError.message}`)
    }
  }
}
