<script setup>
import { PhMagicWand } from '@kalimahapps/vue-icons';
defineProps({
  name: {
    type: String,
    required: true
  },
  iconDefault: {
    type: [Object, Function],
    required: true
  }
})
</script>
<template>
  <div class="flex items-center gap-1 ">
    <div
      class="w-7 h-7 flex-shrink-0 rounded-lg bg-[#0000000F] hover:bg-gray-200 flex items-center justify-center  border border-v2 hover:border-main hover:text-main transition-all duration-200 cursor-pointer"
    >
      <iconDefault class="w-4 h-4" />
    </div>

    <div class=" w-full line-clamp-1  ">
      <p class="text-xs text-center ">{{ name }}</p>
    </div>
  </div>
</template>


