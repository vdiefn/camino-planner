<script setup lang="ts">
import { ref, watch, onMounted, defineAsyncComponent, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppHeader from '@/components/common/AppHeader.vue'
import AppFooter from '@/components/common/AppFooter.vue'
import BottomNav from '@/components/common/BottomNav.vue'
import BackToTop from '@/components/common/BackToTop.vue'
import AsyncTabLoading from '@/components/common/AsyncTabLoading.vue'
import AsyncTabError from '@/components/common/AsyncTabError.vue'
import ScheduleView from '@/views/ScheduleView.vue'
import { useSyncBackup } from '@/composables/useSyncBackup'
import { usePackingStore } from '@/stores/packing'
import { useScheduleStore } from '@/stores/schedule'
import { AVAILABLE_ROUTES } from '@/data/routes'
import { extractLocaleFromPath, localizePath, stripLocalePrefix } from '@/utils/localeRoute'
import type { RouteId } from '@/types/route'

// 非首屏分頁採用非同步載入（Code Splitting），降低首屏主執行緒負擔並提供載入與重試狀態
const createAsyncTab = (loader: () => Promise<{ default: Component }>) =>
  defineAsyncComponent({
    loader,
    loadingComponent: AsyncTabLoading,
    errorComponent: AsyncTabError,
    delay: 150,
    timeout: 15000,
  })

const PackingView = createAsyncTab(() => import('@/views/PackingView.vue'))
const TransportView = createAsyncTab(() => import('@/views/TransportView.vue'))
const BudgetView = createAsyncTab(() => import('@/views/BudgetView.vue'))

const route = useRoute()
const router = useRouter()
const scheduleStore = useScheduleStore()

// 依據當前 URL Path 初始化分頁狀態（剝離 /en 語系前綴）
const getTabFromRoute = (path: string): 'schedule' | 'packing' | 'transport' | 'budget' => {
  const basePath = stripLocalePrefix(path)
  if (basePath.startsWith('/packing')) return 'packing'
  if (basePath.startsWith('/transport')) return 'transport'
  if (basePath.startsWith('/budget')) return 'budget'
  return 'schedule'
}

// 當前啟用的分頁標籤：'schedule' | 'packing' | 'transport' | 'budget'
const currentTab = ref<'schedule' | 'packing' | 'transport' | 'budget'>(getTabFromRoute(route.path))

// 同步 URL 中的 :routeId 與 :branchId 至 Pinia Store（支援瀏覽器上一頁/下一頁與直接造訪特定路線）
const syncRouteIdFromUrl = () => {
  const routeIdParam = route.params.routeId as RouteId
  const branchIdParam = route.params.branchId as string | undefined

  if (routeIdParam && AVAILABLE_ROUTES.some((r) => r.id === routeIdParam)) {
    if (scheduleStore.currentRouteId !== routeIdParam) {
      scheduleStore.switchRoute(routeIdParam)
    }
    if (branchIdParam && scheduleStore.currentDraft?.branchId !== branchIdParam) {
      scheduleStore.switchBranch(branchIdParam)
    }
  }
}

watch(
  () => [route.params.routeId, route.params.branchId],
  () => {
    syncRouteIdFromUrl()
  },
  { immediate: true }
)

// 監聽路由變化同步更新 currentTab（例如上一頁/下一頁）
watch(
  () => route.path,
  (newPath) => {
    currentTab.value = getTabFromRoute(newPath)
  }
)

// 當使用者點擊分頁頁籤時，同步更新網址路徑（自動攜帶當前選定之路線與分支 ID）
watch(currentTab, (newTab) => {
  let targetPath = `/${newTab}`
  if (newTab === 'schedule' || newTab === 'transport') {
    const routeId = scheduleStore.currentRouteId || 'frances'
    const branchId = scheduleStore.currentDraft?.branchId
    if (routeId === 'portugues' && branchId === 'costa') {
      targetPath = `/${newTab}/${routeId}/${branchId}`
    } else {
      targetPath = `/${newTab}/${routeId}`
    }
  }
  const localizedTargetPath = localizePath(targetPath, extractLocaleFromPath(route.path))
  if (route.path !== localizedTargetPath) {
    router.push(localizedTargetPath)
  }
})

// 初始化裝備資料與檢查網址是否帶有 #sync=... 外部同步資料
const packingStore = usePackingStore()
const { checkUrlHashOnMount } = useSyncBackup()
onMounted(() => {
  packingStore.syncWithLatestDefaults()
  checkUrlHashOnMount()
})
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans transition-colors duration-200">
    <!-- 頂部通用導覽列 -->
    <AppHeader v-model:current-tab="currentTab" />

    <!-- 主內容呈現區 -->
    <main class="flex-1">
      <!-- 動態排程 -->
      <ScheduleView v-if="currentTab === 'schedule'" />

      <!-- 科學化裝備負重試算 -->
      <PackingView v-else-if="currentTab === 'packing'" />

      <!-- 起點交通轉乘決策 -->
      <TransportView v-else-if="currentTab === 'transport'" />

      <!-- 朝聖花費預算試算 -->
      <BudgetView v-else-if="currentTab === 'budget'" />
    </main>

    <!-- 全域通用頁尾（手機版預留底部導覽列高度避讓） -->
    <AppFooter class="pb-20 md:pb-2.5" />

    <!-- 全站回到頂部極簡懸浮圓鈕 -->
    <BackToTop />

    <!-- 手機端底部固定導覽列 -->
    <BottomNav v-model:current-tab="currentTab" />
  </div>
</template>
