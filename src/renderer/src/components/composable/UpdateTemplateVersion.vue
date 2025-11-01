<script setup>
import { ref, computed, inject } from 'vue'
import { MdSystemUpdate, ClDownload, FlFilledFolderOpen, AkXSmall } from '@kalimahapps/vue-icons'
import Dialog from 'primevue/dialog'
import { createToastUtils } from '../../utils/toastUtils'

const { showSuccess, showError } = createToastUtils()
const isUpdateVersionOpen = ref(false)
const newTemplatePath = ref('')
const isUpdating = ref(false)
const hasValidationError = ref(false)
const settingDefaultPath = inject('settingDefaultPath')

// Computed properties
const isFormValid = computed(() => {
  return newTemplatePath.value.trim().length > 0
})

// Methods
const handleUpdateVersion = async () => {
  // Final validation
  if (!validateInput()) {
    return
  }

  try {
    isUpdating.value = true

    // Call main process via IPC
    const result = await window.electron.invoke('update-template-version', {
      newTemplatePath: newTemplatePath.value.trim(),
      templatePath: settingDefaultPath.value.templatePathInput
    })

    if (result.success) {
      // Show success toast with detailed info
      const detectedFile = result.data.detectedFile || 'Unknown file'
      const sourceType = result.data.isDirectory ? 'Thư mục' : 'File'

      showSuccess(
        `${sourceType}: ${detectedFile} | Version: ${result.data.oldVersion} → ${result.data.newVersion}`
      )

      // Close dialog after short delay
      setTimeout(() => {
        isUpdateVersionOpen.value = false
        resetUpdateState()
      }, 1000)
    } else {
      // Show error toast
      showError(result.message || 'Unknown error occurred')
    }
  } catch (error) {
    // Show error toast
    showError('Failed to communicate with main process')
  } finally {
    isUpdating.value = false
  }
}

const validateInput = () => {
  const path = newTemplatePath.value.trim()

  if (!path) {
    showError('Vui lòng nhập đường dẫn thư mục hoặc file JSON')
    hasValidationError.value = true
    return false
  }

  hasValidationError.value = false
  return true
}

const clearError = () => {
  hasValidationError.value = false
}

const resetUpdateState = () => {
  newTemplatePath.value = ''
  hasValidationError.value = false
  isUpdating.value = false
}

const onDialogClose = () => {
  resetUpdateState()
  isUpdateVersionOpen.value = false
}
</script>

<template>
  <div>
    <!-- Update Version Button -->

    <div
      class="flex p-2 gap-1 rounded-lg bg-main text-white transition-colors duration-300 hover:bg-[#00A275] cursor-pointer"
      @click="isUpdateVersionOpen = true"
      :title="'Update Template Version'"
    >
      <span class="c-svg w-[1.125rem] aspect-square ani-icon-down">
        <ClDownload />
      </span>
      <span>Update Version</span>
    </div>
    <!-- Update Version Dialog -->
    <Dialog
      v-model:visible="isUpdateVersionOpen"
      modal
      header="Update Template Version"
      class="!rounded-[1.25rem] !text-primary"
      style="width: 750px; box-shadow: 0 5px 20px 0 rgba(0, 0, 0, 0.05)"
      @hide="onDialogClose"
    >
      <div class="max-h-[70vh] overflow-y-auto">
        <!-- New Template Input -->
        <div class="p-1">
          <label class="flex items-center gap-1 font-medium mb-2">
            <span class="c-svg w-4 aspect-square text-main">
              <FlFilledFolderOpen />
            </span>
            Thư mục CapCut Project hoặc file JSON:
          </label>
          <input
            v-model="newTemplatePath"
            type="text"
            placeholder="Ví dụ: C:\Users\Admin\AppData\Local\CapCut\User Data\Projects\MyProject\"
            class="w-full p-2 border border-v2 outline-none rounded-md focus:ring-1 focus:ring-green-500 focus:border-transparent placeholder-primary placeholder:text-sm"
            :class="{ 'border-red-300': hasValidationError }"
            :disabled="isUpdating"
            @input="clearError"
          />
          <div class="mt-2">
            <p class="text-xs">
              *Có thể nhập đường dẫn thư mục project hoặc file JSON trực tiếp. Hệ thống sẽ tự động
              tìm file phù hợp.
            </p>
            <div v-if="hasValidationError" class="text-xs text-red-500 mt-1">
              ⚠️ Vui lòng nhập đường dẫn hợp lệ
            </div>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="flex justify-end gap-3 mt-5">
          <button
            @click="onDialogClose"
            class="px-2.5 py-2 text-white bg-[#E43436] rounded-lg hover:bg-[#D5181B] flex items-center gap-1 transition-colors cursor-pointer"
            :disabled="isUpdating"
          >
            <AkXSmall class="w-4 h-4" />
            Hủy
          </button>
          <button
            @click="handleUpdateVersion"
            class="px-2.5 py-2 bg-main text-white rounded-md hover:bg-[#00A275] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            :disabled="isUpdating || !isFormValid"
          >
            {{ isUpdating ? '⏳ Đang cập nhật...' : '🚀 Cập nhật Version' }}
          </button>
        </div>
      </div>
    </Dialog>
  </div>
</template>
<style scoped>
.p-dialog-header {
  padding-bottom: 8px !important;
}
</style>
