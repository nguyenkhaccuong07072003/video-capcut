<script setup>
import {
  PhMagicWand,
  MdRoundAnimation,
  McDelete2Line,
  CgArrowLongRightC,
  CgArrowLongLeftC,
  ClArrowReload02
} from '@kalimahapps/vue-icons'

import { ref, onMounted, watch } from 'vue'
import ButtonSelect from './ButtonSelect.vue'
import SelectList from './SelectList.vue'
import Popover from 'primevue/popover'
import { createToastUtils } from '../utils/toastUtils'

const { showError } = createToastUtils()

const props = defineProps({
  data: {
    type: Object,
    required: true
  },
  index: {
    type: Number,
    required: true
  }
})

const effects = ref([])
const animations = ref({})
const isShowEffect = ref()
const isShowAnimationIn = ref(false)
const isShowAnimationOut = ref(false)
const isShowAnimationCombo = ref(false)

const emit = defineEmits(['remove'])

const isImageFile = (fileName) => {
  const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp']
  const extension = fileName.slice(fileName.lastIndexOf('.')).toLowerCase()
  return imageExtensions.includes(extension)
}

const isVideo = (fileName) => {
  return /\.(mp4|mov|avi|mkv|wmv|flv|webm)$/i.test(fileName)
}

const videoUrl = ref('')

onMounted(async () => {
  try {
    // Đọc file effect.json bằng electron
    const effectData = await window.electron.invoke(
      'read-effect-module',
      'src/renderer/src/data/database/effect.json'
    )
    effects.value = effectData.effects || []
    // Đảm bảo luôn có effect mặc định
    props.data.effect = effects.value[0] || { name: 'None', path: '' }

    // Đọc file animation.json
    const animationData = await window.electron.invoke(
      'read-animation-module',
      'src/renderer/src/data/database/animation.json'
    )

    animations.value = animationData
    props.data.animation.in = animations.value.animationIn[0]
    props.data.animation.out = animations.value.animationOut[0]
    props.data.animation.combo = animations.value.animationCombo[0]

    updateVideoUrl()
  } catch (error) {
    showError('Lỗi khi đọc file effect.json')
    // Đảm bảo luôn có effect mặc định ngay cả khi có lỗi
    props.data.effect = { name: 'None', path: '' }
  }
})

watch(
  () => [props.data.name, props.data.path],
  () => {
    updateVideoUrl()
  }
)

function updateVideoUrl() {
  if (!isImageFile(props.data.name) && isVideo(props.data.name)) {
    videoUrl.value = `http://localhost:34567/?path=${encodeURIComponent(props.data.path)}`
  } else {
    videoUrl.value = ''
  }
}

const toggleEffect = (e) => {
  isShowEffect.value.toggle(e)
}

const toggleAnimationIn = (e) => {
  isShowAnimationIn.value.toggle(e)
}

const toggleAnimationCombo = (e) => {
  isShowAnimationCombo.value.toggle(e)
}

const toggleAnimationOut = (e) => {
  isShowAnimationOut.value.toggle(e)
}

const handleClickEffect = (item) => {
  if (item.name !== 'None' && item.effect_id) {
    props.data.effect = {
      name: item.name,
      effectId: item.effect_id,
      path: item.path
    }
  } else {
    props.data.effect = { name: 'None', path: '' }
  }
  isShowEffect.value.hide()
}

watch(
  () => props.data.effect,
  (newEffect) => {
    if (newEffect && newEffect.name !== 'None') {
      // Tự động set effectDuration = 3 khi có effect mới
      if (!props.data.effectDuration) {
        props.data.effectDuration = 3
      }
    }
  },
  { deep: true }
)

const handleClickAnimationIn = (item) => {
  props.data.animation.in = item
  isShowAnimationIn.value.hide()
}

const handleClickAnimationOut = (item) => {
  props.data.animation.out = item
  isShowAnimationOut.value.hide()
}

const handleClickAnimationCombo = (item) => {
  props.data.animation.combo = item
  isShowAnimationCombo.value.hide()
}

const handleRemoveItem = (index) => {
  emit('remove', index)
}

// Helper to format file size like parent component
function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// Replace current media with another file (image/video)
async function handleReplaceMedia() {
  try {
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

    const result = await window.api.openFileDialog({
      filters: [{ name: 'Image/Video', extensions: allowedExtensions }],
      properties: ['openFile']
    })

    if (!result || result.canceled || !result.filePaths?.length) return

    const newPath = result.filePaths[0]
    const fileInfo = await window.api.readFile(newPath)

    const ext = fileInfo.name.split('.').pop()?.toLowerCase()
    if (!allowedExtensions.includes(ext)) {
      showError('Chỉ hỗ trợ ảnh hoặc video.')
      return
    }

    // Update current item fields; preserve existing effect/animation
    props.data.image = fileInfo.base64
    props.data.name = fileInfo.name
    props.data.path = fileInfo.path
    props.data.size = formatFileSize(fileInfo.size)
    props.data.type = fileInfo.type
    props.data.lastModified = new Date(fileInfo.lastModified).toLocaleString()
    // Prefer detected duration if provided, otherwise keep current (or default 5)
    props.data.duration =
      typeof fileInfo.duration === 'number' ? fileInfo.duration : (props.data.duration ?? 5)
  } catch (error) {
    showError('Không thể thay thế media')
  }
}
</script>

<template>
  <div
    class="w-full rounded-[15px] bg-white border-[15px] border-none transition-all duration-200 select-none cursor-grab relative overflow-hidden"
  >
    <!-- Header with index and delete button -->
    <div class="absolute top-3 left-4 z-10">
      <div
        class="w-6 h-6 bg-main text-xs text-white rounded-full flex items-center justify-center font-medium"
      >
        {{ index + 1 }}
      </div>
    </div>

    <div class="absolute top-3 right-4 z-10 flex gap-3">
      <button
        class="w-6 h-6 bg-[#1F79EE] hover:bg-[#115FC4] text-white rounded-full cursor-pointer transition-colors flex items-center justify-center"
        @click.stop.prevent="handleReplaceMedia"
      >
        <ClArrowReload02 class="w-[.875rem] h-[.875rem]" />
      </button>
      <button
        class="w-6 h-6 bg-[#E43436] hover:bg-red-600 text-white rounded-full flex items-center justify-center transition-colors cursor-pointer"
        @click.stop.prevent="handleRemoveItem(index)"
      >
        <McDelete2Line class="w-[.875rem] h-[.875rem]" />
      </button>
    </div>

    <!-- Image/Video -->
    <div class="w-full h-40 overflow-hidden">
      <img
        v-if="isImageFile(props.data.name)"
        :src="props.data.image"
        alt="image"
        class="w-full h-full object-cover"
      />
      <video
        v-else-if="isVideo(props.data.name) && videoUrl"
        :src="videoUrl"
        class="w-full h-full object-cover"
        controls
        preload="metadata"
        aria-label="Demo video"
        @error="() => showError('Lỗi khi hiển thị video')"
      >
        Your browser does not support the video tag.
      </video>
      <img v-else :src="props.data.image" alt="media" class="w-full h-full object-cover" />
    </div>

    <!-- Content -->
    <div class="p-4 space-y-3">
      <!-- File info -->
      <div class="text-center flex justify-between gap-2 text-xs">
        <p class="truncate">{{ props.data.name }}</p>
        <p class="text-xs text-secondary whitespace-nowrap">{{ props.data.size }}</p>
      </div>

      <!-- Duration -->
      <div class="flex items-center justify-between gap-2 text-xs">
        <span class="">Time:</span>
        <input
          type="number"
          v-model="props.data.duration"
          min="1"
          class="flex-1 px-3 py-2 border border-v2 rounded text-xs focus:outline-none focus:border-main"
        />
        <span class="">s</span>
      </div>

      <!-- Effect -->
      <div class="items-stretch justify-between flex text-xs gap-4">
        <div class="flex w-full items-center  ">
          <div class="space-y-1 h-full flex flex-col ">
          <h4 class="">Effect</h4>
          <div class="flex flex-1 items-center  ">
            <ButtonSelect
              :iconDefault="PhMagicWand"
              :name="props.data.effect?.name || 'None'"
              @click="toggleEffect"
              class="text-xs"
            />
          </div>
        </div>
        </div>

        <Popover ref="isShowEffect">
          <SelectList
            :items="effects || []"
            :currentItem="props.data.effect"
            @select="handleClickEffect"
          />
        </Popover>

        <!-- Effect duration -->
        <div v-if="props.data.effect?.name !== 'None'" class="space-y-1 text-xs h-full">
          <span class="">Duration:</span>
          <div class="flex items-center gap-2">
            <input
              type="number"
              v-model="props.data.effectDuration"
              min="0.5"
              step="0.1"
              class="w-20 px-3 py-2 border border-v2 rounded focus:outline-none focus:border-main"
            />
            <span class="">s</span>
          </div>
        </div>
      </div>

      <!-- Animation -->
      <div class="space-y-2 text-xs">
        <h4 class="text-center">Animation</h4>
        <div class="flex items-center  gap-3">
          <ButtonSelect
            :iconDefault="CgArrowLongRightC"
            :name="props.data.animation.in?.name || 'None'"
            @click="toggleAnimationIn"
            class="flex-1 flex-col justify-center"
          />

          <Popover ref="isShowAnimationIn" class="">
            <SelectList
              :items="animations?.animationIn || []"
              :currentItem="props.data.animation.in"
              @select="handleClickAnimationIn"
            />
          </Popover>

          <ButtonSelect
            :iconDefault="MdRoundAnimation"
            :name="props.data.animation.combo?.name || 'None'"
            @click="toggleAnimationCombo"
            class="flex-1 flex-col justify-center"
          />

          <Popover ref="isShowAnimationCombo">
            <SelectList
              :items="animations?.animationCombo || []"
              :currentItem="props.data.animation.combo"
              @select="handleClickAnimationCombo"
            />
          </Popover>

          <ButtonSelect
            :iconDefault="CgArrowLongLeftC"
            :name="props.data.animation.out?.name || 'None'"
            @click="toggleAnimationOut"
            class="flex-1 flex-col justify-center"
          />

          <Popover ref="isShowAnimationOut">
            <SelectList
              :items="animations?.animationOut || []"
              :currentItem="props.data.animation.out"
              @select="handleClickAnimationOut"
            />
          </Popover>
        </div>
      </div>
    </div>
  </div>
</template>
<style>
.parent-effect {
  display: flex;
  justify-content: space-between;
}
.parent-effect:has(:only-child) {
  justify-content: center;
}
</style>
