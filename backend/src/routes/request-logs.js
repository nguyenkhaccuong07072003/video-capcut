import express from 'express'
import { database } from '../database/connection.js'

const router = express.Router()

/**
 * @swagger
 * /api/request-logs:
 *   get:
 *     summary: Lấy danh sách request logs
 *     description: Xem tất cả requests đã được tracked với UUID
 *     tags: [RequestLogs]
 *     parameters:
 *       - in: query
 *         name: client_id
 *         schema:
 *           type: string
 *         description: Filter theo client_id cụ thể
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Số lượng records trả về
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Bỏ qua số records
 *     responses:
 *       200:
 *         description: Danh sách request logs
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                 total:
 *                   type: integer
 *                 pagination:
 *                   type: object
 */
router.get('/', async (req, res) => {
  try {
    const { client_id, limit = 50, offset = 0 } = req.query

    let whereClause = ''
    let params = []

    if (client_id) {
      whereClause = 'WHERE client_id = ?'
      params.push(client_id)
    }

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM request_logs ${whereClause}`
    const countResult = await database.get(countQuery, params)
    const total = countResult.total

    // Get paginated data
    const dataQuery = `
      SELECT 
        id, client_id, endpoint, method, 
        user_agent, ip_address, response_status, response_time_ms,
        created_at
      FROM request_logs 
      ${whereClause}
      ORDER BY created_at DESC 
      LIMIT ? OFFSET ?
    `

    const dataParams = [...params, parseInt(limit), parseInt(offset)]
    const logs = await database.all(dataQuery, dataParams)

    res.json({
      success: true,
      data: logs,
      total,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: offset + limit < total
      }
    })
  } catch (error) {
    console.error('Error getting request logs:', error)
    res.status(500).json({
      success: false,
      error: `Error getting request logs: ${error.message}`
    })
  }
})

/**
 * @swagger
 * /api/request-logs/stats:
 *   get:
 *     summary: Thống kê request logs
 *     description: Lấy thống kê tổng quan về requests
 *     tags: [RequestLogs]
 *     responses:
 *       200:
 *         description: Thống kê request logs
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 */
router.get('/stats', async (req, res) => {
  try {
    // Total requests
    const totalRequests = await database.get('SELECT COUNT(*) as count FROM request_logs')

    // Unique clients
    const uniqueClients = await database.get(
      'SELECT COUNT(DISTINCT client_id) as count FROM request_logs'
    )

    // Requests today
    const requestsToday = await database.get(`
      SELECT COUNT(*) as count FROM request_logs 
      WHERE DATE(created_at) = DATE('now')
    `)

    // Top endpoints
    const topEndpoints = await database.all(`
      SELECT endpoint, COUNT(*) as count 
      FROM request_logs 
      GROUP BY endpoint 
      ORDER BY count DESC 
      LIMIT 10
    `)

    // Average response time
    const avgResponseTime = await database.get(`
      SELECT AVG(response_time_ms) as avg_time 
      FROM request_logs 
      WHERE response_time_ms IS NOT NULL
    `)

    // Active clients (trong 1 giờ qua)
    const activeClients = await database.get(`
      SELECT COUNT(DISTINCT client_id) as count 
      FROM request_logs 
      WHERE created_at >= datetime('now', '-1 hour')
    `)

    res.json({
      success: true,
      data: {
        totalRequests: totalRequests.count,
        uniqueClients: uniqueClients.count,
        requestsToday: requestsToday.count,
        activeClients: activeClients.count,
        avgResponseTime: Math.round(avgResponseTime.avg_time || 0),
        topEndpoints
      }
    })
  } catch (error) {
    console.error('Error getting request stats:', error)
    res.status(500).json({
      success: false,
      error: `Error getting request stats: ${error.message}`
    })
  }
})

/**
 * @swagger
 * /api/request-logs/client/{client_id}:
 *   get:
 *     summary: Lấy chi tiết requests của một client
 *     description: Xem tất cả requests của một client_id cụ thể
 *     tags: [RequestLogs]
 *     parameters:
 *       - in: path
 *         name: client_id
 *         required: true
 *         schema:
 *           type: string
 *         description: Client ID để lấy logs
 *     responses:
 *       200:
 *         description: Chi tiết requests của client
 */
router.get('/client/:client_id', async (req, res) => {
  try {
    const { client_id } = req.params

    // Get client info
    const clientInfo = await database.get(
      `
      SELECT 
        client_id,
        COUNT(*) as total_requests,
        MIN(created_at) as first_seen,
        MAX(created_at) as last_seen,
        AVG(response_time_ms) as avg_response_time
      FROM request_logs 
      WHERE client_id = ?
      GROUP BY client_id
    `,
      [client_id]
    )

    if (!clientInfo) {
      return res.status(404).json({
        success: false,
        error: 'Client not found'
      })
    }

    // Get recent requests
    const recentRequests = await database.all(
      `
      SELECT 
        endpoint, method, response_status, 
        response_time_ms, created_at
      FROM request_logs 
      WHERE client_id = ?
      ORDER BY created_at DESC 
      LIMIT 20
    `,
      [client_id]
    )

    res.json({
      success: true,
      data: {
        clientInfo,
        recentRequests
      }
    })
  } catch (error) {
    console.error('Error getting client logs:', error)
    res.status(500).json({
      success: false,
      error: `Error getting client logs: ${error.message}`
    })
  }
})

export default router
 