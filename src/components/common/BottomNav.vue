<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { CalendarDays, Backpack, TrainFront, Coins } from 'lucide-vue-next'
import { useScheduleStore } from '@/stores/schedule'
import { extractLocaleFromPath, localizePath } from '@/utils/localeRoute'

const { t } = useI18n()
const route = useRoute()
const currentLocale = computed(() => extractLocaleFromPath(route.path))

type TabType = 'schedule' | 'packing' | 'transport' | 'budget'

interface Props {
  currentTab: TabType
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'update:currentTab', tab: TabType): void
}>()

const scheduleStore = useScheduleStore()
const currentRouteSlug = computed(() => {
  const routeId = scheduleStore.currentRouteId || 'frances'
  const branchId = scheduleStore.currentDraft?.branchId
  if (routeId === 'portugues' && branchId === 'costa') {
    return `${routeId}/${branchId}`
  }
  return routeId
})

// 點擊分頁：若已在該分頁則自動平滑回到頂端，反之切換分頁
function handleTabClick(tab: TabType) {
  if (props.currentTab === tab) {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } else {
    emit('update:currentTab', tab)
  }
}
</script>

<template>
  <nav :aria-label="t('nav.mobileNavLabel')" class="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 pb-safe backdrop-blur-md lg:hidden print:hidden">
    <div class="grid h-16 grid-cols-4 items-center">
      <a
        :href="localizePath(`/schedule/${currentRouteSlug}`, currentLocale)"
        :class="[
          'flex h-full flex-col items-center justify-center gap-1 transition-colors cursor-pointer',
          currentTab === 'schedule' ? 'text-amber-600 font-medium' : 'text-slate-500 hover:text-slate-800',
        ]"
        @click.prevent="handleTabClick('schedule')"
      >
        <CalendarDays class="h-5 w-5" />
        <span class="text-[11px]">{{ t('nav.schedule') }}</span>
      </a>

      <a
        :href="localizePath('/packing', currentLocale)"
        :class="[
          'flex h-full flex-col items-center justify-center gap-1 transition-colors cursor-pointer',
          currentTab === 'packing' ? 'text-amber-600 font-medium' : 'text-slate-500 hover:text-slate-800',
        ]"
        @click.prevent="handleTabClick('packing')"
      >
        <Backpack class="h-5 w-5" />
        <span class="text-[11px]">{{ t('nav.packing') }}</span>
      </a>

      <a
        :href="localizePath(`/transport/${currentRouteSlug}`, currentLocale)"
        :class="[
          'flex h-full flex-col items-center justify-center gap-1 transition-colors cursor-pointer',
          currentTab === 'transport' ? 'text-amber-600 font-medium' : 'text-slate-500 hover:text-slate-800',
        ]"
        @click.prevent="handleTabClick('transport')"
      >
        <TrainFront class="h-5 w-5" />
        <span class="text-[11px]">{{ t('nav.transport') }}</span>
      </a>

      <a
        :href="localizePath('/budget', currentLocale)"
        :class="[
          'flex h-full flex-col items-center justify-center gap-1 transition-colors cursor-pointer',
          currentTab === 'budget' ? 'text-amber-600 font-medium' : 'text-slate-500 hover:text-slate-800',
        ]"
        @click.prevent="handleTabClick('budget')"
      >
        <Coins class="h-5 w-5" />
        <span class="text-[11px]">{{ t('nav.budget') }}</span>
      </a>
    </div>
  </nav>
</template>
