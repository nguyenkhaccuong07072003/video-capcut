import express from 'express'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'
import multer from 'multer'
import { getTemplateFromDB, saveTemplateToDB } from '../utils/database.utils.js'
import { smartMerge } from '../../../common/updateVerisonCapcut/versionUpdater.js'
import { updateAllTemplates } from '../../../common/updateVerisonCapcut/index.js'
import { adminAuth } from '../middleware/admin-auth.js'
import { config } from '../../config/app.config.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const router = express.Router()

// Configure multer for file upload
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadDir = path.join(__dirname, '../../temp/uploads')
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true })
      }
      cb(null, uploadDir)
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9)
      cb(null, 'template-' + uniqueSuffix + '.json')
    }
  }),
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype === 'application/json' ||
      path.extname(file.originalname).toLowerCase() === '.json'
    ) {
      cb(null, true)
    } else {
      cb(new Error('Only JSON files are allowed'), false)
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
})

/**
 * @swagger
 * /api/update-version/update-template:
 *   post:
 *     summary: Cập nhật phiên bản file draft_content.json mới nhất
 *     description: Cập nhật phiên bản file draft_content.json mới nhất
 *     tags: [UpdateVersion]
 *     consumes:
 *       - multipart/form-data
 *     security:
 *       - AdminApiKey: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - templateFile
 *             properties:
 *               templateFile:
 *                 type: string
 *                 format: binary
 *                 description: JSON template file to upload
 *     responses:
 *       200:
 *         description: Template updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Template updated from v1.0.0 to v1.1.0"
 *                 data:
 *                   type: object
 *                   properties:
 *                     oldVersion:
 *                       type: string
 *                       example: "1.0.0"
 *                     newVersion:
 *                       type: string
 *                       example: "1.1.0"
 *                     uploadedFile:
 *                       type: string
 *                       example: "template-123456789.json"
 *       400:
 *         description: Bad request - invalid file
 *       500:
 *         description: Internal server error
 */
router.post('/update-template', adminAuth, upload.single('templateFile'), async (req, res) => {
  try {
    // Validate uploaded file
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded. Please upload a JSON template file.'
      })
    }

    // Read uploaded file
    const uploadedContent = await fs.promises.readFile(req.file.path, 'utf8')
    const uploadedData = JSON.parse(uploadedContent)

    // Get current template from database
    const currentTemplate = await getTemplateFromDB()
    if (!currentTemplate) {
      return res.status(500).json({
        success: false,
        message: 'Failed to get template from database'
      })
    }

    // Parse current template
    const currentData = JSON.parse(currentTemplate.content)
    const oldVersion = currentData.last_modified_platform.app_version || 'unknown'
    const newVersion = uploadedData.last_modified_platform.app_version || 'unknown'

    // Merge templates using smartMerge function
    const mergedTemplate = smartMerge(currentData, uploadedData)
    const finalVersion = mergedTemplate.last_modified_platform.app_version || newVersion

    // Save merged template to database
    await saveTemplateToDB(JSON.stringify(mergedTemplate, null, 2), finalVersion)

     // Update all template files in TEMPLATE_PATH
     let templateUpdateResult = null
     try {
       const templateDir = process.env.TEMPLATE_PATH || config.capcut.templatePath
 
       templateUpdateResult = await updateAllTemplates(templateDir, mergedTemplate)
     } catch (templateError) {
       console.warn('⚠️ Template files update failed:', templateError.message)
       // Don't fail the entire request, just log the warning
     }
 

    // Clean up uploaded file
    await fs.promises.unlink(req.file.path)

    return res.status(200).json({
      success: true,
      message: `Template updated from v${oldVersion} to v${finalVersion}`,
      data: {
        oldVersion,
        newVersion: finalVersion,
        uploadedFile: req.file.originalname,
        templateFilesUpdated: templateUpdateResult
          ? {
              totalFiles: templateUpdateResult.totalFiles,
              successCount: templateUpdateResult.successCount,
              errorCount: templateUpdateResult.errorCount
            }
          : null
      }
    })
  } catch (error) {
    console.error('❌ Template update failed:', error)

    // Clean up uploaded file on error
    if (req.file) {
      try {
        await fs.promises.unlink(req.file.path)
      } catch (cleanupError) {
        console.warn('⚠️ Failed to cleanup uploaded file:', cleanupError.message)
      }
    }

    return res.status(500).json({
      success: false,
      message: `Template update failed: ${error.message}`
    })
  }
})

export default router
