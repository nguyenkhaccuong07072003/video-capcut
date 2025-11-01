<script setup>
import { ref, watch } from 'vue'
import Dropdown from 'primevue/dropdown'
import MultiSelect from 'primevue/multiselect'
import { HiMagnifyingGlass } from '@kalimahapps/vue-icons'

const props = defineProps({
  label: {
    type: String,
    required: true
  },
  items: {
    type: Array,
    required: true
  },
  placeholder: {
    type: String,
    default: 'Chọn một item...'
  },
  modelValue: {
    type: [Object, Array],
    default: null
  },
  multiple: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue'])

const selectedItem = ref(props.modelValue)

// Watch for prop changes
watch(
  () => props.modelValue,
  (newValue) => {
    selectedItem.value = newValue
  },
  { immediate: true }
)

const handleChange = (value) => {
  selectedItem.value = value
  emit('update:modelValue', value)
}
</script>

<template>
  <div class="flex flex-col">
    <label class="font-semibold">{{ label }}</label>

    <!-- MultiSelect for multiple selection -->
    <MultiSelect
      v-if="multiple"
      :modelValue="selectedItem"
      @update:modelValue="handleChange"
      :options="items"
      optionLabel="name"
      dataKey="name"
      optionValue="name"
      :placeholder="placeholder"
      class="w-full"
      :pt="{
        root: { class: 'w-full' },
        labelContainer: {
          class: ''
        },
        panel: {
          class: 'max-h-56 overflow-auto shadow-sd-main border-0 rounded-[15px] mt-1'
        },
        item: {
          class: ' hover:bg-blue-50 transition-colors duration-150'
        },
        checkboxContainer: {
          class: 'mr-3'
        }
      }"
      :filter="true"
      :maxSelectedLabels="2"
      selectedItemsLabel="{0} items đã chọn"
    >
      <template #filtericon>
        <HiMagnifyingGlass class="w-4 h-4" />
      </template>
    </MultiSelect>

    <!-- Dropdown for single selection -->
    <Dropdown
      v-else
      :modelValue="selectedItem"
      @update:modelValue="handleChange"
      :options="items"
      optionLabel="name"
      :placeholder="placeholder"
      class="w-full"
      :pt="{
        root: { class: 'w-full' },
        input: {
          class: ''
        },
        panel: {
          class: 'max-h-64 overflow-auto shadow-lg border-0 rounded-xl mt-1'
        },
        item: {
          class: 'hover:bg-blue-50 transition-colors duration-150'
        }
      }"
      :filter="true"
    >
      <template #filtericon>
        <HiMagnifyingGlass class="w-4 h-4" />
      </template>
    </Dropdown>
  </div>
</template>
