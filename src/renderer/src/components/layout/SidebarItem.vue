<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'

const props = defineProps({
  link: {
    type: String,
    required: true
  },
  name: {
    type: String,
    required: true
  },
  isMenuOpen: {
    type: Boolean,
    required: true
  }
})

const emit = defineEmits(['click'])

const router = useRouter()
const isActive = computed(() => {
  return router.currentRoute.value.path === props.link
})
</script>

<template>
  <router-link :to="link" @click="emit('click')">
    <div
      class="cursor-pointer  hover:bg-[#F5F9FD] hover:text-main  rounded-[.625rem] flex items-center select-none"
      :class="{
        'bg-[#F5F9FD] text-main': isActive,
        'py-3 justify-center': !isMenuOpen,
        'py-3 px-4 gap-x-1.5': isMenuOpen
      }"
    >
      <slot name="icon" />
      <p
        class="font-semibold whitespace-nowrap"
        :class="{
          'w-0 overflow-hidden': !isMenuOpen,
          'w-auto': isMenuOpen,
          'opacity-0': !isMenuOpen,
          'opacity-100 transition-opacity duration-300 delay-200': isMenuOpen
        }"
      >
        {{ name }}
      </p>
    </div>
  </router-link>
</template>
