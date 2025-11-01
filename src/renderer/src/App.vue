<script setup>
import { onMounted, provide, ref } from 'vue'
import Toast from 'primevue/toast'
import ConfirmDialog from 'primevue/confirmdialog'
import { useCapCutPaths } from './composables/useCapCutPaths.js'

const { initialize, safeCapCutPaths, currentUsername } = useCapCutPaths()

// Initialize with dynamic paths
const defaultPathInput = ref('')
const targetPathInput = ref('')
const templatePathInput = ref('')
const effectPathInput = ref('')
const capcutPathInput = ref('')

const settingDefaultPath = ref({
  defaultPathInput,
  targetPathInput,
  templatePathInput,
  effectPathInput,
  capcutPathInput
})

let currentProject = ref({
  name: '',
  path: ''
})

provide('settingDefaultPath', settingDefaultPath)
provide('currentProject', currentProject)

onMounted(async () => {
  try {
    // Initialize CapCut paths with current username
    await initialize()
    
    // Set default paths from system detection
    const paths = safeCapCutPaths.value
    defaultPathInput.value = paths.defaultPath || ''
    targetPathInput.value = paths.targetPath || ''
    templatePathInput.value = paths.templatePath || ''
    effectPathInput.value = paths.effectPath || ''
    capcutPathInput.value = paths.capcutPath || ''
    
    // Load saved paths from localStorage (user overrides)
    const savedDefaultPath = localStorage.getItem('defaultPath')
    const savedTargetPath = localStorage.getItem('targetPath')
    const savedTemplatePath = localStorage.getItem('templatePath')
    const savedCapcutPath = localStorage.getItem('capcutPath')
    const savedEffectPath = localStorage.getItem('effectPath')

    if (savedDefaultPath) {
      defaultPathInput.value = savedDefaultPath
    }
    if (savedTargetPath) {
      targetPathInput.value = savedTargetPath
    }
    if (savedTemplatePath) {
      templatePathInput.value = savedTemplatePath
    }
    if (savedCapcutPath) {
      capcutPathInput.value = savedCapcutPath
    }
    if (savedEffectPath) {
      effectPathInput.value = savedEffectPath
    }
  } catch (error) {
    console.error('Error initializing CapCut paths:', error)
    // Fallback to default paths if initialization fails
    defaultPathInput.value = `C:\\Users\\${currentUsername.value || 'Admin'}\\Desktop\\clone`
    targetPathInput.value = `C:\\Users\\${currentUsername.value || 'Admin'}\\AppData\\Local\\CapCut\\User Data\\Projects\\com.lveditor.draft`
    templatePathInput.value = 'C:\\Template Capcut'
    effectPathInput.value = `C:\\Users\\${currentUsername.value || 'Admin'}\\AppData\\Local\\CapCut\\User Data\\Cache\\effect`
    capcutPathInput.value = `C:\\Users\\${currentUsername.value || 'Admin'}\\AppData\\Local\\CapCut\\Apps\\CapCut.exe`
  }
})
</script>

<template>
  <Toast position="top-right" />
  <Toast position="top-right" group="automation" />
  <ConfirmDialog />
  <router-view />
</template>
