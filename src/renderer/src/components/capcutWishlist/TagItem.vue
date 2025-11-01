<script setup>
import { ref } from 'vue'
import { TiOutlineDelete } from '@kalimahapps/vue-icons'

const isDelete = ref(false)

const props = defineProps({
  item: {
    type: Object,
    required: true
  },
  colorTheme: {
    type: String,
    default: '#1F79EE',
    validator: (value) => ['#1F79EE'].includes(value)
  }
})

const emit = defineEmits(['delete'])

const getThemeClasses = () => {
  return 'bg-[#1F79EE1A] text-[#1F79EE]'
}

const handleDelete = () => {
  emit('delete', props.item)
}
</script>

<template>
  <span
    :class="['inline-flex items-center  px-2.5 py-1.5 rounded-full text-xs ', getThemeClasses()]"
    @mouseenter="isDelete = true"
    @mouseleave="isDelete = false"
  >
    {{ item.name }}
    <span
      v-if="isDelete"
      class="absolute -top-1 -right-2 cursor-pointer hover:scale-110 transition-transform"
      @click="handleDelete"
    >
      <TiOutlineDelete class="w-4 h-4 text-red-500 hover:text-red-600" />
    </span>
  </span>
</template>
