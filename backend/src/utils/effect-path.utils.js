import fs from 'fs'
import path from 'path'

/**
 * Extract parent ID from effect path (for backward compatibility)
 * Example: C:\Users\Admin\AppData\Local\CapCut\User Data\Cache\effect\7317281163750412801\aa2ce5c9b13a62881d04f9c23aa30678
 * Returns: '7317281163750412801' (second element from end)
 */
export function extractIdFromPath(effectPath) {
  try {
    if (!effectPath) return null
    // Normalize path separators and split
    const pathParts = effectPath.replace(/\\/g, '/').split('/')

    // Get second element from the end (parent ID)
    if (pathParts.length >= 2) {
      return pathParts[pathParts.length - 2]
    }

    return null
  } catch (error) {
    return null
  }
}

/**
 * Extract both parent and child IDs from effect path
 * Example: C:\Users\Admin\AppData\Local\CapCut\User Data\Cache\effect\7317281163750412801\aa2ce5c9b13a62881d04f9c23aa30678
 * Returns: { parentId: '7317281163750412801', childId: 'aa2ce5c9b13a62881d04f9c23aa30678' }
 */
export function extractIdsFromPath(effectPath) {
  try {
    if (!effectPath) return { parentId: null, childId: null }

    // Normalize path separators and split
    const pathParts = effectPath.replace(/\\/g, '/').split('/')

    // Get last two elements (child and parent)
    if (pathParts.length >= 2) {
      const childId = pathParts[pathParts.length - 1] // Last element
      const parentId = pathParts[pathParts.length - 2] // Second from last
      return { parentId, childId }
    }

    return { parentId: null, childId: null }
  } catch (error) {
    return { parentId: null, childId: null }
  }
}

/**
 * Check if both parent and child effect folders exist in EFFECT_PATH
 */
export function checkEffectFolderExists(effectPath) {
  try {
    const effectBasePath = process.env.EFFECT_PATH
    if (!effectBasePath) {
      return false
    }

    const { parentId, childId } = extractIdsFromPath(effectPath)

    if (!parentId || !childId) {
      return false
    }

    // Check parent folder exists
    const parentFolderPath = path.join(effectBasePath, parentId)
    if (!fs.existsSync(parentFolderPath) || !fs.statSync(parentFolderPath).isDirectory()) {
      return false
    }

    // Check child folder exists inside parent folder
    const childFolderPath = path.join(parentFolderPath, childId)
    if (!fs.existsSync(childFolderPath) || !fs.statSync(childFolderPath).isDirectory()) {
      return false
    }

    return true
  } catch (error) {
    return false
  }
}

/**
 * Validate path and determine is_active status
 */
export function validateAndGetActiveStatus(itemPath) {
  if (!itemPath || !itemPath.trim()) {
    return 0 // No path = inactive
  }

  const { parentId, childId } = extractIdsFromPath(itemPath)
  if (!parentId || !childId) {
    return 0 // Invalid path = inactive
  }

  const folderExists = checkEffectFolderExists(itemPath)
  return folderExists ? 1 : 0
}
