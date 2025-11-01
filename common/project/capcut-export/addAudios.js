import generateUUID from './generateUUID.js'

const addAudios = (audioFiles, capcutData, idMap) => {
  if (audioFiles.length > 0) {
    audioFiles.forEach((audioFile) => {
      const audioId = generateUUID()
      capcutData.materials.audios.push({
        id: audioId,
        duration: audioFile.duration * 1000000, // Sửa từ fileDuration thành duration
        name: audioFile.name,
        path: audioFile.path,
        local_material_id: generateUUID(),
        // normal
        ai_music_generate_scene: 0,
        ai_music_type: 0,
        aigc_history_id: '',
        aigc_item_id: '',
        app_id: 0,
        category_id: '',
        category_name: '',
        check_flag: 1,
        cloned_model_type: '',
        copyright_limit_type: 'none',
        effect_id: '',
        formula_id: '',
        intensifies_path: '',
        is_ai_clone_tone: false,
        is_ai_clone_tone_post: false,
        is_text_edit_overdub: false,
        is_ugc: false,
        lyric_type: 0,
        moyin_emotion: '',
        music_id: '',
        music_source: '',
        pgc_id: '',
        pgc_name: '',
        query: '',
        request_id: '',
        resource_id: '',
        search_id: '',
        similiar_music_info: {
          original_song_id: '',
          original_song_name: ''
        },
        sound_separate_type: '',
        source_from: '',
        source_platform: 0,
        team_id: '',
        text_id: '',
        third_resource_id: '',
        tone_category_id: '',
        tone_category_name: '',
        tone_effect_id: '',
        tone_effect_name: '',
        tone_emotion_name_key: '',
        tone_emotion_role: '',
        tone_emotion_scale: 0.0,
        tone_emotion_selection: '',
        tone_emotion_style: '',
        tone_platform: '',
        tone_second_category_id: '',
        tone_second_category_name: '',
        tone_speaker: '',
        tone_type: '',
        tts_generate_scene: '',
        tts_task_id: '',
        type: 'video_original_sound',
        video_id: '',
        wave_points: []
      })

      idMap.audios.push(audioId)

      const speedId = generateUUID()
      idMap.speeds.push(speedId)
      capcutData.materials.speeds.push({
        curve_speed: null,
        id: speedId,
        mode: 0,
        speed: 1.0,
        type: 'speed'
      })

      const placeholderId = generateUUID()
      idMap.placeholders.push(placeholderId)
      capcutData.materials.placeholder_infos.push({
        error_path: '',
        error_text: '',
        id: placeholderId,
        meta_type: 'none',
        res_path: '',
        res_text: '',
        type: 'placeholder_info'
      })

      const soundMappingId = generateUUID()
      idMap.soundMappings.push(soundMappingId)
      capcutData.materials.sound_channel_mappings.push({
        audio_channel_mapping: 0,
        id: soundMappingId,
        is_config_open: false,
        type: ''
      })

      const vocalSeparationId = generateUUID()
      idMap.vocalSeparations.push(vocalSeparationId)
      capcutData.materials.vocal_separations.push({
        choice: 0,
        id: vocalSeparationId,
        production_path: '',
        removed_sounds: [],
        time_range: null,
        type: 'vocal_separation'
      })

      const loudnessId = generateUUID()
      idMap.loudnesses.push(loudnessId)
      capcutData.materials.loudnesses.push({
        enable: false,
        file_id: '',
        id: loudnessId,
        loudness_param: null,
        target_loudness: 0.0,
        time_range: null
      })
    })
  }
}

const addBeats = (audioFiles, capcutData, idMap) => {
  if (audioFiles.length > 0) {
    audioFiles.forEach((audioFile) => {
      const beatId = generateUUID()
      idMap.beats.push(beatId)
      capcutData.materials.beats.push({
        ai_beats: {
          beat_speed_infos: [],
          beats_path: '',
          beats_url: '',
          melody_path: '',
          melody_percents: [0.6],
          melody_url: ''
        },
        enable_ai_beats: false,
        gear: 404,
        gear_count: 0,
        id: beatId,
        mode: 404,
        type: 'beats',
        user_beats: [],
        user_delete_ai_beats: null
      })
    })
  }
}

const addAudioSegment = (audioFiles, capcutData, idMap) => {
  if (audioFiles.length > 0) {
    const effectTrack = {
      id: generateUUID(),
      type: 'audio',
      attribute: 0,
      flag: 0,
      is_default_name: true,
      name: '',
      segments: []
    }

    audioFiles.forEach((audioFile, index) => {
      effectTrack.segments.push({
        id: generateUUID(),
        material_id: idMap.audios[index],
        source_timerange: {
          start: 0,
          duration: audioFile.duration * 1000000
        },
        target_timerange: {
          start: audioFile.startTime * 1000000,
          duration: audioFile.duration * 1000000
        },
        extra_material_refs: [
          idMap.speeds[idMap.speeds.length - audioFiles.length + index],
          idMap.placeholders[idMap.placeholders.length - audioFiles.length + index],
          idMap.soundMappings[idMap.soundMappings.length - audioFiles.length + index],
          idMap.vocalSeparations[idMap.vocalSeparations.length - audioFiles.length + index],
          idMap.loudnesses[idMap.loudnesses.length - audioFiles.length + index],
          idMap.beats?.[index] ?? null
        ],
        caption_info: null,
        cartoon: false,
        clip: null,
        color_correct_alg_result: '',
        common_keyframes: [],
        desc: '',
        digital_human_template_group_id: '',
        enable_adjust: false,
        enable_adjust_mask: false,
        enable_color_correct_adjust: false,
        enable_color_curves: true,
        enable_color_match_adjust: false,
        enable_color_wheels: true,
        enable_hsl: false,
        enable_lut: false,
        enable_smart_color_adjust: false,
        enable_video_mask: true,
        group_id: '',
        hdr_settings: null,
        intensifies_audio: false,
        is_loop: false,
        is_placeholder: false,
        is_tone_modify: false,
        keyframe_refs: [],
        last_nonzero_volume: 1.0,
        lyric_keyframes: null,
        raw_segment_id: '',
        render_index: 0,
        responsive_layout: {
          enable: false,
          horizontal_pos_layout: 0,
          size_layout: 0,
          target_follow: '',
          vertical_pos_layout: 0
        },
        reverse: false,
        source: 'segmentsourcenormal',
        speed: 1.0,
        state: 0,
        template_id: '',
        template_scene: 'default',
        track_attribute: 0,
        uniform_scale: null,
        visible: true,
        volume: 1.0
      })
    })

    capcutData.tracks.push(effectTrack)
  }
}
export { addAudios, addBeats, addAudioSegment }
