<template>
  <div class="w-60 h-72 bg-v1 shadow-sd-main overflow-y-auto">
    <div v-for="item in items" :key="item.name">
      <EffectItem
        :item="item"
        @click.stop="$emit('select', item)"
        :isActive="currentItem.name === item.name"
      />
    </div>
  </div>
</template>

<script setup>
import EffectItem from './composable/EffectItem.vue'

defineProps({
  items: {
    type: Array,
    required: true
  },
  currentItem: {
    type: Object,
    required: true
  }
})

defineEmits(['select'])
</script>
