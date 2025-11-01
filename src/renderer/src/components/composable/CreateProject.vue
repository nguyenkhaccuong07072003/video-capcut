<script setup>
import { ref, inject } from 'vue'
import createCapcutProject from '../../data/createCapcutProject'
import { createToastUtils } from '../../utils/toastUtils'

const { showSuccess, showError } = createToastUtils()
const projectName = ref('')
const settingDefaultPath = inject('settingDefaultPath')
const currentProject = inject('currentProject')

const createProject = () => {
  const name = projectName.value.trim()
  if (!name) {
    showError('Project name is required')
    return
  }

  const defaultPath =
    localStorage.getItem('defaultPath') || settingDefaultPath.value.defaultPathInput
  const targetPath = localStorage.getItem('targetPath') || settingDefaultPath.value.targetPathInput

  if (window.electron && window.electron.getPlatform() === 'win32') {
    // For Windows, use backslash separator

    currentProject.value.path = targetPath + '\\' + name
  } else {
    // For other platforms, use forward slash

    currentProject.value.path = targetPath + '/' + name
  }

  if (window.electron) {
    createCapcutProject(name, defaultPath, targetPath)

    window.electron.receive('project-created', function (data) {
      const { success, message } = data
      if (success) {
        showSuccess(message)
        currentProject.value.name = name
      } else {
        showError(message)
        currentProject.value.name = ''
        currentProject.value.path = ''
      }
    })
  }
}
</script>

<template>
  <form class="flex gap-4 items-center  pb-6" @submit.prevent="createProject">
    <div>
      <h3 class="text-[1rem] font-medium ">Project Name:</h3>
    </div>
    <div class="w-80">
      <input
        type="text"
        v-model="projectName"
        class="w-full px-4 py-2 rounded-lg border border-v2 bg-white focus:outline-none focus:border-none focus:ring-1 focus:ring-main"
        placeholder="Enter project name..."
      />
    </div>
    <div>
      <button
        class="bg-main hover:bg-[#00A275] font-medium text-white h-10 py-2 rounded-lg px-4  "
        type="submit"
      >
        Create Project
      </button>
    </div>
  </form>
</template>
