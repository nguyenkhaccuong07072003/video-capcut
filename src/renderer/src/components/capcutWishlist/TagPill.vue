<script setup>
import TagItem from './TagItem.vue'

const props = defineProps({
  items: {
    type: Array,
    required: true
  },
  colorTheme: {
    type: String,
    default: '#1F79EE',
    validator: (value) => ['#1F79EE'].includes(value)
  }
})

const emit = defineEmits(['delete'])

const handleDelete = (item) => {
  emit('delete', item)
}
</script>

<template>
  <div class="flex flex-wrap gap-2 ">
    <TagItem
      v-for="item in items"
      :key="item.name"
      :item="item"
      :color-theme="colorTheme"
      @delete="handleDelete"
    />
  </div>
</template>
