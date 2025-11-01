import express from 'express'
import fs from 'fs'
import path from 'path'
import { buildCapcutJson } from '../../../common/project/capcut-export/index.js'
import { globalCapcutQueue } from '../services/global-capcut-queue.service.js'
import { extractIdFromPath } from '../utils/effect-path.utils.js'
import {
  getItemByNameAndType,
  getWishlistByName,
  getRandomWishlistItemByType,
  getWishlistAvailableTypes,
  getTemplateContentAsJSON
} from '../utils/database.utils.js'
import {
  runAutomationScript,
  runCaptionAutomationScript,
  uploadExportedVideo,
  cleanupTemporaryFiles
} from '../utils/automation.utils.js'
import { getMediaDuration } from '../../../common/project/project.utils.js'
import { processFile } from '../utils/file-processing.utils.js'
import {
  validateCaptionTemplate,
  createStandardProject,
  saveJsonToProject
} from '../utils/project-workflow.utils.js'

const router = express.Router()

// Constants
const DEFAULT_DURATION = 5
const DEFAULT_EFFECT_DURATION = 3
const DEFAULT_TRANSITION_DURATION = 500000
const DEFAULT_ANIMATION_DURATION = 500000
const DEFAULT_GROUP_ANIMATION_DURATION = 5000000
const DEFAULT_OUT_START = 4500000

/**
 * Get actual duration for video files
 */
async function getActualDuration(img, newPath) {
  let actualDuration = img.duration || DEFAULT_DURATION
  const isVideo = /\.(mp4|mov|avi|mkv|wmv|flv|webm|m4v|3gp)$/i.test(img.path || '')

  if (isVideo && newPath && fs.existsSync(newPath)) {
    const fileDuration = await getMediaDuration(newPath)
    if (fileDuration) actualDuration = fileDuration
  }

  return actualDuration
}

/**
 * Process effect data
 */
async function processEffect(img, randomWishlistData) {
  let effectData = { name: 'None', path: '', effectId: null }

  if (randomWishlistData?.availableTypes.includes('effect')) {
    const randomEffect = await getRandomWishlistItemByType(randomWishlistData.wishlistId, 'effect')
    if (randomEffect) {
      const extractedId = extractIdFromPath(randomEffect.item_path)
      effectData = {
        name: randomEffect.item_name,
        path: randomEffect.item_path,
        effectId: extractedId
      }
    }
  } else if (img.effect?.name && img.effect.name !== 'None') {
    const dbEffect = await getItemByNameAndType('effects', img.effect.name)
    if (!dbEffect) {
      throw new Error(`Effect named "${img.effect.name}" not found or is not active.`)
    }
    const extractedId = extractIdFromPath(dbEffect.path)
    effectData = { ...dbEffect, effectId: extractedId }
  }

  return effectData
}

/**
 * Fetch animation from database
 */
async function fetchAnimation(name, type) {
  if (!name || name === 'None') return null
  const dbAnimation = await getItemByNameAndType('animations', name, type)
  if (!dbAnimation) {
    throw new Error(`Animation "${name}" (type: ${type}) not found or is not active.`)
  }
  return dbAnimation
}

/**
 * Get random animation from wishlist
 */
async function getRandomAnimation(animationType, wishlistType, randomWishlistData) {
  if (randomWishlistData?.availableTypes.includes(wishlistType)) {
    const randomAnim = await getRandomWishlistItemByType(
      randomWishlistData.wishlistId,
      wishlistType
    )
    if (randomAnim) {
      return {
        name: randomAnim.item_name,
        path: randomAnim.item_path,
        type: animationType
      }
    }
  }
  return null
}

/**
 * Process animations for an image
 */
async function processAnimations(img, randomWishlistData) {
  const inAnim = randomWishlistData
    ? await getRandomAnimation('in', 'animation-in', randomWishlistData)
    : await fetchAnimation(img.animation?.in?.name, 'in')

  const outAnim = randomWishlistData
    ? await getRandomAnimation('out', 'animation-out', randomWishlistData)
    : await fetchAnimation(img.animation?.out?.name, 'out')

  const groupAnim = randomWishlistData
    ? await getRandomAnimation('group', 'animation-combo', randomWishlistData)
    : await fetchAnimation(img.animation?.group?.name, 'group')

  return {
    in: inAnim || { name: 'None', path: '' },
    out: outAnim || { name: 'None', path: '' },
    group: groupAnim || { name: 'None', path: '' }
  }
}

/**
 * Process a single image
 */
async function processImage(img, projectDir, randomWishlistData) {
  const newPath = await processFile(img.path, projectDir)
  const actualDuration = await getActualDuration(img, newPath)
  const effectData = await processEffect(img, randomWishlistData)
  const animations = await processAnimations(img, randomWishlistData)

  return {
    path: newPath,
    name: img.name || path.basename(img.path || ''),
    duration: actualDuration,
    effectDuration: img.effectDuration || DEFAULT_EFFECT_DURATION,
    effect: effectData,
    animation: {
      in: createDefaultAnimation('in', 'In', animations.in),
      out: createDefaultAnimation('out', 'Out', animations.out),
      group: createDefaultAnimation('group', 'Combo', animations.group)
    }
  }
}

/**
 * Process all images
 */
async function processImages(images, projectDir, randomWishlistData) {
  return await Promise.all(images.map((img) => processImage(img, projectDir, randomWishlistData)))
}

/**
 * Process random transitions from wishlist
 */
async function processRandomTransitions(processedImages, randomWishlistData) {
  const numberOfTransitions = processedImages.length - 1
  const processedTransitions = []

  for (let i = 0; i < numberOfTransitions; i++) {
    const randomTransition = await getRandomWishlistItemByType(
      randomWishlistData.wishlistId,
      'transition'
    )
    if (randomTransition) {
      processedTransitions.push(
        createDefaultTransition({
          name: randomTransition.item_name,
          path: randomTransition.item_path
        })
      )
    } else {
      processedTransitions.push(createDefaultTransition(null))
    }
  }

  return processedTransitions
}

/**
 * Process specified transitions
 */
async function processSpecifiedTransitions(transitions) {
  return await Promise.all(
    transitions.map(async (transition) => {
      if (!transition.name || transition.name === 'Cut') {
        return createDefaultTransition(null)
      }
      const dbTransition = await getItemByNameAndType('transitions', transition.name)
      if (!dbTransition) {
        throw new Error(`Transition named "${transition.name}" not found or is not active.`)
      }
      return createDefaultTransition(dbTransition)
    })
  )
}

/**
 * Process transitions
 */
async function processTransitions(transitions, processedImages, randomWishlistData) {
  if (randomWishlistData?.availableTypes.includes('transition')) {
    return await processRandomTransitions(processedImages, randomWishlistData)
  } else {
    return await processSpecifiedTransitions(transitions)
  }
}

/**
 * Process audio files
 */
async function processAudio(audio) {
  if (!audio || audio.length === 0) return []

  return await Promise.all(
    audio.map(async (audioItem) => {
      let actualDuration = audioItem.duration || 0

      if (audioItem.path && fs.existsSync(audioItem.path)) {
        try {
          const fileDuration = await getMediaDuration(audioItem.path)
          if (fileDuration) {
            actualDuration = fileDuration
          }
        } catch (err) {
          // Silent failure, use default duration
        }
      }

      return {
        path: audioItem.path || '',
        name: audioItem.name || path.basename(audioItem.path || ''),
        duration: actualDuration
      }
    })
  )
}

/**
 * Create default transition object
 */
function createDefaultTransition(transitionData) {
  const extractedId = extractIdFromPath(transitionData?.path)
  return {
    category_id: transitionData?.category_id || '',
    category_name: transitionData?.category_name || '',
    duration: transitionData?.duration || DEFAULT_TRANSITION_DURATION,
    effect_id: extractedId || '',
    is_overlap: transitionData?.is_overlap || false,
    name: transitionData?.name || 'Cut',
    path: transitionData?.path || '',
    platform: 'all',
    request_id: '',
    resource_id: extractedId || '',
    source_platform: 1
  }
}

/**
 * Create default animation object
 */
function createDefaultAnimation(type, categoryName, animData) {
  const extractedId = extractIdFromPath(animData?.path)
  return {
    anim_adjust_params: null,
    category_id: '',
    category_name: categoryName,
    duration: type === 'group' ? DEFAULT_GROUP_ANIMATION_DURATION : DEFAULT_ANIMATION_DURATION,
    id: extractedId || '',
    material_type: 'video',
    name: animData?.name || 'None',
    panel: 'video',
    path: animData?.path || '',
    platform: 'all',
    request_id: '',
    resource_id: extractedId || '',
    source_platform: 1,
    start: type === 'out' ? DEFAULT_OUT_START : 0,
    third_resource_id: extractedId || '',
    type: type
  }
}

/**
 * Main export function
 */
async function exportToCapcut(images, transitions, audio, caption, projectInfo, random) {
  let projectDir = null

  try {
    // Create project
    const result = createStandardProject(projectInfo.name.trim())
    projectDir = result.path

    // Process random wishlist if specified
    let randomWishlistData = null
    if (random && random !== '') {
      const wishlist = await getWishlistByName(random)
      if (!wishlist) {
        throw new Error(`Wishlist "${random}" not found`)
      }
      const availableTypes = await getWishlistAvailableTypes(wishlist.id)
      randomWishlistData = {
        wishlistId: wishlist.id,
        wishlistName: wishlist.name,
        availableTypes
      }
    }

    // Process images
    const processedImages = await processImages(images, projectDir, randomWishlistData)

    // Process transitions
    const processedTransitions = await processTransitions(
      transitions,
      processedImages,
      randomWishlistData
    )

    // Process audio
    const processedAudio = await processAudio(audio)

    // Build and save project JSON
    const defaultTemplateData = await getTemplateContentAsJSON()
    const capcutJsonString = await buildCapcutJson({
      mediaData: processedImages,
      transitions: processedTransitions,
      audioFiles: processedAudio,
      defaultTemplateData,
      platform: process.platform
    })
    saveJsonToProject(projectDir, 'draft_content.json', capcutJsonString)

    // Run automation
    if (caption && caption !== '') {
      const captionValidation = validateCaptionTemplate(caption)
      if (!captionValidation.valid) {
        throw new Error(`Caption template validation failed: ${captionValidation.error}`)
      }
      await runCaptionAutomationScript(projectInfo.name, captionValidation.templateFileName)
    } else {
      await runAutomationScript(projectInfo.name)
    }

    // Upload exported video
    const videoUrl = await uploadExportedVideo(projectInfo.name)
    return { success: true, videoUrl }
  } finally {
    // Cleanup
    if (projectDir) {
      try {
        await cleanupTemporaryFiles(projectDir, projectInfo.name)
      } catch (cleanupError) {
        // Silent cleanup error
      }
    }
  }
}

/**
 * @swagger
 * /api/custom-capcut/export-to-capcut:
 *   post:
 *     summary: FE gửi dữ liệu, BE tự động tạo project và xuất ra đường link chứa video
 *     description: FE gửi object gồm images, transitions, audio, projectInfo. Backend xử lý, tạo project mới và lưu draft_content.json vào project đó.
 *     tags: [CustomCapcut]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [images, transitions, audio, projectInfo]
 *             properties:
 *               images:
 *                 type: array
 *                 description: "Danh sách các ảnh/video"
 *                 items:
 *                   type: object
 *                   properties:
 *                     path:
 *                       type: string
 *                       description: "URL hoặc đường dẫn local tới file"
 *                       example: "C:\\anh\\1.png"
 *                     duration:
 *                       type: number
 *                       description: "Thời lượng (giây)"
 *                       example: 5
 *                     effectDuration:
 *                       type: number
 *                       description: "Thời lượng hiệu ứng (giây)"
 *                       example: 0
 *                     effect:
 *                       type: object
 *                       properties:
 *                         name:
 *                           type: string
 *                           description: "Tên của effect, ví dụ 'HDR 4K'. Backend sẽ tự tìm trong DB."
 *                           example: "None"
 *                     animation:
 *                       type: object
 *                       properties:
 *                         in:
 *                           type: object
 *                           properties:
 *                             name:
 *                               type: string
 *                               description: "Tên của animation 'in', ví dụ 'Fade in'. Backend sẽ tự tìm trong DB."
 *                               example: "None"
 *                         out:
 *                           type: object
 *                           properties:
 *                             name:
 *                               type: string
 *                               description: "Tên của animation 'out', ví dụ 'Fade out'. Backend sẽ tự tìm trong DB."
 *                               example: "None"
 *                         group:
 *                           type: object
 *                           properties:
 *                             name:
 *                               type: string
 *                               description: "Tên của animation 'group', ví dụ 'Zoom and pan'. Backend sẽ tự tìm trong DB."
 *                               example: "None"
 *               transitions:
 *                 type: array
 *                 description: "Danh sách các hiệu ứng chuyển cảnh"
 *                 items:
 *                   type: object
 *                   properties:
 *                     name:
 *                       type: string
 *                       description: "Tên của transition, ví dụ 'Blur'. Backend sẽ tự tìm trong DB."
 *                       example: "Cut"
 *               audio:
 *                 type: array
 *                 description: "Danh sách các file âm thanh (có thể rỗng)"
 *                 example: []
 *               caption:
 *                 type: string
 *                 description: "Caption của video"
 *                 example: ""
 *               random:
 *                 type: string
 *                 description: "Tên wishlist để random effects/transitions/animations. Nếu có, sẽ bỏ qua các effect/transition/animation được chỉ định và random từ wishlist."
 *                 example: ""
 *               projectInfo:
 *                 type: object
 *                 description: "Thông tin project"
 *                 properties:
 *                   name:
 *                     type: string
 *                     description: "Tên project"
 *                     example: "My Video Project"
 *     responses:
 *       200:
 *         description: Thành công, đã tạo project và lưu draft_content.json
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 videoUrl:
 *                   type: string
 */
router.post('/export-to-capcut', async (req, res) => {
  try {
    const { images, transitions = [], audio, caption, projectInfo, random } = req.body

    if (!images || !projectInfo) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu dữ liệu images hoặc projectInfo.'
      })
    }

    const result = await globalCapcutQueue.add(async () => {
      return await exportToCapcut(images, transitions, audio, caption, projectInfo, random)
    })

    res.json({
      success: result.success,
      message: 'Request processed successfully after waiting in queue.',
      videoUrl: result.videoUrl
    })
  } catch (err) {
    res.status(500).json({
      success: false,
      message: `Lỗi xử lý request: ${err.message}`
    })
  }
})

export default router
