// Hàm chuẩn hóa đường dẫn placeholder
const normalizePlaceholderPath = (path, folderName, templatePathDefault) => {
  // Kiểm tra nếu đường dẫn chứa placeholder
  const placeholderRegex = /##_draftpath_placeholder_[^_]+_##/
  if (placeholderRegex.test(path)) {
    // Lấy templatePath từ localStorage và kết hợp với folderName
    const templatePath = localStorage.getItem('templatePath') || templatePathDefault

    if (templatePath && folderName) {
      const fullTemplatePath = templatePath + '/' + folderName
      const normalizedPath = path.replace(placeholderRegex, fullTemplatePath)
      return normalizedPath
    } else {
      console.warn('Missing templatePath or folderName, cannot normalize placeholder')
      return path
    }
  }

  // Kiểm tra các pattern placeholder khác có thể có
  if (path.includes('##_draftpath_placeholder_')) {
    console.warn('Found placeholder pattern but regex did not match:', path)
    const templatePath = localStorage.getItem('templatePath')
    if (templatePath && folderName) {
      const fullTemplatePath = templatePath + '/' + folderName
      const normalizedPath = path.replace(/##_draftpath_placeholder_[^#]+_##/, fullTemplatePath)
      return normalizedPath
    }
  }

  return path
}

export default normalizePlaceholderPath
