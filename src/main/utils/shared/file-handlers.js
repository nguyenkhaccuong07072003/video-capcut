import fs from 'fs'
import path from 'path'


// Get folder stats (birthtime, mtime, size)
export async function getFolderStats(folderPath) {
  if (!folderPath) {
    throw new Error('Folder path is required')
  }

  const normalizedPath = path.normalize(folderPath)
  if (!fs.existsSync(normalizedPath)) {
    throw new Error(`Folder not found: ${normalizedPath}`)
  }

  const stats = await fs.promises.stat(normalizedPath)
  return {
    birthtime: stats.birthtime.toISOString(),
    mtime: stats.mtime.toISOString(),
    size: stats.size
  }
}

// Read directory items
export async function readDirectory(dirPath) {
  try {
    const items = await fs.promises.readdir(dirPath)
    return items
  } catch (error) {
    console.error('Error reading directory:', error)
    return []
  }
}

// Check if path is a directory
export async function isDirectory(filePath) {
  try {
    const stats = await fs.promises.stat(filePath)
    return stats.isDirectory()
  } catch (error) {
    console.error('Error checking if directory:', error)
    return false
  }
}

// Read text file
export async function readTextFile(filePath) {
  try {
    const content = await fs.promises.readFile(filePath, 'utf-8')
    return content
  } catch (error) {
    console.error('Error reading file:', error)
    return null
  }
}
