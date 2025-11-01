<script setup>
import Header from '../Header.vue'
import { ref, computed } from 'vue'
import { AnFilledSetting, ClDownload, CaSettings } from '@kalimahapps/vue-icons'
import Settings from '../Settings.vue'
import UpdateTemplateVersion from '../composable/UpdateTemplateVersion.vue'
import Dialog from 'primevue/dialog'
import { useRoute, useRouter, RouterLink } from 'vue-router'
const route = useRoute()
const router = useRouter()

const isSettingsOpen = ref(false)

const title = computed(() => route.meta?.title || route.name || 'Capcut Custom')

const crumbs = computed(() => {
  const home = { label: 'Home', to: '/' }
  return [home, { label: title.value, to: route.fullPath }]
})
const isMenuOpen = ref(true)

const toggleMenu = () => {
  isMenuOpen.value = !isMenuOpen.value
}

const sidebarWidth = computed(() => (isMenuOpen.value ? 250 : 64))
const mainMarginLeft = computed(() => `${sidebarWidth.value + 24}px`)
const mainWidth = computed(() => `calc(100vw - ${sidebarWidth.value + 24}px)`)

const currentYear = new Date().getFullYear()
</script>

<template>
  <div class="bg-v1 min-h-screen">
    <Header :isMenuOpen="isMenuOpen" @toggleMenu="toggleMenu" />
    <main
      class="min-h-screen flex flex-col gap-1 transition-all duration-300 ease-in-out pt-4 pb-4 pr-6"
      :style="{ marginLeft: mainMarginLeft, width: mainWidth }"
    >
      <div class="flex justify-between items-center">
        <nav class="hidden sm:flex items-end text-primary">
          <RouterLink
            class="inline-flex items-center gap-1 hover:text-neutral-700"
            :to="crumbs[0].to"
          >
            <span class="c-svg w-5 h-5">
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M1.6875 9.0003L8.40375 2.28405C8.733 1.9548 9.267 1.9548 9.59625 2.28405L16.3125 9.0003M3.375 7.3128V14.9065C3.375 15.3723 3.753 15.7503 4.21875 15.7503H7.3125V12.094C7.3125 11.6283 7.6905 11.2503 8.15625 11.2503H9.84375C10.3095 11.2503 10.6875 11.6283 10.6875 12.094V15.7503H13.7812C14.247 15.7503 14.625 15.3723 14.625 14.9065V7.3128M6.1875 15.7503H12.375"
                  stroke="#333333"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </span>
          </RouterLink>
          <span class="c-svg w-5 h-5">
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M6.75 4.5L11.25 9L6.75 13.5"
                stroke="#333333"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
          <span class="font-medium dark:text-neutral-200 leading-4">{{ crumbs[1].label }}</span>
        </nav>
        <div
          class="flex items-center gap-2"
          :class="{ 'justify-center': !isMenuOpen, 'justify-start': isMenuOpen }"
        >
          <div class="flex items-center gap-2">
            <!-- Update Template Version Component -->
            <UpdateTemplateVersion :isMenuOpen="isMenuOpen" />

            <!-- Settings Button -->
            <div
              class="cursor-pointer p-2 hover:bg-gray-200 hover:text-main rounded-full transition-colors duration-300 flex gap-2"
              @click="isSettingsOpen = true"
              :title="'Settings'"
            >
              <CaSettings class="w-5 h-5" />
            </div>
          </div>
        </div>

        <!-- Settings Dialog -->
        <Dialog v-model:visible="isSettingsOpen" modal header="Settings" class="rounded-lg">
          <Settings />
        </Dialog>
      </div>
      <div class="flex-grow">
        <router-view />
      </div>
      <p class="font-medium text-center !mt-6">
        @ {{ currentYear }} Bản quyền thuộc về <span class="text-main">onegreen.com</span>
      </p>
    </main>
  </div>
</template>
