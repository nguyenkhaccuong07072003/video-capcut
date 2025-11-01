import { v4 as uuidv4 } from 'uuid'
import { database } from '../database/connection.js'

// Map để lưu client sessions (trong production nên dùng Redis)
const clientSessions = new Map()

// Helper để tạo client fingerprint từ request
function generateClientFingerprint(req) {
  const userAgent = req.get('User-Agent') || ''
  const acceptLanguage = req.get('Accept-Language') || ''
  const acceptEncoding = req.get('Accept-Encoding') || ''

  // Tạo fingerprint từ headers (không dùng IP vì có thể thay đổi)
  return Buffer.from(`${userAgent}:${acceptLanguage}:${acceptEncoding}`).toString('base64')
}

// Helper để lấy hoặc tạo client_id
function getOrCreateClientId(req) {
  const fingerprint = generateClientFingerprint(req)

  // Kiểm tra xem client này đã có session chưa
  if (clientSessions.has(fingerprint)) {
    const session = clientSessions.get(fingerprint)
    // Update last used time
    session.lastUsed = Date.now()
    return session.clientId
  }

  // Tạo client_id mới cho session mới
  const clientId = uuidv4()
  clientSessions.set(fingerprint, {
    clientId,
    createdAt: Date.now(),
    lastUsed: Date.now()
  })

  return clientId
}

// Helper để cleanup old sessions (chạy định kỳ)
function cleanupOldSessions() {
  const now = Date.now()
  const expiredTime = 24 * 60 * 60 * 1000 // 24 hours

  for (const [fingerprint, session] of clientSessions.entries()) {
    if (now - session.lastUsed > expiredTime) {
      clientSessions.delete(fingerprint)
    }
  }
}

// Cleanup sessions mỗi 1 giờ
setInterval(cleanupOldSessions, 60 * 60 * 1000)

export const requestTracker = async (req, res, next) => {
  const startTime = Date.now()

  try {
    // Lấy hoặc tạo client_id (persistent per session)
    const clientId = getOrCreateClientId(req)

    // Lưu thông tin vào request object
    req.tracking = {
      clientId,
      startTime
    }

    // Override res.json để capture response
    const originalJson = res.json
    res.json = function (data) {
      const responseTime = Date.now() - startTime

      // Log request vào database (async, không block response)
      logRequestToDatabase({
        clientId,
        endpoint: req.originalUrl, // Sử dụng originalUrl để lấy full path
        method: req.method,
        userAgent: req.get('User-Agent'),
        ipAddress: req.ip || req.connection.remoteAddress,
        requestData: JSON.stringify({
          body: req.body,
          query: req.query,
          params: req.params
        }),
        responseStatus: res.statusCode,
        responseTimeMs: responseTime
      }).catch((err) => {
        console.error('❌ Error logging request:', err)
      })

      // Trả response bình thường
      return originalJson.call(this, data)
    }

    next()
  } catch (error) {
    console.error('❌ Request tracker error:', error)
    next() // Không block request nếu tracking lỗi
  }
}

// Helper function để log vào database
async function logRequestToDatabase(logData) {
  try {
    // Insert request log mới
    await database.run(
      `
      INSERT INTO request_logs (
        client_id, endpoint, method, user_agent, 
        ip_address, request_data, response_status, response_time_ms
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
      [
        logData.clientId,
        logData.endpoint,
        logData.method,
        logData.userAgent,
        logData.ipAddress,
        logData.requestData,
        logData.responseStatus,
        logData.responseTimeMs
      ]
    )
  } catch (error) {
    console.error('Database logging error:', error)
  }
}
