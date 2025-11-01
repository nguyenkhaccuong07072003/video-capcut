<script setup>
import { ref, computed, inject, onMounted } from 'vue'
import { ClShareIosExport, VsFileTypeExcel2, UiFileExcel } from '@kalimahapps/vue-icons'
import { createToastUtils } from '../utils/toastUtils'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import createCapcutProject from '../data/createCapcutProject'

const { showSuccess, showError } = createToastUtils()
const excelFile = ref(null)
const fileInput = ref(null)
const allTransitions = ref([])
const projectName = ref('')
const settingDefaultPath = inject('settingDefaultPath')

let currentProject = ref({
  name: '',
  path: ''
})

onMounted(async () => {
  try {
    const transitionModule = await window.electron.invoke(
      'read-transition-module',
      'src/renderer/src/data/database/transition.json'
    )
    if (transitionModule && transitionModule.transitions) {
      allTransitions.value = transitionModule.transitions
    }
  } catch (error) {
    showError('Không thể tải được dữ liệu hiệu ứng chuyển cảnh.')
  }
})

const columns = computed(() => {
  if (!excelFile.value || !excelFile.value.data || excelFile.value.data.length === 0) {
    return []
  }
  return Object.keys(excelFile.value.data[0])
})

const processFile = async (filePath) => {
  try {
    const result = await window.electron.invoke('select-excel-file', filePath)
    excelFile.value = result
    showSuccess('Excel file loaded successfully.')
  } catch (error) {
    showError(`Failed to process file: ${error.message}`)
  }
}

const handleFileSelect = async (event) => {
  const files = event.target.files
  if (!files || files.length === 0) return

  const file = files[0]
  const allowedExtensions = ['xlsx']
  const fileExtension = file.name.split('.').pop()?.toLowerCase()

  if (!allowedExtensions.includes(fileExtension)) {
    showError('Invalid File Type')
    return
  }

  await processFile(file.path)
}

const openFileDialog = () => {
  fileInput.value.click()
}

const handleDragOver = (event) => {
  event.preventDefault()
  event.currentTarget.classList.add('bg-green-50', 'border-green-400')
}

const handleDragEnter = (event) => {
  event.preventDefault()
  event.currentTarget.classList.add('bg-green-50', 'border-green-400')
}

const handleDragLeave = (event) => {
  event.preventDefault()
  event.currentTarget.classList.remove('bg-green-50', 'border-green-400')
}

const handleDrop = async (event) => {
  event.preventDefault()
  event.currentTarget.classList.remove('bg-green-50', 'border-green-400')
  const files = Array.from(event.dataTransfer.files)
  if (files.length === 0) return

  const file = files[0]
  const allowedExtensions = ['xlsx']
  const fileExtension = file.name.split('.').pop()?.toLowerCase()

  if (!allowedExtensions.includes(fileExtension)) {
    showError('Invalid File Type')
    return
  }

  await processFile(file.path)
}

const createProject = () => {
  if (!projectName.value.trim()) {
    showError('Project name is required')
    return
  }

  const defaultPath =
    localStorage.getItem('defaultPath') || settingDefaultPath.value.defaultPathInput
  const targetPath = localStorage.getItem('targetPath') || settingDefaultPath.value.targetPathInput

  if (window.electron && window.electron.getPlatform() === 'win32') {
    // For Windows, use backslash separator

    currentProject.value.path = targetPath + '\\' + projectName.value.trim()
  } else {
    // For other platforms, use forward slash

    currentProject.value.path = targetPath + '/' + projectName.value.trim()
  }

  if (window.electron) {
    createCapcutProject(projectName.value.trim(), defaultPath, targetPath)

    window.electron.receive('project-created', function (data) {
      const { success, message } = data
      if (success) {
        showSuccess(message)
        currentProject.value.name = projectName.value.trim()
      } else {
        showError(message)
      }
    })
  }
}

const handleExport = async () => {
  if (!currentProject.value || !currentProject.value.name) {
    showError('Vui lòng tạo hoặc chọn một project trước khi xuất.')
    return
  }

  if (!excelFile.value || !excelFile.value.data || excelFile.value.data.length === 0) {
    showError('Vui lòng tải lên một file Excel chứa dữ liệu.')
    return
  }

  // Xử lý transitions cho từng segment (bỏ segment cuối cùng)
  const transitions = excelFile.value.data
    .map((row) => {
      const transitionNameValue = row['Hiệu ứng chuyển cảnh'] // Sử dụng key name thay vì Object.values()[5]
      if (!transitionNameValue) return null

      const transitionName = String(transitionNameValue).trim().toLowerCase()
      return (
        allTransitions.value.find(
          (t) => t.name && String(t.name).trim().toLowerCase() === transitionName
        ) || null
      )
    })
    .slice(0, -1)

  const payload = {
    project: JSON.parse(JSON.stringify(currentProject.value)),
    excelData: JSON.parse(JSON.stringify(excelFile.value.data)),
    transitions: JSON.parse(JSON.stringify(transitions))
  }

  const result = await window.electron.invoke('export-youtube-project', payload)
  showSuccess(result.message)
}
</script>

<template>
  <div class="mx-auto space-y-4">
    <!-- Header -->
    <div class="">
      <h1 class="text-[1.25rem] font-bold">Capcut Youtube</h1>
      <p class="text-secondary">Create and export videos directly from an Excel file prompt</p>
    </div>

    <!-- Upload Section -->
    <div class="bg-white rounded-[.9375rem] shadow-sd-main p-8 pt-6">
      <div class="mb-3">
        <a
          href="/sample.xlsx"
          download="file-mau.xlsx"
          class="flex justify-end items-center gap-1.5 underline hover:text-main"
        >
          <UiFileExcel class="w-4 h-4 text-main" />
          Xem file Excel mẫu tại đây
        </a>
      </div>
      <div
        class="w-full border border-dashed border-main rounded-xl hover:border-green-400 hover:bg-[#10b9810D] cursor-pointer transition-all duration-300"
        @click="openFileDialog"
        @dragover.prevent="handleDragOver"
        @dragenter.prevent="handleDragEnter"
        @dragleave.prevent="handleDragLeave"
        @drop.prevent="handleDrop"
      >
        <input
          ref="fileInput"
          type="file"
          class="hidden"
          accept=".xlsx"
          @change="handleFileSelect"
        />
        <div class="flex flex-col gap-2 items-center justify-center min-h-52 p-4">
          <UiFileExcel class="w-12 h-12 text-secondary" />
          <div class="text-center space-y-0.5">
            <p class="text-lg font-semibold">Drag & Drop your files here</p>
            <p class="text-secondary">or click to browse your computer</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Data Display Section -->
    <div
      v-if="excelFile && excelFile.data && excelFile.data.length > 0"
      class="bg-white rounded-[.9375rem] shadow-sd-main p-8 !mt-8 "
    >
      <h2 class="text-lg font-semibold  mb-4 text-center">Nội dung File Excel</h2>
      <DataTable
        :value="excelFile.data"
       
        :rows="10"
        responsiveLayout="scroll"
        
        stripedRows
        showGridlines
        removableSort
        size="small"
        :pt="{
          headerCell: {
            class: 'bg-v1  font-semibold'
          },
         
        }"
      >
        <Column v-for="col in columns" :key="col" :field="col" :header="col" sortable>
          <template #body="slotProps">
            <div :class="[col === 'Lời thoại' ? 'max-w-xl whitespace-normal break-words' : '']">
              {{ slotProps.data[col] }}
            </div>
          </template>
        </Column>
      </DataTable>
    </div>

    <!-- Project Creation & Export Section -->
    <div
      v-if="excelFile && excelFile.data && excelFile.data.length > 0"
      class="!mt-6" >
          <form
            class="flex gap-3 items-center justify-center pb-6"
            @submit.prevent="createProject"
          >
            <div>
              <h3 class=" font-semibold">Project Name:</h3>
            </div>
            <div class="w-72">
              <input
                type="text"
                v-model="projectName"
                class="w-full p-2 rounded-lg border border-v2 bg-white outline-none focus:border-none focus:ring-1 focus:ring-main"
                placeholder="Enter project name..."
              />
            </div>
            <div>
              <button
                class="bg-main text-white px-3 py-2 rounded-lg font-medium hover:bg-[#00A275] transition-all duration-200"
                type="submit"
              >
                Create Project
              </button>
            </div>
          </form>
          <!-- Export Button -->
          <div class="text-center">
            <button
              @click.prevent="handleExport"
              :disabled="!currentProject.name"
              class="bg-[#1F79EE] text-white px-3 py-2 rounded-lg  font-medium hover:bg-[#115FC4] transition-all duration-200 flex items-start mx-auto gap-1  disabled:bg-gray-400 disabled:cursor-not-allowed "
            >
            <ClShareIosExport class="w-[1.125rem] h-[1.125rem]" />
              <span>Export to Capcut</span>
            </button>
            <p v-if="!currentProject.name" class="text-xs text-[#E43436] mt-1.5">
              **Vui lòng tạo project trước khi xuất.
            </p>
          </div>
    </div>
  </div>
</template>
