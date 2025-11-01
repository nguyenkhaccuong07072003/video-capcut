import express from 'express'
import {
  getAllWishlists,
  getWishlistById,
  createWishlist,
  deleteWishlist,
  getWishlistItems,
  getItemByNameAndType,
  addWishlistItem,
  removeWishlistItem
} from '../utils/database.utils.js'
import { adminAuth } from '../middleware/admin-auth.js'

const router = express.Router()

/**
 * @swagger
 * /api/wishlist-capcut:
 *   get:
 *     summary: Lấy tất cả wishlists
 *     description: API để lấy danh sách tất cả wishlists
 *     tags: [WishlistCapcut]
 *     responses:
 *       200:
 *         description: Lấy danh sách wishlists thành công
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                         example: 1
 *                       name:
 *                         type: string
 *                         example: "Du lịch"
 *                       created_at:
 *                         type: string
 *                         example: "2024-01-01T00:00:00"
 *       500:
 *         description: Lỗi server
 */
router.get('/', async (req, res) => {
  try {
    const wishlists = await getAllWishlists()

    res.json({
      success: true,
      data: wishlists
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `Error getting wishlists: ${error.message}`
    })
  }
})

/**
 * @swagger
 * /api/wishlist-capcut/{id}:
 *   get:
 *     summary: Lấy chi tiết wishlist và items
 *     description: API để lấy thông tin chi tiết wishlist và các items trong đó
 *     tags: [WishlistCapcut]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID của wishlist
 *         example: 1
 *     responses:
 *       200:
 *         description: Lấy chi tiết wishlist thành công
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     wishlist:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: integer
 *                           example: 1
 *                         name:
 *                           type: string
 *                           example: "Du lịch"
 *                         created_at:
 *                           type: string
 *                           example: "2024-01-01T00:00:00"
 *                     items:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: integer
 *                             example: 1
 *                           item_id:
 *                             type: integer
 *                             example: 5
 *                           type:
 *                             type: string
 *                             example: "effect"
 *                           item_name:
 *                             type: string
 *                             example: "Blur Effect"
 *                           item_path:
 *                             type: string
 *                             example: "/path/to/effect"
 *       404:
 *         description: Wishlist không tìm thấy
 *       500:
 *         description: Lỗi server
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params

    const wishlist = await getWishlistById(id)
    if (!wishlist) {
      return res.status(404).json({
        success: false,
        error: 'Wishlist not found'
      })
    }

    const items = await getWishlistItems(id)

    res.json({
      success: true,
      data: {
        wishlist,
        items
      }
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `Error getting wishlist details: ${error.message}`
    })
  }
})

/**
 * @swagger
 * /api/wishlist-capcut/create:
 *   post:
 *     summary: Tạo wishlist với items
 *     description: API để tạo wishlist với format đơn giản
 *     tags: [WishlistCapcut]
 *     security:
 *       - AdminApiKey: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, item]
 *             properties:
 *               name:
 *                 type: string
 *                 example: "abc"
 *                 description: Tên của wishlist
 *               item:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     effect:
 *                       type: array
 *                       items:
 *                         type: string
 *                       example: ["name1", "name2"]
 *                     transition:
 *                       type: array
 *                       items:
 *                         type: string
 *                       example: ["name1", "name2"]
 *                     animation:
 *                       type: object
 *                       properties:
 *                         in:
 *                           type: array
 *                           items:
 *                             type: string
 *                           example: ["name1", "name2"]
 *                         out:
 *                           type: array
 *                           items:
 *                             type: string
 *                           example: ["name1", "name2"]
 *                         group:
 *                           type: array
 *                           items:
 *                             type: string
 *                           example: ["name1", "name2"]
 *     responses:
 *       200:
 *         description: Tạo wishlist thành công
 *       400:
 *         description: Request không hợp lệ
 *       409:
 *         description: Wishlist đã tồn tại
 *       500:
 *         description: Lỗi server
 */
router.post('/create', adminAuth, async (req, res) => {
  try {
    const { name, item } = req.body

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Name is required'
      })
    }

    if (!item || !Array.isArray(item)) {
      return res.status(400).json({
        success: false,
        error: 'Item must be an array'
      })
    }

    const trimmedName = name.trim()

    // Check for duplicate name
    const existingWishlists = await getAllWishlists()
    const existingWishlist = existingWishlists.find(
      (w) => w.name.toLowerCase() === trimmedName.toLowerCase()
    )

    if (existingWishlist) {
      return res.status(409).json({
        success: false,
        error: `Wishlist with name "${trimmedName}" already exists`,
        existing: existingWishlist
      })
    }

    // Create wishlist
    const wishlistResult = await createWishlist(trimmedName)

    if (!wishlistResult || !wishlistResult.id) {
      return res.status(500).json({
        success: false,
        error: 'Failed to create wishlist'
      })
    }

    const wishlistId = wishlistResult.id
    const addedItems = []
    const notFoundItems = []

    // Process each item type
    for (const itemGroup of item) {
      for (const [itemType, itemData] of Object.entries(itemGroup)) {
        if (itemType === 'animation') {
          // Handle animation with in/out/group structure
          if (typeof itemData === 'object' && itemData !== null) {
            for (const [animType, itemNames] of Object.entries(itemData)) {
              if (!Array.isArray(itemNames)) continue

              for (const itemName of itemNames) {
                try {
                  const foundItem = await getItemByNameAndType('animations', itemName, animType)

                  if (foundItem) {
                    const wishlistType =
                      animType === 'in'
                        ? 'animation-in'
                        : animType === 'out'
                          ? 'animation-out'
                          : 'animation-combo'

                    await addWishlistItem(wishlistId, foundItem.id, wishlistType)
                    addedItems.push({
                      name: itemName,
                      type: 'animation',
                      wishlistType: wishlistType,
                      animationType: animType
                    })
                  } else {
                    notFoundItems.push({
                      name: itemName,
                      type: 'animation',
                      animationType: animType
                    })
                  }
                } catch (error) {
                  notFoundItems.push({
                    name: itemName,
                    type: 'animation',
                    animationType: animType,
                    error: error.message
                  })
                }
              }
            }
          }
        } else {
          // Handle effect and transition
          if (!Array.isArray(itemData)) continue

          for (const itemName of itemData) {
            try {
              let foundItem = null
              let wishlistType = null

              // Find item by name and type
              switch (itemType) {
                case 'effect':
                  foundItem = await getItemByNameAndType('effects', itemName)
                  wishlistType = 'effect'
                  break
                case 'transition':
                  foundItem = await getItemByNameAndType('transitions', itemName)
                  wishlistType = 'transition'
                  break
              }

              if (foundItem) {
                await addWishlistItem(wishlistId, foundItem.id, wishlistType)
                addedItems.push({
                  name: itemName,
                  type: itemType,
                  wishlistType: wishlistType,
                  animationType: null
                })
              } else {
                notFoundItems.push({
                  name: itemName,
                  type: itemType
                })
              }
            } catch (error) {
              notFoundItems.push({
                name: itemName,
                type: itemType,
                error: error.message
              })
            }
          }
        }
      }
    }

    const newWishlist = await getAllWishlists().then((wishlists) =>
      wishlists.find((w) => w.id === wishlistId)
    )

    res.json({
      success: true,
      message: `Wishlist "${trimmedName}" created successfully`,
      data: {
        wishlist: newWishlist,
        addedItems,
        notFoundItems
      }
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `Error creating wishlist: ${error.message}`
    })
  }
})

/**
 * @swagger
 * /api/wishlist-capcut/update:
 *   put:
 *     summary: Cập nhật items trong wishlist
 *     description: API để cập nhật effects/transitions/animations trong wishlist (giữ cũ, thêm mới, xóa mất) (Chỉ Admin)
 *     tags: [WishlistCapcut]
 *     security:
 *       - AdminApiKey: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, items]
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Du lịch"
 *                 description: Tên của wishlist (unique)
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     effect:
 *                       type: array
 *                       items:
 *                         type: string
 *                       example: ["name1", "name2"]
 *                     transition:
 *                       type: array
 *                       items:
 *                         type: string
 *                       example: ["name1", "name2"]
 *                     animation:
 *                       type: object
 *                       properties:
 *                         in:
 *                           type: array
 *                           items:
 *                             type: string
 *                           example: ["name1", "name2"]
 *                         out:
 *                           type: array
 *                           items:
 *                             type: string
 *                           example: ["name1", "name2"]
 *                         group:
 *                           type: array
 *                           items:
 *                             type: string
 *                           example: ["name1", "name2"]
 *     responses:
 *       200:
 *         description: Cập nhật thành công
 *       400:
 *         description: Request không hợp lệ
 *       404:
 *         description: Wishlist không tìm thấy
 *       500:
 *         description: Lỗi server
 */
router.put('/update', adminAuth, async (req, res) => {
  try {
    const { name, items } = req.body

    if (!name || !name.trim() || !items || !Array.isArray(items)) {
      return res.status(400).json({
        success: false,
        error: 'Name and items array are required'
      })
    }

    const trimmedName = name.trim()

    // Find wishlist by name
    const allWishlists = await getAllWishlists()
    const existingWishlist = allWishlists.find(
      (w) => w.name.toLowerCase() === trimmedName.toLowerCase()
    )

    if (!existingWishlist) {
      return res.status(404).json({
        success: false,
        error: `Wishlist with name "${trimmedName}" not found`
      })
    }

    const wishlistId = existingWishlist.id

    // Get current items in wishlist
    const currentItems = await getWishlistItems(wishlistId)

    // Create sets for easy comparison
    const currentItemSet = new Set()
    currentItems.forEach((item) => {
      currentItemSet.add(`${item.type}:${item.item_id}`)
    })

    const newItemSet = new Set()
    const itemsToAdd = []
    const notFoundItems = []
    const errors = []

    // Process new items from request
    for (const itemGroup of items) {
      for (const [itemType, itemData] of Object.entries(itemGroup)) {
        if (itemType === 'animation') {
          // Handle animation with in/out/group structure
          if (typeof itemData === 'object' && itemData !== null) {
            for (const [animType, itemNames] of Object.entries(itemData)) {
              if (!Array.isArray(itemNames)) continue

              for (const itemName of itemNames) {
                try {
                  const foundItem = await getItemByNameAndType('animations', itemName, animType)

                  if (foundItem) {
                    const wishlistType =
                      animType === 'in'
                        ? 'animation-in'
                        : animType === 'out'
                          ? 'animation-out'
                          : 'animation-combo'

                    const itemKey = `${wishlistType}:${foundItem.id}`
                    newItemSet.add(itemKey)

                    // Check if item already exists in wishlist
                    if (!currentItemSet.has(itemKey)) {
                      itemsToAdd.push({
                        wishlistId,
                        itemId: foundItem.id,
                        type: wishlistType,
                        name: itemName,
                        itemType: 'animation',
                        animationType: animType
                      })
                    }
                  } else {
                    notFoundItems.push({
                      name: itemName,
                      type: 'animation',
                      animationType: animType
                    })
                  }
                } catch (error) {
                  errors.push({
                    name: itemName,
                    type: 'animation',
                    animationType: animType,
                    error: error.message
                  })
                }
              }
            }
          }
        } else {
          // Handle effect and transition
          if (!Array.isArray(itemData)) continue

          for (const itemName of itemData) {
            try {
              let foundItem = null
              let wishlistType = null

              // Find item by name and type
              switch (itemType) {
                case 'effect':
                  foundItem = await getItemByNameAndType('effects', itemName)
                  wishlistType = 'effect'
                  break
                case 'transition':
                  foundItem = await getItemByNameAndType('transitions', itemName)
                  wishlistType = 'transition'
                  break
              }

              if (foundItem) {
                const itemKey = `${wishlistType}:${foundItem.id}`
                newItemSet.add(itemKey)

                // Check if item already exists in wishlist
                if (!currentItemSet.has(itemKey)) {
                  itemsToAdd.push({
                    wishlistId,
                    itemId: foundItem.id,
                    type: wishlistType,
                    name: itemName,
                    itemType: itemType,
                    animationType: null
                  })
                }
              } else {
                notFoundItems.push({
                  name: itemName,
                  type: itemType
                })
              }
            } catch (error) {
              errors.push({
                name: itemName,
                type: itemType,
                error: error.message
              })
            }
          }
        }
      }
    }

    // Find items to remove (in current but not in new)
    const itemsToRemove = []
    currentItems.forEach((item) => {
      const itemKey = `${item.type}:${item.item_id}`
      if (!newItemSet.has(itemKey)) {
        itemsToRemove.push({
          wishlistId,
          itemId: item.item_id,
          type: item.type,
          name: item.item_name
        })
      }
    })

    // Execute changes
    const addedItems = []
    const removedItems = []

    // Add new items
    for (const item of itemsToAdd) {
      try {
        await addWishlistItem(item.wishlistId, item.itemId, item.type)
        addedItems.push({
          name: item.name,
          type: item.itemType,
          wishlistType: item.type,
          animationType: item.animationType
        })
      } catch (error) {
        errors.push({
          name: item.name,
          type: item.itemType,
          error: error.message
        })
      }
    }

    // Remove old items
    for (const item of itemsToRemove) {
      try {
        await removeWishlistItem(item.wishlistId, item.itemId, item.type)
        removedItems.push({
          name: item.name,
          type: item.type
        })
      } catch (error) {
        errors.push({
          name: item.name,
          type: item.type,
          error: error.message
        })
      }
    }

    // Get final updated wishlist items
    const updatedItems = await getWishlistItems(wishlistId)

    res.json({
      success: true,
      message: `Wishlist "${trimmedName}" updated successfully`,
      data: {
        wishlist: existingWishlist,
        updatedItems,
        addedItems,
        removedItems,
        notFoundItems,
        errors
      }
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `Error updating wishlist items: ${error.message}`
    })
  }
})

/**
 * @swagger
 * /api/wishlist-capcut/delete:
 *   delete:
 *     summary: Xóa wishlist
 *     description: API để xóa wishlist và tất cả items trong đó (Chỉ Admin)
 *     tags: [WishlistCapcut]
 *     security:
 *       - AdminApiKey: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Du lịch"
 *                 description: Tên của wishlist cần xóa (unique)
 *     responses:
 *       200:
 *         description: Xóa thành công
 *       400:
 *         description: Request không hợp lệ
 *       404:
 *         description: Wishlist không tìm thấy
 *       500:
 *         description: Lỗi server
 */
router.delete('/delete', adminAuth, async (req, res) => {
  try {
    const { name } = req.body

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Name is required'
      })
    }

    const trimmedName = name.trim()

    // Find wishlist by name
    const allWishlists = await getAllWishlists()
    const existingWishlist = allWishlists.find(
      (w) => w.name.toLowerCase() === trimmedName.toLowerCase()
    )

    if (!existingWishlist) {
      return res.status(404).json({
        success: false,
        error: `Wishlist with name "${trimmedName}" not found`
      })
    }

    const result = await deleteWishlist(existingWishlist.id)

    if (result && result.changes > 0) {
      res.json({
        success: true,
        message: `Wishlist "${trimmedName}" deleted successfully`
      })
    } else {
      res.status(404).json({
        success: false,
        error: 'Wishlist not found'
      })
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `Error deleting wishlist: ${error.message}`
    })
  }
})

export default router
