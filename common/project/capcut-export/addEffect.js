import generateUUID from './generateUUID.js'
import fs from 'fs'
import path from 'path'

const findKeyInObject = (obj, targetKey) => {
  if (obj && typeof obj === 'object') {
    if (obj[targetKey]) {
      return obj[targetKey]
    }
    for (const key in obj) {
      const result = findKeyInObject(obj[key], targetKey)
      if (result) {
        return result
      }
    }
  }
  return null
}

const shouldApplyEffect = (item) =>
  Boolean(item?.effect_name && item.effect_name !== 'None' && item.effect_id && item.effect_path)

function readAdjustParams(effectPath) {
  const extraPath = path.join(effectPath, 'extra.json')
  if (!fs.existsSync(extraPath)) return []
  try {
    const extraContent = fs.readFileSync(extraPath, 'utf-8')
    const data = JSON.parse(extraContent)
    const adjustParamsData = findKeyInObject(data, 'effect_adjust_params')
    if (!Array.isArray(adjustParamsData)) return []
    return adjustParamsData.map((param) => ({
      default_value: param.default,
      name: param.effect_key,
      value: param.default
    }))
  } catch (error) {
    console.error('Lỗi khi đọc file extra.json:', error)
    return []
  }
}

const addEffect = async (mediaItems, capcutData, idMap) => {
  const effectTrack = {
    id: generateUUID(),
    type: 'effect',
    attribute: 0,
    flag: 0,
    is_default_name: true,
    name: '',
    segments: []
  }

  let elapsed = 0
  mediaItems.forEach((item, index) => {
    if (shouldApplyEffect(item)) {
      const effectId = generateUUID()
      const adjustParams = readAdjustParams(item.effect_path)

      const effect = {
        id: effectId,
        effect_id: item.effect_id,
        name: item.effect_name,
        path: item.effect_path,
        type: 'video_effect',
        category_id: '27296',
        category_name: 'Đang thịnh hành',
        adjust_params: adjustParams,
        apply_target_type: 2,
        algorithm_artifact_path: '',
        enable_mask: true,
        covering_relation_change: 0,
        platform: 'all',
        render_index: 0,
        request_id: '20250326081840BAF4C832F66D08BA0105',
        resource_id: item.effect_id,
        source_platform: 1,
        value: 1.0,
        version: '',
        apply_time_range: null,
        bind_segment_id: '',
        common_keyframes: [],
        disable_effect_faces: [],
        effect_mask: [],
        formula_id: '',
        item_effect_type: 0,
        sub_type: 0,
        time_range: null,
        track_render_index: 0,
        transparent_params: ''
      }
      capcutData.materials.video_effects.push(effect)
      idMap.videoEffects.push(effectId)

      effectTrack.segments.push({
        id: generateUUID(),
        material_id: effectId,
        target_timerange: {
          start: elapsed,
          duration: item.effect_duration
        },
        render_index: 11000 + index,
        track_render_index: 1,
        visible: true,
        volume: 1.0
      })
    } else {
      idMap.videoEffects.push(null)
    }
    elapsed += item.duration
  })

  if (effectTrack.segments.length > 0) {
    capcutData.tracks.push(effectTrack)
  }
}

export default addEffect
