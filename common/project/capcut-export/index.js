import addAnimation from './addAnimation.js'
import { addAudios, addAudioSegment, addBeats } from './addAudios.js'
import addCanvasesInMaterial from './addCanvasesInMaterial.js'
import addEffect from './addEffect.js'
import addImagesInMaterialVideo from './addImagesInMaterialVideo.js'
import addTransition from './addTransition.js'
import createSpeedAndSPMaterials from './createSpeedAndSPMaterials.js'
import generateUUID from './generateUUID.js'

const formatFilePath = (filePath, platform = 'win32') => {
  if (!filePath) return ''
  if (platform === 'win32') {
    return filePath.replace(/\//g, '\\').replace(/\\/g, '\\\\')
  }
  // For other platforms like darwin (macOS)
  return filePath.replace(/\\/g, '//')
}

const processEffectData = (effectElement) => {
  if (!effectElement) {
    return { effectName: 'None', effectId: null, effectPath: null }
  }
  return {
    effectName: effectElement.name,
    effectId: effectElement.effectId || null,
    effectPath: effectElement.path || null
  }
}

const processTransitionData = (transitionCurrent) => {
  if (!transitionCurrent) return null
  return {
    name: transitionCurrent.name.replace(/^\S+\s+/, ''),
    effect_id: transitionCurrent.effect_id || null,
    is_overlap: transitionCurrent.is_overlap || false,
    duration: parseInt(transitionCurrent.duration) || 500000,
    category_id: transitionCurrent.category_id || '',
    category_name: transitionCurrent.category_name || '',
    path: transitionCurrent.path || '',
    platform: transitionCurrent.platform || 'all',
    resource_id: transitionCurrent.effect_id || transitionCurrent.resource_id,
    request_id: transitionCurrent.request_id || '',
    source_platform: parseInt(transitionCurrent.source_platform) || 1
  }
}

const transformToMediaItems = (data, transitions, platform) => {
  return data.map((item, index) => {
    const fileName = item.name || `media_${index}`
    const duration = parseInt(item.duration) * 1000000
    const effectDuration = parseFloat(item.effectDuration) * 1000000
    const { effectName, effectId, effectPath } = processEffectData(item.effect)
    const filePath = formatFilePath(item.path, platform)
    const transition = processTransitionData(transitions[index])
    const animation = {
      in: item.animation.in,
      out: item.animation.out,
      group: item.animation.group || item.animation.combo
    }
    return {
      fileName,
      filePath,
      duration,
      effect_name: effectName,
      effect_id: effectId,
      effect_duration: effectDuration,
      effect_path: effectPath,
      transition,
      animation
    }
  })
}

const initializeCapcutData = (mediaItems, defaultTemplateData) => {
  const capcutData = JSON.parse(JSON.stringify(defaultTemplateData))
  capcutData.media_items = mediaItems
  capcutData.uuid = generateUUID()
  capcutData.materials = {
    canvases: [],
    videos: [],
    transitions: [],
    video_effects: [],
    speeds: [],
    placeholder_infos: [],
    vocal_separations: [],
    sound_channel_mappings: [],
    material_animations: [],
    loudnesses: [],
    audios: [],
    beats: []
  }
  capcutData.tracks = [
    {
      attribute: 0,
      flag: 0,
      id: generateUUID(),
      is_default_name: true,
      name: '',
      segments: [],
      type: 'video'
    }
  ]
  capcutData.duration = mediaItems.reduce((total, item) => total + item.duration, 0)
  return capcutData
}

const initializeIdMap = () => ({
  speeds: [],
  placeholders: [],
  canvases: [],
  soundMappings: [],
  vocalSeparations: [],
  transitions: [],
  videoEffects: [],
  animations: [],
  loudnesses: [],
  audios: [],
  beats: []
})

const processMaterialsAndEffects = async (mediaItems, capcutData, idMap, audioFiles) => {
  addCanvasesInMaterial(mediaItems, capcutData, idMap)
  createSpeedAndSPMaterials(mediaItems, capcutData, idMap)
  addAnimation(mediaItems, capcutData, idMap)
  addTransition(mediaItems, capcutData, idMap)
  addAudios(audioFiles, capcutData, idMap)
  addBeats(audioFiles, capcutData, idMap)
  addImagesInMaterialVideo(mediaItems, capcutData, idMap)
  await addEffect(mediaItems, capcutData, idMap)
  addAudioSegment(audioFiles, capcutData, idMap)
}

/**
 * Builds a CapCut project JSON string from media data.
 * This function is universal and does not perform any file I/O.
 *
 * @param {object} options - The options for building the JSON.
 * @param {Array} options.mediaData - Array of image/video objects from the client.
 * @param {Array} options.transitions - Array of transition objects.
 * @param {Array} options.audioFiles - Array of audio file objects.
 * @param {object} options.defaultTemplateData - The parsed JSON object from draft_content_default.json.
 * @param {string} [options.platform='win32'] - The target platform ('win32', 'darwin', etc.) for path formatting.
 * @returns {Promise<string>} A promise that resolves with the JSON string of the CapCut project.
 */
export const buildCapcutJson = async ({
  mediaData,
  transitions,
  audioFiles,
  defaultTemplateData,
  platform = 'win32'
}) => {
  try {
    const mediaItems = transformToMediaItems(mediaData, transitions, platform)
    const capcutData = initializeCapcutData(mediaItems, defaultTemplateData)
    const idMap = initializeIdMap()

    await processMaterialsAndEffects(mediaItems, capcutData, idMap, audioFiles)

    delete capcutData.media_items
    return JSON.stringify(capcutData, null, 2)
  } catch (error) {
    console.error('Error building CapCut JSON:', error)
    throw error
  }
}
