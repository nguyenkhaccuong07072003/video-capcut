import generateUUID from '../capcut-export/generateUUID.js'

const changeTimeMarksMain = (data) => {
  const tm = data?.time_marks
  if (tm && Array.isArray(tm.mark_items)) {
    tm.id = generateUUID()
    tm.mark_items.forEach((item) => {
      item.id = generateUUID()
    })
  }
}

export default changeTimeMarksMain
