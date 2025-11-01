import { useToast } from 'primevue/usetoast'

// Toast utility functions để giảm duplicate code
export const createToastUtils = () => {
  const toast = useToast()

  const showSuccess = (message, title = 'Thành công') => {
    toast.add({
      severity: 'success',
      summary: title,
      detail: message,
      life: 3000
    })
  }

  const showError = (message, title = 'Lỗi') => {
    toast.add({
      severity: 'error',
      summary: title,
      detail: message,
      life: 3000
    })
  }

  const showWarning = (message, title = 'Cảnh báo') => {
    toast.add({
      severity: 'warn',
      summary: title,
      detail: message,
      life: 3000
    })
  }

  const getEffectTypeName = (type) => {
    const typeMap = {
      effect: 'effect',
      transition: 'transition',
      animation: 'animation',
      animation_in: 'animation',
      animation_out: 'animation',
      animation_combo: 'animation'
    }
    return typeMap[type] || 'hiệu ứng'
  }

  return {
    showSuccess,
    showError,
    showWarning,
    getEffectTypeName
  }
}
