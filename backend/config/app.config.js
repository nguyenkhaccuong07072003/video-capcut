import dotenv from 'dotenv'
import { getCurrentUsername } from '../src/utils/capcut-path.utils.js'

// Load environment variables
dotenv.config()

// Get current username for dynamic paths
const currentUsername = getCurrentUsername()


export const config = {
  // Server Configuration
  port: process.env.PORT || 3001,
  env: process.env.NODE_ENV || 'development',

  // Database Configuration
  database: {
    path: process.env.DB_PATH || './src/database/green_video.db'
  },

  // Security
  security: {
    jwtSecret: process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production',
    adminKey: process.env.ADMIN_API_KEY || 'admin-green-video-2024-secret'
  },

  // CapCut Integration
  capcut: {
    capcutPath:
      process.env.CAPCUT_PATH || `C:\\Users\\${currentUsername}\\AppData\\Local\\CapCut\\Apps\\CapCut.exe`,
    defaultPath: process.env.DEFAULT_PATH || `C:\\Users\\${currentUsername}\\Desktop\\clone`,
    targetPath:
      process.env.TARGET_PATH ||
      `C:\\Users\\${currentUsername}\\AppData\\Local\\CapCut\\User Data\\Projects\\com.lveditor.draft`,
    templatePath: process.env.TEMPLATE_PATH || 'C:\\Template Capcut',
    effectPath:
      process.env.EFFECT_PATH ||
      `C:\\Users\\${currentUsername}\\AppData\\Local\\CapCut\\User Data\\Cache\\effect`
  },

  // Rate Limiting
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100
  },

  // File Upload
  upload: {
    maxFileSizeMB: parseInt(process.env.MAX_FILE_SIZE_MB) || 100
  },

  // External Upload Service
  uploadService: {
    url:
      process.env.UPLOAD_SERVICE_URL ||
      'https://service.onegreen.cloud/green-supporting-services-api/api/v1/upload'
  }
}
