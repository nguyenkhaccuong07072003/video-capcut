import fs from 'fs'
import path from 'path'
import * as xlsx from 'xlsx'
import http from 'http'
import https from 'https'
import { buildCapcutJson } from '../capcut-export/index.js'
import { saveFileToProject } from '../project.utils.js'

/**
 * Read and parse Excel file
 * @param {string} filePath - Path to Excel file
 * @returns {Array} - Parsed Excel data as JSON array
 */
export function readAndParseExcelFile(filePath) {
  try {
    if (!filePath || !['.xlsx'].includes(path.extname(filePath).toLowerCase())) {
      throw new Error('Invalid file type. Only .xlsx are supported.')
    }

    const fileBuffer = fs.readFileSync(filePath)
    const workbook = xlsx.read(fileBuffer, { type: 'buffer' })
    const sheetName = workbook.SheetNames[0]
    const worksheet = workbook.Sheets[sheetName]
    const jsonData = xlsx.utils.sheet_to_json(worksheet)

    return jsonData
  } catch (error) {
    throw new Error(`Failed to read or parse the Excel file: ${error.message}`)
  }
}

/**
 * Check if a string is a valid URL
 */
function isUrl(str) {
  if (!str || typeof str !== 'string') return false

  // Check if it's a local file path (Windows or Unix)
  if (str.match(/^[A-Za-z]:\\/) || str.match(/^\/[^\/]/) || str.match(/^\.\//)) {
    return false
  }

  try {
    const url = new URL(str)
    // Only consider it a URL if it has http or https protocol
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

/**
 * Get file extension from URL
 */
function getExtensionFromUrl(url) {
  try {
    const urlObj = new URL(url)
    const pathname = urlObj.pathname
    const ext = path.extname(pathname)
    return ext || '.mp4' // Default to .mp4 if no extension
  } catch {
    return '.mp4'
  }
}

/**
 * Download file from URL to local path
 */
async function downloadFileFromUrl(url, localPath) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url)
    const protocol = urlObj.protocol === 'https:' ? https : http

    const request = protocol.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`HTTP ${response.statusCode}: ${response.statusMessage}`))
        return
      }

      const fileStream = fs.createWriteStream(localPath)

      response.pipe(fileStream)

      fileStream.on('finish', () => {
        fileStream.close()
        resolve(localPath)
      })

      fileStream.on('error', (err) => {
        fs.unlink(localPath, () => {}) // Delete file if write failed
        reject(err)
      })
    })

    request.on('error', (err) => {
      reject(err)
    })

    request.setTimeout(30000, () => {
      request.destroy()
      reject(new Error('Download timeout'))
    })
  })
}

/**
 * Group Excel data by audio - create new group each time audio is encountered
 */
function groupDataByAudio(excelData) {
  const audioGroups = []
  let currentGroup = []

  excelData.forEach((row, index) => {
    const audio = row['Âm thanh'] || ''

    // If there's audio, create new group (even if duplicate)
    if (audio && audio.trim()) {
      // Save old group if exists
      if (currentGroup.length > 0) {
        audioGroups.push({
          audio: currentGroup[0]['Âm thanh'] || '',
          rows: currentGroup
        })
      }
      // Create new group
      currentGroup = []
    }

    // Add row to current group
    currentGroup.push({ ...row, originalIndex: index })
  })

  // Save last group
  if (currentGroup.length > 0) {
    audioGroups.push({
      audio: currentGroup[0]['Âm thanh'] || '',
      rows: currentGroup
    })
  }

  return audioGroups
}

/**
 * Process media data from Excel rows with download support
 */
async function processMediaData(excelData, projectPath) {
  const mediaDataPromises = excelData.map(async (row, index) => {
    let mediaPath = row['Link ảnh/video']
    const startTime = parseFloat(row['Giây bắt đầu']) || 0
    const endTime = parseFloat(row['Giây kết thúc']) || 0
    const duration = endTime - startTime
    const dialogue = row['Lời thoại'] || ''
    const characterName = row['Tên nhân vật'] || ''

    // Check if mediaPath is URL and download if needed
    if (isUrl(mediaPath)) {
      try {
        // Create downloads directory in project folder
        const downloadsDir = path.join(projectPath, 'downloads')
        if (!fs.existsSync(downloadsDir)) {
          fs.mkdirSync(downloadsDir, { recursive: true })
        }

        // Generate unique filename
        const ext = getExtensionFromUrl(mediaPath)
        const fileName = `media_${index}_${Date.now()}${ext}`
        const localPath = path.join(downloadsDir, fileName)

        // Download file
        await downloadFileFromUrl(mediaPath, localPath)

        // Update mediaPath to local path
        mediaPath = localPath
      } catch (downloadError) {
        throw new Error(
          `Failed to download media from URL: ${mediaPath}. Error: ${downloadError.message}`
        )
      }
    }

    return {
      path: mediaPath,
      name: path.basename(mediaPath),
      type: path.extname(mediaPath),
      duration: duration,
      startTime: startTime,
      endTime: endTime,
      dialogue: dialogue,
      characterName: characterName,
      segmentIndex: index,
      animation: {
        in: {},
        out: {},
        combo: {}
      }
    }
  })

  return await Promise.all(mediaDataPromises)
}

/**
 * Process audio files by groups with download support
 */
// helpers to keep processAudioFiles simple
function ensureDownloadsDir(projectPath) {
  const downloadsDir = path.join(projectPath, 'downloads')
  if (!fs.existsSync(downloadsDir)) {
    fs.mkdirSync(downloadsDir, { recursive: true })
  }
  return downloadsDir
}

async function resolveAudioPath(audioPath, projectPath, groupIndex) {
  if (!isUrl(audioPath)) return audioPath
  const downloadsDir = ensureDownloadsDir(projectPath)
  const ext = getExtensionFromUrl(audioPath)
  const fileName = `audio_${groupIndex}_${Date.now()}${ext}`
  const localPath = path.join(downloadsDir, fileName)
  await downloadFileFromUrl(audioPath, localPath)
  return localPath
}

function computeGroupTiming(groupRows) {
  const toNum = (v) => {
    const n = typeof v === 'number' ? v : parseFloat(v)
    return Number.isFinite(n) ? n : null
  }
  const starts = groupRows.map((r) => toNum(r['Giây bắt đầu'])).filter((n) => n !== null)
  const ends = groupRows.map((r) => toNum(r['Giây kết thúc'])).filter((n) => n !== null)
  const start = starts.length ? Math.min(...starts) : 0
  const end = ends.length ? Math.max(...ends) : start
  const duration = Math.max(0, end - start)
  return { start, end, duration }
}

async function processAudioFiles(audioGroups, projectPath) {
  const audioFiles = []

  for (const [groupIndex, group] of audioGroups.entries()) {
    const { audio, rows: groupRows } = group

    const firstRow = groupRows[0]
    let audioPath = firstRow['Âm thanh']

    if (!audioPath || !audioPath.trim()) {
      console.warn(`No audio found for group ${groupIndex + 1}: "${audio}"`)
      continue
    }

    try {
      audioPath = await resolveAudioPath(audioPath, projectPath, groupIndex)
    } catch (downloadError) {
      throw new Error(
        `Failed to download audio from URL: ${audioPath}. Error: ${downloadError.message}`
      )
    }

    const { start, end, duration } = computeGroupTiming(groupRows)

    audioFiles.push({
      path: audioPath,
      name: path.basename(audioPath),
      duration,
      startTime: start,
      endTime: end,
      dialogue: audio,
      groupRows: groupRows.length,
      rowsWithAudio: groupRows.filter((row) => row['Âm thanh']).length,
      totalRowsInGroup: groupRows.length
    })
  }

  return audioFiles
}

/**
 * Main function to process YouTube Excel data
 * @param {Array} excelData - Array of Excel rows
 * @param {string} projectPath - Path to project directory
 * @param {Array} transitions - Transitions array (optional)
 * @param {Object} templateData - Template data
 * @returns {Object} - Processed data for CapCut
 */
export async function processYouTubeExcelData(
  excelData,
  projectPath,
  templateData,
  transitions = []
) {
  try {
    // 1. Group data by audio
    const audioGroups = groupDataByAudio(excelData)

    // 2. Process media data with download support
    const mediaData = await processMediaData(excelData, projectPath)

    // 3. Process audio files by groups
    const audioFiles = await processAudioFiles(audioGroups, projectPath)

    // 4. Build CapCut project JSON
    const capcutJsonString = await buildCapcutJson({
      mediaData,
      transitions,
      audioFiles,
      defaultTemplateData: templateData,
      platform: process.platform
    })

    // 5. Save project file
    saveFileToProject(projectPath, 'draft_content.json', capcutJsonString)

    return {
      success: true,
      message: 'YouTube Excel data processed successfully!',
      data: {
        mediaData,
        audioFiles,
        capcutJsonString,
        audioGroups: audioGroups.length
      }
    }
  } catch (error) {
    throw new Error(`Failed to process YouTube Excel data: ${error.message}`)
  }
}
