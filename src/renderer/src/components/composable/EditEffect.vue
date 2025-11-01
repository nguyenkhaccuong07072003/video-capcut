<script setup>
import { ref, inject } from 'vue'
import {
  AnOutlinedFolderOpen,
  McDelete2Line,
  ClEditPencil01,
  LuSave,
  AnOutlinedWarning
} from '@kalimahapps/vue-icons'
import Dialog from 'primevue/dialog'

const props = defineProps({
  effect: {
    type: Object,
    required: true
  },
  type: {
    type: String,
    required: true
  }
})

const saveEffect = inject('saveEffect')
const deleteEffect = inject('handleDeleteEffect')

const isHovered = ref(false)

const id = ref('')

const isShowDialog = ref(false)
const isShowDeleteEffect = ref(false)

if (props.effect.effect_id) {
  id.value = props.effect.effect_id
} else if (props.effect.id) {
  id.value = props.effect.id
}

const handleSaveEffect = () => {
  isShowDialog.value = false
  saveEffect(props.type)
}

const handleChooseFile = () => {
  if (window.electron) {
    window.electron.send('select-folder', { inputId: props.effect.path })
  } else {
    alert('This feature requires Electron to work with the file system.')
  }

  if (window.electron) {
    window.electron.receive('folder-selected', function (data) {
      const { path, inputId } = data

      if (inputId === props.effect.path) {
        props.effect.path = path
      }
    })
  }
}

const handleDeleteEffect = () => {
  isShowDeleteEffect.value = false
  deleteEffect(props.effect, props.type)
}
</script>

<template>
  <div class="relative">
    <div
      class="flex items-center justify-between pl-6 border-b-[0.5px] border-gray-100 py-3 hover:bg-gray-50 transition-colors duration-300"
      :class="{ 'bg-gray-300': isHovered }"
    >
      <div>
        <h3>Tên: {{ effect.name }}</h3>
      </div>

      <div class="flex items-center gap-1">
        <div
          class="hover:bg-[#E9AE0A1A] w-9 h-9 flex items-center justify-center text-[#E9AE0A] rounded-full cursor-pointer"
          @click="isShowDialog = true"
        >
          <ClEditPencil01 class="w-5 h-5" />
        </div>
        <Dialog
          v-model:visible="isShowDialog"
          modal
          :header="`Edit `"
          :style="{ width: '40rem' }"
          :closable="true"
        >
          <div class="mb-2">
            <p class="font-medium mb-1">Tên:</p>
            <input type="text" class="w-full border rounded-lg px-3 py-2" v-model="effect.name" />
          </div>

          <div class="mb-2">
            <p class="font-medium mb-1">ID:</p>
            <input type="text" class="w-full border rounded-lg px-3 py-2" v-model="id" readonly />
          </div>

          <div class="mb-2">
            <p class="font-medium mb-1">Path:</p>
            <div class="flex items-center gap-2">
              <input
                type="text"
                class="w-full border rounded-lg px-3 py-2"
                v-model="effect.path"
                readonly
              />
              <div
                class="bg-main hover:bg-[#00A275] text-white px-3 py-2.5 rounded-lg cursor-pointer"
                @click="handleChooseFile"
              >
                <AnOutlinedFolderOpen class="w-4 h-4" />
              </div>
            </div>
          </div>

          <div class="flex justify-end gap-2 mt-4">
            <div
              class="bg-main hover:bg-[#00A275] text-white px-4 py-2 rounded-md cursor-pointer"
              @click="handleSaveEffect"
            >
              Lưu
            </div>
          </div>
        </Dialog>
        <div
          class="hover:bg-[#E434360D] w-9 h-9 flex justify-center items-center text-[#E43436] rounded-full cursor-pointer"
          @click="isShowDeleteEffect = true"
        >
          <McDelete2Line class="w-5 h-5" />
        </div>
      </div>
    </div>
  </div>
  <Dialog
    v-model:visible="isShowDeleteEffect"
    modal
    :header="`Delete Effect`"
    :style="{ width: '40rem' }"
    class="!rounded-[.9375rem] !shadow-sd-main !border-none !text-primary [&_.p-dialog-title]:!text-lg [&_.p-dialog-header]:!pb-2"
  >
    <div class="flex items-center gap-3 mb-4">
      <AnOutlinedWarning class="w-5 h-5 text-[#E43436]" />
      <div>
        <p class="font-medium text-primary">Are you sure you want to delete uploaded content?</p>
        <p class="text-secondary text-xs mt-1">This action cannot be undone</p>
      </div>
    </div>
    <div class="flex justify-end gap-2 mt-4">
      <button
        class="px-3 py-2 text-white bg-main hover:bg-[#00A275] rounded-lg transition-colors"
        @click="isShowDeleteEffect = false"
      >
        Hủy
      </button>
      <button
        class="bg-[#E43436] text-white px-3 py-2 rounded-lg hover:bg-red-600 transition-colors"
        @click="handleDeleteEffect"
      >
        Xóa
      </button>
    </div>
  </Dialog>
</template>
