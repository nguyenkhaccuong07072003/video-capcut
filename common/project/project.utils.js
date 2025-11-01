import fs from 'fs'
import path from 'path'
import ffmpeg from 'fluent-ffmpeg'
import ffprobeStatic from 'ffprobe-static'

// Configure ffmpeg ffprobe path
ffmpeg.setFfprobePath(ffprobeStatic.path)

async function getMediaDuration(filePath) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err) {
        // Resolve with undefined instead of rejecting to not break Promise.all
        return resolve(undefined)
      }
      if (!metadata || !metadata.format) {
        return resolve(undefined)
      }
      resolve(metadata.format.duration)
    })
  })
}

function createProject(projectName, defaultPath, targetPath) {
  try {
    if (!fs.existsSync(defaultPath)) {
      throw new Error(`Template folder not found: ${defaultPath}`)
    }

    if (!fs.existsSync(targetPath)) {
      fs.mkdirSync(targetPath, { recursive: true })
    }

    const sanitizedProjectName = projectName.trim()
    const projectDir = path.join(targetPath, sanitizedProjectName)

    if (fs.existsSync(projectDir)) {
      throw new Error(`A project with the name "${sanitizedProjectName}" already exists`)
    }

    fs.mkdirSync(projectDir, { recursive: true })
    // Copy toàn bộ template sang projectDir (giữ nguyên cấu trúc)
    if (fs.cpSync) {
      fs.cpSync(defaultPath, projectDir, { recursive: true })
    } else {
      // fallback cho Node < 16.7.0
      copyFolderRecursiveSync(defaultPath, projectDir)
    }

    return {
      success: true,
      message: `Project "${sanitizedProjectName}" created successfully`,
      path: projectDir
    }
  } catch (err) {
    throw new Error(`Error creating project: ${err.message}`)
  }
}

function copyFolderRecursiveSync(source, target) {
  if (!fs.existsSync(source)) return
  if (!fs.existsSync(target)) fs.mkdirSync(target, { recursive: true })
  const files = fs.readdirSync(source)
  files.forEach((file) => {
    const sourcePath = path.join(source, file)
    const targetPath = path.join(target, file)
    if (fs.statSync(sourcePath).isDirectory()) {
      copyFolderRecursiveSync(sourcePath, targetPath)
    } else {
      fs.copyFileSync(sourcePath, targetPath)
    }
  })
}

function saveFileToProject(projectPath, fileName, content) {
  try {
    if (!projectPath || !fileName || content === undefined) {
      throw new Error('projectPath, fileName, and content are required.')
    }

    const normalizedPath = path.normalize(projectPath)
    if (!fs.existsSync(normalizedPath)) {
      fs.mkdirSync(normalizedPath, { recursive: true })
    }

    const filePath = path.join(normalizedPath, fileName)
    fs.writeFileSync(filePath, content, 'utf-8')

    return { success: true, path: filePath }
  } catch (err) {
    throw new Error(`Failed to save file "${fileName}" in project "${projectPath}": ${err.message}`)
  }
}

export { createProject, saveFileToProject, getMediaDuration }
