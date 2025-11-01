/**
 * Template Path Checker for CapCut Template Management
 * Utilities to check, find and validate CapCut template files/directories
 */

import { promises as fs } from 'fs'
import path from 'path'

/**
 * Find all template files in directory recursively
 * @param {string} dirPath - Directory path to search
 * @returns {Promise<Array<string>>} Array of template file paths
 */
export async function findAllTemplateFiles(dirPath) {
  try {
    const templateFiles = []

    // Check if directory exists
    if (
      !(await fs
        .access(dirPath)
        .then(() => true)
        .catch(() => false))
    ) {
      throw new Error(`Directory not found: ${dirPath}`)
    }

    // Read directory contents
    const items = await fs.readdir(dirPath, { withFileTypes: true })

    for (const item of items) {
      const fullPath = path.join(dirPath, item.name)

      if (item.isDirectory()) {
        // Recursively search subdirectories
        const subFiles = await findAllTemplateFiles(fullPath)
        templateFiles.push(...subFiles)
      } else if (item.isFile() && item.name.toLowerCase().endsWith('.json')) {
        // Check if it's a template file
        const fileName = item.name.toLowerCase()
        if (
          fileName === 'draft_content.json' ||
          fileName === 'draft_content_default.json' ||
          fileName === 'project.json' ||
          fileName === 'template.json'
        ) {
          templateFiles.push(fullPath)
        }
      }
    }

    return templateFiles
  } catch (error) {
    throw new Error(`Failed to find template files: ${error.message}`)
  }
}

/**
 * Find JSON file in directory with priority order
 * @param {string} dirPath - Directory path to search
 * @returns {Promise<string>} Full path to the found JSON file
 */
export async function findJsonInDirectory(dirPath) {
  try {
    // Check if path exists
    if (
      !(await fs
        .access(dirPath)
        .then(() => true)
        .catch(() => false))
    ) {
      throw new Error(`Directory not found: ${dirPath}`)
    }

    // Check if it's a directory
    const stats = await fs.stat(dirPath)
    if (!stats.isDirectory()) {
      throw new Error(`Path is not a directory: ${dirPath}`)
    }

    // Read directory contents
    const files = await fs.readdir(dirPath)

    // Find JSON files
    const jsonFiles = files.filter((file) => file.toLowerCase().endsWith('.json'))

    if (jsonFiles.length === 0) {
      throw new Error(`No JSON files found in directory: ${dirPath}`)
    }

    // Priority order for CapCut template files
    const priorityNames = ['draft_content.json', 'project.json', 'template.json']

    // Try to find priority files first
    for (const priorityName of priorityNames) {
      const foundFile = jsonFiles.find((file) => file.toLowerCase() === priorityName.toLowerCase())
      if (foundFile) {
        return path.join(dirPath, foundFile)
      }
    }

    // If no priority file found, return first JSON file
    return path.join(dirPath, jsonFiles[0])
  } catch (error) {
    throw new Error(`Failed to find JSON file: ${error.message}`)
  }
}

/**
 * Resolve template path - auto-detect if directory or file
 * @param {string} inputPath - Input path (can be directory or file)
 * @returns {Promise<Object>} { filePath, detectedFile, isDirectory }
 */
export async function resolveTemplatePath(inputPath) {
  try {
    const trimmedPath = inputPath.trim()

    // Check if path exists
    if (
      !(await fs
        .access(trimmedPath)
        .then(() => true)
        .catch(() => false))
    ) {
      throw new Error(`Path not found: ${trimmedPath}`)
    }

    const stats = await fs.stat(trimmedPath)

    if (stats.isDirectory()) {
      // Input is directory - find JSON file
      const jsonFilePath = await findJsonInDirectory(trimmedPath)
      const detectedFile = path.basename(jsonFilePath)

      return {
        filePath: jsonFilePath,
        detectedFile,
        isDirectory: true
      }
    } else {
      // Input is file - validate it's JSON
      if (!trimmedPath.toLowerCase().endsWith('.json')) {
        throw new Error(`File is not a JSON file: ${trimmedPath}`)
      }

      return {
        filePath: trimmedPath,
        detectedFile: path.basename(trimmedPath),
        isDirectory: false
      }
    }
  } catch (error) {
    throw new Error(`Failed to resolve template path: ${error.message}`)
  }
}

/**
 * Validate template file exists and is readable
 * @param {string} filePath - File path to validate
 * @returns {Promise<boolean>} True if valid
 */
export async function validateTemplateFile(filePath) {
  try {
    // Check if file exists
    await fs.access(filePath)

    // Check if it's a file (not directory)
    const stats = await fs.stat(filePath)
    if (!stats.isFile()) {
      throw new Error(`Path is not a file: ${filePath}`)
    }

    // Check if it's JSON
    if (!filePath.toLowerCase().endsWith('.json')) {
      throw new Error(`File is not a JSON file: ${filePath}`)
    }

    // Try to read and parse as JSON to validate format
    const content = await fs.readFile(filePath, 'utf8')
    JSON.parse(content)

    return true
  } catch (error) {
    throw new Error(`Template file validation failed: ${error.message}`)
  }
}
