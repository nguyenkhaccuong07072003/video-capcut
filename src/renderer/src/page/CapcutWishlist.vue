<script setup>
import { ref, onMounted } from 'vue'
import Dialog from 'primevue/dialog'
import { useConfirm } from 'primevue/useconfirm'
import { createToastUtils } from '../utils/toastUtils'
import AddToWishlist from '../components/capcutWishlist/AddToWishlist.vue'
import EditWishlist from '../components/capcutWishlist/EditWishlist.vue'
import { McDelete2Line, ClEditPencil01, MdVideoLibrary, AkPlus } from '@kalimahapps/vue-icons'

const confirm = useConfirm()
const { showSuccess, showError } = createToastUtils()
const isDialogVisible = ref(false)
const isDialogChangeVisible = ref(false)
const wishlistItems = ref([])
const itemCurrent = ref(null)

// Handle dialog close
const handleDialogClose = () => {
  isDialogVisible.value = false
  isDialogChangeVisible.value = false
  itemCurrent.value = null
  loadWishlist()
}

const loadWishlist = async () => {
  const wishlist = await window.electron.invoke('get-wishlist')
  wishlistItems.value = wishlist
}

const handleSelectItem = (item) => {
  itemCurrent.value = item
  isDialogChangeVisible.value = true
}

const handleDeleteItem = (item) => {
  confirm.require({
    message: `Are you sure you want to delete "${item.name}" from Wishlist?`,
    header: 'Confirm Delete',
    icon: 'pi pi-exclamation-triangle',
    acceptClass: 'p-button-danger',
    acceptLabel: 'Delete',
    rejectLabel: 'Cancel',
    
    accept: async () => {
      try {
        const result = await window.electron.invoke('delete-wishlist', item.id, item.name)
        if (result.success) {
          showSuccess(result.message)
          await loadWishlist() // Reload the list
        } else {
          showError(result.error)
        }
      } catch (error) {
        showError('Lỗi khi xóa wishlist: ' + error.message)
      }
    }
  })
}

const getItemStats = (item) => {
  const stats = []
  if (item.effect?.length) stats.push(`${item.effect.length} Effects`)
  if (item.transition?.length) stats.push(`${item.transition.length} Transitions`)
  if (item.animationIn?.length) stats.push(`${item.animationIn.length} Animation In`)
  if (item.animationOut?.length) stats.push(`${item.animationOut.length} Animation Out`)
  if (item.animationCombo?.length) stats.push(`${item.animationCombo.length} Animation Combo`)
  return stats
}

onMounted(() => {
  loadWishlist()
})
</script>

<template>
  <div class="relative space-y-4">
    <!-- Compact Header -->
    <div class="">
      <h1 class="text-[1.25rem] font-bold">Capcut Wishlist</h1>
      <p class="text-secondary">Manage and add effects to favorites list</p>
    </div>

    <!-- Compact Add Button -->
    <div class="flex justify-center">
      <button
        type="button"
        @click="isDialogVisible = true"
        class="group flex items-center gap-1 px-3 py-2.5 bg-gradient-to-r bg-main hover:bg-[#00A275] text-white font-medium rounded-lg  transition-all duration-300"
      >
        <AkPlus class="w-4 h-4 z-10" />
        <span class="">Thêm Wishlist mới</span>
      </button>
    </div>

    <!-- Content Area -->
    <div class="!mt-6 mx-auto">
      <!-- Compact Empty State -->
      <div v-if="wishlistItems.length === 0" class="text-center py-12">
        <div class="relative mb-6">
          <div
            class="w-20 h-20 mx-auto bg-gradient-to-br from-gray-100 to-gray-200 rounded-2xl flex items-center justify-center shadow-sm"
          >
            <MdVideoLibrary class="w-10 h-10 text-gray-400" />
          </div>
        </div>
        <h3 class="text-xl font-bold mb-2">Chưa có wishlist nào</h3>
        <p class="text-secondary mb-1 text-sm">Tạo bộ sưu tập hiệu ứng đầu tiên của bạn</p>
        <p class="text-xs text-secondary">Nhấn "Thêm Wishlist Mới" để bắt đầu</p>
      </div>

      <!-- Compact Wishlist Grid -->
      <div v-else class="space-y-3">
        <!-- Compact Stats Header -->

        <h2 class="text-[1rem] font-semibold">
          {{ wishlistItems.length }} wishlist{{ wishlistItems.length > 1 ? 's' : '' }}
        </h2>

        <!-- Compact Wishlist Cards Grid -->
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          <div
            v-for="item in wishlistItems"
            :key="item.id || item.name"
            class="group p-4 space-y-3 bg-white shadow-sd-main rounded-[.9375rem] border-b-[.375rem] border-main transition-all duration-500 hover:-translate-y-1 overflow-hidden min-h-[120px] flex flex-col"
          >
            <!-- Title -->
            <div class="z-10 flex-1 space-y-3">
              <h3
                class="font-semibold truncate group-hover:text-main transition-colors duration-300"
                :title="item.name"
              >
                {{ item.name }}
              </h3>
              <p
                class="text-secondary text-xs overflow-hidden line-clamp-2 flex flex-wrap gap-x-2.5 gap-y-1.5"
              >
                <template v-if="getItemStats(item).length">
                  <span
                    v-for="(stat, i) in getItemStats(item)"
                    :key="i"
                    class="flex items-center gap-1 whitespace-nowrap"
                  >
                    <span class="w-1.5 h-1.5 rounded-full bg-secondary"></span>
                    {{ stat }}
                  </span>
                </template>
                <span v-else>Chưa có dữ liệu</span>
              </p>
            </div>

            <!-- Compact Action Buttons -->
            <div
              class="flex items-center justify-end gap-2 transition-all duration-300"
            >
              <button
                @click.stop="handleSelectItem(item)"
                class="flex items-center justify-center w-7 h-7 bg-[#01b9811a] hover:bg-main text-main hover:text-white rounded-lg transition-colors duration-200 "
              >
                <ClEditPencil01 class="w-4 h-4" />
              </button>
              <button
                @click.stop="handleDeleteItem(item)"
                class="flex items-center justify-center w-7 h-7 bg-[#E434361A] hover:bg-[#E43436]  text-[#E43436] hover:text-white rounded-lg transition-colors duration-200"
              >
                <McDelete2Line class="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Compact Dialogs -->
    <Dialog
      v-model:visible="isDialogVisible"
      modal
      header="Thêm vào wishlist"
      :style="{ width: '85vw', maxWidth: '800px' }"
      class="!rounded-[.9375rem] !shadow-sd-main [&_.p-dialog-title]:!text-lg !border-none !text-primary [&_.p-dialog-header]:!pb-2 overflow-hidden"
    >
      <AddToWishlist :visible="isDialogVisible" @close="handleDialogClose" />
    </Dialog>

    <Dialog
      v-model:visible="isDialogChangeVisible"
      modal
      header="Chỉnh sửa wishlist"
      :style="{ width: '85vw', maxWidth: '800px' }"
      class="rounded-xl overflow-hidden"
    >
      <EditWishlist v-if="itemCurrent" :itemToEdit="itemCurrent" @close="handleDialogClose" />
    </Dialog>
  </div>
</template>
<style >
.p-dialog.p-component.p-confirmdialog{
  width: 40rem!important;
}
.p-dialog-header{
  padding-bottom: 0.5rem!important;
}
.p-confirmdialog-icon{
  font-size: 24px!important;
  color: #E43436!important;
}
span.pi.pi-exclamation-triangle.p-confirmdialog-icon {
    display: flex!important;
    align-items: center!important;

}
.p-confirmdialog .p-dialog-content{
  gap: 0px!important;
  padding-bottom: 8px!important;
}
button.p-button.p-component.p-confirmdialog-reject-button,
button.p-button.p-component.p-confirmdialog-accept-button.p-button-danger{
  font-size: 14px;
  padding: 8px 16px;
}
.p-dialog-title{
  font-size: 18px!important;
}
</style>