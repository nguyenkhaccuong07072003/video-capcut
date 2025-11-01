<script setup>
import { AkArrowRightLeft } from '@kalimahapps/vue-icons'
import EffectItem from './EffectItem.vue'
import { ref, onMounted, watch } from 'vue'
import Popover from 'primevue/popover'

const isShowTransition = ref()
const currentTransition = ref({
  name: 'Cut',
  effect_id: '',
  is_overlap: false,
  duration: 500000,
  category_id: '',
  category_name: '',
  path: '',
  platform: 'all',
  request_id: '',
  resource_id: '',
  source_platform: 1
})
const transitions = ref([])

const props = defineProps({
  transitions: {
    type: Array,
    required: true
  },
  index: {
    type: Number,
    required: true
  }
})

// Watch for changes in props.transitions[props.index] from parent (like random)
watch(
  () => props.transitions[props.index],
  (newTransition) => {
    if (newTransition && newTransition.name) {
      currentTransition.value = { ...newTransition }
    }
  },
  { deep: true, immediate: true }
)

onMounted(async () => {
  try {
    // Đọc file transition.json bằng electron
    const data = await window.electron.invoke(
      'read-transition-module',
      'src/renderer/src/data/database/transition.json'
    )
    transitions.value = data.transitions || []

    // Chỉ set default nếu chưa có transition từ props
    if (!props.transitions[props.index] || !props.transitions[props.index].name) {
      if (transitions.value.length > 0) {
        currentTransition.value = transitions.value[0]
        props.transitions[props.index] = currentTransition.value
      }
    } else {
      // Nếu đã có transition từ props, sử dụng nó
      currentTransition.value = { ...props.transitions[props.index] }
    }
  } catch (error) {
    console.error('Error loading transitions:', error)
  }
})

const toggleTransition = (e) => {
  isShowTransition.value.toggle(e)
}

const handleClickTransition = (item) => {
  if (item) {
    currentTransition.value = item
    props.transitions[props.index] = item
    isShowTransition.value.hide()
  }
}
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-1">
    <div
      class="relative w-7 h-7 rounded-md bg-[#0000000F] hover:bg-gray-200 flex items-center  justify-center border border-v2 hover:border-main hover:text-main transition-all duration-200 cursor-pointer z-10"
      @click="toggleTransition"
    >
      <AkArrowRightLeft class="w-4 h-4" />
      <Popover ref="isShowTransition" class="absolute top-0">
        <div class="w-60 h-72 bg-v1 shadow-sd-main rounded-[15px] ">
          <div v-for="item in transitions" :key="item.name" class="text-base">
            <EffectItem
              :item="item"
              @click.stop="handleClickTransition(item)"
              :isActive="currentTransition.name === item.name"
            />
          </div>
        </div>
      </Popover>
    </div>
    <div class="flex items-center justify-center">
      <p class="text-xs text-gray-700 truncate max-w-16">{{ currentTransition.name }}</p>
    </div>
  </div>
</template>
