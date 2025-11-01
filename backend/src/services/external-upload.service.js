import fs from 'fs'
import path from 'path'
import axios from 'axios'
import FormData from 'form-data'
import { config } from '../../config/app.config.js'

/**
 * Upload a local file path to external upload service as multipart/form-data
 * Returns public url and object path if provided by service.
 * API: PUT {config.uploadService.url}
 *   form-data fields:
 *     - file: binary
 *     - file_name: optional custom filename
 */
export async function uploadFileExternally(localFilePath, customFileName = null) {
  if (!localFilePath || !fs.existsSync(localFilePath)) {
    throw new Error(`Local file does not exist: ${localFilePath}`)
  }

  const serviceUrl = config.uploadService.url
  const fileName = customFileName || path.basename(localFilePath)
  const parsed = path.parse(fileName)
  const baseNameWithoutExt = parsed.name

  const sanitizeFileName = (name) => {
    return name
      .replace(/\s+/g, '-') // spaces -> dash
      .replace(/[^a-zA-Z0-9._-]/g, '') // remove unsafe chars
      .replace(/-+/g, '-')
      .replace(/^[-.]+|[-.]+$/g, '') // trim
  }
  const safeBaseName = sanitizeFileName(baseNameWithoutExt) || 'video'

  const form = new FormData()
  form.append('file', fs.createReadStream(localFilePath), fileName)
  // Always provide file_name WITHOUT extension to avoid .ext.ext duplication on server
  form.append('file_name', safeBaseName)

  const headers = form.getHeaders()

  const response = await axios.put(serviceUrl, form, { headers })

  // Expected response shape (from screenshot):
  // { success: true, message: '...', data: { public_url, object_full_path } }
  if (!response?.data?.success) {
    const msg = response?.data?.message || 'Upload service returned failure'
    throw new Error(msg)
  }

  return response.data.data || { public_url: null, object_full_path: null }
}
