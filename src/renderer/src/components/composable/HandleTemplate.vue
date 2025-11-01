<script setup>
import { ref, watch, computed, inject } from 'vue'
import { createToastUtils } from '../../utils/toastUtils'
import Button from 'primevue/button'
import normalizePlaceholderPath from '../../data/templateCapcut/convertPath'
import draggable from 'vuedraggable'
import { ByUpload, BxUpload, CaMediaLibraryFilled } from '@kalimahapps/vue-icons'

const props = defineProps({
  data: {
    type: Array,
    default: () => []
  },
  folderName: {
    type: String,
    default: ''
  }
})

const settingDefaultPath = inject('settingDefaultPath')
const emit = defineEmits(['update:paths'])

const { showSuccess, showError } = createToastUtils()
const systemPaths = ref([])
const absolutePaths = ref([])
const nameImages = ref([])
const originalDurations = ref([])
const isDraggingFiles = ref(false)

// Create a dedicated ref for draggable to avoid readonly computed errors
const draggableItems = ref([])

// Utility functions
const isVideo = (path) => /\.(mp4|mov|avi|mkv|wmv|flv|webm)$/i.test(path)

// Filter valid files
const getValidFiles = (files) => {
  const validExtensions = /\.(mp4|mov|avi|mkv|wmv|flv|webm|jpg|jpeg|png|gif|webp|bmp|svg)$/i
  return files.filter((file) => validExtensions.test(file.name || file.path))
}

// Process a single file for a specific item
const processFileForItem = async (fileResult, originalIndex) => {
  if (!fileResult) return false

  try {
    // Check duration if it is a video and a template duration exists
    if (isVideo(fileResult.name) && typeof originalDurations.value[originalIndex] !== 'undefined') {
      await checkVideoDuration(fileResult, originalDurations.value[originalIndex])
    }
    updateFile(originalIndex, fileResult)
    return true
  } catch (error) {
    console.error('Error processing file:', error)
    return false
  }
}

// Process multiple files
const processMultipleFiles = async (files) => {
  let successCount = 0

  for (let i = 0; i < Math.min(files.length, draggableItems.value.length); i++) {
    const file = files[i]
    const itemToReplace = draggableItems.value[i]
    const originalIndex = findOriginalIndex(itemToReplace)

    if (originalIndex === -1) continue

    try {
      const fileResult = await window.api.readFile(file.path || file)
      if (await processFileForItem(fileResult, originalIndex)) {
        successCount++
      }
    } catch (error) {
      console.error(`Error processing file:`, error)
    }
  }

  if (successCount > 0) {
    showSuccess(`Successfully processed ${successCount} files`)
  }
}

// Computed to extract unique paths from materials.videos
const uniqueVideoPaths = computed(() => {
  if (!props.data || props.data.length === 0) return []

  const uniquePaths = []
  const seenPaths = new Set()

  props.data.forEach((item) => {
    if (item.path && !seenPaths.has(item.path)) {
      seenPaths.add(item.path)
      uniquePaths.push({
        ...item,
        originalIndex: props.data.findIndex((originalItem) => originalItem.path === item.path)
      })
    }
  })

  return uniquePaths
})

// Select multiple files to replace items
const handleFileClick = async () => {
  try {
    if (!window.api) {
      throw new Error('File reading API is not available. Please try again.')
    }

    const result = await window.api.openFileDialog({
      filters: [
        {
          name: 'Image/Video',
          extensions: [
            'jpg',
            'jpeg',
            'png',
            'gif',
            'webp',
            'bmp',
            'svg',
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

    const validFiles = getValidFiles(result.filePaths.map((path) => ({ path })))

    if (validFiles.length === 0) {
      showError('No valid image or video files found.')
      return
    }

    await processMultipleFiles(validFiles)
  } catch (error) {
    console.error('Error in file selection:', error)
    showError(`Error selecting files: ${error.message}`)
  }
}

// Get system file paths for unique paths
const getSystemPaths = async () => {
  try {
    const uniqueData = uniqueVideoPaths.value

    const paths = await Promise.all(
      uniqueData.map(async (item) => {
        // Normalize placeholder path before reading the file
        const normalizedPath = normalizePlaceholderPath(
          item.path,
          props.folderName,
          settingDefaultPath.value.templatePathInput
        )

        try {
          const result = await window.electron.invoke('read-file', normalizedPath)
          return result
            ? {
                base64: result.base64,
                absolutePath: result.path,
                name: result.name,
                originalPath: item.path // Store original path for lookup and replacement
              }
            : null
        } catch (error) {
          console.error(`Error reading file at path ${normalizedPath}:`, error)
          return null
        }
      })
    )

    systemPaths.value = paths.map((p) => p?.base64 || null)
    absolutePaths.value = paths.map((p) => p?.absolutePath || null)
    nameImages.value = paths.map((p) => p?.name || null)

    // Sync draggableItems with uniqueVideoPaths
    draggableItems.value = [...uniqueVideoPaths.value]

    // Emit with all paths (including duplicates)
    emitAllPaths()
  } catch (error) {
    console.error('Error getting system paths:', error)
    showError('Không thể lấy đường dẫn hệ thống')
  }
}

// Emit all paths (including duplicates)
const emitAllPaths = () => {
  try {
    if (!props.data || props.data.length === 0) {
      emit('update:paths', [], [])
      return
    }

    const nameMapping = {}
    const pathMapping = {}

    // Iterate through positions to create the mapping
    uniqueVideoPaths.value.forEach((oldUniqueItem, index) => {
      // oldUniqueItem.path is the OLD NAME at position `index`
      const oldPathKey = oldUniqueItem.path

      // Get the NEW item at the same `index` after drag-and-drop
      const newUniqueItem = draggableItems.value[index]
      if (!newUniqueItem) return

      // Find the ORIGINAL POSITION of the NEW item in the data arrays
      const indexOfNewItemInData = uniqueVideoPaths.value.findIndex(
        (item) => item.path === newUniqueItem.path
      )

      if (indexOfNewItemInData !== -1) {
        // Map the OLD NAME to the NEW DATA
        nameMapping[oldPathKey] =
          nameImages.value[indexOfNewItemInData] || newUniqueItem.name || 'unknown'
        pathMapping[oldPathKey] = absolutePaths.value[indexOfNewItemInData] || newUniqueItem.path
      }
    })

    // Apply the mapping to the entire original array
    const allPaths = []
    const allNames = []

    props.data.forEach((item) => {
      const newPath = pathMapping[item.path] || item.path
      const newName = nameMapping[item.path] || item.name || 'unknown'

      allPaths.push(newPath)
      allNames.push(newName)
    })

    emit('update:paths', allPaths, allNames)
  } catch (error) {
    console.error('Error in emitAllPaths:', error)
  }
}

// Update a file and replace all duplicate paths
const updateFile = (uniqueIndex, fileResult) => {
  const uniqueItem = uniqueVideoPaths.value[uniqueIndex]
  if (!uniqueItem) return

  // Update for the unique item
  systemPaths.value[uniqueIndex] = fileResult.base64
  absolutePaths.value[uniqueIndex] = fileResult.path
  nameImages.value[uniqueIndex] = fileResult.name

  // Emit all paths with the change
  emitAllPaths()
  showSuccess('File has been uploaded successfully')
}

// Validate video duration
const checkVideoDuration = (fileResult, templateDuration) => {
  return new Promise((resolve, reject) => {
    const tempVideo = document.createElement('video')
    tempVideo.src = `http://localhost:34567/?path=${encodeURIComponent(fileResult.path)}`
    tempVideo.preload = 'metadata'

    tempVideo.onloadedmetadata = () => {
      const newDuration = Number(tempVideo.duration) || 0
      tempVideo.remove()

      if (newDuration < templateDuration) {
        showError(
          `Thời gian video mới (${newDuration.toFixed(2)}s) phải lớn hơn hoặc bằng thời gian mẫu (${templateDuration.toFixed(2)}s)`,
        )
        reject(new Error('Duration too short'))
        return
      }

      resolve(newDuration)
    }

    tempVideo.onerror = () => {
      console.error('Error loading video metadata for comparison')
      tempVideo.remove()
      showError('Không thể đọc thông tin video')
      reject(new Error('Failed to load video metadata'))
    }
  })
}

const onUpload = async (event, uniqueIndex) => {
  try {
    if (!window.api) {
      throw new Error('File reading API is not available. Please try again.')
    }

    const result = await window.api.openFileDialog()
    if (result.canceled) return

    const fileResult = await window.api.readFile(result.filePaths[0])
    await processFileForItem(fileResult, uniqueIndex)
  } catch (error) {
    console.error('Error reading file:', error)
    showError('Không thể đọc file ảnh')
  }
}

const onLoadedMetadata = (event, uniqueIndex) => {
  const duration = Number(event.target.duration) || 0
  // Store the template duration when the component first mounts
  if (typeof originalDurations.value[uniqueIndex] === 'undefined') {
    originalDurations.value[uniqueIndex] = duration
  }
  // Emit to pass information to the parent component
  emitAllPaths()
}

// Handle file drop for the dedicated zone
const handleFileDragOver = (event) => {
  event.preventDefault()
  event.stopPropagation()
  isDraggingFiles.value = true
}

const handleFileDragLeave = (event) => {
  event.preventDefault()
  event.stopPropagation()
  isDraggingFiles.value = false
}

const handleFileDrop = async (event) => {
  event.preventDefault()
  event.stopPropagation()
  isDraggingFiles.value = false

  if (!window.api) {
    showError('File reading API is not available.')
    return
  }

  const validFiles = getValidFiles(Array.from(event.dataTransfer.files))

  if (validFiles.length === 0) {
    showError('No valid image or video files dropped.')
    return
  }

  await processMultipleFiles(validFiles)
}

// Find the index of an item in uniqueVideoPaths by its path
const findOriginalIndex = (item) => {
  return uniqueVideoPaths.value.findIndex((originalItem) => originalItem.path === item.path)
}

// Watch props to re-run getSystemPaths when data or folder changes
watch(
  [() => props.data, () => props.folderName],
  ([newData, newFolderName], [oldData, oldFolderName]) => {
    if (newData && newData.length > 0 && (newData !== oldData || newFolderName !== oldFolderName)) {
      getSystemPaths()
      originalDurations.value = []
    }
  },
  { immediate: true }
)
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- Drop Zone for Files -->
    <div
      v-if="draggableItems.length > 0"
      class="w-full bg-v1 rounded-xl border border-v2 border-dashed hover:border-main [&>div>div>svg]:hover:text-main p-6 transition-all duration-300  cursor-pointer"
      :class="
        isDraggingFiles
          ? 'border-main bg-v1 shadow-xl scale-[1.02]'
          : 'hover:border-gray-300'
      "
      @dragover="handleFileDragOver"
      @dragleave="handleFileDragLeave"
      @drop="handleFileDrop"
      @click="handleFileClick"
    >
      <div class="flex flex-col items-center gap-1">
        <div
          class=""
          :class="isDraggingFiles ?? ' '"
        >
        <ByUpload class="w-10 h-10 text-v2" />
        </div>
        <div class="text-center">
          <h3 class="text-lg font-bold transition-all duration-300">
            Drop or browse files
          </h3>
          <p class="text-xs transition-all duration-300 text-secondary">
            Drag & drop or click to replace items automatically
          </p>
        </div>
      </div>
    </div>

    <!-- Draggable Grid (unchanged) -->
    <div v-if="draggableItems.length > 0" class="w-full">
      <draggable
        v-model="draggableItems"
        class="grid grid-cols-3 gap-6"
        item-key="path"
        :animation="200"
        ghost-class="opacity-50"
        chosen-class="scale-105"
        drag-class="rotate-3"
        @end="emitAllPaths"
      >
        <template #item="{ element: item, index: uniqueIndex }">
          <div
            class="group relative bg-white rounded-xl shadow-sd-main border border-v2  hover:border-main transition-all duration-300 overflow-hidden"
          >
            <!-- Media Preview Container -->
            <div class="relative aspect-square ">
              <!-- Index Badge -->
              <div
                class="absolute top-2 left-2 bg-main text-white text-xs font-bold px-2 py-1 rounded-full  z-10"
              >
                {{ uniqueIndex + 1 }}
              </div>

              <!-- Image Preview -->
              <img
                v-if="
                  systemPaths[findOriginalIndex(item)] &&
                  !isVideo(nameImages[findOriginalIndex(item)])
                "
                :src="systemPaths[findOriginalIndex(item)]"
                alt="ảnh"
                class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
              />

              <!-- Video Preview -->
              <video
                v-else-if="
                  absolutePaths[findOriginalIndex(item)] &&
                  isVideo(nameImages[findOriginalIndex(item)])
                "
                :src="`http://localhost:34567/?path=${encodeURIComponent(absolutePaths[findOriginalIndex(item)])}`"
                controls
                playsinline
                preload="metadata"
                aria-label="Demo video"
                class="w-full h-full object-cover"
                @loadedmetadata="(event) => onLoadedMetadata(event, findOriginalIndex(item))"
                @error="
                  (event) =>
                    console.error('Video error:', event, absolutePaths[findOriginalIndex(item)])
                "
              >
                Trình duyệt của bạn không hỗ trợ video.
              </video>

              <!-- Placeholder for empty state -->
              <div
                v-else
                class="w-full h-full flex items-center justify-center"
              >
                <div class="text-center">
                  <BxUpload class="w-12 h-12 text-secondary mx-auto mb-2" />
                  <p class="text-xs text-gray-500">Chưa có file</p>
                </div>
              </div>

              <!-- File Type Indicator -->
              <div
                class="absolute bottom-2 right-2 bg-main text-white text-xs px-2 py-1 rounded-md backdrop-blur-sm"
              >
                {{ isVideo(nameImages[findOriginalIndex(item)]) ? 'VIDEO' : 'IMAGE' }}
              </div>
            </div>

            <!-- File Info & Actions -->
            <div class="p-3 space-y-2">
              <!-- File Name -->
              <div class="flex items-center py-2">
                <p
                  class=" font-medium  truncate"
                  :title="nameImages[findOriginalIndex(item)] || 'Chưa có tên file'"
                >
                  {{ nameImages[findOriginalIndex(item)] || 'Chưa có tên file' }}
                </p>
              </div>

              <!-- Upload Button -->
              <Button
                :label="`Chọn file ${uniqueIndex + 1}`"
                icon="pi pi-upload"
                class="w-full p-button-outlined p-button-sm hover:p-button-filled transition-all duration-200"
                @click="() => onUpload(null, findOriginalIndex(item))"
              />
            </div>

            <!-- Hover Overlay -->
            <div
              class="absolute inset-0 bg-[#01B9810D] opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
            />
          </div>
        </template>
      </draggable>

      <!-- Empty State -->
      <div v-if="draggableItems.length === 0" class="text-center py-12">
        <CaMediaLibraryFilled class="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <p class="text-gray-500 text-lg font-medium">Chưa có media files nào</p>
        <p class="text-gray-400 text-sm mt-1">Hãy chọn template để bắt đầu</p>
      </div>
    </div>
  </div>
</template>
