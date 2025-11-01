import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import swaggerUi from 'swagger-ui-express'
import { config } from './config/app.config.js'
import { database } from './src/database/connection.js'
import { specs } from './config/swagger.config.js'
import customCapcutRouter from './src/routes/custom-capcut.js'
import effectCapcutRouter from './src/routes/effect-capcut.js'
import requestLogsRouter from './src/routes/request-logs.js'
import wishlistCapcutRouter from './src/routes/wishlist-capcut.js'
import templateCapcutRouter from './src/routes/template-capcut.js'
import updateVersionRouter from './src/routes/update-version.js'
import { requestTracker } from './src/middleware/request-tracker.js'
import { validateAllEffects } from './src/services/effect-validation.service.js'

const app = express()

// Security middleware
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false
  })
)

// CORS configuration
app.use(
  cors({
    origin: true, // Allow access from any origin, including LAN IPs
    credentials: true
  })
)

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: {
    error: 'Too many requests from this IP, please try again later.'
  }
})
app.use('/api/', limiter)

// Body parsing middleware
app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ extended: true, limit: '50mb' }))

// Request tracking middleware - Track tất cả API requests với UUID
app.use('/api/', requestTracker)

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`)
  next()
})

// Swagger Documentation
app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(specs, {
    explorer: true,
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'Green Video CapCut API Documentation',
    swaggerOptions: {
      docExpansion: 'list',
      filter: true,
      showRequestDuration: true
    }
  })
)

app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: config.env
  })
})

app.get('/api', (req, res) => {
  res.json({
    message: 'Green Video CapCut API Server',
    version: '1.0.0',
    documentation: `/api-docs`,
    endpoints: {
      health: '/health',
      customCapcut: '/api/custom-capcut',
      effectCapcut: '/api/effect-capcut',
      requestLogs: '/api/request-logs',
      wishlistCapcut: '/api/wishlist-capcut',
      templateCapcut: '/api/template-capcut',
      updateVersion: '/api/update-version'
    }
  })
})

// Mount API routes
app.use('/api/custom-capcut', customCapcutRouter)
app.use('/api/effect-capcut', effectCapcutRouter)
app.use('/api/request-logs', requestLogsRouter)
app.use('/api/wishlist-capcut', wishlistCapcutRouter)
app.use('/api/template-capcut', templateCapcutRouter)
app.use('/api/update-version', updateVersionRouter)

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`,
    suggestion: 'Visit /api-docs for available endpoints'
  })
})

// Global error handler
app.use((err, req, res, next) => {
  console.error('Error:', err.stack)

  res.status(err.status || 500).json({
    error: config.env === 'development' ? err.message : 'Internal Server Error',
    ...(config.env === 'development' && { stack: err.stack })
  })
})

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down server...')

  try {
    await database.close()
    console.log('✅ Server shutdown complete')
    process.exit(0)
  } catch (error) {
    console.error('❌ Error during shutdown:', error)
    process.exit(1)
  }
})

// Start server
async function startServer() {
  try {
    // Connect to database
    await database.connect()

    // Validate effects on startup
    await validateAllEffects()

    // Start HTTP server
    const server = app.listen(config.port, '0.0.0.0', () => {
      console.log(`🚀 Green Video API Server running on port ${config.port}`)
      console.log(`   - Local:           http://localhost:${config.port}`)
      console.log(`   - On Your Network: http://<YOUR_IP_ADDRESS>:${config.port}`)
      console.log(`📱 Environment: ${config.env}`)
      console.log(`💚 Health Check:    http://localhost:${config.port}/health`)
      console.log(`📚 API Docs:      http://localhost:${config.port}/api-docs`)
    })

    // Set server timeout to 10 minutes (600 seconds) for long-running processes
    server.timeout = 600000

    // Handle server errors
    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`❌ Port ${config.port} is already in use`)
      } else {
        console.error('❌ Server error:', error)
      }
      process.exit(1)
    })
  } catch (error) {
    console.error('❌ Failed to start server:', error)
    process.exit(1)
  }
}

// Start the server
startServer()
