<script setup>
import { ref } from 'vue'
import WishlistForm from './WishlistForm.vue'
import { createToastUtils } from '../../utils/toastUtils'

const props = defineProps({
  itemToEdit: {
    type: Object,
    required: true
  }
})

const { showSuccess, showError } = createToastUtils()
const emit = defineEmits(['close'])

const isSaving = ref(false)

const onSubmit = (payload) => {
  if (isSaving.value) return

  isSaving.value = true
  const cleanData = { ...payload, id: props.itemToEdit.id }
  window.electron
    .invoke('update-wishlist', cleanData)
    .then((result) => {
      if (result.success) {
        showSuccess(result.message)
        emit('close')
      } else {
        showError(result.error)
      }
    })
    .catch((error) => {
      showError(error.message)
    })
    .finally(() => {
      isSaving.value = false
    })
}
</script>

<template>
  <WishlistForm :model-value="itemToEdit" :showReset="false" @submit="onSubmit" />
</template>
