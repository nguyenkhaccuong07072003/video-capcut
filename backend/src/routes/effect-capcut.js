import express from 'express'
import { validateAndGetActiveStatus } from '../utils/effect-path.utils.js'
import {
  checkDuplicateName,
  checkDuplicatePath,
  insertNewItem,
  getItemById,
  getActiveItemsByType,
  updateItem,
  deleteItem
} from '../utils/database.utils.js'
import { adminAuth } from '../middleware/admin-auth.js'

const router = express.Router()

/**
 * @swagger
 * /api/effect-capcut:
 *   get:
 *     summary: Lấy dữ liệu effects, transitions, animations từ database
 *     description: API để lấy dữ liệu từ các bảng effects, transitions, animations dựa trên type
 *     tags: [EffectCapcut]
 *     parameters:
 *       - in: query
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [effect, transition, animation]
 *         description: Loại dữ liệu cần lấy
 *         example: effect
 *     responses:
 *       200:
 *         description: Dữ liệu được lấy thành công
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
 *                   description: Dữ liệu effects/transitions/animations
 *                 type:
 *                   type: string
 *                   description: Loại dữ liệu đã lấy
 *                   example: effect
 *       400:
 *         description: Thiếu hoặc sai type parameter
 *       500:
 *         description: Lỗi server
 */
router.get('/', async (req, res) => {
  try {
    const { type } = req.query

    if (!type || !['effect', 'transition', 'animation'].includes(type)) {
      return res.status(400).json({
        success: false,
        error: 'Type parameter is required. Must be one of: effect, transition, animation'
      })
    }

    let data = {}

    if (type === 'effect') {
      const effects = await getActiveItemsByType('effects')
      data = { effects }
    } else if (type === 'transition') {
      const transitions = await getActiveItemsByType('transitions')
      data = { transitions }
    } else if (type === 'animation') {
      const animationIn = await getActiveItemsByType('animations', 'in')
      const animationOut = await getActiveItemsByType('animations', 'out')
      const animationGroup = await getActiveItemsByType('animations', 'group')
      data = { animationIn, animationOut, animationGroup }
    }

    res.json({
      success: true,
      data,
      type
    })
  } catch (error) {
    console.error('EffectCapcut: Error getting data:', error)
    res.status(500).json({
      success: false,
      error: `Error getting ${req.query.type} data: ${error.message}`
    })
  }
})

/**
 * @swagger
 * /api/effect-capcut/add:
 *   post:
 *     summary: Thêm effect, transition hoặc animation mới
 *     description: API để thêm item mới vào bảng tương ứng (Chỉ Admin)
 *     tags: [EffectCapcut]
 *     security:
 *       - AdminApiKey: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             oneOf:
 *               - type: object
 *                 title: Add Effect
 *                 required: [table, data]
 *                 properties:
 *                   table:
 *                     type: string
 *                     enum: [effects]
 *                     example: effects
 *                   data:
 *                     type: object
 *                     properties:
 *                       name:
 *                         type: string
 *                         example: "Blur Effect"
 *                       path:
 *                         type: string
 *                         example: "/path/to/effect"
 *               - type: object
 *                 title: Add Transition
 *                 required: [table, data]
 *                 properties:
 *                   table:
 *                     type: string
 *                     enum: [transitions]
 *                     example: transitions
 *                   data:
 *                     type: object
 *                     properties:
 *                       name:
 *                         type: string
 *                         example: "Fade Transition"
 *                       path:
 *                         type: string
 *                         example: "/path/to/transition"
 *               - type: object
 *                 title: Add Animation
 *                 required: [table, data]
 *                 properties:
 *                   table:
 *                     type: string
 *                     enum: [animations]
 *                     example: animations
 *                   data:
 *                     type: object
 *                     properties:
 *                       name:
 *                         type: string
 *                         example: "Fade In"
 *                       type:
 *                         type: string
 *                         enum: [in, out, group]
 *                         example: in
 *                       path:
 *                         type: string
 *                         example: "/path/to/animation"
 *     responses:
 *       200:
 *         description: Thêm thành công
 *       400:
 *         description: Request không hợp lệ
 *       409:
 *         description: Item đã tồn tại
 *       500:
 *         description: Lỗi server
 */
router.post('/add', adminAuth, async (req, res) => {
  try {
    const { table, data } = req.body

    if (!table || !data) {
      return res.status(400).json({
        success: false,
        error: 'Table and data are required'
      })
    }

    if (!['effects', 'transitions', 'animations'].includes(table)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid table. Must be one of: effects, transitions, animations'
      })
    }

    // Special validation for animations
    if (table === 'animations') {
      if (!data.type || !['in', 'out', 'group'].includes(data.type)) {
        return res.status(400).json({
          success: false,
          error: 'Animation type is required and must be one of: in, out, group'
        })
      }
    }

    // Check for duplicate name
    const existingName = await checkDuplicateName(table, data.name, data.type)
    if (existingName) {
      const itemType = table.slice(0, -1) // Remove 's' from table name
      const nameError =
        table === 'animations'
          ? `${itemType} with name "${data.name}" and type "${data.type}" already exists`
          : `${itemType} with name "${data.name}" already exists`

      return res.status(409).json({
        success: false,
        error: nameError,
        existing: existingName
      })
    }

    // Check for duplicate path - ALL tables
    const existingPath = await checkDuplicatePath(table, data.path)
    if (existingPath) {
      const itemType = table.slice(0, -1) // Remove 's' from table name
      return res.status(409).json({
        success: false,
        error: `${itemType} with path "${data.path}" already exists`,
        existing: existingPath
      })
    }

    // Insert new item
    const activeStatus = validateAndGetActiveStatus(data.path)
    const result = await insertNewItem(table, data, activeStatus)

    if (result && result.id) {
      // Get the newly created item
      const newItem = await getItemById(table, result.id)

      res.json({
        success: true,
        message: `Item added successfully to ${table}`,
        data: newItem
      })
    } else {
      res.status(500).json({
        success: false,
        error: 'Failed to add item'
      })
    }
  } catch (error) {
    console.error('Error adding item:', error)
    res.status(500).json({
      success: false,
      error: `Error adding item: ${error.message}`
    })
  }
})

/**
 * @swagger
 * /api/effect-capcut/update:
 *   put:
 *     summary: Cập nhật effect, transition hoặc animation
 *     description: API để cập nhật item trong bảng tương ứng (Chỉ Admin)
 *     tags: [EffectCapcut]
 *     security:
 *       - AdminApiKey: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [table, id, data]
 *             properties:
 *               table:
 *                 type: string
 *                 enum: [effects, transitions, animations]
 *                 example: effects
 *               id:
 *                 type: integer
 *                 example: 5
 *               data:
 *                 type: object
 *                 properties:
 *                   name:
 *                     type: string
 *                     example: "Updated Effect Name"
 *                   path:
 *                     type: string
 *                     example: "/updated/path"
 *                   type:
 *                     type: string
 *                     enum: [in, out, group]
 *                     description: Chỉ cần thiết khi table = animations
 *     responses:
 *       200:
 *         description: Cập nhật thành công
 *       400:
 *         description: Request không hợp lệ
 *       404:
 *         description: Item không tìm thấy
 *       500:
 *         description: Lỗi server
 */
router.put('/update', adminAuth, async (req, res) => {
  try {
    const { table, id, data } = req.body

    if (!table || !id || !data) {
      return res.status(400).json({
        success: false,
        error: 'Table, id and data are required'
      })
    }

    if (!['effects', 'transitions', 'animations'].includes(table)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid table. Must be one of: effects, transitions, animations'
      })
    }

    // Special validation for animations
    if (table === 'animations') {
      if (data.type && !['in', 'out', 'group'].includes(data.type)) {
        return res.status(400).json({
          success: false,
          error: 'Animation type must be one of: in, out, group'
        })
      }
    }

    // Get current item to check for duplicates
    const currentItem = await getItemById(table, id)
    if (!currentItem) {
      return res.status(404).json({
        success: false,
        error: 'Item not found'
      })
    }

    // Check for duplicate name (excluding current item)
    if (data.name && data.name !== currentItem.name) {
      const existingName = await checkDuplicateName(table, data.name, data.type)
      if (existingName && existingName.id !== parseInt(id)) {
        const itemType = table.slice(0, -1) // Remove 's' from table name
        const nameError =
          table === 'animations'
            ? `${itemType} with name "${data.name}" and type "${data.type || currentItem.type}" already exists`
            : `${itemType} with name "${data.name}" already exists`

        return res.status(409).json({
          success: false,
          error: nameError,
          existing: existingName
        })
      }
    }

    // Check for duplicate name when type changes (for animations)
    if (table === 'animations' && data.type && data.type !== currentItem.type) {
      const existingName = await checkDuplicateName(table, currentItem.name, data.type)
      if (existingName && existingName.id !== parseInt(id)) {
        const itemType = table.slice(0, -1)
        return res.status(409).json({
          success: false,
          error: `${itemType} with name "${currentItem.name}" and type "${data.type}" already exists`,
          existing: existingName
        })
      }
    }

    // Check for duplicate path (excluding current item) - ALL tables
    if (data.path && data.path !== currentItem.path) {
      const existingPath = await checkDuplicatePath(table, data.path)
      if (existingPath && existingPath.id !== parseInt(id)) {
        const itemType = table.slice(0, -1) // Remove 's' from table name
        return res.status(409).json({
          success: false,
          error: `${itemType} with path "${data.path}" already exists`,
          existing: existingPath
        })
      }
    }

    const updatedItem = await updateItem(table, id, data)

    if (updatedItem) {
      res.json({
        success: true,
        message: `Item updated successfully in ${table}`,
        data: updatedItem
      })
    } else {
      res.status(404).json({
        success: false,
        error: 'Item not found'
      })
    }
  } catch (error) {
    console.error('Error updating item:', error)
    res.status(500).json({
      success: false,
      error: `Error updating item: ${error.message}`
    })
  }
})

/**
 * @swagger
 * /api/effect-capcut/delete:
 *   delete:
 *     summary: Xóa effect, transition hoặc animation khỏi database
 *     description: API để xóa hoàn toàn item khỏi database (Chỉ Admin)
 *     tags: [EffectCapcut]
 *     security:
 *       - AdminApiKey: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [table, id]
 *             properties:
 *               table:
 *                 type: string
 *                 enum: [effects, transitions, animations]
 *                 example: effects
 *               id:
 *                 type: integer
 *                 example: 5
 *     responses:
 *       200:
 *         description: Xóa thành công khỏi database
 *       400:
 *         description: Request không hợp lệ
 *       404:
 *         description: Item không tìm thấy
 *       500:
 *         description: Lỗi server
 */
router.delete('/delete', adminAuth, async (req, res) => {
  try {
    const { table, id } = req.body

    if (!table || !id) {
      return res.status(400).json({
        success: false,
        error: 'Table and id are required'
      })
    }

    if (!['effects', 'transitions', 'animations'].includes(table)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid table. Must be one of: effects, transitions, animations'
      })
    }

    const result = await deleteItem(table, id)

    if (result && result.changes > 0) {
      res.json({
        success: true,
        message: `Item deleted successfully from ${table}`
      })
    } else {
      res.status(404).json({
        success: false,
        error: 'Item not found'
      })
    }
  } catch (error) {
    console.error('Error deleting item:', error)
    res.status(500).json({
      success: false,
      error: `Error deleting item: ${error.message}`
    })
  }
})

export default router
