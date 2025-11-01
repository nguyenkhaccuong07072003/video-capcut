<script setup>
import { ref } from 'vue'
import {
  PhDuotoneFileArrowUp,
  FlCalendarTemplate,
  PhMagicWand,
  CgMenuRight,
  MdOutlinedDashboardCustomize,
  CaFavoriteHalf,
  ReYoutubeLine,
  ReMenuFoldLine
} from '@kalimahapps/vue-icons'
import SidebarItem from './layout/SidebarItem.vue'

const props = defineProps({
  isMenuOpen: {
    type: Boolean,
    required: true
  }
})

const emit = defineEmits(['toggleMenu'])
</script>

<template>
  <div
    class="shadow-md fixed top-0 left-0 bottom-0 z-20 bg-white transition-all duration-300 ease-in-out overflow-hidden"
    :class="{ 'w-[64px]': !props.isMenuOpen, 'w-[250px]': props.isMenuOpen }"
  >
    <header :class="{ 'px-2': !props.isMenuOpen, 'px-4': props.isMenuOpen }">
      <div class="flex flex-col justify-center gap-4 py-5">
        <div
          class="border-b border-v2 flex items-center pb-4"
          :class="{ 'justify-center': !props.isMenuOpen, 'justify-between': props.isMenuOpen }"
        >
          <div
            class="flex items-center transition-all duration-300 ease-in-out"
            :class="{
              'opacity-0 w-0 overflow-hidden ': !props.isMenuOpen,
              'opacity-100 w-auto gap-1 ': props.isMenuOpen
            }"
          >
            <div>
              <img src="../assets/logo.svg" alt="logo" class="w-[1.625rem] aspect-square" />
            </div>
            <h1 class="text-[1rem] font-bold leading-[19px]">GREEN CAPCUT</h1>
          </div>

          <div
            class="flex items-center p-1 cursor-pointer hover:bg-gray-200 rounded-lg transition-transform duration-300"
            @click="emit('toggleMenu')"
          >
            <ReMenuFoldLine class="w-5 h-5" />
          </div>
        </div>

        <div class="h-[calc(100vh-180px)]">
          <div class="flex flex-col gap-1">
            <SidebarItem link="/" name="Capcut Custom" :isMenuOpen="props.isMenuOpen">
              <template #icon>
                <PhDuotoneFileArrowUp class="w-5 h-5" />
              </template>
            </SidebarItem>

            <SidebarItem
              link="/custom-template"
              name="Capcut Template"
              :isMenuOpen="props.isMenuOpen"
            >
              <template #icon>
                <FlCalendarTemplate class="w-5 h-5" />
              </template>
            </SidebarItem>

            <SidebarItem link="/capcut-export" name="Capcut Export" :isMenuOpen="props.isMenuOpen">
              <template #icon>
                <MdOutlinedDashboardCustomize class="w-5 h-5" />
              </template>
            </SidebarItem>

            <SidebarItem link="/custom-effect" name="Capcut Effect" :isMenuOpen="props.isMenuOpen">
              <template #icon>
                <PhMagicWand class="w-5 h-5" />
              </template>
            </SidebarItem>

            <SidebarItem
              link="/capcut-wishlist"
              name="Capcut Wishlist"
              :isMenuOpen="props.isMenuOpen"
            >
              <template #icon>
                <CaFavoriteHalf class="w-5 h-5" />
              </template>
            </SidebarItem>

            <SidebarItem
              link="/capcut-youtube"
              name="Capcut Youtube"
              :isMenuOpen="props.isMenuOpen"
            >
              <template #icon>
                <ReYoutubeLine class="w-5 h-5" />
              </template>
            </SidebarItem>
          </div>
        </div>
      </div>
    </header>
  </div>
</template>
