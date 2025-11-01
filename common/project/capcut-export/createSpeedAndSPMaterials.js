import generateUUID from './generateUUID.js'

const createSpeedAndSPMaterials = (mediaItems, capcutData, idMap) => {
  mediaItems.forEach((item, index) => {
    const speedId = generateUUID()
    capcutData.materials.speeds.push({
      curve_speed: null,
      id: speedId,
      mode: 0,
      speed: 1.0,
      type: 'speed'
    })
    idMap.speeds.push(speedId)

    const loudnessId = generateUUID()
    capcutData.materials.loudnesses.push({
      enable: false,
      file_id: '',
      id: loudnessId,
      loudness_param: null,
      target_loudness: 0.0,
      time_range: null
    })
    idMap.loudnesses.push(loudnessId)

    // Create placeholder
    const placeholderId = generateUUID()
    capcutData.materials.placeholder_infos.push({
      error_path: '',
      error_text: '',
      id: placeholderId,
      meta_type: 'none',
      res_path: '',
      res_text: '',
      type: 'placeholder_info'
    })
    idMap.placeholders.push(placeholderId)

    // Create sound channel mapping
    const soundMappingId = generateUUID()
    capcutData.materials.sound_channel_mappings.push({
      audio_channel_mapping: 0,
      id: soundMappingId,
      is_config_open: false,
      type: ''
    })
    idMap.soundMappings.push(soundMappingId)

    // Create vocal separation
    const vocalSeparationId = generateUUID()
    capcutData.materials.vocal_separations.push({
      choice: 0,
      id: vocalSeparationId,
      production_path: '',
      removed_sounds: [],
      time_range: null,
      type: 'vocal_separation'
    })
    idMap.vocalSeparations.push(vocalSeparationId)
  })
}

export default createSpeedAndSPMaterials
