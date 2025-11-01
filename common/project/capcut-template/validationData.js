export default function validationData(data, absolutePaths, nameImages) {
    if (!data || !data.materials || !data.tracks) {
        throw new Error('Invalid data structure')
      }
    
      // Kiểm tra các mảng cần thiết
      const requiredArrays = [
        'videos',
        'canvases',
        'loudnesses',
        'placeholder_infos',
        'sound_channel_mappings',
        'speeds',
        'vocal_separations'
      ]
    
      for (const arrayName of requiredArrays) {
        if (!data.materials[arrayName] || !Array.isArray(data.materials[arrayName])) {
          throw new Error(`Missing or invalid array: materials.${arrayName}`)
        }
      }
    
      if (
        !data.tracks ||
        !Array.isArray(data.tracks) ||
        !data.tracks[0] ||
        !data.tracks[0].segments ||
        !Array.isArray(data.tracks[0].segments)
      ) {
        throw new Error('Missing or invalid array: tracks[0].segments')
      }
    
      // Kiểm tra độ dài mảng
      if (
        data.materials.videos.length !== absolutePaths.length ||
        data.materials.videos.length !== nameImages.length
      ) {
        throw new Error('Array lengths do not match')
      }    

}
    