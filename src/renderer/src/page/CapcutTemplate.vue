<script setup>
import {
  BxSearch,
  BxSolidFolderOpen,
  CgSync,
  LuFileInput,
  MdRoundSlowMotionVideo,
  PhBoldExport,
  BxChevronLeft,
  BxChevronRight
} from '@kalimahapps/vue-icons'
import { inject, ref, onMounted, computed } from 'vue'
import { createToastUtils } from '../utils/toastUtils'
import HandleTemplate from '../components/composable/HandleTemplate.vue'
import createCapcutProject from '../data/createCapcutProject'
import Dialog from 'primevue/dialog'

const { showSuccess, showError, showWarning } = createToastUtils()
const settingDefaultPath = inject('settingDefaultPath')
const draftData = ref(null)
const folderName = ref(null)
const projectName = ref(null)
const absolutePaths = ref([])
const nameImages = ref([])
const items = ref([])
const showDialog = ref(false)
const currentPage = ref(1)
const itemsPerPage = ref(6)
const searchTemplate = ref('')
const folderNameTemplate = ref(null)

onMounted(() => {
  readTemplateFiles()
})

const readTemplateFiles = async () => {
  try {
    if (!settingDefaultPath.value.templatePathInput) {
      showError('No template path specified')
      return
    }

    // Send the template path to Electron to read the file list
    const files = await window.electron.invoke(
      'read-directory',
      settingDefaultPath.value.templatePathInput
    )

    // Group templates by the part after the underscore (_)
    const groupedTemplates = {}
    for (const file of files) {
      const parts = file.split('_')
      if (parts.length > 1) {
        const category = parts[1] // Take the part after the underscore
        if (!groupedTemplates[category]) {
          groupedTemplates[category] = []
        }

        // Ask Electron to inspect the folder and find a representative image
        const folderInfo = await window.electron.invoke('get-folder-info', {
          basePath: settingDefaultPath.value.templatePathInput,
          folderName: file
        })

        groupedTemplates[category].push({
          name: file,
          icon: folderInfo?.imagePath || null
        })
      }
    }

    // Transform into a menu structure
    items.value = Object.entries(groupedTemplates)
      .sort(([a], [b]) => a.localeCompare(b)) // Sort categories A–Z
      .map(([category, templates]) => ({
        label: category,
        items: templates
          .sort((a, b) => a.name.localeCompare(b.name)) // Sort templates within category A–Z
          .map((template) => ({
            label: template.name,
            icon: template.icon,
            template: {
              type: 'template',
              name: template.name,
              path: template.name
            }
          }))
      }))

    searchTemplate.value = ''
  } catch (error) {
    console.error('Error reading template files:', error)
    showError('Không thể đọc file template')
  }
}

const handlePathsUpdate = (paths, names) => {
  absolutePaths.value = paths
  nameImages.value = names
}

const handleUploadTemplate = async (type) => {
  if (absolutePaths.value.length === 0) {
    showError('Không có đường dẫn')
    return
  }

  if (!projectName.value || projectName.value.trim() === '') {
    showError('Không có tên project')
    return
  }

  // 1. Create the project first
  const result = await createCapcutProject(
    projectName.value,
    settingDefaultPath.value.defaultPathInput,
    settingDefaultPath.value.targetPathInput
  )

  if (!result.success) {
    showError(result.message)
    return
  }

  // 2. Send data via IPC so the main process can handle the template
  const newProjectPath =
    window.electron.getPlatform() === 'win32'
      ? settingDefaultPath.value.targetPathInput + '\\' + projectName.value
      : settingDefaultPath.value.targetPathInput + '/' + projectName.value

  // Create a single payload object and sanitize it completely to remove Vue reactivity
  const payload = {
    draftData: draftData.value,
    absolutePaths: absolutePaths.value,
    nameImages: nameImages.value,
    projectPath: newProjectPath,
    folderNameTemplate: folderNameTemplate.value,
    templatePathInput: settingDefaultPath.value.templatePathInput
  }

  window.electron.send('transform-template', JSON.parse(JSON.stringify(payload)))

  // 3. Listen for the result
  window.electron.receive('transform-template-result', async ({ success, message }) => {
    if (!success) {
      showError(message)
      return
    }

    showSuccess('Create project successfully')
    showDialog.value = false

    if (type === 'now') {
      showWarning('Automation creating...')
      const exportResult = await window.electron.invoke('export-video-automation', {
        capcutPath: settingDefaultPath.value?.capcutPathInput,
        inputText: [projectName.value]
      })

      if (
        Array.isArray(exportResult) &&
        exportResult.length > 0 &&
        exportResult[0].result &&
        exportResult[0].result.success
      ) {
        showSuccess('Exported successfully')
        await window.electron.invoke('delete-project', {
          projectPath: settingDefaultPath.value.targetPathInput,
          projectName: projectName.value
        })
      } else {
        showError('Export failed')
      }
    }
    projectName.value = null
  })
}

const handlePreviewTemplate = async (item) => {
  const result = await window.electron.invoke('play-video', {
    basePath: settingDefaultPath.value.templatePathInput,
    folderName: item.path
  })
  if (result.success) {
    showSuccess(result.message)
  } else {
    showError(result.message)
  }
}

const handleUseTemplate = async (item) => {
  try {
    const filePath =
      settingDefaultPath.value.templatePathInput + '/' + item.path + '/draft_content.json'
    const content = await window.electron.invoke('read-text-file', filePath)

    // Parse JSON content before assigning
    const data = JSON.parse(content)
    draftData.value = data
    folderName.value = item.path
    showDialog.value = true
    projectName.value = null
    folderNameTemplate.value = item.name
  } catch (error) {
    console.error('Error loading template:', error)
    showError('Không thể tải template: ' + error.message)
  }
}

// Computed properties for pagination
const totalPages = computed(() => Math.ceil(items.value.length / itemsPerPage.value))

const paginatedItems = computed(() => {
  const startIndex = (currentPage.value - 1) * itemsPerPage.value
  const endIndex = startIndex + itemsPerPage.value
  return items.value.slice(startIndex, endIndex)
})

const goToPage = (page) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
  }
}

const handleSearchTemplate = () => {
  items.value = items.value.filter((item) =>
    item.label.toLowerCase().includes(searchTemplate.value.toLowerCase())
  )
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="">
      <h1 class="text-[1.25rem] font-bold">Capcut Template</h1>
      <p class=" text-secondary">Create and export custom video projects with ease</p>
    </div>
    <form
      class="w-100 flex items-center justify-center gap-2"
      @submit.prevent="handleSearchTemplate"
    >
      <input
        type="text"
        class="w-80 py-2 px-3 border border-v2 rounded-lg focus:outline-none focus:border-none focus:ring-1 focus:ring-main"
        placeholder="Search template"
        v-model="searchTemplate"
      />
      <button
        class="w-[39px] aspect-square flex items-center justify-center border border-[#1F79EE] bg-[#1F79EE] text-white hover:bg-blue-600 rounded-lg"
        type="submit"
      >
        <BxSearch class="w-5 h-5" />
      </button>
    </form>

    <div class="flex justify-center">
      <div
        class="px-3 py-2 bg-main text-white hover:bg-[#00A275] rounded-lg cursor-pointer flex items-center gap-1 select-none"
        @click="readTemplateFiles"
      >
        <CgSync class="w-4 h-4" />
        <span class="font-medium">Làm mới mẫu</span>
      </div>
    </div>

    <div v-if="items.length > 0" class="w-full mx-auto !mt-7">
      <div class="w-fit mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <div
          v-for="(category,index) in paginatedItems"
          :key="category.label"
          class="bg-white w-[350px] rounded-lg shadow-sd-main overflow-hidden hover:shadow-md transition-all duration-300"
        >
          <!-- Category Header -->
          <div class="bg-main p-3">
            <div class="flex items-center justify-between">
              <h3 class="text-white font-semibold">{{ category.label }}</h3>
              <div class="bg-white w-6 h-6 rounded-full flex items-center justify-center">
                <span class="text-main text-xs font-semibold"> {{ (currentPage - 1) * itemsPerPage + index + 1 }}</span>
              </div>
            </div>
          </div>

          <!-- Templates List -->
          <div class="p-3">
            <div
              class=""
              :class="category.items.length > 3 ? 'max-h-52 overflow-y-auto' : ''"
            >
              <div
                v-for="template in category.items"
                :key="template.label"
                class="group bg-white rounded-lg p-3 hover:bg-[#01B9810D] transition-all duration-200 border border-v2 hover:border-main"
              >
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <div class="">
                    <div class="c-img w-16 h-[2.625rem] [&>img]:rounded-lg">
                      <img
                        v-if="template.icon"
                        :src="template.icon"
                        class=""
                        :alt="template.label"
                      />
                      <div
                        v-else
                        class="w-full h-full bg-gradient-to-br from-slate-300 to-slate-400 flex items-center justify-center"
                      >
                        <MdRoundSlowMotionVideo class="w-4 h-4 text-slate-600" />
                      </div>
                    </div>
                  </div>

                  <!-- Template Info -->
                  <div class="">
                    <h4
                      class="font-semibold  truncate group-hover:text-main transition-colors"
                      :title="template.label"
                    >
                      {{ template.label }}
                    </h4>
                    <p class="">Template</p>
                  </div>
                  </div>
                  <!-- Template Thumbnail -->
                 

                  <!-- Action Buttons -->
                  <div class="flex items-center gap-1 ">
                    <button
                      class="w-7 h-7 flex justify-center items-center text-[#E43436] hover:bg-red-50 rounded-full transition-all duration-200 cursor-pointer"
                      @click.stop="handlePreviewTemplate(template.template)"
                      title="Preview Template"
                    >
                      <MdRoundSlowMotionVideo class="w-4 h-4" />
                    </button>
                    <button
                      class="w-7 h-7 flex justify-center items-center text-main hover:bg-green-100 rounded-full transition-all duration-200 cursor-pointer"
                      @click.stop="handleUseTemplate(template.template)"
                      title="Use Template"
                    >
                      <LuFileInput class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Pagination Controls -->
      <div v-if="totalPages > 1" class="flex justify-center items-center gap-2 mt-8">
        <button
          class="px-3 py-2 text-slate-600 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          :disabled="currentPage === 1"
          @click="goToPage(currentPage - 1)"
        >
          <BxChevronLeft class="w-5 h-5" />
        </button>

        <div class="flex items-center gap-1">
          <button
            v-for="page in totalPages"
            :key="page"
            class="px-3 py-2 text-sm font-medium rounded-md transition-all duration-200"
            :class="
              page === currentPage
                ? 'bg-blue-500 text-white border border-blue-500'
                : 'text-slate-600 bg-white border border-slate-300 hover:bg-slate-50'
            "
            @click="goToPage(page)"
          >
            {{ page }}
          </button>
        </div>

        <button
          class="px-3 py-2 text-slate-600 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          :disabled="currentPage === totalPages"
          @click="goToPage(currentPage + 1)"
        >
          <BxChevronRight class="w-5 h-5" />
        </button>
      </div>
    </div>

    <Dialog
      v-model:visible="showDialog"
      modal
      :style="{ width: '60vw', maxWidth: '800px' }"
      class="template-dialog"
    >
      <template #header>
        <div class="flex items-center gap-2">
          <div
            class="w-9 h-9 bg-main rounded-lg flex items-center justify-center"
          >
            <MdRoundSlowMotionVideo class="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 class="text-base font-bold ">Template Details</h2>
            <p class="text-xs text-secondary">Configure your project settings</p>
          </div>
        </div>
      </template>

      <div class="space-y-4">
        <!-- Template Info Section -->
        <div
          v-if="folderName !== null"
          class=" rounded-lg p-3 border border-v2"
        >
          <div class="flex items-center gap-2">
            <div class="w-7 h-7 bg-[#01B9811A] rounded-lg flex items-center justify-center">
              <BxSolidFolderOpen class="w-4 h-4 text-main" />
            </div>
            <div class="flex-1">
              <label class=" font-medium ">Template Name</label>
              <p class=" ">{{ folderName }}</p>
            </div>
          </div>
        </div>

        <!-- Project Name Section -->
        <div
          v-if="draftData !== null"
          class="rounded-lg p-3 border border-v2"
        >
          <div class="flex items-center gap-2 mb-3">
            <div class="w-7 h-7 bg-[#01B9811A] rounded-lg flex items-center justify-center">
              <LuFileInput class="w-4 h-4 text-main" />
            </div>
            <div>
              <h3 class=" font-semibold ">Project Configuration</h3>
              <p class="">Set your project name and customize content</p>
            </div>
          </div>

         
            <div>
              <label class=" font-medium  mb-1 block">Project Name</label>
              <input
                type="text"
                class="w-full py-2 px-3 border outline-none border-v2 rounded-md focus:ring-1 focus:ring-main focus:border-none transition-all duration-200 placeholder-secondary "
                placeholder="Enter your project name..."
                v-model="projectName"
              />
            </div>
        </div>

        <!-- Template Content Section -->
        <div
          v-if="draftData !== null"
          class="rounded-lg p-3 border border-v2"
        >
          <div class="flex items-center gap-2 ">
            <div class="w-7 h-7 bg-[#01B9811A] rounded-lg flex items-center justify-center">
              <MdRoundSlowMotionVideo class="w-4 h-4 text-main" />
            </div>
            <div>
              <h3 class="font-semibold ">Template Content</h3>
              <p class="">Customize videos and images for your project</p>
            </div>
          </div>

          <div class=" rounded-md mt-3">
            <HandleTemplate
              :data="draftData?.materials?.videos || []"
              :folderName="folderName"
              @update:paths="handlePathsUpdate"
            />
          </div>
        </div>
      </div>

      <template #footer>
        <div class="flex justify-end gap-2 pt-3 ">
          <button
            class="px-3 py-2  bg-slate-100 hover:bg-slate-200 rounded-md font-medium transition-all duration-200 "
            @click="showDialog = false"
          >
            Cancel
          </button>
          <button
            class="px-3 py-2 bg-main hover:bg-[#00A275] text-white rounded-md font-medium flex items-center gap-1 transition-all duration-200 "
            @click="handleUploadTemplate('now')"
          >
            <PhBoldExport class="w-4 h-4" />
            Export now
          </button>
          <button
            class="px-3 py-2 bg-[#1F79EE] hover:bg-[#115FC4] text-white rounded-md font-medium flex items-center gap-1 transition-all duration-200 shadow-lg hover:shadow-xl text-sm cursor-pointer"
            @click="handleUploadTemplate('later')"
          >
            <PhBoldExport class="w-4 h-4" />
            Export later
          </button>
        </div>
      </template>
    </Dialog>
  </div>
</template>
