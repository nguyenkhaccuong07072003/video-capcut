import generateUUID from './generateUUID.js'

const addCanvasesInMaterial = (mediaItems, capcutData, idMap) => {
  for (const _ of mediaItems) {
    const canvasId = generateUUID()
    capcutData.materials.canvases.push({
      album_image: '',
      blur: 0.0,
      color: '',
      id: canvasId,
      image: '',
      image_id: '',
      image_name: '',
      source_platform: 0,
      team_id: '',
      type: 'canvas_color'
    })
    idMap.canvases.push(canvasId)
  }
}

export default addCanvasesInMaterial
