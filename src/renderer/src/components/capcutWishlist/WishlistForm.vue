<script setup>
import { ref, onMounted, watch } from 'vue'
import DropdownList from './DropdownList.vue'
import TagPill from './TagPill.vue'
import { createToastUtils } from '../../utils/toastUtils'
import {
  HiTag,
  HiBolt,
  AkArrowRightLeft,
  AkArrowRight,
  AkArrowLeft,
  AkSparkles,
  HiEye,
  ClArrowReload02,
  FeCheck
} from '@kalimahapps/vue-icons'

// Data sources
import effectData from '../../data/database/effect.json'
import transitionData from '../../data/database/transition.json'
import animationData from '../../data/database/animation.json'

const props = defineProps({
  // Initial value to prefill in edit mode
  modelValue: {
    type: Object,
    default: () => ({})
  },
  // Whether to show a Reset button
  showReset: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['submit'])

const { showError } = createToastUtils()

// Reactive form state
const wishlistName = ref('')
const selectedEffect = ref([])
const selectedTransition = ref([])
const selectedAnimationIn = ref([])
const selectedAnimationOut = ref([])
const selectedAnimationCombo = ref([])

// Full lists
const effects = ref([])
const transitions = ref([])
const animationsIn = ref([])
const animationsOut = ref([])
const animationsCombo = ref([])

const loadDatasets = () => {
  effects.value = (effectData.effects || []).filter((item) => item.name && item.name !== 'None')
  transitions.value = (transitionData.transitions || []).filter(
    (item) => item.name && item.name !== 'Cut'
  )
  animationsIn.value = (animationData.animationIn || []).filter(
    (item) => item.name && item.name !== 'None'
  )
  animationsOut.value = (animationData.animationOut || []).filter(
    (item) => item.name && item.name !== 'None'
  )
  animationsCombo.value = (animationData.animationCombo || []).filter(
    (item) => item.name && item.name !== 'None'
  )
}

const applyInitialValue = (val) => {
  if (!val) return
  wishlistName.value = val.name || ''
  selectedEffect.value = (val.effect || []).map((e) => e.name ?? e)
  selectedTransition.value = (val.transition || []).map((t) => t.name ?? t)
  selectedAnimationIn.value = (val.animationIn || []).map((a) => a.name ?? a)
  selectedAnimationOut.value = (val.animationOut || []).map((a) => a.name ?? a)
  selectedAnimationCombo.value = (val.animationCombo || []).map((a) => a.name ?? a)
}

onMounted(() => {
  loadDatasets()
  applyInitialValue(props.modelValue)
})

watch(
  () => props.modelValue,
  (v) => applyInitialValue(v),
  { deep: true }
)

const resetForm = () => {
  wishlistName.value = ''
  selectedEffect.value = []
  selectedTransition.value = []
  selectedAnimationIn.value = []
  selectedAnimationOut.value = []
  selectedAnimationCombo.value = []
}

const findObjectByName = (name, list) => list.find((item) => item.name === name)

const buildPayload = () => {
  return {
    name: wishlistName.value.trim(),
    effect: selectedEffect.value
      .map((name) => findObjectByName(name, effects.value))
      .filter(Boolean),
    transition: selectedTransition.value
      .map((name) => findObjectByName(name, transitions.value))
      .filter(Boolean),
    animationIn: selectedAnimationIn.value
      .map((name) => findObjectByName(name, animationsIn.value))
      .filter(Boolean),
    animationOut: selectedAnimationOut.value
      .map((name) => findObjectByName(name, animationsOut.value))
      .filter(Boolean),
    animationCombo: selectedAnimationCombo.value
      .map((name) => findObjectByName(name, animationsCombo.value))
      .filter(Boolean)
  }
}

const handleSubmit = () => {
  if (!wishlistName.value || !wishlistName.value.trim()) {
    showError('Vui lòng nhập tên cho wishlist!')
    return
  }

  let clean
  try {
    clean = JSON.parse(JSON.stringify(buildPayload()))
  } catch (error) {
    showError(error.message)
    return
  }
  emit('submit', clean)
}

// Helpers to handle delete from preview pills
const removeByName = (targetRef, item) => {
  const name = item?.name ?? item
  const source = Array.isArray(targetRef.value) ? targetRef.value : []
  targetRef.value = source.filter((n) => n !== name)
}

const onDeleteEffect = (item) => removeByName(selectedEffect, item)
const onDeleteTransition = (item) => removeByName(selectedTransition, item)
const onDeleteAnimationIn = (item) => removeByName(selectedAnimationIn, item)
const onDeleteAnimationOut = (item) => removeByName(selectedAnimationOut, item)
const onDeleteAnimationCombo = (item) => removeByName(selectedAnimationCombo, item)
</script>

<template>
    <div class="mx-auto">
      <div class="space-y-4">
        <div class="space-y-1">
          <label
            class="font-semibold ">
          
            Tên hiệu ứng:
          </label>
          <input
            v-model="wishlistName"
            type="text"
            class="w-full py-2 px-3 border border-v2 rounded-lg  focus:border-none focus:ring-[#1F79EE] focus:ring-1  outline-none"
            placeholder="Nhập tên cho bộ hiệu ứng của bạn..."
          />
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 ">
          <div
            class=""
          >
            <div class="flex items-center gap-1 mb-2">
              <div class="w-5 h-5 bg-[#1F79EE] rounded-md flex items-center justify-center">
                <HiBolt class="w-3 h-3 text-white" />
              </div>
              <h3 class=" font-semibold">Effects</h3>
            </div>
            <DropdownList
              label=""
              :items="effects"
              placeholder="Chọn effects..."
              v-model="selectedEffect"
              :multiple="true"
            />
          </div>

          <div
            class=""
          >
            <div class="flex items-center gap-1 mb-2">
              <div class="w-5 h-5 bg-[#1F79EE] rounded-md flex items-center justify-center">
                <AkArrowRightLeft class="w-3 h-3 text-white" />
              </div>
              <h3 class=" font-semibold ">Transitions</h3>
            </div>
            <DropdownList
              label=""
              :items="transitions"
              placeholder="Chọn transitions..."
              v-model="selectedTransition"
              :multiple="true"
            />
          </div>

          <div
            class=""
          >
            <div class="flex items-center gap-1 mb-2">
              <div class="w-5 h-5 bg-[#1F79EE] rounded-md flex items-center justify-center">
                <AkArrowLeft class="w-3 h-3 text-white" />
              </div>
              <h3 class="font-semibold ">Animation In</h3>
            </div>
            <DropdownList
              label=""
              :items="animationsIn"
              placeholder="Chọn animation in..."
              v-model="selectedAnimationIn"
              :multiple="true"
            />
          </div>

          <div
            class=""
          >
            <div class="flex items-center gap-1 mb-2">
              <div class="w-5 h-5 bg-[#1F79EE] rounded-md flex items-center justify-center">
                <AkArrowRight class="w-3 h-3 text-white" />
              </div>
              <h3 class="font-semibold">Animation Out</h3>
            </div>
            <DropdownList
              label=""
              :items="animationsOut"
              placeholder="Chọn animation out..."
              v-model="selectedAnimationOut"
              :multiple="true"
            />
          </div>
        </div>

        <div
          class=""
        >
          <div class="flex items-center gap-1 mb-2">
            <div class="w-5 h-5 bg-[#1F79EE] rounded-md flex items-center justify-center">
              <AkSparkles class="w-3 h-3 text-white" />
            </div>
            <h3 class="font-semibold">Animation Combo</h3>
          </div>
          <DropdownList
            label=""
            :items="animationsCombo"
            placeholder="Chọn animation combo..."
            v-model="selectedAnimationCombo"
            :multiple="true"
          />
        </div>

        <div class="flex gap-3 justify-end">
          <button
            v-if="props.showReset"
            @click="resetForm"
            class="inline-flex items-center gap-1 px-3 py-2 text-white bg-[#1F79EE] hover:bg-[#115FC4]  rounded-lg font-medium transition-all duration-200 "
            type="button"
          >
            <ClArrowReload02 class="w-3.5 h-3.5" />
            Đặt lại
          </button>
          <button
            @click="handleSubmit"
            class="inline-flex items-center gap-1 px-3 py-2 text-white bg-main hover:bg-[#00A2754]  rounded-lg font-medium transition-all duration-200"
            type="button"
          >
            <FeCheck class="w-4 h-4" />
            Lưu Wishlist
          </button>
        </div>
      </div>

      <div
        v-if="
          wishlistName ||
          selectedEffect?.length ||
          selectedTransition?.length ||
          selectedAnimationIn?.length ||
          selectedAnimationOut?.length ||
          selectedAnimationCombo?.length
        "
        class="bg-v1 p-5 mt-4 rounded-[.9375rem]">
          
          <h3 class="text-[1rem] font-bold mb-4">Preview</h3>

        <div class="space-y-5">
          <div v-if="wishlistName" class="flex items-center font-medium gap-3 px-3 py-2 bg-white rounded-lg">
            <span class="">Tên:</span>
            <span class="">{{ wishlistName }}</span>
          </div>

          <div v-if="selectedEffect?.length" class="space-y-2">
            <div class="flex items-center gap-3">
              <div class="w-5 h-5 bg-[#1F79EE] rounded-md flex items-center justify-center">
              <HiBolt class="w-3 h-3 text-white" />
            </div>
              <strong class="font-medium">Effects ({{ selectedEffect.length }})</strong>
            </div>
            <TagPill
              :items="selectedEffect.map((name) => ({ name }))"
              color-theme="#1F79EE"
              @delete="onDeleteEffect"
            />
          </div>

          <div v-if="selectedTransition?.length" class="space-y-2">
            <div class="flex items-center gap-2">
              <div class="w-5 h-5 bg-[#1F79EE] rounded-md flex items-center justify-center">
                <AkArrowRightLeft class="w-3 h-3 text-white" />
              </div>
              <strong class="font-medium"
                >Transitions ({{ selectedTransition.length }})</strong
              >
            </div>
            <TagPill
              :items="selectedTransition.map((name) => ({ name }))"
              color-theme="green"
              @delete="onDeleteTransition"
            />
          </div>

          <div v-if="selectedAnimationIn?.length" class="space-y-2">
            <div class="flex items-center gap-2">
              <div class="w-5 h-5 bg-[#1F79EE] rounded-md flex items-center justify-center">
                <AkArrowLeft class="w-3 h-3 text-white" />
              </div>
              
              <strong class="font-medium"
                >Animation In ({{ selectedAnimationIn.length }})</strong
              >
            </div>
            <TagPill
              :items="selectedAnimationIn.map((name) => ({ name }))"
              color-theme="purple"
              @delete="onDeleteAnimationIn"
            />
          </div>

          <div v-if="selectedAnimationOut?.length" class="space-y-2">
            <div class="flex items-center gap-2">
              <div class="w-5 h-5 bg-[#1F79EE] rounded-md flex items-center justify-center">
                <AkArrowRight class="w-3 h-3 text-white" />
              </div>
              <strong class="font-medium"
                >Animation Out ({{ selectedAnimationOut.length }})</strong
              >
            </div>
            <TagPill
              :items="selectedAnimationOut.map((name) => ({ name }))"
              color-theme="orange"
              @delete="onDeleteAnimationOut"
            />
          </div>

          <div v-if="selectedAnimationCombo?.length" class="space-y-2">
            <div class="flex items-center gap-2">
              <div class="w-5 h-5 bg-[#1F79EE] rounded-md flex items-center justify-center">
                <AkSparkles class="w-3 h-3 text-white" />
              </div>
              <strong class="font-medium"
                >Animation Combo ({{ selectedAnimationCombo.length }})</strong
              >
            </div>
            <TagPill
              :items="selectedAnimationCombo.map((name) => ({ name }))"
              color-theme="yellow"
              @delete="onDeleteAnimationCombo"
            />
          </div>
        </div>
      </div>
    </div>
</template>
