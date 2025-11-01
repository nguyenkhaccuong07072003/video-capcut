import { ipcMain } from 'electron'
import fs from 'fs'
import { getWishlistDbPath } from '../shared/path-utils.js'

export function registerWishlistHandlers() {
  ipcMain.handle('save-wishlist', async (event, wishlistData) => {
    const wishlistPath = getWishlistDbPath()
    try {
      if (!wishlistData || typeof wishlistData.name !== 'string' || !wishlistData.name.trim()) {
        return { success: false, error: 'Tên hiệu ứng không hợp lệ.' }
      }
      const effectName = wishlistData.name.trim()
      let wishlist = []
      if (fs.existsSync(wishlistPath)) {
        const fileContent = await fs.promises.readFile(wishlistPath, 'utf8')
        if (fileContent) {
          wishlist = JSON.parse(fileContent)
          if (!Array.isArray(wishlist)) {
            console.error('Error: wishlist.json is not an array.')
            wishlist = []
          }
        }
      }
      const isDuplicate = wishlist.some((item) => item.name === effectName)
      if (isDuplicate) {
        return {
          success: false,
          error: `Hiệu ứng với tên "${effectName}" đã tồn tại trong wishlist.`
        }
      }
      const newEffect = {
        ...wishlistData,
        id: wishlist.length > 0 ? Math.max(...wishlist.map((item) => item.id)) + 1 : 1
      }
      wishlist.push(newEffect)
      await fs.promises.writeFile(wishlistPath, JSON.stringify(wishlist, null, 2), 'utf8')
      return { success: true, message: `Đã thêm "${effectName}" vào wishlist.`, data: newEffect }
    } catch (err) {
      console.error('Error saving wishlist:', err)
      return { success: false, error: 'Lỗi khi lưu wishlist: ' + err.message }
    }
  })

  ipcMain.handle('update-wishlist', async (event, wishlistData) => {
    const wishlistPath = getWishlistDbPath()
    try {
      if (!wishlistData || typeof wishlistData.name !== 'string' || !wishlistData.name.trim())
        return { success: false, error: 'Tên hiệu ứng không hợp lệ.' }
      if (!wishlistData.id) return { success: false, error: 'ID hiệu ứng không hợp lệ.' }
      const effectName = wishlistData.name.trim()
      let wishlist = []
      if (fs.existsSync(wishlistPath)) {
        const fileContent = await fs.promises.readFile(wishlistPath, 'utf8')
        if (fileContent) {
          wishlist = JSON.parse(fileContent)
          if (!Array.isArray(wishlist))
            return { success: false, error: 'Định dạng file wishlist không hợp lệ.' }
        }
      } else {
        return { success: false, error: 'File wishlist không tồn tại.' }
      }
      const existingIndex = wishlist.findIndex((item) => item.id === wishlistData.id)
      if (existingIndex === -1)
        return { success: false, error: `Không tìm thấy hiệu ứng với ID: ${wishlistData.id}` }
      const isDuplicateName = wishlist.some(
        (item) => item.name === effectName && item.id !== wishlistData.id
      )
      if (isDuplicateName)
        return {
          success: false,
          error: `Hiệu ứng với tên "${effectName}" đã tồn tại trong wishlist.`
        }
      wishlist[existingIndex] = { ...wishlistData, id: wishlistData.id }
      await fs.promises.writeFile(wishlistPath, JSON.stringify(wishlist, null, 2), 'utf8')
      return {
        success: true,
        message: `Đã cập nhật "${effectName}" trong wishlist.`,
        data: wishlist[existingIndex]
      }
    } catch (err) {
      console.error('Error updating wishlist:', err)
      return { success: false, error: 'Lỗi khi cập nhật wishlist: ' + err.message }
    }
  })

  ipcMain.handle('delete-wishlist', async (event, itemId, itemName) => {
    const wishlistPath = getWishlistDbPath()
    try {
      if (!itemId) return { success: false, error: 'ID hiệu ứng không hợp lệ.' }
      if (!itemName) return { success: false, error: 'Tên hiệu ứng không hợp lệ.' }
      let wishlist = []
      if (fs.existsSync(wishlistPath)) {
        const fileContent = await fs.promises.readFile(wishlistPath, 'utf8')
        if (fileContent) {
          wishlist = JSON.parse(fileContent)
          if (!Array.isArray(wishlist))
            return { success: false, error: 'Định dạng file wishlist không hợp lệ.' }
        }
      } else {
        return { success: false, error: 'File wishlist không tồn tại.' }
      }
      const existingIndex = wishlist.findIndex((item) => item.id === itemId)
      if (existingIndex === -1)
        return { success: false, error: `Không tìm thấy hiệu ứng với ID: ${itemId}` }
      const deletedItemName = wishlist[existingIndex].name
      wishlist.splice(existingIndex, 1)
      await fs.promises.writeFile(wishlistPath, JSON.stringify(wishlist, null, 2), 'utf8')
      return { success: true, message: `Đã xóa "${deletedItemName}" khỏi wishlist.` }
    } catch (err) {
      console.error('Error deleting wishlist item:', err)
      return { success: false, error: 'Lỗi khi xóa wishlist: ' + err.message }
    }
  })

  ipcMain.handle('get-wishlist', async () => {
    const wishlistPath = getWishlistDbPath()
    try {
      if (!fs.existsSync(wishlistPath)) return []
      const fileContent = await fs.promises.readFile(wishlistPath, 'utf8')
      if (fileContent) {
        const wishlist = JSON.parse(fileContent)
        if (Array.isArray(wishlist)) return wishlist
      }
      return []
    } catch (error) {
      console.error('Error reading wishlist:', error)
      return []
    }
  })
}
