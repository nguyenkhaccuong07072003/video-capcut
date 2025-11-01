/**
 * Version Updater Core Logic
 */

import { promises as fs } from 'fs'

/**
 * Update template version by merging old content with new metadata
 * @param {string} oldTemplatePath
 * @param {string} newTemplatePath
 * @param {string} outputPath
 * @returns {Promise<Object>}
 */
export async function updateTemplateVersion(oldTemplatePath, newTemplatePath, outputPath) {
  try {
    // Read both templates
    const oldTemplate = JSON.parse(await fs.readFile(oldTemplatePath, 'utf8'))
    const newTemplate = JSON.parse(await fs.readFile(newTemplatePath, 'utf8'))

    // Create backup
    const backupPath = oldTemplatePath.replace('.json', '_backup.json')
    await fs.copyFile(oldTemplatePath, backupPath)

    // Smart merge: Keep old content, update metadata
    const mergedTemplate = smartMerge(oldTemplate, newTemplate)

    // Write result
    await fs.writeFile(outputPath, JSON.stringify(mergedTemplate, null, '\t'))

    return {
      success: true,
      outputPath,
      backupPath,
      oldVersion: oldTemplate.new_version,
      newVersion: mergedTemplate.new_version
    }
  } catch (error) {
    throw new Error(`Version update failed: ${error.message}`)
  }
}

/**
 * Smart merge: KHÔNG XÓA - CHỈ THÊM/UPDATE
 * @param {Object} oldTemplate
 * @param {Object} newTemplate
 * @returns {Object}
 */
export function smartMerge(oldTemplate, newTemplate) {
  const merged = JSON.parse(JSON.stringify(oldTemplate)) // Deep clone

  // Update version fields
  if (newTemplate.new_version) {
    merged.new_version = newTemplate.new_version
  }

  if (newTemplate.version) {
    merged.version = newTemplate.version
  }

  // Update platform info
  if (newTemplate.platform) {
    if (!merged.platform) merged.platform = {}
    Object.assign(merged.platform, newTemplate.platform)
  }

  // Update last_modified_platform
  if (newTemplate.last_modified_platform) {
    if (!merged.last_modified_platform) merged.last_modified_platform = {}
    Object.assign(merged.last_modified_platform, newTemplate.last_modified_platform)
  }

  // Update timestamps
  const now = Date.now()
  merged.update_time = now
  if (merged.create_time === 0) {
    merged.create_time = now
  }

  // Add new fields from new template (if any)
  addNewFields(merged, newTemplate, oldTemplate)

  return merged
}

/**
 * Add new fields from new template that don't exist in old template
 * @param {Object} merged
 * @param {Object} newTemplate
 * @param {Object} oldTemplate
 */
function addNewFields(merged, newTemplate, oldTemplate) {
  for (const key in newTemplate) {
    if (!(key in oldTemplate)) {
      merged[key] = newTemplate[key]
    }
  }
}

export default {
  updateTemplateVersion,
  smartMerge
}
