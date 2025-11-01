<script setup>
import ShowImage from '../components/ShowImage.vue'
import { ref, onMounted, computed, inject } from 'vue'
import CreateProject from '../components/composable/CreateProject.vue'
import draggable from 'vuedraggable'
import TransitionItem from '../components/composable/TransitionItem.vue'
import { createToastUtils } from '../utils/toastUtils'
import Dialog from 'primevue/dialog'
import Stepper from 'primevue/stepper'
import StepList from 'primevue/steplist'
import StepPanels from 'primevue/steppanels'
import Step from 'primevue/step'
import StepPanel from 'primevue/steppanel'
import Button from 'primevue/button'
import 'primeicons/primeicons.css'

import {
  BsCloudArrowUpFill,
  McMusic2Line,
  MdCheckCircle,
  BxMessageAltDetail,
  PhMagicWand,
  AnOutlinedWarning,
  UnFileExport,
  MdOutlinedClosedCaption,
  BsCloudUpload,
  FlCalendarTemplate,
  HuArrowRight
} from '@kalimahapps/vue-icons'
import AutoComplete from 'primevue/autocomplete'
import RandomEffect from '../components/RandomEffect.vue'

const data = ref([])
const fileInput = ref(null)
const showErrorDialog = ref(false)
const currentProject = inject('currentProject')
const transitions = ref([])
const { showSuccess, showError } = createToastUtils()
const settingDefaultPath = inject('settingDefaultPath')
const audioFiles = ref([])
const captionImages = ref([])
const selectedCaption = ref(null)
const filteredCaptions = ref([])
const isRunningAutomation = ref(false)
const showDeleteItemDialog = ref(false)
const itemToDeleteIndex = ref(null)

// Helper to check API availability

onMounted(() => {
  // Verify that the API is available
  if (checkAPI()) {
    console.log('Renderer: API is available')
  } else {
    console.error('Renderer: API is not available')
  }
})

onMounted(async () => {
  if (window.api && window.api.listCaptionImages) {
    captionImages.value = await window.api.listCaptionImages()
    filteredCaptions.value = captionImages.value // Show all when opening the dropdown
  }
})

const checkAPI = () => {
  if (!window.api || !window.api.readFile) {
    console.error('Renderer: API check failed:', window.api)
    return false
  }
  return true
}

// Generic helper to process files
const processFiles = async (filePaths, getFileName = (path, index) => `File ${index + 1}`) => {
  const processingPromises = filePaths.map(async (filePath, index) => {
    try {
      const result = await window.api.readFile(filePath)
      const fileInfo = {
        image: result.base64,
        name: result.name,
        path: result.path,
        size: formatFileSize(result.size),
        type: result.type,
        lastModified: new Date(result.lastModified).toLocaleString(),
        duration: result.duration || 5,
        effectDuration: 0,
        effect: {},
        animation: {
          in: {},
          out: {},
          combo: {}
        }
      }

      data.value.push(fileInfo)
      if (data.value.length > 1) {
        transitions.value.push([])
      }
      return { success: true }
    } catch (error) {
      console.error('Error processing file:', error)
      return { success: false, error: error.message, fileName: getFileName(filePath, index) }
    }
  })

  const results = await Promise.allSettled(processingPromises)
  const errors = results
    .map((result, index) => {
      if (result.status === 'rejected')
        return `${getFileName(filePaths[index], index)}: ${result.reason.message}`
      if (result.value && !result.value.success)
        return `${result.value.fileName}: ${result.value.error}`
      return null
    })
    .filter((error) => error)

  if (errors.length > 0) {
    showError(`Failed to process ${errors.length} file(s): ${errors.join(', ')}`)
  }
}

const handleFileSelect = async () => {
  try {
    if (!checkAPI()) {
      throw new Error('File reading API is not available. Please try again.')
    }

    const result = await window.api.openFileDialog({
      filters: [
        {
          name: 'Image/Video',
          extensions: [
            // Images
            'jpg',
            'jpeg',
            'png',
            'gif',
            'webp',
            'bmp',
            'svg',
            // Videos
            'mp4',
            'mov',
            'avi',
            'mkv',
            'wmv',
            'flv',
            'webm'
          ]
        }
      ],
      properties: ['openFile', 'multiSelections']
    })
    if (result.canceled) return

    // Filter out audio files after getting the files
    const audioExtensions = ['mp3', 'wav', 'ogg', 'aac', 'flac', 'm4a']
    const filteredFilePaths = []

    for (const filePath of result.filePaths) {
      const fileName = filePath.split(/[\\/]/).pop() // Get filename from path
      const fileExtension = fileName.split('.').pop()?.toLowerCase()

      if (audioExtensions.includes(fileExtension)) {
        // Show warning for audio files and skip them
        showError(
          `No valid image or video files found. Please ensure files have proper extensions.`
        )
        continue // Skip this audio file
      }

      filteredFilePaths.push(filePath)
    }

    await processFiles(filteredFilePaths)
  } catch (error) {
    console.error('Error in file selection:', error)
    showError(`Error selecting files: ${error.message}`)
  }
}

// File size formatter
const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const openFileDialog = () => {
  handleFileSelect()
}

// Drag helpers to avoid duplicated code
const preventAndStop = (event) => {
  event.preventDefault()
  event.stopPropagation()
}

const addDragHighlight = (target) => {
  target.classList.add('bg-green-200', 'border-green-600')
}

const removeDragHighlight = (target) => {
  target.classList.remove('bg-green-200', 'border-green-600')
}

const handleDragOver = (event) => {
  preventAndStop(event)
  // Add visual feedback when dragging files over
  addDragHighlight(event.currentTarget)
}

const handleDragEnter = handleDragOver

const handleDragLeave = (event) => {
  preventAndStop(event)
  // Remove visual feedback when leaving the drop area
  removeDragHighlight(event.currentTarget)
}

const handleDrop = async (event) => {
  preventAndStop(event)
  removeDragHighlight(event.currentTarget)

  try {
    if (!checkAPI()) {
      throw new Error('File reading API is not available. Please try again.')
    }

    const files = Array.from(event.dataTransfer.files)

    // Filter for only video and image files
    const allowedExtensions = [
      // Images
      'jpg',
      'jpeg',
      'png',
      'gif',
      'webp',
      'bmp',
      'svg',
      // Videos
      'mp4',
      'mov',
      'avi',
      'mkv',
      'wmv',
      'flv',
      'webm'
    ]

    const validFiles = files.filter((file) => {
      if (!file.path) return false

      const extension = file.name.split('.').pop()?.toLowerCase()
      return allowedExtensions.includes(extension)
    })

    if (validFiles.length === 0) {
      showError('No valid image or video files found. Please ensure files have proper extensions.')
      return
    }

    const filePaths = validFiles.map((file) => file.path)
    await processFiles(filePaths, (path, index) => validFiles[index].name)
  } catch (error) {
    console.error('Error handling dropped files:', error)
    showError(`Error handling dropped files: ${error.message}`)
  }
}

const resetContent = () => {
  if (data.value.length > 0) {
    showErrorDialog.value = true
  } else {
    data.value = []
    transitions.value = []
    audioFiles.value = []
    showErrorDialog.value = false
    selectedCaption.value = null
  }
}

const handleConfirmReset = () => {
  data.value = []
  transitions.value = []
  audioFiles.value = []
  showErrorDialog.value = false
  selectedCaption.value = null
}

const totalDuration = computed(() => {
  return data.value.reduce((acc, item) => acc + item.duration, 0)
})

const handleExportToCapcut = () => {
  if (currentProject.value.name === '') {
    showError('Vui lòng tạo hoặc chọn một project trước khi xuất.')
    return
  }
  if (data.value.length === 0) {
    showError('Vui lòng tải lên ít nhất một ảnh hoặc video.')
    return
  }

  // Convert reactive objects to plain JS objects before sending over IPC
  const payload = {
    mediaData: JSON.parse(JSON.stringify(data.value)),
    project: JSON.parse(JSON.stringify(currentProject.value)),
    transitions: JSON.parse(JSON.stringify(transitions.value)),
    audioFiles: JSON.parse(JSON.stringify(audioFiles.value))
  }

  // Send sanitized data to the main process for handling
  window.electron.send('export-to-capcut', payload)

  // Listen for the result from the main process
  window.electron.receive('export-to-capcut-result', ({ success, message }) => {
    if (success) {
      showSuccess(message)
    } else {
      showError(message)
    }
  })
}

const handleAddCaption = async () => {
  if (!currentProject.value || !currentProject.value.name) {
    showError('Vui lòng chọn project trước!')
    return
  }
  if (!selectedCaption.value) {
    showError('Vui lòng chọn caption phụ đề!')
    return
  }
  isRunningAutomation.value = true
  try {
    const args = {
      CapCutPath: settingDefaultPath.value.capcutPathInput || '',
      ProjectName: currentProject.value.name || '',
      MainWindowWidth: 1280,
      MainWindowHeight: 720,
      CaptionTemplate: selectedCaption.value.name
    }
    const result = await window.api.runCaptionAutomation(args)
    if (result && result.success) {
      showSuccess('Đã chạy automation!')
    } else {
      showError(result?.error || 'Có lỗi khi chạy automation')
    }
  } catch (err) {
    showError(err.message)
  } finally {
    isRunningAutomation.value = false
  }
}

const handleRemoveItem = (index) => {
  itemToDeleteIndex.value = index
  showDeleteItemDialog.value = true
}

const handleConfirmDeleteItem = () => {
  const index = itemToDeleteIndex.value
  if (index === null) return

  // Remove image
  data.value.splice(index, 1)

  // Remove transition
  if (index === data.value.length) {
    // If removing the last image, also remove the previous transition
    transitions.value.splice(index - 1, 1)
  } else {
    // If removing a middle image, remove the adjacent transition
    transitions.value.splice(index, 1)
  }
  showDeleteItemDialog.value = false
  itemToDeleteIndex.value = null
}

async function handleAudioFileDialog() {
  // Call openDialog from the main process and filter audio/video
  const result = await window.api.openFileDialog({
    filters: [
      {
        name: 'Audio/Video',
        extensions: [
          'mp4',
          'mov',
          'avi',
          'mkv',
          'wmv',
          'flv',
          'webm',
          // audio
          'mp3',
          'wav',
          'ogg',
          'aac',
          'flac',
          'm4a'
        ]
      }
    ],
    properties: ['openFile', 'multiSelections']
  })
  if (result.canceled) return

  const files = []
  const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg', 'ico', 'tiff', 'tif']

  for (const filePath of result.filePaths) {
    try {
      const fileInfo = await window.api.readFile(filePath)

      // Check whether the file is an image
      const fileExtension = fileInfo.name.split('.').pop()?.toLowerCase()
      if (imageExtensions.includes(fileExtension)) {
        // Show an error message if it is an image
        showError(`File ${fileInfo.name} is not a audio/video file!`)
        continue // Skip this image file
      }

      files.push({
        name: fileInfo.name,
        path: fileInfo.path,
        duration: fileInfo.duration
      })
    } catch (err) {
      console.error('Lỗi đọc file:', err)
    }
  }

  audioFiles.value = files
}

function searchCaption(event) {
  const query = event.query?.toLowerCase() || ''
  filteredCaptions.value = captionImages.value.filter((img) =>
    img.name.toLowerCase().includes(query)
  )
}

const handleDataRandomUpdate = (newData) => {
  data.value = newData
}

const handleTransitionsRandomUpdate = (newTransitions) => {
  transitions.value = newTransitions
}
</script>

<template>
  <div class="w-full">
    <div class="mx-auto">
      <!-- Header -->
      <div class="mb-4">
        <h1 class="text-[1.25rem] font-bold">Capcut Custom</h1>
        <p class="text-sm text-secondary">Create and export custom video projects with ease</p>
      </div>

      <Stepper value="1">
        <StepList>
          <Step value="1">Custom</Step>
          <Step value="2" :disabled="data.length === 0">Export Project</Step>
        </StepList>
        <StepPanels>
          <StepPanel v-slot="{ activateCallback }" value="1">
            <div class="space-y-6 bg-white rounded-[.9375rem] shadow-sd-main p-8">
              <!-- Upload Section -->

              <div
                class="w-full border border-dashed border-main rounded-xl hover:border-green-400 hover:bg-[#10b9810D] cursor-pointer transition-all duration-300"
                @click="openFileDialog"
                @dragover.prevent="handleDragOver"
                @dragenter.prevent="handleDragEnter"
                @dragleave.prevent="handleDragLeave"
                @drop.prevent="handleDrop"
              >
                <input
                  type="file"
                  ref="fileInput"
                  class="hidden"
                  multiple
                  accept="image/*,video/*"
                  @change="handleFileSelect"
                />
                <div class="flex flex-col gap-2 items-center justify-center min-h-52 p-4">
                  <BsCloudUpload class="w-12 h-12 text-secondary" />

                  <div class="text-center space-y-0.5">
                    <p class="text-lg font-semibold">Drag & Drop your files here</p>
                    <p class="text-secondary">or click to browse your computer</p>
                  </div>
                </div>
              </div>

              <!-- Project Info -->
              <div v-if="currentProject.name !== '' && currentProject.name !== null" class="">
                <p class="text-[1rem] font-semibold">
                  Project Name:
                  <span class="text-main">
                    {{ currentProject.name }}
                  </span>
                </p>
              </div>

              <!-- Uploaded Files Section -->
              <div v-if="data.length > 0" class="!mt-3">
                <div class="mb-3">
                  <h2 class="text-lg font-bold mb-2 text-center">Uploaded Files</h2>
                  <p class="text-[1rem] font-semibold">
                    Total Duration:
                    <span class="">{{ totalDuration }}</span>
                    seconds
                  </p>
                </div>

                <!-- Simple 3-Component Section -->
                <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <!-- Audio Component -->
                  <div class=" ">
                    <div class="flex items-center gap-2 mb-2">
                      <div
                        class="w-[2.125rem] h-[2.125rem] bg-[#1F79EE29] rounded-lg flex items-center justify-center"
                      >
                        <McMusic2Line class="w-[1.125rem] h-[1.125rem] text-[#1F79EE]" />
                      </div>
                      <div>
                        <h3 class="font-semibold">Audio Background</h3>
                        <p class="text-xs text-secondary">Add background music</p>
                      </div>
                    </div>
                    <button
                      @click="handleAudioFileDialog"
                      class="w-full px-3 py-2 border border-v2 rounded-lg hover:border-gray-200 focus:border-none focus:border-main focus:ring-1 focus:ring-main transition-colors duration-200 text-left hover:bg-gray-50 cursor-pointer"
                    >
                      <span v-if="audioFiles.length === 0" class="text-secondary"
                        >Choose audio file</span
                      >
                      <span v-else class="">{{ audioFiles[0].name }}</span>
                    </button>
                  </div>

                  <!-- Caption Component -->
                  <div class="">
                    <div class="flex items-center gap-2 mb-2">
                      <div
                        class="w-[2.125rem] h-[2.125rem] bg-[#1F79EE29] rounded-lg flex items-center justify-center"
                      >
                        <FlCalendarTemplate class="w-[1.125rem] h-[1.125rem] text-[#1F79EE]" />
                      </div>
                      <div>
                        <h3 class="font-semibold">Caption Template</h3>
                        <p class="text-xs text-secondary">Select subtitle style</p>
                      </div>
                    </div>

                    <div class="space-y-3">
                      <AutoComplete
                        v-model="selectedCaption"
                        :suggestions="filteredCaptions"
                        optionLabel="name"
                        dropdown
                        @complete="searchCaption"
                        placeholder="Choose caption template"
                        class="w-full"
                        :inputClass="`w-full  text-sm px-4 py-3 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-200 transition-colors duration-200`"
                        :panelClass="`bg-white border border-gray-200 rounded-lg shadow-lg mt-1`"
                      >
                        <template #option="slotProps">
                          <div
                            class="flex items-center w-full h-full gap-2 p-0 transition-colors duration-200"
                          >
                            <div class="c-img h-8 w-12 rounded-lg">
                              <img
                                :src="slotProps.option.url"
                                :alt="slotProps.option.name"
                                class="rounded-md"
                              />
                            </div>

                            <span class="truncate">{{ slotProps.option.name }}</span>
                          </div>
                        </template>
                      </AutoComplete>
                    </div>
                  </div>

                  <!-- Random Effects Component -->
                  <div class="">
                    <div class="flex items-center gap-2 mb-2">
                      <div
                        class="w-[2.125rem] h-[2.125rem] bg-[#1F79EE29] rounded-lg flex items-center justify-center"
                      >
                        <PhMagicWand class="w-[1.125rem] h-[1.125rem] text-[#1F79EE]" />
                      </div>
                      <div>
                        <h3 class="font-semibold">Random Effects</h3>
                        <p class="text-xs text-secondary">Apply random effects</p>
                      </div>
                    </div>

                    <div>
                      <RandomEffect
                        :dataRandom="data"
                        :transitionsRandom="transitions"
                        @update:dataRandom="handleDataRandomUpdate"
                        @update:transitionsRandom="handleTransitionsRandomUpdate"
                      />
                    </div>
                  </div>
                </div>

                <draggable
                  v-model="data"
                  tag="div"
                  item-key="id"
                  class="grid grid-cols-5 flex-wrap gap-x-3 gap-y-6 items-center justify-between mt-6"
                >
                  <template #item="{ element: item, index: index }">
                    <div class="flex items-center justify-between gap-3 flex-1">
                      <div
                        class="w-[16.25rem] shadow-sd-main rounded-[.9375rem] hover:-translate-y-2 transition-all duration-300"
                      >
                        <ShowImage
                          :data="item"
                          :index="index"
                          @remove="handleRemoveItem(index)"
                          class=""
                        />
                      </div>
                      <div v-if="index < data.length - 1" class="flex items-center justify-center">
                        <TransitionItem :transitions="transitions" :index="index" />
                      </div>
                    </div>
                  </template>
                </draggable>

                <!-- Reset Button -->
                <div class="flex justify-center mt-8">
                  <button
                    class="bg-[#1F79EE] text-white px-3 py-2 rounded-lg font-medium hover:bg-[#115FC4] transition-all duration-200"
                    @click="resetContent"
                  >
                    Reset Content
                  </button>
                </div>
              </div>

              <!-- Reset Confirmation Dialog -->
              <Dialog
                v-model:visible="showErrorDialog"
                modal
                header="Xác nhận Reset Content"
                :style="{ width: '40rem' }"
                class="!rounded-[.9375rem] !shadow-sd-main !border-none !text-primary [&_.p-dialog-title]:!text-lg [&_.p-dialog-header]:!pb-2"
              >
                <div class="p-1">
                  <div class="flex items-center gap-3 mb-4">
                    <AnOutlinedWarning class="w-5 h-5 text-[#E43436]" />

                    <div>
                      <p class="font-medium text-primary">
                        Are you sure you want to reset all uploaded content?
                      </p>
                      <p class="text-secondary text-xs mt-1">This action cannot be undone</p>
                    </div>
                  </div>

                  <div class="flex justify-end gap-3">
                    <button
                      class="px-3 py-2 text-white bg-main hover:bg-[#00A275] rounded-lg transition-colors"
                      @click="showErrorDialog = false"
                    >
                      Cancel
                    </button>
                    <button
                      class="bg-[#E43436] text-white px-3 py-2 rounded-lg hover:bg-red-600 transition-colors"
                      @click="handleConfirmReset"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              </Dialog>

              <!-- Delete Item Confirmation Dialog -->
              <Dialog
                v-model:visible="showDeleteItemDialog"
                modal
                header="Xác nhận xóa thành phần"
                :style="{ width: '40rem' }"
                class="!rounded-[.9375rem] !shadow-sd-main [&_.p-dialog-title]:!text-lg !border-none !text-primary [&_.p-dialog-header]:!pb-2"
              >
                <div class="p-1">
                  <div class="flex items-center gap-3 mb-4">
                    <AnOutlinedWarning class="w-5 h-5 text-[#E43436]" />
                    <div>
                      <p class="font-medium text-primary">
                        Are you sure you want to delete uploaded content?
                      </p>
                      <p class="text-secondary text-xs mt-1">This action cannot be undone</p>
                    </div>
                  </div>
                  <div class="flex justify-end gap-3">
                    <button
                      class="px-3 py-2 text-white bg-main hover:bg-[#00A275] rounded-lg transition-colors"
                      @click="showDeleteItemDialog = false"
                    >
                      Hủy
                    </button>
                    <button
                      class="bg-[#E43436] text-white px-3 py-2 rounded-lg hover:bg-red-600 transition-colors"
                      @click="handleConfirmDeleteItem"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              </Dialog>
            </div>

            <!-- Navigation -->
            <div class="flex justify-end pt-8">
              <Button
                :disabled="data.length === 0"
                label="Next"
                icon="pi pi-arrow-right"
                iconPos="right"
                @click="activateCallback('2')"
                :class="{ 'p-button-disabled': data.length === 0 }"
                class="bg-main hover:bg-[#00A275] border-main !font-sans !text-sm [&_.pi]:text-xs !rounded-lg"
              />
            </div>
          </StepPanel>

          <StepPanel v-slot="{ activateCallback }" value="2">
            <div class="bg-white shadow-sd-main rounded-[15px] p-8">
              <!-- Create Project Section -->
              <div class="">
                <CreateProject />
              </div>

              <!-- Export Actions -->
              <div class="">
                <div class="text-center mb-6">
                  <h2 class="text-lg font-bold">Export Options</h2>
                  <p class="text-secondary">Choose how you want to export your project</p>
                </div>

                <div class="flex gap-4 items-center justify-center">
                  <button
                    class="bg-main text-white p-3 rounded-lg font-medium hover:bg-[#00A275] transition-all duration-200 flex items-center gap-1"
                    @click="handleExportToCapcut"
                  >
                    <UnFileExport class="w-5 h-5" />
                    Export to Capcut
                  </button>
                  <button
                    class="bg-[#98C900] text-white p-3 rounded-lg font-medium hover:bg-lime-600 transition-all duration-200 flex items-center gap-2"
                    @click="handleAddCaption"
                    :disabled="isRunningAutomation"
                  >
                    <MdOutlinedClosedCaption class="w-5 h-5" />
                    <span v-if="!isRunningAutomation">Add caption</span>
                    <span v-else>Đang chạy automation...</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Navigation -->
            <div class="flex justify-between pt-8">
              <Button
                label="Back"
                severity="secondary"
                icon="pi pi-arrow-left"
                @click="activateCallback('1')"
                class="!bg-[#1F79EE] !font-sans hover:!bg-[#115FC4] !text-sm [&_.pi]:text-xs !rounded-lg !text-white !font-medium"
              />
            </div>
          </StepPanel>
        </StepPanels>
      </Stepper>
    </div>
  </div>
</template>

<style>
.p-step {
  padding: 0px !important;
  gap: 0px !important;
}
.p-step-number {
  min-width: 28px !important;
  height: 28px !important;
  color: var(--color-primary) !important;
  border: 1px solid var(--color-primary) !important;
  line-height: 19px !important;
  font-size: 14px !important;
}
.p-step-active .p-step-number {
  background: var(--color-main) !important;
  color: white !important;
  border: 1px solid var(--color-main) !important;
}
.p-step-title {
  color: var(--color-primary) !important;
}
.p-stepper-separator {
  flex: 1 !important;
  height: 1.25px !important;
  margin: 0px 10px !important;
  background: var(--color-v2) !important;
}
.p-steppanels {
  padding-left: 0px !important;
  padding-right: 0px !important;
  padding-top: 16px !important;
}
.p-steppanel {
  background: none !important;
  color: var(--color-primary) !important;
}
.p-inputtext {
  font-size: 14px !important;
  color: var(--color-primary) !important;
}
.p-autocomplete-option-selected,
.p-autocomplete-option:not(.p-autocomplete-option-selected):not(.p-disabled).p-focus {
  background: #10b9811a !important;
  color: var(--color-main) !important;
}
div#pv_id_79_panel,
div#pv_id_20_panel {
  width: 310px !important;
}
.p-autocomplete-option {
  padding: 12px !important;
}
</style>
