import express from 'express'
import fs from 'fs'
import path from 'path'
import { config } from '../../config/app.config.js'
import transformTemplateJson from '../../../common/project/capcut-template/createFromTemplate.js'
import { dirname } from 'path'
import { fileURLToPath } from 'url'
import {
  runAutomationScript,
  uploadExportedVideo,
  cleanupTemporaryFiles
} from '../utils/automation.utils.js'
import { globalCapcutQueue } from '../services/global-capcut-queue.service.js' // Import global queue
import { ensureLocalImage, cleanupTempDir } from '../utils/file-processing.utils.js'
import { createStandardProject, saveJsonToProject } from '../utils/project-workflow.utils.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const router = express.Router()

/**
 * @swagger
 * /api/template-capcut/list-templates:
 *   get:
 *     summary: Lấy danh sách các template có trong TEMPLATE_PATH
 *     tags: [TemplateCapcut]
 *     responses:
 *       200:
 *         description: Danh sách template
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 templates:
 *                   type: array
 *                   items:
 *                     type: string
 *       500:
 *         description: Lỗi server
 */
router.get('/list-templates', (req, res) => {
  try {
    const templateDir = process.env.TEMPLATE_PATH || config.capcut?.templatePath
    if (!fs.existsSync(templateDir)) {
      return res.status(200).json({ success: true, templates: [] })
    }
    const items = fs.readdirSync(templateDir, { withFileTypes: true })
    const templates = items.filter((dirent) => dirent.isDirectory()).map((dirent) => dirent.name)
    res.json({ success: true, templates })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

/**
 * @swagger
 * /api/template-capcut/create-video:
 *   post:
 *     summary: Tạo video từ template có sẵn
 *     description: Mapping ảnh vào template, giữ nguyên ảnh cũ nếu thiếu, bỏ bớt nếu thừa. Trả về project đã mapping.
 *     tags: [TemplateCapcut]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [templateName, images]
 *             properties:
 *               templateName:
 *                 type: string
 *                 example: "du-lich"
 *                 description: Tên thư mục template (trong TEMPLATE_PATH)
 *               images:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["/path/to/1.jpg", "https://example.com/2.jpg"]
 *                 description: Danh sách đường dẫn ảnh (local hoặc URL)
 *     responses:
 *       200:
 *         description: Tạo project thành công
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 projectDir:
 *                   type: string
 *       400:
 *         description: Thiếu dữ liệu
 *       404:
 *         description: Không tìm thấy template
 *       500:
 *         description: Lỗi server
 */
router.post('/create-video', async (req, res) => {
  try {
    await globalCapcutQueue.add(async () => {
      const { templateName, images } = req.body
      if (!templateName || !Array.isArray(images)) {
        return res.status(400).json({ success: false, message: 'Missing templateName or images' })
      }

      // Xác định đường dẫn template
      const templateDir = process.env.TEMPLATE_PATH || config.capcut?.templatePath
      const templateFolder = path.join(templateDir, templateName)
      let draftPath = path.join(templateFolder, 'draft_content.json')
      if (!fs.existsSync(draftPath)) {
        // fallback: draft_content_default.json
        draftPath = path.join(templateFolder, 'draft_content_default.json')
        if (!fs.existsSync(draftPath)) {
          return res.status(404).json({ success: false, message: 'Template not found' })
        }
      }

      // Đọc draft_content.json
      const draftRaw = fs.readFileSync(draftPath, 'utf8')
      let draftData = JSON.parse(draftRaw)

      // Xác định số lượng ảnh cần mapping
      const videoPlaceholders = draftData.materials?.videos || []
      const nPlaceholders = videoPlaceholders.length

      // Chuẩn bị ảnh: tải về nếu là URL, giữ nguyên nếu local
      const tempDir = path.join(__dirname, '../../temp')
      if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true })
      const localImagePaths = []
      const nameImages = []
      const tempFiles = []
      for (let i = 0; i < Math.min(images.length, nPlaceholders); i++) {
        const imgPath = images[i]
        const localPath = await ensureLocalImage(imgPath, tempDir)
        localImagePaths.push(localPath)
        nameImages.push(path.basename(localPath))
        if (localPath !== imgPath) tempFiles.push(localPath)
      }
      // Nếu thiếu ảnh, giữ nguyên các ảnh còn lại trong template
      for (let i = localImagePaths.length; i < nPlaceholders; i++) {
        localImagePaths.push(videoPlaceholders[i].path)
        nameImages.push(
          videoPlaceholders[i].material_name || path.basename(videoPlaceholders[i].path)
        )
      }

      // Sử dụng module chung để biến đổi JSON
      const mappedDraft = transformTemplateJson(
        draftData,
        localImagePaths,
        nameImages,
        templateName,
        templateDir
      )

      // Tạo project mới từ template bằng hàm dùng chung
      const targetPath = config.capcut?.targetPath || path.join(__dirname, '../../projects')
      const projectName = `${templateName}_${Date.now()}`
      const { path: projectDir } = createStandardProject(projectName, templateFolder, targetPath)

      // Ghi đè draft_content.json bằng hàm dùng chung
      saveJsonToProject(projectDir, 'draft_content.json', mappedDraft)

      // Sau khi ghi file draft_content.json xong:
      let videoUrl = null
      try {
        await runAutomationScript(projectName)
        videoUrl = await uploadExportedVideo(projectName)
      } catch (automationErr) {
        await cleanupTemporaryFiles(projectDir)
        cleanupTempDir(tempDir)
        return res.status(500).json({
          success: false,
          message: 'Automation or export failed: ' + automationErr.message
        })
      }
      // Cleanup temp images (luôn cleanup sau khi upload hoặc lỗi)
      await cleanupTemporaryFiles(projectDir, projectName)
      cleanupTempDir(tempDir)
      // Trả về kết quả
      res.json({
        success: true,
        message: 'Project created from template successfully',
        videoUrl
      })
    })
  } catch (err) {
    console.error('Error in create-video from template:', err)
    res.status(500).json({ success: false, message: err.message })
  }
})

export default router
