<script setup>
import { ref, computed, inject, onMounted } from 'vue'
import { createToastUtils } from '../utils/toastUtils'
import {
  AkFile,
  BxTimeFive,
  ChLightningBolt,
  AkCheck,
  UnFileExport,
  AkXSmall,
  ClSave,
  UiLoading
} from '@kalimahapps/vue-icons'
// Reactive data
const settingDefaultPath = inject('settingDefaultPath', { value: { targetPathInput: '' } })
const projects = ref([])
const isStopping = ref(false)
const stopRequested = ref(false)
const { showSuccess, showError, showWarning } = createToastUtils()
// Selected projects computed
const selectedProjects = computed(() => projects.value.filter((p) => p.selected))

// "Select All" functionality
const selectAll = ref(false)
const isAllSelected = computed(
  () => projects.value.length > 0 && projects.value.every((p) => p.selected)
)

const toggleAllSelections = () => {
  const newState = !isAllSelected.value
  projects.value.forEach((p) => (p.selected = newState))
}

onMounted(() => {
  loadProjects()
})

// Computed properties
const pendingCount = computed(() => {
  return projects.value.filter((p) => p.status === 'pending').length
})

const exportingCount = computed(() => {
  return projects.value.filter((p) => p.status === 'exporting').length
})

const completedCount = computed(() => {
  return projects.value.filter((p) => p.status === 'completed').length
})

const hasExportingProjects = computed(() => {
  return exportingCount.value > 0
})

// Methods
const getStatusClass = (status) => {
  const classes = {
    pending: 'bg-[#E9AE0A26] text-[#E9AE0A]',
    exporting: 'bg-[#1F79EE26] text-[#1F79EE]',
    completed: 'bg-[#10b9811A] text-main',
    failed: 'bg-[#E4343626] text-[#E43436]'
  }
  return classes[status] || classes.pending
}

const getStatusDotClass = (status) => {
  const classes = {
    pending: 'bg-yellow-400',
    exporting: 'bg-blue-400',
    completed: 'bg-green-400',
    failed: 'bg-red-400'
  }
  return classes[status] || classes.pending
}

const getStatusText = (status) => {
  const texts = {
    pending: 'Chờ xuất',
    exporting: 'Đang xuất',
    completed: 'Hoàn thành',
    failed: 'Lỗi'
  }
  return texts[status] || texts.pending
}

// Helpers for exporting flow to keep cognitive complexity low
const resolveTargets = () => {
  return selectedProjects.value.length > 0 ? selectedProjects.value : projects.value
}

const notifyNoTargets = () => {
  showError('Không có project nào để xuất')
}

const shouldEarlyStop = () => {
  if (stopRequested.value) {
    stopRequested.value = false
    return true
  }
  return false
}

const exportSingleProject = async (project) => {
  // Skip if already completed
  if (project.status === 'completed') return

  // Set the current project's status to 'exporting'
  project.status = 'exporting'

  try {
    // Invoke export for the current project
    const result = await window.electron.invoke('export-video-automation', {
      capcutPath: settingDefaultPath?.value?.capcutPathInput,
      inputText: [project.name]
    })

    // Check the result
    if (Array.isArray(result) && result.length > 0) {
      const item = result[0]
      project.status = item && item.error ? 'failed' : 'completed'
    } else {
      // If result format is unexpected, mark as completed (keep previous behavior)
      project.status = 'completed'
    }
  } catch (error) {
    // On export error, mark as failed
    project.status = 'failed'
  }
}

const toastSuccessIfAllCompleted = (targets) => {
  if (targets.length > 0 && targets.every((p) => p.status === 'completed')) {
    showSuccess('Các project đã chọn đã được xuất thành công')
  }
}

const exportAll = async () => {
  try {
    const targets = resolveTargets()
    if (targets.length === 0) return notifyNoTargets()

    for (const project of targets) {
      if (shouldEarlyStop()) break
      await exportSingleProject(project)
    }

    toastSuccessIfAllCompleted(targets)
  } catch (error) {
    console.error('Error during export process:', error)
  }
}

const stopAll = async () => {
  try {
    isStopping.value = true
    stopRequested.value = true

    // Stop all currently exporting projects
    const exportingProjects = projects.value.filter((p) => p.status === 'exporting')

    if (exportingProjects.length === 0) {
      return
    }

    showWarning(`Đang dừng ${exportingProjects.length} projects đang xuất...`, 'Đang dừng')
  } catch (error) {
    console.error('Lỗi khi dừng projects:', error)
  } finally {
    isStopping.value = false
  }
}

const loadProjects = async () => {
  try {
    const targetPath = settingDefaultPath?.value?.targetPathInput
    if (!targetPath) {
      return
    }

    // Read all entries under targetPath
    const items = await window.electron.invoke('read-directory', targetPath)

    const projectFolders = []

    // Check whether each entry is a directory
    for (const item of items) {
      const itemPath = `${targetPath}/${item}`
      const isDir = await window.electron.invoke('is-directory', itemPath)

      if (isDir) {
        // Check if it is a CapCut project (contains draft_content.json)
        try {
          const projectFiles = await window.electron.invoke('read-directory', itemPath)
          const hasDraftContent = projectFiles.some(
            (file) => file.toLowerCase() === 'draft_content.json'
          )

          if (hasDraftContent) {
            // Collect folder info
            projectFolders.push({
              name: item,
              path: itemPath,
              status: 'pending', // Default pending
              selected: false // Allow selecting for export
            })
          }
        } catch (error) {
          showError('Error loading projects')
        }
      }
    }

    // Update the projects list
    projects.value = projectFolders
  } catch (error) {
    showError('Error loading projects')
  }
}
</script>

<template>
  <div class="mx-auto space-y-4">
    <!-- Header -->

    <div class="">
      <h1 class="text-[1.25rem] font-bold">CapCut Export</h1>
      <p class="text-secondary">Manage video output from CapCut projects</p>
    </div>

    <!-- Stats Cards -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-8">
      <div class="bg-white rounded-[.9375rem] shadow-sd-main p-4">
        <div class="flex items-center">
          <div class="flex-shrink-0">
            <div class="w-10 h-10 bg-[#0000001A] rounded-lg flex items-center justify-center">
              <AkFile class="w-5 h-5" />
            </div>
          </div>
          <div class="ml-3">
            <p class="text-xs font-medium text-secondary">Tổng cộng</p>
            <p class="text-[1.25rem] font-bold">{{ projects.length }}</p>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-[.9375rem] shadow-sd-main p-4">
        <div class="flex items-center">
          <div class="flex-shrink-0">
            <div class="w-10 h-10 bg-[#E9AE0A26] rounded-lg flex items-center justify-center">
              <BxTimeFive class="w-5 h-5 text-[#E9AE0A]" />
            </div>
          </div>
          <div class="ml-3">
            <p class="text-xs font-medium text-secondary">Chờ xuất</p>
            <p class="text-[1.25rem] font-bold">{{ pendingCount }}</p>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-[.9375rem] shadow-sd-main p-4">
        <div class="flex items-center">
          <div class="flex-shrink-0">
            <div class="w-10 h-10 bg-[#1F79EE26] rounded-lg flex items-center justify-center">
              <ChLightningBolt class="w-5 h-5 text-[#1F79EE]" />
            </div>
          </div>
          <div class="ml-3">
            <p class="text-xs font-medium text-secondary">Đang xuất</p>
            <p class="text-[1.25rem] font-bold">{{ exportingCount }}</p>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-[.9375rem] shadow-sd-main p-4">
        <div class="flex items-center">
          <div class="flex-shrink-0">
            <div class="w-10 h-10 bg-[#01B9811A] rounded-lg flex items-center justify-center">
              <AkCheck class="w-5 h-5 text-main" />
            </div>
          </div>
          <div class="ml-3">
            <p class="text-xs font-medium text-secondary">Hoàn thành</p>
            <p class="text-[1.25rem] font-bold">{{ completedCount }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Projects List -->
    <div class="space-y-4">
      <div class="flex items-center justify-between mt-8">
        <h2 class="text-[1rem] font-bold">Danh sách Projects</h2>
        <div class="flex space-x-3">
          <button
            @click="exportAll"
            class="bg-main hover:bg-[#00A275] text-white px-3 py-2 rounded-lg font-medium transition-all duration-200 flex items-center"
          >
            <UnFileExport class="w-4 h-4 mr-0.5" />
            <span>Xuất</span>
          </button>
          <button
            @click="stopAll"
            :disabled="isStopping || !hasExportingProjects"
            class="bg-[#E43436] hover:bg-red-600 disabled:bg-red-400 text-white px-3 py-2 rounded-lg font-medium transition-all duration-200 flex items-center disabled:cursor-not-allowed"
          >
            <AkXSmall v-if="!isStopping" class="w-4 h-4 mr-0.5" />
            <span>{{ isStopping ? 'Đang dừng...' : 'Dừng tất cả' }}</span>
          </button>
        </div>
      </div>

      <!-- Projects Table -->
      <div class="bg-white rounded-[.9375rem] shadow-sd-main px-4 py-6">
        <table
          aria-label="Danh sách trạng thái xuất project"
          class="min-w-full divide-y divide-gray-100 table-fixed"
        >
          <thead class="font-medium text-left sticky top-0 bg-white z-10">
            <tr class="!flex">
              <th class="p-3 w-[60px] flex items-center">
                <input
                  type="checkbox"
                  :checked="isAllSelected"
                  @change="toggleAllSelections"
                  class="w-4 h-4 accent-green-600 cursor-pointer"
                />
              </th>
              <th class="p-3 w-[calc(100%-180px)]">Tên Project</th>
              <th class="p-3 w-[200px]">Trạng thái</th>
            </tr>
          </thead>
          <tbody
            class="divide-y divide-gray-100 max-h-[550px] overflow-y-auto block"
            style="margin-right: -6px"
          >
            <tr
              v-for="project in projects"
              :key="project.name"
              class="hover:bg-gray-50 transition-colors duration-200"
            >
              <td class="p-3 w-[60px]">
                <input
                  type="checkbox"
                  v-model="project.selected"
                  class="w-4 h-4 accent-green-600 cursor-pointer"
                />
              </td>
              <td class="p-3 w-[calc(100%-180px)]">
                <div class="flex items-center justify-between">
                  <div class="flex items-center">
                    <div class="flex-shrink-0 h-10 w-10">
                      <div
                        class="h-10 w-10 rounded-lg bg-[#01b9811a] flex items-center justify-center"
                      >
                        <ClSave class="w-5 h-5 text-main" />
                      </div>
                    </div>
                    <div class="ml-3">
                      <div class="font-semibold mb-0.5">{{ project.name }}</div>
                      <div class="text-xs">{{ project.path }}</div>
                    </div>
                  </div>
                </div>
              </td>
              <td class="p-3 whitespace-nowrap w-[200px]">
                <div class="flex items-center space-x-3">
                  <span
                    :class="getStatusClass(project.status)"
                    class="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium"
                  >
                    <span class="inline-flex items-center mr-2">
                      <UiLoading v-if="project.status === 'exporting'" class="animate-spin" />
                      <span
                        v-else
                        :class="getStatusDotClass(project.status)"
                        class="w-1.5 h-1.5 rounded-full"
                      ></span>
                    </span>
                    {{ getStatusText(project.status) }}
                  </span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Empty State -->
      <div v-if="projects.length === 0" class="text-center py-12">
        <div
          class="w-16 h-16 mx-auto bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mb-4"
        >
          <ClSave class="w-8 h-8 text-gray-400" />
        </div>
        <h3 class="text-lg font-semibold text-gray-900 mb-1">Không có project nào</h3>
        <p class="text-sm text-gray-500">Hãy chọn đường dẫn chứa các project CapCut</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Sticky header styles */
table thead {
  position: sticky;
  top: 0;
  z-index: 10;
  background-color: white; /* Ensure header background is solid */
}

/* Ensure tbody has scrollbar */
tbody::-webkit-scrollbar {
  width: 6px;
}

tbody::-webkit-scrollbar-track {
  background: transparent;
}

tbody::-webkit-scrollbar-thumb {
  background-color: var(--color-v2);
  border-radius: 3px;
}

table thead,
table tbody,
table thead tr {
  display: block;
}

table tr {
  display: table;
  width: 100%;
  table-layout: fixed;
}

table thead th {
  padding-right: 12px;
}
</style>
