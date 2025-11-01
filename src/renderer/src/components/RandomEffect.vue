<script setup>
import { ref, onMounted, watch } from 'vue'
import AutoComplete from 'primevue/autocomplete'

const data = ref([])
const selectedEffect = ref(null)
const filteredEffects = ref([])

const props = defineProps({
  dataRandom: {
    type: Array,
    required: true
  },
  transitionsRandom: {
    type: Array,
    required: true
  }
})

const emit = defineEmits(['update:dataRandom', 'update:transitionsRandom'])

onMounted(async () => {
  data.value = await window.electron.invoke('get-wishlist')
})

// --- helpers to reduce complexity
const clone = (obj) => JSON.parse(JSON.stringify(obj))

const resetAll = (dataArr, transitionsArr) => {
  dataArr.forEach((item) => {
    item.effect = { name: 'None', path: '' }
    item.effectDuration = 0
    item.animation = { in: { name: 'None' }, out: { name: 'None' }, combo: { name: 'None' } }
  })
  transitionsArr.forEach((item) => {
    Object.assign(item, {
      name: 'Cut',
      effect_id: '',
      is_overlap: false,
      duration: 500000,
      category_id: '',
      category_name: '',
      path: '',
      platform: 'all',
      request_id: '',
      resource_id: '',
      source_platform: 1
    })
  })
}

const pickRandom = (list) => list[Math.floor(Math.random() * list.length)]

const randomizeItem = (item, effects, animationsIn, animationsOut, animationsCombo) => {
  if (effects?.length) {
    const e = pickRandom(effects)
    item.effect = { name: e.name, effectId: e.effect_id, path: e.path }
  }

  const animationObject = item.animation ? { ...item.animation } : {}
  if (animationsIn?.length) animationObject.in = pickRandom(animationsIn)
  if (animationsOut?.length) animationObject.out = pickRandom(animationsOut)
  if (animationsCombo?.length) animationObject.combo = pickRandom(animationsCombo)

  if (animationObject.in || animationObject.out || animationObject.combo) {
    item.animation = animationObject
  }
}

const randomizeTransitions = (transitionsArr, transitionsSrc) => {
  if (!transitionsSrc?.length) return
  transitionsArr.forEach((item) => Object.assign(item, pickRandom(transitionsSrc)))
}

// Watch for selection changes to perform the random selection
watch(selectedEffect, (newlySelectedItem) => {
  const newDataRandom = clone(props.dataRandom)
  const newTransitionsRandom = clone(props.transitionsRandom)

  if (!newlySelectedItem) {
    resetAll(newDataRandom, newTransitionsRandom)
    emit('update:dataRandom', newDataRandom)
    emit('update:transitionsRandom', newTransitionsRandom)
    return
  }

  const {
    effect: effects,
    animationIn,
    animationOut,
    animationCombo,
    transition
  } = newlySelectedItem

  newDataRandom.forEach((item) =>
    randomizeItem(item, effects, animationIn, animationOut, animationCombo)
  )
  randomizeTransitions(newTransitionsRandom, transition)

  emit('update:dataRandom', newDataRandom)
  emit('update:transitionsRandom', newTransitionsRandom)
})

const searchEffect = (event) => {
  if (!event.query.trim().length) {
    filteredEffects.value = [...data.value]
  } else {
    filteredEffects.value = data.value.filter((effect) => {
      return effect.name.toLowerCase().includes(event.query.toLowerCase())
    })
  }
}
</script>

<template>
  <div class="flex gap-2 items-center">
    <AutoComplete
      v-model="selectedEffect"
      :suggestions="filteredEffects"
      optionLabel="name"
      dropdown
      @complete="searchEffect"
      placeholder="Chọn danh sách từ wishlist"
      class="flex-1"
    />
  </div>
</template>
