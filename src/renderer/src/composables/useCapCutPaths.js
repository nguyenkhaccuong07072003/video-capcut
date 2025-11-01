import { ref, computed } from 'vue'

/**
 * Composable for managing CapCut paths with auto-detection
 */
export function useCapCutPaths() {
  const systemInfo = ref(null)
  const capCutPaths = ref({})
  const isLoading = ref(false)
  const error = ref(null)

  /**
   * Load system information from main process
   */
  const loadSystemInfo = async () => {
    try {
      isLoading.value = true
      error.value = null
      
      systemInfo.value = await window.electron.invoke('get-system-info')
      
      // Auto-generate CapCut paths based on current user
      capCutPaths.value = await window.electron.invoke('get-capcut-paths')
      
      return systemInfo.value
    } catch (err) {
      error.value = err.message
      console.error('Error loading system info:', err)
      throw err
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Get current username
   */
  const currentUsername = computed(() => {
    return systemInfo.value?.username || 'Unknown'
  })

  /**
   * Get CapCut paths with fallbacks
   */
  const safeCapCutPaths = computed(() => {
    return {
      capcutPath: capCutPaths.value.capcutPath || '',
      defaultPath: capCutPaths.value.defaultPath || '',
      targetPath: capCutPaths.value.targetPath || '',
      templatePath: capCutPaths.value.templatePath || '',
      effectPath: capCutPaths.value.effectPath || ''
    }
  })

  /**
   * Initialize the composable
   */
  const initialize = async () => {
    try {
      await loadSystemInfo()
    } catch (err) {
      console.error('Failed to initialize CapCut paths:', err)
    }
  }

  return {
    systemInfo,
    capCutPaths,
    isLoading,
    error,
    currentUsername,
    safeCapCutPaths,
    initialize,
    loadSystemInfo,
  }
}
