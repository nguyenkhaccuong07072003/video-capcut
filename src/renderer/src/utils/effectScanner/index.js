import moment from 'moment'

// Small helpers to keep control flow flat and readable
const readDirectory = (path) => window.electron.invoke('read-directory', path)
const isDirectory = (path) => window.electron.invoke('is-directory', path)
const getFolderStats = (path) => window.electron.invoke('get-folder-stats', path)

const buildResultIfRecent = async (folderPath, parentFolderName, thresholdMoment) => {
  const stats = await getFolderStats(folderPath)
  if (!moment(stats.birthtime).isAfter(thresholdMoment)) return null
  return {
    path: folderPath,
    name: 'No Name',
    parentFolder: parentFolderName,
    createdAt: stats.birthtime,
    modifiedAt: stats.mtime
  }
}

// Hàm lấy thư mục cấp 2
async function getSecondLevelFolders(dirPath) {
  try {
    const firstLevelFolders = await readDirectory(dirPath)

    const fiveMinutesAgo = moment().subtract(125, 'minutes')
    const results = []

    for (const folder of firstLevelFolders) {
      const firstLevelPath = `${dirPath}/${folder}`
      const isFirstDir = await isDirectory(firstLevelPath)
      if (!isFirstDir) continue

      const secondLevelFolders = await readDirectory(firstLevelPath)
      for (const subFolder of secondLevelFolders) {
        const secondLevelPath = `${firstLevelPath}/${subFolder}`
        const isSecondDir = await isDirectory(secondLevelPath)
        if (!isSecondDir) continue

        const maybeResult = await buildResultIfRecent(secondLevelPath, folder, fiveMinutesAgo)
        if (maybeResult) results.push(maybeResult)
      }
    }

    // Sắp xếp theo thời gian tạo mới nhất
    results.sort((a, b) => moment(b.createdAt).valueOf() - moment(a.createdAt).valueOf())

    return results
  } catch (error) {
    console.error('Lỗi khi lấy thư mục cấp 2:', error)
    return []
  }
}

export async function scanEffects(effectPathInput) {
  try {
    // Lấy đường dẫn thư mục cache của CapCut
    const effectPath = await window.electron.invoke('get-capcut-cache-path', effectPathInput)
    if (!effectPath) {
      return []
    }

    // Lấy các thư mục cấp 2
    const results = await getSecondLevelFolders(effectPath)
    if (!Array.isArray(results)) {
      return []
    }

    return results
  } catch (error) {
    console.error('Lỗi khi lấy hiệu ứng:', error)
    return []
  }
}
