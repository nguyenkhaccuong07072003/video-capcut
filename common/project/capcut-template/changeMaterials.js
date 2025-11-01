import generateUUID from '../capcut-export/generateUUID.js'
import normalizePlaceholderPath from './convertPath.js'

// Set để theo dõi các ID đã được sử dụng
const usedIds = new Set()

// Hàm tạo UUID duy nhất, tránh trùng lặp
const generateUniqueUUID = () => {
  let newId
  let attempts = 0
  const maxAttempts = 50 // Giới hạn số lần thử để tránh vòng lặp vô hạn

  do {
    newId = generateUUID()
    attempts++

    if (attempts > maxAttempts) {
      // Thêm timestamp để tăng tính duy nhất
      newId = generateUUID() + '-' + Date.now().toString(36)
      break
    }
  } while (usedIds.has(newId))

  usedIds.add(newId)
  return newId
}

// Hàm thay thế một ID cũ bằng ID mới trong toàn bộ data
const replaceIdInData = (data, oldId, newId) => {
  const replaceIdInObject = (obj) => {
    if (!obj || typeof obj !== 'object') return

    if (Array.isArray(obj)) {
      for (let i = 0; i < obj.length; i++) {
        const v = obj[i]
        if (typeof v === 'string') {
          obj[i] = v === oldId ? newId : v
        } else if (v && typeof v === 'object') {
          replaceIdInObject(v)
        }
      }
      return
    }

    for (const [key, value] of Object.entries(obj)) {
      // 1) Giá trị chuỗi: thay trực tiếp nếu trùng
      if (typeof value === 'string') {
        if (value === oldId) obj[key] = newId
        continue
      }

      // 2) Mảng ID cho extra_material_refs
      if (key === 'extra_material_refs' && Array.isArray(value)) {
        obj[key] = value.map((v) => (v === oldId ? newId : v))
        continue
      }

      // 3) Đối tượng lồng nhau: đệ quy
      if (value && typeof value === 'object') {
        replaceIdInObject(value)
      }
    }
  }

  replaceIdInObject(data)
}

// Hàm thu thập tất cả ID hiện có trong data để tránh trùng lặp
const collectExistingIds = (data) => {
  const existingIds = new Set()

  const collectIds = (obj) => {
    if (!obj || typeof obj !== 'object') return

    if (Array.isArray(obj)) {
      obj.forEach((item) => collectIds(item))
      return
    }

    for (const [key, value] of Object.entries(obj)) {
      if ((key === 'id' || key === 'materials_id') && typeof value === 'string') {
        existingIds.add(value)
      } else if (typeof value === 'object' && value !== null) {
        collectIds(value)
      }
    }
  }

  collectIds(data)
  return existingIds
}

// Hàm khởi tạo usedIds với các ID hiện có
const initializeUsedIds = (data) => {
  const existingIds = collectExistingIds(data)
  usedIds.clear()
  existingIds.forEach((id) => usedIds.add(id))
}

const changeAudios = (data, folderName, templatePathDefault) => {
  // Khởi tạo usedIds với data hiện tại
  initializeUsedIds(data)

  if (data.materials.audios.length > 0) {
    data.materials.audios.forEach((audio) => {
      const oldId = audio.id
      const audioId = generateUniqueUUID()
      audio.id = audioId
      audio.path = normalizePlaceholderPath(audio.path, folderName, templatePathDefault)

      // Thay thế tất cả ID cũ bằng ID mới trong toàn bộ data
      replaceIdInData(data, oldId, audioId)
    })
  }
}

const changeBeats = (data) => {
  // Khởi tạo usedIds với data hiện tại
  initializeUsedIds(data)

  if (data.materials.beats.length > 0) {
    data.materials.beats.forEach((beat, index) => {
      const oldId = beat.id
      const beatId = generateUniqueUUID()

      // Thay thế tất cả ID cũ bằng ID mới trong toàn bộ data
      replaceIdInData(data, oldId, beatId)
    })
  }
}

const changeCanvases = (data) => {
  // Khởi tạo usedIds với data hiện tại
  initializeUsedIds(data)

  if (data.materials.canvases.length > 0) {
    data.materials.canvases.forEach((canvas, index) => {
      const oldId = canvas.id
      const canvasId = generateUniqueUUID()

      // Thay thế tất cả ID cũ bằng ID mới trong toàn bộ data
      replaceIdInData(data, oldId, canvasId)
    })
  }
}

const changeCommonMask = (data) => {
  // Khởi tạo usedIds với data hiện tại
  initializeUsedIds(data)

  if (data.materials.common_mask.length > 0) {
    data.materials.common_mask.forEach((commonMask, index) => {
      const oldId = commonMask.id
      const commonMaskId = generateUniqueUUID()

      // Thay thế tất cả ID cũ bằng ID mới trong toàn bộ data
      replaceIdInData(data, oldId, commonMaskId)
    })
  }
}

const changeEffects = (data) => {
  initializeUsedIds(data)

  if (data.materials.effects.length > 0) {
    data.materials.effects.forEach((effect, index) => {
      const oldId = effect.id
      const effectId = generateUniqueUUID()

      replaceIdInData(data, oldId, effectId)
    })
  }
}

const changeHsl = (data) => {
  initializeUsedIds(data)

  if (data.materials.hsl.length > 0) {
    data.materials.hsl.forEach((hsl, index) => {
      const oldId = hsl.id
      const hslId = generateUniqueUUID()

      replaceIdInData(data, oldId, hslId)
    })
  }
}
const changeLoudnesses = (data) => {
  // Khởi tạo usedIds với data hiện tại
  initializeUsedIds(data)

  if (data.materials.loudnesses.length > 0) {
    data.materials.loudnesses.forEach((loudness, index) => {
      const oldId = loudness.id
      const loudnessId = generateUniqueUUID()

      // Thay thế tất cả ID cũ bằng ID mới trong toàn bộ data
      replaceIdInData(data, oldId, loudnessId)
    })
  }
}

const changeMaterialsAnimations = (data) => {
  // Khởi tạo usedIds với data hiện tại
  initializeUsedIds(data)

  if (data.materials.material_animations.length > 0) {
    data.materials.material_animations.forEach((materialAnimation, index) => {
      const oldId = materialAnimation.id
      const materialAnimationId = generateUniqueUUID()

      // Thay thế tất cả ID cũ bằng ID mới trong toàn bộ data
      replaceIdInData(data, oldId, materialAnimationId)
    })
  }
}

const changePlaceholdersInfo = (data) => {
  // Khởi tạo usedIds với data hiện tại
  initializeUsedIds(data)

  if (data.materials.placeholder_infos.length > 0) {
    data.materials.placeholder_infos.forEach((placeholderInfo, index) => {
      const oldId = placeholderInfo.id
      const placeholderInfoId = generateUniqueUUID()

      // Thay thế tất cả ID cũ bằng ID mới trong toàn bộ data
      replaceIdInData(data, oldId, placeholderInfoId)
    })
  }
}

const changeSoundChannelMappings = (data) => {
  // Khởi tạo usedIds với data hiện tại
  initializeUsedIds(data)

  if (data.materials.sound_channel_mappings.length > 0) {
    data.materials.sound_channel_mappings.forEach((soundChannelMapping, index) => {
      const oldId = soundChannelMapping.id
      const soundChannelMappingId = generateUniqueUUID()

      // Thay thế tất cả ID cũ bằng ID mới trong toàn bộ data
      replaceIdInData(data, oldId, soundChannelMappingId)
    })
  }
}

const changeSpeeds = (data) => {
  // Khởi tạo usedIds với data hiện tại
  initializeUsedIds(data)

  if (data.materials.speeds.length > 0) {
    data.materials.speeds.forEach((speed, index) => {
      const oldId = speed.id
      const speedId = generateUniqueUUID()

      // Thay thế tất cả ID cũ bằng ID mới trong toàn bộ data
      replaceIdInData(data, oldId, speedId)
    })
  }
}

const changeTexts = (data) => {
  initializeUsedIds(data)
  if (data.materials.texts.length > 0) {
    data.materials.texts.forEach((text, index) => {
      const oldId = text.id
      const textId = generateUniqueUUID()

      replaceIdInData(data, oldId, textId)
    })
  }
}

const changeTimeMarks = (data) => {
  initializeUsedIds(data)

  if (data.materials.time_marks.length > 0) {
    data.materials.time_marks.forEach((timeMark, index) => {
      const oldId = timeMark.id
      const timeMarkId = generateUniqueUUID()

      replaceIdInData(data, oldId, timeMarkId)
    })
  }
}

const changeTransitions = (data) => {
  // Khởi tạo usedIds với data hiện tại
  initializeUsedIds(data)

  if (data.materials.transitions.length > 0) {
    data.materials.transitions.forEach((transition, index) => {
      const oldId = transition.id
      const transitionId = generateUniqueUUID()

      // Thay thế tất cả ID cũ bằng ID mới trong toàn bộ data
      replaceIdInData(data, oldId, transitionId)
    })
  }
}

const changeVideoEffects = (data) => {
  initializeUsedIds(data)

  if (data.materials.video_effects.length > 0) {
    data.materials.video_effects.forEach((videoEffect, index) => {
      const oldId = videoEffect.id
      const videoEffectId = generateUniqueUUID()

      replaceIdInData(data, oldId, videoEffectId)
    })
  }
}
const changeVideos = (data, nameImages, absolutePaths) => {
  // Khởi tạo usedIds với data hiện tại
  initializeUsedIds(data)

  if (data.materials.videos.length > 0) {
    data.materials.videos.forEach((video, index) => {
      const oldId = video.id
      const videoId = generateUniqueUUID()

      if (data.materials.videos[index]) {
        video.id = videoId
        video.material_name = nameImages[index]
        video.path = absolutePaths[index]

        // Thêm type: 'photo' cho ảnh, 'video' cho video
        const ext = nameImages[index]?.toLowerCase().split('.').pop()
        if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'].includes(ext)) {
          video.type = 'photo'
        } else if (['mp4', 'mov', 'avi', 'mkv', 'wmv', 'flv', 'webm'].includes(ext)) {
          video.type = 'video'
        } else {
          video.type = 'photo'
        }

        // Thay thế tất cả ID cũ bằng ID mới trong toàn bộ data
        replaceIdInData(data, oldId, videoId)
      }
    })
  }
}

const changeVocalSeparation = (data) => {
  // Khởi tạo usedIds với data hiện tại
  initializeUsedIds(data)

  if (data.materials.vocal_separations.length > 0) {
    data.materials.vocal_separations.forEach((vocalSeparation, index) => {
      const oldId = vocalSeparation.id
      const vocalSeparationId = generateUniqueUUID()

      // Thay thế tất cả ID cũ bằng ID mới trong toàn bộ data
      replaceIdInData(data, oldId, vocalSeparationId)
    })
  }
}

export {
  changeAudios,
  changeBeats,
  changeCanvases,
  changeCommonMask,
  changeEffects,
  changeHsl,
  changeLoudnesses,
  changeMaterialsAnimations,
  changePlaceholdersInfo,
  changeSoundChannelMappings,
  changeSpeeds,
  changeTexts,
  changeTimeMarks,
  changeTransitions,
  changeVideoEffects,
  changeVideos,
  changeVocalSeparation
}
