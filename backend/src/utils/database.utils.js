import { database } from '../database/connection.js'

/**
 * Helper function to check for duplicate name
 */
export async function checkDuplicateName(table, name, type = null) {
  if (table === 'animations' && type) {
    return await database.get(
      'SELECT * FROM animations WHERE name = ? AND type = ? AND is_active = 1',
      [name || '', type]
    )
  } else {
    return await database.get(`SELECT * FROM ${table} WHERE name = ? AND is_active = 1`, [
      name || ''
    ])
  }
}

/**
 * Helper function to check for duplicate path
 */
export async function checkDuplicatePath(table, path) {
  if (!path || !path.trim()) return null

  return await database.get(`SELECT * FROM ${table} WHERE path = ? AND is_active = 1`, [path])
}

/**
 * Helper function to insert new item
 */
export async function insertNewItem(table, data, activeStatus) {
  if (table === 'animations') {
    return await database.run(
      'INSERT INTO animations (name, type, path, is_active) VALUES (?, ?, ?, ?)',
      [data.name || '', data.type, data.path || '', activeStatus]
    )
  } else {
    return await database.run(`INSERT INTO ${table} (name, path, is_active) VALUES (?, ?, ?)`, [
      data.name || '',
      data.path || '',
      activeStatus
    ])
  }
}

/**
 * Helper function to get item by ID
 */
export async function getItemById(table, id) {
  return await database.get(`SELECT * FROM ${table} WHERE id = ?`, [id])
}

/**
 * Helper function to get all active items by type (for animations)
 */
export async function getActiveItemsByType(table, type = null) {
  if (table === 'animations' && type) {
    return await database.all(
      `SELECT * FROM animations WHERE type = ? AND is_active = 1 ORDER BY created_at DESC`,
      [type]
    )
  } else {
    return await database.all(`SELECT * FROM ${table} WHERE is_active = 1 ORDER BY created_at DESC`)
  }
}

/**
 * Helper function to get item by name and type (for finding in database)
 */
export async function getItemByNameAndType(table, name, type = null) {
  if (table === 'animations' && type) {
    return await database.get(
      'SELECT * FROM animations WHERE name = ? AND type = ? AND is_active = 1',
      [name, type]
    )
  } else {
    return await database.get(`SELECT * FROM ${table} WHERE name = ? AND is_active = 1`, [name])
  }
}

/**
 * Helper function to update item
 */
export async function updateItem(table, id, data, providedActiveStatus = null) {
  // Import here to avoid circular dependency
  const { validateAndGetActiveStatus } = await import('./effect-path.utils.js')

  // Special validation for animations
  if (table === 'animations' && data.type && !['in', 'out', 'group'].includes(data.type)) {
    throw new Error('Animation type must be one of: in, out, group')
  }

  // Validate path and determine is_active status if path is provided
  const activeStatus =
    providedActiveStatus !== null
      ? providedActiveStatus
      : data.path !== undefined
        ? validateAndGetActiveStatus(data.path)
        : data.is_active !== undefined
          ? data.is_active
          : 1

  let result
  if (table === 'animations') {
    result = await database.run(
      "UPDATE animations SET name = ?, type = ?, path = ?, is_active = ?, updated_at = datetime('now', 'localtime') WHERE id = ?",
      [data.name || '', data.type || 'in', data.path || '', activeStatus, id]
    )
  } else {
    result = await database.run(
      `UPDATE ${table} SET name = ?, path = ?, is_active = ?, updated_at = datetime('now', 'localtime') WHERE id = ?`,
      [data.name || '', data.path || '', activeStatus, id]
    )
  }

  // Return updated item if update was successful
  if (result && result.changes > 0) {
    return await getItemById(table, id)
  }

  return null
}

/**
 * Helper function to delete item
 */
export async function deleteItem(table, id) {
  return await database.run(`DELETE FROM ${table} WHERE id = ?`, [id])
}

/**
 * Helper function to get all items from table
 */
export async function getAllItems(table) {
  return await database.all(`SELECT * FROM ${table}`)
}

/**
 * Helper function to update is_active status
 */
export async function updateActiveStatus(table, id, isActive) {
  return await database.run(`UPDATE ${table} SET is_active = ? WHERE id = ?`, [isActive, id])
}

// ===== WISHLIST DATABASE UTILS =====

/**
 * Helper function to get all wishlists
 */
export async function getAllWishlists() {
  return await database.all(`SELECT * FROM wishlists ORDER BY created_at DESC`)
}

/**
 * Helper function to get wishlist by ID
 */
export async function getWishlistById(id) {
  return await database.get(`SELECT * FROM wishlists WHERE id = ?`, [id])
}

/**
 * Helper function to create new wishlist
 */
export async function createWishlist(name) {
  return await database.run(`INSERT INTO wishlists (name) VALUES (?)`, [name])
}

/**
 * Helper function to update wishlist
 */
export async function updateWishlist(id, name) {
  return await database.run(`UPDATE wishlists SET name = ? WHERE id = ?`, [name, id])
}

/**
 * Helper function to delete wishlist
 */
export async function deleteWishlist(id) {
  // First delete all items in wishlist_items
  await database.run(`DELETE FROM wishlist_items WHERE wishlist_id = ?`, [id])

  // Then delete the wishlist
  return await database.run(`DELETE FROM wishlists WHERE id = ?`, [id])
}

/**
 * Helper function to get wishlist items with details
 */
export async function getWishlistItems(wishlistId) {
  const items = await database.all(
    `SELECT wi.*, 
     CASE 
       WHEN wi.type = 'effect' THEN e.name
       WHEN wi.type = 'transition' THEN t.name
       WHEN wi.type IN ('animation-in', 'animation-out', 'animation-combo') THEN a.name
     END as item_name,
     CASE 
       WHEN wi.type = 'effect' THEN e.path
       WHEN wi.type = 'transition' THEN t.path
       WHEN wi.type IN ('animation-in', 'animation-out', 'animation-combo') THEN a.path
     END as item_path
     FROM wishlist_items wi
     LEFT JOIN effects e ON wi.type = 'effect' AND wi.item_id = e.id
     LEFT JOIN transitions t ON wi.type = 'transition' AND wi.item_id = t.id
     LEFT JOIN animations a ON wi.type IN ('animation-in', 'animation-out', 'animation-combo') AND wi.item_id = a.id
     WHERE wi.wishlist_id = ?
     ORDER BY wi.created_at DESC`,
    [wishlistId]
  )
  return items
}

/**
 * Helper function to add item to wishlist
 */
export async function addWishlistItem(wishlistId, itemId, type) {
  return await database.run(
    `INSERT INTO wishlist_items (wishlist_id, item_id, type) VALUES (?, ?, ?)`,
    [wishlistId, itemId, type]
  )
}

/**
 * Helper function to remove item from wishlist
 */
export async function removeWishlistItem(wishlistId, itemId, type) {
  return await database.run(
    `DELETE FROM wishlist_items WHERE wishlist_id = ? AND item_id = ? AND type = ?`,
    [wishlistId, itemId, type]
  )
}

/**
 * Helper function to check if item exists in wishlist
 */
export async function checkWishlistItemExists(wishlistId, itemId, type) {
  return await database.get(
    `SELECT * FROM wishlist_items WHERE wishlist_id = ? AND item_id = ? AND type = ?`,
    [wishlistId, itemId, type]
  )
}

/**
 * Helper function to get wishlist by name (case-insensitive)
 */
export async function getWishlistByName(name) {
  return await database.get(`SELECT * FROM wishlists WHERE LOWER(name) = LOWER(?)`, [name])
}

/**
 * Helper function to get random item from wishlist by type
 */
export async function getRandomWishlistItemByType(wishlistId, type) {
  const items = await database.all(
    `SELECT wi.*, 
     CASE 
       WHEN wi.type = 'effect' THEN e.name
       WHEN wi.type = 'transition' THEN t.name
       WHEN wi.type IN ('animation-in', 'animation-out', 'animation-combo') THEN a.name
     END as item_name,
     CASE 
       WHEN wi.type = 'effect' THEN e.path
       WHEN wi.type = 'transition' THEN t.path
       WHEN wi.type IN ('animation-in', 'animation-out', 'animation-combo') THEN a.path
     END as item_path,
     CASE 
       WHEN wi.type = 'effect' THEN e.id
       WHEN wi.type = 'transition' THEN t.id
       WHEN wi.type IN ('animation-in', 'animation-out', 'animation-combo') THEN a.id
     END as original_item_id
     FROM wishlist_items wi
     LEFT JOIN effects e ON wi.type = 'effect' AND wi.item_id = e.id
     LEFT JOIN transitions t ON wi.type = 'transition' AND wi.item_id = t.id
     LEFT JOIN animations a ON wi.type IN ('animation-in', 'animation-out', 'animation-combo') AND wi.item_id = a.id
     WHERE wi.wishlist_id = ? AND wi.type = ?
     ORDER BY RANDOM()
     LIMIT 1`,
    [wishlistId, type]
  )
  return items.length > 0 ? items[0] : null
}

/**
 * Helper function to get all available types in a wishlist
 */
export async function getWishlistAvailableTypes(wishlistId) {
  const types = await database.all(
    `SELECT DISTINCT type FROM wishlist_items WHERE wishlist_id = ?`,
    [wishlistId]
  )
  return types.map((t) => t.type)
}

// ===== TEMPLATE DATABASE UTILS =====

/**
 * Helper function to get template from database
 */
export async function getTemplateFromDB() {
  try {
    const row = await database.get(
      'SELECT template_content, version FROM template_config WHERE id = ?',
      ['default']
    )
    return row ? { content: row.template_content, version: row.version } : null
  } catch (error) {
    console.error('Error getting template from DB:', error)
    throw error
  }
}

/**
 * Helper function to save template to database
 */
export async function saveTemplateToDB(content, version) {
  try {
    await database.run(
      'UPDATE template_config SET template_content = ?, version = ?, updated_at = datetime("now", "localtime") WHERE id = ?',
      [content, version, 'default']
    )
  } catch (error) {
    console.error('Error saving template to DB:', error)
    throw error
  }
}

/**
 * Helper function to get template content as JSON object
 */
export async function getTemplateContentAsJSON() {
  try {
    const template = await getTemplateFromDB()
    if (!template) {
      throw new Error('Template not found in database')
    }
    return JSON.parse(template.content)
  } catch (error) {
    throw error
  }
}
