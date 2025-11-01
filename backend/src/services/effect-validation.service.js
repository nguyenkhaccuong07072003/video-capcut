import { extractIdsFromPath, checkEffectFolderExists } from '../utils/effect-path.utils.js'
import { getAllItems, updateActiveStatus } from '../utils/database.utils.js'

/**
 * Validate and update is_active for all effects in a table
 */
async function validateTableEffects(tableName) {
  try {
    // Get all records from table
    const records = await getAllItems(tableName)

    let updatedCount = 0
    let totalCount = records.length

    for (const record of records) {
      let shouldBeActive = 0 // Default to inactive

      // Check if path exists and is not empty
      if (record.path && record.path.trim()) {
        const { parentId, childId } = extractIdsFromPath(record.path)

        if (parentId && childId) {
          const folderExists = checkEffectFolderExists(record.path)
          shouldBeActive = folderExists ? 1 : 0
        } else {
          console.warn(`⚠️  Could not extract IDs from path: ${record.path}`)
        }
      } else {
        console.warn(`⚠️  No path found for ${tableName} ID ${record.id}`)
      }

      // Update only if is_active needs to change
      if (record.is_active !== shouldBeActive) {
        await updateActiveStatus(tableName, record.id, shouldBeActive)

        updatedCount++
      }
    }

    return { table: tableName, updated: updatedCount, total: totalCount }
  } catch (error) {
    console.error(`❌ Error validating ${tableName}:`, error)
    return { table: tableName, updated: 0, total: 0, error: error.message }
  }
}

/**
 * Main function to validate all effect tables on server startup
 */
export async function validateAllEffects() {
  try {
    const startTime = Date.now()

    // Validate all three tables
    const results = await Promise.all([
      validateTableEffects('effects'),
      validateTableEffects('transitions'),
      validateTableEffects('animations')
    ])

    const totalUpdated = results.reduce((sum, result) => sum + result.updated, 0)
    const totalRecords = results.reduce((sum, result) => sum + result.total, 0)
    const duration = Date.now() - startTime

    results.forEach((result) => {
      if (result.error) {
        console.log(`  ❌ ${result.table}: Error - ${result.error}`)
      } else {
        console.log(`  ✅ ${result.table}: ${result.updated}/${result.total} updated`)
      }
    })

    return {
      success: true,
      totalUpdated,
      totalRecords,
      duration,
      results
    }
  } catch (error) {
    console.error('❌ Effect validation failed:', error)
    return {
      success: false,
      error: error.message
    }
  }
}
