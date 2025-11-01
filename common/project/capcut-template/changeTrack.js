import generateUUID from '../capcut-export/generateUUID.js'

const changeTrackId = (data) => {
  if (data.tracks.length > 0) {
    data.tracks.forEach((track) => {
      track.id = generateUUID()
      if (track.segments.length > 0) {
        track.segments.forEach((segment) => {
          segment.id = generateUUID()
        })
      }
    })
  }
}

export { changeTrackId }
