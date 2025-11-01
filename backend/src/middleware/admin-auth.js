import { config } from '../../config/app.config.js'

/**
 * Admin authentication middleware
 * Kiểm tra API key để đảm bảo chỉ admin mới truy cập được
 */
export const adminAuth = (req, res, next) => {
  try {
    // Kiểm tra API Key trong header
    const apiKey =
      req.headers['x-admin-key'] || req.headers['authorization']?.replace('Bearer ', '')

    if (!apiKey) {
      return res.status(401).json({
        success: false,
        error: 'Admin API key required. Please provide X-Admin-Key header.'
      })
    }

    // So sánh với admin key trong config
    const validAdminKey = process.env.ADMIN_API_KEY || config.security.adminKey

    if (apiKey !== validAdminKey) {
      const clientIP = req.ip || req.connection.remoteAddress || req.socket.remoteAddress
      console.log(`🚫 Invalid admin key attempt from IP: ${clientIP}`)
      return res.status(401).json({
        success: false,
        error: 'Invalid admin API key.'
      })
    }

    // Log admin access
    const clientIP = req.ip || req.connection.remoteAddress || req.socket.remoteAddress
    console.log(`✅ Admin access granted from IP: ${clientIP} for ${req.method} ${req.originalUrl}`)

    next()
  } catch (error) {
    console.error('Admin auth middleware error:', error)
    res.status(500).json({
      success: false,
      error: 'Authentication error'
    })
  }
}
