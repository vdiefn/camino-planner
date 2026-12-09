<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import { useRouteLoading } from '@/composables/useRouteLoading'

const { isRouteLoading } = useRouteLoading()

// 全站共用彈窗以非同步方式載入（Code Splitting），降低首屏主執行緒負擔
const FeedbackModal = defineAsyncComponent(() => import('@/components/common/FeedbackModal.vue'))
const SyncBackupModal = defineAsyncComponent(() => import('@/components/common/SyncBackupModal.vue'))
</script>

<template>
  <!-- 全站路由切換頂部進度條 -->
  <div
    v-if="isRouteLoading"
    aria-hidden="true"
    class="fixed top-0 inset-x-0 z-50 h-0.5 pointer-events-none bg-amber-100/60"
  >
    <div class="h-full bg-amber-500 route-progress-bar" />
  </div>
  <router-view />
  <FeedbackModal />
  <SyncBackupModal />
</template>

<style scoped>
@keyframes route-progress {
  0% {
    width: 12%;
  }
  50% {
    width: 65%;
  }
  100% {
    width: 88%;
  }
}

.route-progress-bar {
  animation: route-progress 2.5s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
}
</style>
