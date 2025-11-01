<script setup>
import { inject, ref, onMounted, provide } from 'vue'
import TestEffectScanner from '../components/TestEffectScanner.vue'
import EditEffect from '../components/composable/EditEffect.vue'
import { BxShowAlt, BxHide, AkChevronDownSmall, AkChevronUpSmall } from '@kalimahapps/vue-icons'
import { createToastUtils } from '../utils/toastUtils'

const { showSuccess, showError, getEffectTypeName } = createToastUtils()

const settingDefaultPath = inject('settingDefaultPath')

const isShowEffects = ref(false)
const effects = ref([])

const isShowTransitions = ref(false)
const transitions = ref([])

const isShowAnimations = ref(false)
const animations = ref({
  animationIn: [],
  animationOut: [],
  animationCombo: []
})

const isShowAnimationIn = ref(true)
const isShowAnimationOut = ref(true)
const isShowAnimationCombo = ref(true)

const loadEffects = async (type, path) => {
  try {
    const data = await window.electron.invoke(type, path)
    if (type === 'read-effect-module') {
      effects.value = data.effects || []
    } else if (type === 'read-transition-module') {
      transitions.value = data.transitions || []
    } else if (type === 'read-animation-module') {
      animations.value = data || {
        animationIn: [],
        animationOut: [],
        animationCombo: []
      }
    }
  } catch (error) {
    console.error('Error loading effects:', error)
  }
}

const saveEffect = async (type) => {
  try {
    let data
    let jsonData

    if (type === 'effect') {
      data = JSON.parse(JSON.stringify(effects.value))
      jsonData = { effects: data }
    } else if (type === 'transition') {
      data = JSON.parse(JSON.stringify(transitions.value))
      jsonData = { transitions: data }
    } else if (type === 'animation') {
      data = JSON.parse(JSON.stringify(animations.value))
      jsonData = data
    }

    await window.electron.invoke('save-json-file', {
      projectPath: 'src/renderer/src/data/database',
      fileName: `${type}.json`,
      content: JSON.stringify(jsonData, null, 2)
    })
  } catch (error) {
    console.error('Lỗi khi lưu effect:', error)
  }
}

const handleDeleteEffect = async (effect, type) => {
  try {
    if (type === 'effect') {
      effects.value = effects.value.filter((e) => e.effect_id !== effect.effect_id)
    } else if (type === 'transition') {
      transitions.value = transitions.value.filter((e) => e.effect_id !== effect.effect_id)
    } else if (type === 'animation_in') {
      animations.value.animationIn = animations.value.animationIn.filter((e) => e.id !== effect.id)
      type = 'animation'
    } else if (type === 'animation_out') {
      animations.value.animationOut = animations.value.animationOut.filter(
        (e) => e.id !== effect.id
      )
      type = 'animation'
    } else if (type === 'animation_combo') {
      animations.value.animationCombo = animations.value.animationCombo.filter(
        (e) => e.id !== effect.id
      )
      type = 'animation'
    }

    await saveEffect(type)

    showSuccess(`Đã xóa hiệu ứng ${getEffectTypeName(type)}: ${effect.name}`)
  } catch (error) {
    showError(`Có lỗi xảy ra khi xóa ${getEffectTypeName(type)}: ${effect.name}`)
  }
}

const refreshAllData = async () => {
  await loadEffects('read-effect-module', 'src/renderer/src/data/database/effect.json')
  await loadEffects('read-transition-module', 'src/renderer/src/data/database/transition.json')
  await loadEffects('read-animation-module', 'src/renderer/src/data/database/animation.json')
}

provide('saveEffect', saveEffect)
provide('handleDeleteEffect', handleDeleteEffect)

onMounted(() => {
  refreshAllData()
})
</script>

<template>
  <div class="mx-auto space-y-4">
    <div class="">
      <h1 class="text-[1.25rem] font-bold">Custom Effects</h1>
      <p class="text-secondary">Manage and test your video effects, transitions, and animations.</p>
    </div>

    <!-- Test Effect Scanner -->
    <div class="bg-white rounded-[.9375rem] shadow-sd-main p-6">
      <TestEffectScanner
        :effectPathInput="settingDefaultPath.effectPathInput"
        @refresh-data="refreshAllData"
      />
    </div>

    <!-- Accordion for Effects, Transitions, Animations -->
    <div class="rounded-[.9375rem] bg-white p-4 shadow-sd-main">
      <!-- Custom Effects -->
      <div class="">
        <div
          class="flex items-center justify-between p-3 cursor-pointer"
          @click="isShowEffects = !isShowEffects"
        >
          <h2 class="text-[1rem] font-semibold">Custom Effects</h2>
          <div class=" ">
            <BxShowAlt v-if="isShowEffects" class="w-5 h-5 text-main transition duration-300" />
            <BxHide v-else class="w-5 h-5 hover:text-main transition duration-300" />
          </div>
        </div>
        <div v-if="isShowEffects" class=" border-t-[0.5px] border-gray-100">
          <div
            v-for="effect in effects.filter((e) => e.name !== 'None' && e.name !== 'Cut')"
            :key="effect.effect_id"
          >
            <EditEffect :effect="effect" :type="'effect'" />
          </div>
        </div>
      </div>

      <!-- Custom Transitions -->
      <div class="">
        <div
          class="flex items-center justify-between p-3 cursor-pointer"
          @click="isShowTransitions = !isShowTransitions"
        >
          <h2 class="text-[1rem] font-semibold">Custom Transitions</h2>
          <div class="">
            <BxShowAlt v-if="isShowTransitions" class="w-5 h-5 text-main transition duration-300" />
            <BxHide v-else class="w-5 h-5 hover:text-main transition duration-300" />
          </div>
        </div>
        <div v-if="isShowTransitions" class=" border-t-[0.5px] border-gray-100">
          <div
            v-for="transition in transitions.filter((e) => e.name !== 'None' && e.name !== 'Cut')"
            :key="transition.effect_id"
          >
            <EditEffect :effect="transition" :type="'transition'" />
          </div>
        </div>
      </div>

      <!-- Custom Animations -->
      <div class=" ">
        <div
          class="flex items-center justify-between p-3 cursor-pointer"
          @click="isShowAnimations = !isShowAnimations"
        >
          <h2 class="text-[1rem] font-semibold">Custom Animations</h2>
          <div class="">
            <BxShowAlt v-if="isShowAnimations" class="w-5 h-5 text-main transition duration-300" />
            <BxHide v-else class="w-5 h-5 hover:text-main transition duration-300" />
          </div>
        </div>
        <div v-if="isShowAnimations" class=" border-t border-gray-100">
          <div class=" ">
            <!-- Animation In -->
            <div>
              <div
                class="flex items-center justify-between py-3 cursor-pointer pl-6"
                @click="isShowAnimationIn = !isShowAnimationIn"
              >
                <h3 class="font-semibold">Animation In</h3>
                <div class="w-9 h-9 flex justify-center items-center rounded-lg hover:[#0000001A]">
                  <AkChevronDownSmall
                    :class="{ 'rotate-180': isShowAnimationIn }"
                    class="w-5 h-5 transition-transform duration-300"
                  />
                </div>
              </div>
              <div v-if="isShowAnimationIn">
                <div
                  v-for="animation in animations.animationIn.filter(
                    (e) => e.name !== 'None' && e.name !== 'Cut'
                  )"
                  :key="animation.id"
                >
                  <EditEffect :effect="animation" :type="'animation_in'" />
                </div>
              </div>
            </div>

            <!-- Animation Out -->
            <div>
              <div
                class="flex items-center justify-between py-3 cursor-pointer pl-6"
                @click="isShowAnimationOut = !isShowAnimationOut"
              >
                <h3 class="font-semibold">Animation Out</h3>
                <div class="w-9 h-9 flex justify-center items-center rounded-lg hover:[#0000001A]">
                  <AkChevronDownSmall
                    :class="{ 'rotate-180': isShowAnimationOut }"
                    class="w-5 h-5 transition-transform duration-300"
                  />
                </div>
              </div>
              <div v-if="isShowAnimationOut">
                <div
                  v-for="animation in animations.animationOut.filter(
                    (e) => e.name !== 'None' && e.name !== 'Cut'
                  )"
                  :key="animation.id"
                >
                  <EditEffect :effect="animation" :type="'animation_out'" />
                </div>
              </div>
            </div>

            <!-- Animation Combo -->
            <div>
              <div
                class="flex items-center justify-between py-3 cursor-pointer pl-6"
                @click="isShowAnimationCombo = !isShowAnimationCombo"
              >
                <h3 class="font-semibold">Animation Combo</h3>
                <div
                  class="w-9 h-9 flex justify-center items-center rounded-lg hover:bg-[#0000001A]"
                >
                  <AkChevronDownSmall
                    :class="{ 'rotate-180': isShowAnimationCombo }"
                    class="w-5 h-5 transition-transform duration-300"
                  />
                </div>
              </div>
              <div v-if="isShowAnimationCombo">
                <div
                  v-for="animation in animations.animationCombo.filter(
                    (e) => e.name !== 'None' && e.name !== 'Cut'
                  )"
                  :key="animation.id"
                >
                  <EditEffect :effect="animation" :type="'animation_combo'" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
