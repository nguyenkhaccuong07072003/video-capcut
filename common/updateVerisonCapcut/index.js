/**
 * CapCut Template Version Updater
 * Main API for updating template versions
 */

import { updateTemplateVersion, smartMerge } from './versionUpdater.js'
import { findAllTemplateFiles } from './templatePathChecker.js'
import { promises as fs } from 'fs'

/**
 * Main function to update template version
 * @param {string} oldTemplatePath - Path to existing template
 * @param {string} newTemplatePath - Path to new CapCut template
 * @param {string} outputPath - Output path (optional)
 * @returns {Promise<Object>} Update result
 */
export async function updateTemplate(oldTemplatePath, newTemplatePath, outputPath = null) {
  try {
    // Auto-generate output path if not provided
    if (!outputPath) {
      outputPath = oldTemplatePath.replace('.json', '_updated.json')
    }

    // Perform the update
    const result = await updateTemplateVersion(oldTemplatePath, newTemplatePath, outputPath)
    return result
  } catch (error) {
    console.error('❌ Template update failed:', error.message)
    throw error
  }
}

/**
 * Update all template files in TEMPLATE_PATH with new version
 * @param {string} templateDir - Template directory path
 * @param {Object} newTemplateData - New template data from database
 * @returns {Promise<Object>} Update result
 */
export async function updateAllTemplates(templateDir, newTemplateData) {
  try {
    // Find all template files
    const templateFiles = await findAllTemplateFiles(templateDir)

    const results = []
    let successCount = 0
    let errorCount = 0

    // Update each template file
    for (const templateFile of templateFiles) {
      try {
        // Read current template file
        const currentData = JSON.parse(await fs.readFile(templateFile, 'utf8'))

        // Create backup
        const backupPath = templateFile.replace('.json', '_backup.json')
        await fs.copyFile(templateFile, backupPath)

        // Smart merge with new template data
        const mergedData = smartMerge(currentData, newTemplateData)

        // Write updated template
        await fs.writeFile(templateFile, JSON.stringify(mergedData, null, '\t'))

        results.push({
          file: templateFile,
          success: true,
          backupPath,
          oldVersion: currentData.new_version || 'unknown',
          newVersion: mergedData.new_version || 'unknown'
        })
        successCount++
      } catch (error) {
        console.error(`❌ Failed to update ${templateFile}:`, error.message)
        results.push({
          file: templateFile,
          success: false,
          error: error.message
        })
        errorCount++
      }
    }

    return {
      success: true,
      templateDir,
      totalFiles: templateFiles.length,
      successCount,
      errorCount,
      results
    }
  } catch (error) {
    console.error('❌ Update all templates failed:', error.message)
    throw error
  }
}

// Default export
export default {
  updateTemplate,
  updateAllTemplates
}
