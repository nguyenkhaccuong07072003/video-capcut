<script setup>
import { ref } from 'vue'
import { scanEffects } from '../utils/effectScanner'
import { FlScanDash, McBlingLine } from '@kalimahapps/vue-icons'
import { createToastUtils } from '../utils/toastUtils'

const { showSuccess, showError, showWarning } = createToastUtils()
const emit = defineEmits(['refresh-data'])

const props = defineProps({
  effectPathInput: {
    type: String,
    default: ''
  }
})

const effects = ref([])
const loading = ref(false)
const error = ref(null)

const handleScanEffects = async () => {
  loading.value = true
  error.value = null
  effects.value = []

  try {
    const results = await scanEffects(props.effectPathInput)
    // Thêm các trường mới cho mỗi effect
    effects.value = results.map((effect) => ({
      ...effect,
      isEditing: false,
      type: '',
      animationType: '',
      originalName: effect.name
    }))
  } catch (err) {
    error.value = err.message || 'Có lỗi xảy ra khi quét hiệu ứng'
  } finally {
    loading.value = false
  }
}

const startEditing = (effect) => {
  effect.isEditing = true
  effect.originalName = effect.name
}

// helpers to reduce complexity
const normalizePath = (p) => p.replace(/\\/g, '/')

async function upsertJson(moduleChannel, filePath, updateFn) {
  try {
    // Read current data
    const data = await window.electron?.invoke?.(moduleChannel, filePath)
    if (!data) {
      console.error('Failed to read data from:', moduleChannel)
      return false
    }

    // Apply updates
    updateFn(data)

    // Parse path components properly - handle both Windows and Unix paths
    const normalizedPath = normalizePath(filePath)
    const pathParts = normalizedPath.split('/')
    const fileName = pathParts[pathParts.length - 1]
    const projectPath = pathParts.slice(0, -1).join('/')

    // Save updated data
    const result = await window.electron?.invoke?.('save-json-file', {
      projectPath,
      fileName,
      content: JSON.stringify(data, null, 2)
    })

    return result?.success ?? false
  } catch (error) {
    console.error('Error in upsertJson:', error)
    return false
  }
}

const saveEdit = async (effect) => {
  effect.isEditing = false

  if (effect.type === '' || effect.type === null || effect.type === undefined) {
    showWarning('Vui lòng chọn kiểu hiệu ứng trước khi lưu.', 'Lỗi chọn kiểu hiệu ứng')
    effect.isEditing = true
    return
  }

  if (effect.type === 'transition') {
    try {
      // Tạo dữ liệu transition mới
      const newTransition = {
        name: effect.name,
        effect_id: effect.parentFolder,
        is_overlap: false,
        duration: 500000,
        category_id: '',
        category_name: '',
        path: normalizePath(effect.path),
        platform: 'all',
        request_id: '',
        resource_id: effect.parentFolder,
        source_platform: 1
      }
      const success = await upsertJson(
        'read-transition-module',
        'src/renderer/src/data/database/transition.json',
        (db) => {
          const idx = db.transitions.findIndex((t) => t.effect_id === newTransition.effect_id)
          if (idx === -1) db.transitions.push(newTransition)
          else db.transitions[idx] = newTransition
        }
      )

      if (!success) {
        throw new Error('Failed to save transition data')
      } else {
        showSuccess('Lưu transition thành công')
        emit('refresh-data')
      }
    } catch (err) {
      showError(err.message || 'Có lỗi xảy ra khi lưu transition')
    }
  } else if (effect.type === 'effect') {
    try {
      // Tạo dữ liệu effect mới
      const newEffect = {
        name: effect.name,
        effect_id: effect.parentFolder,
        path: normalizePath(effect.path)
      }
      const success = await upsertJson(
        'read-effect-module',
        'src/renderer/src/data/database/effect.json',
        (db) => {
          const idx = db.effects.findIndex(
            (e, index) => index !== 0 && e.effect_id === newEffect.effect_id
          )
          if (idx === -1) db.effects.push(newEffect)
          else db.effects[idx] = newEffect
        }
      )

      if (!success) {
        throw new Error('Failed to save effect data')
      } else {
        showSuccess('Lưu effect thành công')
        emit('refresh-data')
      }
    } catch (err) {
      showError(err.message || 'Có lỗi xảy ra khi lưu effect')
    }
  } else if (effect.type === 'animation') {
    try {
      if (!['in', 'out', 'combo'].includes(effect.animationType)) {
        showWarning(
          'Vui lòng chọn loại Animation (in/out/combo) trước khi lưu.',
          'Thiếu loại Animation'
        )
        effect.isEditing = true
        return
      }
      // Tạo dữ liệu animation mới
      const newAnimation = {
        type: effect.animationType,
        anim_adjust_params: null,
        category_id: '',
        category_name: effect.animationType.charAt(0).toUpperCase() + effect.animationType.slice(1),
        duration: 500000,
        id: effect.parentFolder,
        material_type: 'video',
        name: effect.name,
        panel: 'video',
        path: normalizePath(effect.path),
        platform: 'all',
        request_id: '',
        resource_id: effect.parentFolder,
        source_platform: 1,
        start: 0,
        third_resource_id: effect.parentFolder
      }
      const success = await upsertJson(
        'read-animation-module',
        'src/renderer/src/data/database/animation.json',
        (db) => {
          if (effect.animationType === 'in') {
            const idx = db.animationIn.findIndex((a) => a.id === newAnimation.id)
            if (idx === -1) db.animationIn.push(newAnimation)
            else db.animationIn[idx] = newAnimation
          } else if (effect.animationType === 'out') {
            const idx = db.animationOut.findIndex((a) => a.id === newAnimation.id)
            if (idx === -1) {
              newAnimation.start = 4500000
              db.animationOut.push(newAnimation)
            } else db.animationOut[idx] = newAnimation
          } else if (effect.animationType === 'combo') {
            const idx = db.animationCombo.findIndex((a) => a.id === newAnimation.id)
            if (idx === -1) {
              newAnimation.duration = 5000000
              newAnimation.type = 'group'
              db.animationCombo.push(newAnimation)
            } else db.animationCombo[idx] = newAnimation
          }
        }
      )

      if (!success) {
        throw new Error('Failed to save animation data')
      } else {
        showSuccess('Lưu animation thành công')
        emit('refresh-data')
      }
    } catch (err) {
      showError(err.message || 'Có lỗi xảy ra khi lưu animation')
    }
  }

  // Xóa effect đã lưu khỏi danh sách hiện tại
  effects.value = effects.value.filter((e) => e.path !== effect.path)
}

const cancelEdit = (effect) => {
  effect.isEditing = false
  effect.name = effect.originalName
}
</script>

<template>
  <div class="space-y-4">
    <!-- Header Section -->
    <div class="flex items-center justify-between">
      <div>
        <h3 class="text-lg font-semibold ">Effect Scanner</h3>
        <p class="">Scan and import effects from your local directory</p>
      </div>
      <button
        class="bg-main text-white p-2 rounded-lg hover:bg-[#00A275] transition-colors duration-200 cursor-pointer"
        @click="handleScanEffects"
      >
        <FlScanDash class="w-6 h-6" />
      </button>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="text-center py-4">
      <div class="inline-flex items-center gap-2 ">
        <div
          class="w-5 h-5 border-1 border-main-t-transparent rounded-full animate-spin"
        ></div>
        <p>Đang quét hiệu ứng...</p>
      </div>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="bg-red-50 border border-red-200 rounded-lg p-4">
      <div class="flex items-center gap-2">
        <div class="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
          <span class="text-white text-xs">!</span>
        </div>
        <p class="text-red-700">{{ error }}</p>
      </div>
    </div>

    <!-- Effects List -->
    <div v-else-if="effects.length > 0" class="space-y-4">
      <div
        v-for="effect in effects"
        :key="effect.path"
        class="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow"
      >
        <div class="space-y-4">
          <!-- Header with Edit Button -->
          <div class="flex items-center justify-between">
            <div class="flex-1">
              <div class="flex items-center gap-3 mb-2">
                <h4 class="font-semibold text-gray-800 text-lg">{{ effect.name }}</h4>
                <button
                  v-if="!effect.isEditing"
                  @click="startEditing(effect)"
                  class="text-green-600 hover:text-green-700 px-3 py-1 border border-green-200 rounded-md hover:bg-green-50 transition-colors text-sm font-medium"
                >
                  Sửa
                </button>
              </div>
            </div>
          </div>

          <!-- Edit Mode -->
          <div v-if="effect.isEditing" class="bg-gray-50 rounded-lg p-4 space-y-4">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Tên hiệu ứng</label>
                <input
                  v-model="effect.name"
                  type="text"
                  class="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 outline-none focus:ring-green-500 focus:border-green-500"
                  @keyup.enter="saveEdit(effect)"
                />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Loại</label>
                <select
                  v-model="effect.type"
                  class="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
                >
                  <option value="">Chọn loại</option>
                  <option value="effect">Effect</option>
                  <option value="transition">Transition</option>
                  <option value="animation">Animation</option>
                </select>
              </div>
            </div>

            <div v-if="effect.type === 'animation'" class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Loại Animation</label>
                <select
                  v-model="effect.animationType"
                  class="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
                >
                  <option value="">Chọn loại animation</option>
                  <option value="in">Animation In</option>
                  <option value="out">Animation Out</option>
                  <option value="combo">Animation Combo</option>
                </select>
              </div>
            </div>

            <div class="flex items-center gap-3">
              <button
                @click="saveEdit(effect)"
                class="bg-green-500 text-white px-4 py-2 rounded-md hover:bg-green-600 transition-colors font-medium"
              >
                Lưu
              </button>
              <button
                @click="cancelEdit(effect)"
                class="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600 transition-colors font-medium"
              >
                Hủy
              </button>
            </div>
          </div>

          <!-- Effect Details -->
          <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div class="space-y-2">
              <div class="flex items-center gap-2">
                <span class="text-gray-500 font-medium">Parent:</span>
                <span class="text-gray-700">{{ effect.parentFolder }}</span>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-gray-500 font-medium">Type:</span>
                <span v-if="effect.type" class="text-gray-700">{{ effect.type }}</span>
                <span v-else class="text-gray-400 italic">Chưa phân loại</span>
              </div>
            </div>
            <div class="space-y-2">
              <div class="flex items-center gap-2">
                <span class="text-gray-500 font-medium">Created:</span>
                <span class="text-gray-700">{{ new Date(effect.createdAt).toLocaleString() }}</span>
              </div>
              <div class="flex items-start gap-2">
                <span class="text-gray-500 font-medium">Path:</span>
                <span class="text-gray-700 text-xs break-all">{{ effect.path }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty State -->
      <div class="bg-v1 rounded-[.9375rem] p-8 ">
        <div
          class="w-12 h-12 bg-[#0000001A] rounded-full mx-auto flex items-center justify-center"
        >
        <McBlingLine class="w-6 h-6 " />
        </div>
       <div class="text-center mt-5">
        <p class=" font-medium">Không tìm thấy hiệu ứng nào</p>
        <p class="text-xs text-secondary mt-1">Hãy click icon "Scan Effects" để bắt đầu quét</p>
       </div>
      </div>
  </div>
</template>
