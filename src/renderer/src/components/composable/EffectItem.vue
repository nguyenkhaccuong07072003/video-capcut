<script setup>
const props = defineProps({
  item: {
    type: Object,
    required: true
  },
  isActive: {
    type: Boolean,
    required: true
  }
})
</script>

<template>
  <div
    class=" cursor-pointer  font-sans"
    :class="{ 'bg-[#10b9811D] text-main': isActive, 'hover:bg-[#10b9811D] hover:text-main': !isActive }"
  >
    <div class="flex items-center gap-2 p-2">
      <div>
        <component :is="item.icon" />
      </div>
      <div>
        {{ item.name }}
      </div>
    </div>
  </div>
</template>
