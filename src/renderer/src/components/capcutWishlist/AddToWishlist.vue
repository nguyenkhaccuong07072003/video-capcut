<script setup>
import WishlistForm from './WishlistForm.vue'
import { createToastUtils } from '../../utils/toastUtils'

const { showSuccess, showError } = createToastUtils()
const emit = defineEmits(['close'])

const onSubmit = async (cleanData) => {
  try {
    const result = await window.electron?.invoke?.('save-wishlist', cleanData)

    if (result?.success) {
      showSuccess(result?.message ?? 'Saved wishlist successfully')
      emit('close')
    } else {
      const msg = result?.error ?? 'Failed to save wishlist'
      showError(String(msg))
    }
  } catch (err) {
    showError(err && err.message ? err.message : String(err))
  }
}
</script>

<template>
  <WishlistForm :showReset="true" @submit="onSubmit" />
</template>
