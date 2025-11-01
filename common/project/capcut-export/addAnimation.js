import generateUUID from './generateUUID.js'

const addAnimation = (mediaItems, capcutData, idMap) => {
  mediaItems.forEach((item, index) => {
    let animationItems = []
    let checkIn = false
    let checkOut = false

    if (item.animation && item.animation.in && item.animation.in.name !== 'None') {
      const animationIn = item.animation.in
      animationIn.start = 0
      animationItems.push(animationIn)
      checkIn = true
    }

    if (item.animation && item.animation.out && item.animation.out.name !== 'None') {
      const animationOut = item.animation.out
      animationOut.start = item.duration - animationOut.duration
      animationItems.push(animationOut)
      checkOut = true
    }

    if (item.animation && item.animation.group && item.animation.group.name !== 'None') {
      const animationGroup = item.animation.group

      if (checkIn && checkOut) {
        // Có cả in và out
        animationGroup.start = item.animation.in.duration
        animationGroup.duration =
          item.duration - item.animation.in.duration - item.animation.out.duration
      } else if (checkIn) {
        // Chỉ có in
        animationGroup.start = item.animation.in.duration
        animationGroup.duration = item.duration - item.animation.in.duration
      } else if (checkOut) {
        // Chỉ có out
        animationGroup.start = 0
        animationGroup.duration = item.duration - item.animation.out.duration
      } else {
        // Không có in/out
        animationGroup.start = 0
        animationGroup.duration = item.duration
      }

      animationItems.push(animationGroup)
    }

    if (animationItems.length > 0) {
      const animationId = generateUUID()
      const animation = {
        id: animationId,
        multi_language_current: 'none',
        type: 'sticker_animation',
        animations: animationItems
      }

      capcutData.materials.material_animations.push(animation)
      idMap.animations.push(animationId)
    } else {
      idMap.animations.push(null)
    }
  })

  capcutData.config.zoom_info_params = {
    offset_x: 0.0,
    offset_y: 0.0,
    zoom_ratio: 0.9999800000000001
  }
}
export default addAnimation
