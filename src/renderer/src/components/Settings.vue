<script setup>
import { inject } from 'vue'
const emit = defineEmits(['close'])
const settingDefaultPath = inject('settingDefaultPath')
import { AnOutlinedFolderOpen } from '@kalimahapps/vue-icons'

const browseDefaultPathButton = () => {
  if (window.electron) {
    window.electron.send('select-folder', { inputId: settingDefaultPath.value.defaultPathInput })
  } else {
    alert('This feature requires Electron to work with the file system.')
  }
}

const browseTargetPathButton = () => {
  if (window.electron) {
    window.electron.send('select-folder', { inputId: settingDefaultPath.value.targetPathInput })
  } else {
    alert('This feature requires Electron to work with the file system.')
  }
}

const browseTemplatePathButton = () => {
  if (window.electron) {
    window.electron.send('select-folder', { inputId: settingDefaultPath.value.templatePathInput })
  } else {
    alert('This feature requires Electron to work with the file system.')
  }
}

const browseEffectPathButton = () => {
  if (window.electron) {
    window.electron.send('select-folder', { inputId: settingDefaultPath.value.effectPathInput })
  } else {
    alert('This feature requires Electron to work with the file system.')
  }
}

const browseCapcutPathButton = () => {
  if (window.electron) {
    window.electron.send('select-folder', { inputId: settingDefaultPath.value.capcutPathInput })
  } else {
    alert('This feature requires Electron to work with the file system.')
  }
}

if (window.electron) {
  window.electron.receive('folder-selected', function (data) {
    const { path, inputId } = data

    if (inputId === settingDefaultPath.value.defaultPathInput) {
      localStorage.setItem('defaultPath', path)
      settingDefaultPath.value.defaultPathInput = path
    } else if (inputId === settingDefaultPath.value.targetPathInput) {
      localStorage.setItem('targetPath', path)
      settingDefaultPath.value.targetPathInput = path
    } else if (inputId === settingDefaultPath.value.templatePathInput) {
      localStorage.setItem('templatePath', path)
      settingDefaultPath.value.templatePathInput = path
    } else if (inputId === settingDefaultPath.value.effectPathInput) {
      localStorage.setItem('effectPath', path)
      settingDefaultPath.value.effectPathInput = path
    } else if (inputId === settingDefaultPath.value.capcutPathInput) {
      localStorage.setItem('capcutPath', path + '\\CapCut.exe')
      settingDefaultPath.value.capcutPathInput = path + '\\CapCut.exe'
    }
  })
}
</script>

<template>
  <div class="w-[850px] min-w-[500px]">
    <div class="mb-4">
      <h2 class="font-medium  mb-1">Default Setting Path</h2>
      <div class="space-y-3">
        <div class="flex items-center gap-3">
          <input
            type="text"
            :value="settingDefaultPath.defaultPathInput"
            readonly
            class="flex-1 py-2 px-3  border border-v2 rounded-lg  focus:outline-none focus:ring-1 focus:ring-main focus:border-transparent"
          />
          <button
            @click="browseDefaultPathButton"
            class="px-3 py-1.5 bg-main text-white rounded-lg hover:bg-[#00A275] transition-colors cursor-pointer"
          >
            <AnOutlinedFolderOpen class="w-5 h-6" />
          </button>
        </div>
      </div>
    </div>

    <div class="mb-4">
      <h2 class="font-medium  mb-1">Target Setting Path</h2>
      <div class="space-y-3">
        <div class="flex items-center gap-3">
          <input
            type="text"
            :value="settingDefaultPath.targetPathInput"
            readonly
            class="flex-1 py-2 px-3  border border-v2 rounded-lg  focus:outline-none focus:ring-1 focus:ring-main focus:border-transparent"
          />
          <button
            class="px-3 py-1.5 bg-main text-white rounded-lg hover:bg-[#00A275] transition-colors cursor-pointer"
            @click="browseTargetPathButton"
          >
            <AnOutlinedFolderOpen class="w-5 h-6" />
          </button>
        </div>
      </div>
    </div>

    <div class="mb-4">
      <h2 class="font-medium  mb-1">Template Setting Path</h2>
      <div class="space-y-3">
        <div class="flex items-center gap-3">
          <input
            type="text"
            :value="settingDefaultPath.templatePathInput"
            readonly
            class="flex-1 py-2 px-3  border border-v2 rounded-lg  focus:outline-none focus:ring-1 focus:ring-main focus:border-transparent"
          />
          <button
            @click="browseTemplatePathButton"
            class="px-3 py-1.5 bg-main text-white rounded-lg hover:bg-[#00A275] transition-colors cursor-pointer"
          >
            <AnOutlinedFolderOpen class="w-5 h-6" />
          </button>
        </div>
      </div>
    </div>

    <div class="mb-4">
      <h2 class="font-medium  mb-1">Effect Setting Path</h2>
      <div class="space-y-3">
        <div class="flex items-center gap-3">
          <input
            type="text"
            :value="settingDefaultPath.effectPathInput"
            readonly
            class="flex-1 py-2 px-3  border border-v2 rounded-lg  focus:outline-none focus:ring-1 focus:ring-main focus:border-transparent"
          />
          <button
            @click="browseEffectPathButton"
            class="px-3 py-1.5 bg-main text-white rounded-lg hover:bg-[#00A275] transition-colors cursor-pointer"
          >
            <AnOutlinedFolderOpen class="w-5 h-6" />
          </button>
        </div>
      </div>
    </div>

    <div class="mb-4">
      <h2 class="font-medium  mb-1">CapCut Setting Path</h2>
      <div class="space-y-3">
        <div class="flex items-center gap-3">
          <input
            type="text"
            :value="settingDefaultPath.capcutPathInput"
            readonly
            class="flex-1 py-2 px-3  border border-v2 rounded-lg  focus:outline-none focus:ring-1 focus:ring-main focus:border-transparent"
          />
          <button
            @click="browseCapcutPathButton"
            class="px-3 py-1.5 bg-main text-white rounded-lg hover:bg-[#00A275] transition-colors cursor-pointer"
          >
            <AnOutlinedFolderOpen class="w-5 h-6" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
