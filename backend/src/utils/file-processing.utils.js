import fs from 'fs'
import path from 'path'
import axios from 'axios'
import { v4 as uuidv4 } from 'uuid'

/**
 * Process file download or copy from URL or local path
 * @param {string} filePath - URL or local file path
 * @param {string} projectDir - Project directory to copy file to
 * @returns {Promise<string>} - New file path in project directory
 */
export async function processFile(filePath, projectDir) {
  if (!filePath) return filePath

  try {
    if (/^https?:\/\//.test(filePath)) {
      const fileName = path.basename(filePath.split('?')[0])
      const newPath = path.join(projectDir, fileName)
      const response = await axios.get(filePath, { responseType: 'arraybuffer' })
      fs.writeFileSync(newPath, response.data)
      return newPath
    } else if (fs.existsSync(filePath)) {
      const fileName = path.basename(filePath)
      const newPath = path.join(projectDir, fileName)
      fs.copyFileSync(filePath, newPath)
      return newPath
    }
  } catch (err) {
    // Silent failure, return original path
  }

  return filePath
}

/**
 * Download image if URL, return local path
 * @param {string} imagePath - URL or local file path
 * @param {string} tempDir - Temporary directory to save downloaded files
 * @returns {Promise<string>} - Local file path
 */
export async function ensureLocalImage(imagePath, tempDir) {
  if (/^https?:\/\//.test(imagePath)) {
    const fileName = uuidv4() + path.extname(imagePath.split('?')[0])
    const localPath = path.join(tempDir, fileName)
    const response = await axios.get(imagePath, { responseType: 'arraybuffer' })
    fs.writeFileSync(localPath, response.data)
    return localPath
  }
  return imagePath
}

/**
 * Clean up temporary directory
 * @param {string} tempDir - Directory to clean up
 */
export function cleanupTempDir(tempDir) {
  if (fs.existsSync(tempDir)) {
    const files = fs.readdirSync(tempDir)
    for (const file of files) {
      const filePath = path.join(tempDir, file)
      try {
        fs.unlinkSync(filePath)
      } catch (err) {
        console.warn(`Could not delete temp file: ${filePath} - ${err.message}`)
      }
    }
  }
}
