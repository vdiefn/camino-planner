<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Dialog, DialogPanel, DialogTitle, TransitionRoot, TransitionChild } from '@headlessui/vue'
import { X, BedDouble, ExternalLink, Phone, MessageSquare, Flag, Loader2 } from 'lucide-vue-next'
import type { Accommodation, UserStage, Waypoint } from '@/types/camino'
import { useScheduleStore } from '@/stores/schedule'
import { useFeedbackModal } from '@/composables/useFeedbackModal'

const { t, locale } = useI18n()

const props = defineProps<{
  isOpen: boolean;
  stage: UserStage | null;
}>()

const emit = defineEmits<{
  (e: 'close'): void;
}>()

const scheduleStore = useScheduleStore()
const { openFeedback } = useFeedbackModal()

const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const

type CardClosureState = 'OPEN' | 'SEASONAL_OPEN' | 'OFF_SEASON' | 'TEMPORARILY_CLOSED'

// 從 YYYY-MM-DD 純字串解析行程抵達月份（1~12），避免時區偏移誤判
const stageMonth = computed<number | null>(() => {
  const raw = props.stage?.date
  if (!raw) return null
  const parts = raw.split('-')
  if (parts.length < 2) return null
  const m = Number(parts[1])
  return Number.isInteger(m) && m >= 1 && m <= 12 ? m : null
})

function formatMonthLabel(month: number): string {
  if (locale.value === 'en') {
    return EN_MONTHS[month - 1] ?? String(month)
  }
  return String(month)
}

function isMonthInRange(month: number, [start, end]: [number, number]): boolean {
  return start <= end
    ? month >= start && month <= end
    : month >= start || month <= end
}

function getCardClosureState(acc: Accommodation): CardClosureState {
  if (acc.operatingStatus === 'TEMPORARILY_CLOSED') return 'TEMPORARILY_CLOSED'
  if (acc.operatingStatus === 'SEASONAL' || acc.openMonths) {
    if (acc.openMonths && stageMonth.value !== null && !isMonthInRange(stageMonth.value, acc.openMonths)) {
      return 'OFF_SEASON'
    }
    return 'SEASONAL_OPEN'
  }
  return 'OPEN'
}

function isDimmedCard(acc: Accommodation): boolean {
  const state = getCardClosureState(acc)
  return state === 'TEMPORARILY_CLOSED' || state === 'OFF_SEASON'
}

function formatOperatingHours(acc: Accommodation): string {
  if (acc.operatingStatus === 'TEMPORARILY_CLOSED') {
    return t('schedule.albergueModal.operatingHours', {
      value: t('schedule.albergueModal.status.temporarilyClosed'),
    })
  }
  if (acc.openMonths) {
    const range = t('schedule.albergueModal.status.openMonthsShort', {
      start: formatMonthLabel(acc.openMonths[0]),
      end: formatMonthLabel(acc.openMonths[1]),
    })
    return t('schedule.albergueModal.operatingHours', { value: range })
  }
  if (acc.operatingStatus === 'SEASONAL') {
    return t('schedule.albergueModal.operatingHours', {
      value: t('schedule.albergueModal.status.seasonal'),
    })
  }
  return t('schedule.albergueModal.operatingHours', {
    value: t('schedule.albergueModal.yearRound'),
  })
}

const allAccommodations = shallowRef<Accommodation[]>([])
const hasLoadedAccommodations = ref(false)
const isLoadingAccommodations = ref(false)
const hasLoadError = ref(false)

async function ensureAccommodationsLoaded() {
  if (hasLoadedAccommodations.value || isLoadingAccommodations.value) return
  isLoadingAccommodations.value = true
  hasLoadError.value = false
  try {
    const mod = await import('@/data/accommodations')
    allAccommodations.value = mod.accommodations
    hasLoadedAccommodations.value = true
  } catch (error) {
    console.error('[AlbergueModal] 載入庇護所資料失敗:', {
      waypointId: props.stage?.endWaypointId,
      error,
    })
    hasLoadError.value = true
  } finally {
    isLoadingAccommodations.value = false
  }
}

watch(
  () => props.isOpen,
  (open) => {
    if (open) {
      void ensureAccommodationsLoaded()
    }
  },
  { immediate: true },
)

// 取得該分段結束城鎮（向 Store 集中查找）
const endWaypoint = computed<Waypoint | undefined>(() => {
  if (!props.stage) return undefined
  return scheduleStore.getWaypoint(props.stage.endWaypointId)
})

// 取得該分段結束城鎮的所有庇護所（現役優先、季節休館次之、整修暫閉沉底）
const localAlbergues = computed(() => {
  if (!props.stage) return []
  const matched = allAccommodations.value.filter(a => a.waypointId === props.stage!.endWaypointId)
  const getSortRank = (acc: Accommodation): number => {
    const state = getCardClosureState(acc)
    if (state === 'TEMPORARILY_CLOSED') return 2
    if (state === 'OFF_SEASON') return 1
    return 0
  }
  return [...matched].sort((a, b) => getSortRank(a) - getSortRank(b))
})

function toSafeHttpUrl(raw?: string): string | undefined {
  if (!raw) return undefined
  try {
    const parsed = new URL(raw)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : undefined
  } catch {
    return undefined
  }
}

function toSafeTelHref(raw?: string): string | undefined {
  if (!raw) return undefined
  const cleaned = raw.replace(/[^0-9+]/g, '')
  return cleaned ? `tel:${cleaned}` : undefined
}

// 開啟回報住宿資訊彈窗
function handleReport(albergueName?: string) {
  const townName = endWaypoint.value?.localName || endWaypoint.value?.spanishName || props.stage?.endWaypointId || ''
  const target = albergueName ? `${townName} - ${albergueName}` : townName
  openFeedback({
    category: 'data_correction',
    target
  })
}
</script>

<template>
  <TransitionRoot appear :show="isOpen" as="template">
    <Dialog as="div" @close="emit('close')" class="relative z-50">
      <TransitionChild
        as="template"
        enter="duration-200 ease-out"
        enter-from="opacity-0"
        enter-to="opacity-100"
        leave="duration-150 ease-in"
        leave-from="opacity-100"
        leave-to="opacity-0"
      >
        <div class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" />
      </TransitionChild>

      <div class="fixed inset-0 overflow-y-auto">
        <div class="flex min-h-full items-center justify-center p-4">
          <TransitionChild
            as="template"
            enter="duration-200 ease-out"
            enter-from="opacity-0 scale-95"
            enter-to="opacity-100 scale-100"
            leave="duration-150 ease-in"
            leave-from="opacity-100 scale-100"
            leave-to="opacity-0 scale-95"
          >
            <DialogPanel class="w-full max-w-lg transform overflow-hidden rounded-xl bg-white p-6 shadow-2xl transition-all border border-slate-200">
              <div class="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <DialogTitle as="h3" class="text-base text-slate-900 flex items-center gap-2">
                    <BedDouble class="w-5 h-5 text-slate-900" />
                    {{ endWaypoint?.localName || endWaypoint?.spanishName || stage?.endWaypointId }}
                  </DialogTitle>
                </div>
                <button
                  type="button"
                  @click="emit('close')"
                  class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 transition cursor-pointer"
                >
                  <X class="w-5 h-5" />
                </button>
              </div>

              <!-- 全城外部即時資料入口 -->
              <div class="mt-3 space-y-2">
                <div class="flex items-center gap-2 flex-wrap text-xs">
                  <a
                    :href="`https://www.google.com/maps/search/alojamiento+hotel+albergue+${encodeURIComponent(endWaypoint?.spanishName || '')}`"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition flex items-center gap-1 font-normal"
                  >
                    <ExternalLink class="w-3 h-3" />
                    {{ t('schedule.albergueModal.googleMapSearch') }}
                  </a>
                </div>
              </div>
              <!-- 庇護所清單 -->
              <div class="mt-3 space-y-3 max-h-96 overflow-y-auto pr-1">
                <div
                  v-if="isLoadingAccommodations"
                  class="flex flex-col items-center justify-center py-12 px-4 text-slate-500"
                >
                  <Loader2 class="w-6 h-6 animate-spin text-amber-500 mb-2" />
                  <p class="text-xs font-medium">
                    {{ locale === 'en' ? 'Loading accommodations...' : '載入庇護所資料中…' }}
                  </p>
                </div>

                <div
                  v-else-if="hasLoadError"
                  class="py-6 px-4 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-3 my-2"
                >
                  <p class="text-xs text-slate-600 font-normal">
                    {{ locale === 'en' ? 'Failed to load accommodations. Please check your connection and try again.' : '庇護所資料載入失敗，請確認網路連線後重試。' }}
                  </p>
                  <button
                    type="button"
                    @click="ensureAccommodationsLoaded"
                    class="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    {{ locale === 'en' ? 'Retry' : '重新載入' }}
                  </button>
                </div>

                <div
                  v-else-if="localAlbergues.length === 0"
                  class="py-6 px-4 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-3 my-2"
                >
                  <p class="text-xs text-slate-600 font-normal">
                    {{ t('schedule.albergueModal.noMunicipalDesc') }}
                  </p>
                  <div class="flex items-center justify-center gap-2 flex-wrap text-xs">
                    <a
                      :href="`https://www.gronze.com/buscar?search_api_views_fulltext=${encodeURIComponent(endWaypoint?.localName || endWaypoint?.spanishName || '')}`"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 transition shadow-xs flex items-center gap-1.5"
                    >
                      <ExternalLink class="w-3.5 h-3.5 text-amber-600" />
                      {{ t('schedule.albergueModal.gronzeSearch') }}
                    </a>
                    <a
                      :href="`https://www.google.com/maps/search/alojamiento+hotel+albergue+${encodeURIComponent(endWaypoint?.spanishName || endWaypoint?.localName || '')}`"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="px-3 py-1.5 rounded-lg bg-white text-slate-800 border border-slate-300 hover:bg-slate-100 transition shadow-xs flex items-center gap-1.5"
                    >
                      <ExternalLink class="w-3.5 h-3.5 text-slate-600" />
                      {{ t('schedule.albergueModal.openGoogleMaps') }}
                    </a>
                  </div>
                </div>

                <div
                  v-for="albergue in localAlbergues"
                  :key="albergue.id"
                  class="px-3 py-2 rounded-xl border space-y-2.5"
                  :class="
                    getCardClosureState(albergue) === 'TEMPORARILY_CLOSED'
                      ? 'border-rose-200 bg-slate-100/80 opacity-80'
                      : isDimmedCard(albergue)
                      ? 'border-slate-200 bg-slate-100/80 opacity-85'
                      : 'border-slate-200 bg-slate-50/50'
                  "
                >
                  <div class="min-w-0">
                    <div class="text-slate-900 font-bold leading-snug">
                      {{ albergue.name }}
                    </div>
                    <div v-if="albergue.chineseName && locale !== 'en'" class="text-xs text-slate-500 mt-0.5">
                      {{ albergue.chineseName }}
                    </div>
                  </div>

                  <div class="flex items-center gap-1.5 flex-wrap">
                      <span
                        class="px-2 py-0.5 rounded text-[11px] font-medium"
                        :class="[
                          albergue.type === 'MUNICIPAL'
                            ? 'bg-emerald-100 text-emerald-800'
                            : albergue.type === 'PAROCHIAL'
                            ? 'bg-purple-100 text-purple-800'
                            : albergue.type === 'HOTEL'
                            ? 'bg-indigo-100 text-indigo-800'
                            : albergue.type === 'HOSTEL'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-amber-100 text-amber-800'
                        ]"
                      >
                        {{ t(`schedule.albergueModal.types.${albergue.type || 'PRIVATE'}`) }}
                      </span>
                      <span
                        v-if="getCardClosureState(albergue) === 'TEMPORARILY_CLOSED'"
                        class="px-2 py-0.5 rounded text-[11px] font-medium bg-rose-100 text-rose-800 border border-rose-200"
                      >
                        {{ t('schedule.albergueModal.status.temporarilyClosed') }}
                      </span>
                      <span
                        v-else-if="getCardClosureState(albergue) === 'OFF_SEASON'"
                        class="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-600 text-white"
                      >
                        {{ t('schedule.albergueModal.status.offSeason') }}
                      </span>
                      <span
                        v-if="typeof albergue.hasKitchen === 'boolean'"
                        class="px-2 py-0.5 rounded text-[11px] font-medium border"
                        :class="
                          albergue.hasKitchen
                            ? 'bg-sky-50 text-sky-800 border-sky-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        "
                      >
                      {{
                        albergue.hasKitchen
                          ? t('schedule.albergueModal.kitchen.available')
                          : t('schedule.albergueModal.kitchen.unavailable')
                      }}
                    </span>
                  </div>

                  <div class="space-y-1 text-xs text-slate-700">
                    <div v-if="albergue.bedCount || albergue.priceEur" class="flex items-center gap-3">
                      <span v-if="albergue.bedCount">{{ t('schedule.albergueModal.beds', { count: albergue.bedCount }) }}</span>
                      <span v-if="albergue.priceEur">{{ t('schedule.albergueModal.approxPrice', { price: albergue.priceEur }) }}</span>
                    </div>
                    <div>
                      {{ formatOperatingHours(albergue) }}
                    </div>
                  </div>

                  <div
                    v-if="getCardClosureState(albergue) === 'TEMPORARILY_CLOSED'"
                    class="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5 leading-relaxed"
                  >
                    {{ t('schedule.albergueModal.temporarilyClosedNotice') }}
                  </div>

                  <div v-if="albergue.notes" class="text-xs text-slate-600 leading-relaxed">
                    {{ albergue.notes }}
                  </div>

                  <!-- 預訂管道連結按鈕與勘誤按鈕 -->
                  <div class="pt-2 flex items-center justify-between gap-2 flex-wrap border-t border-slate-200/60">
                    <div class="flex items-center gap-2 flex-wrap">
                      <a
                        v-if="toSafeHttpUrl(albergue.bookingChannels.bookingComUrl)"
                        :href="toSafeHttpUrl(albergue.bookingChannels.bookingComUrl)"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="px-2.5 py-1 rounded text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 transition flex items-center gap-1"
                        :title="t('schedule.albergueModal.bookingTitle')"
                      >
                        <ExternalLink class="w-3 h-3" />
                        Booking
                      </a>

                      <a
                        v-if="toSafeHttpUrl(albergue.bookingChannels.officialWebsiteUrl)"
                        :href="toSafeHttpUrl(albergue.bookingChannels.officialWebsiteUrl)"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="px-2.5 py-1 rounded text-xs font-medium bg-slate-700 text-white hover:bg-slate-800 transition flex items-center gap-1"
                      >
                        <ExternalLink class="w-3 h-3" />
                        {{ t('schedule.albergueModal.officialSite') }}
                      </a>

                      <a
                        v-if="albergue.bookingChannels.whatsapp"
                        :href="`https://wa.me/${albergue.bookingChannels.whatsapp.replace(/[^0-9]/g, '')}`"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="px-2.5 py-1 rounded text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 transition flex items-center gap-1"
                      >
                        <MessageSquare class="w-3 h-3" />
                        WhatsApp
                      </a>

                      <a
                        v-if="toSafeTelHref(albergue.bookingChannels.phone)"
                        :href="toSafeTelHref(albergue.bookingChannels.phone)"
                        class="px-2.5 py-1 rounded text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 transition flex items-center gap-1"
                      >
                        <Phone class="w-3 h-3" />
                        {{ albergue.bookingChannels.phone }}
                      </a>
                    </div>

                    <!-- 單一庇護所勘誤回報 -->
                    <button
                      type="button"
                      @click="handleReport(albergue.name)"
                      class="text-[11px] text-slate-400 hover:text-amber-600 flex items-center gap-1 transition cursor-pointer py-1"
                      :title="t('schedule.albergueModal.reportTitle')"
                    >
                      <Flag class="w-3 h-3" />
                      <span>{{ t('schedule.albergueModal.reportShort') }}</span>
                    </button>
                  </div>
                </div>
              </div>

              <!-- 底部操作列：左側回報住宿異動、右側關閉 -->
              <div class="mt-6 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  @click="handleReport()"
                  class="text-xs text-slate-500 hover:text-amber-600 flex items-center gap-1.5 transition cursor-pointer font-medium"
                >
                  <Flag class="w-3.5 h-3.5 text-amber-500" />
                  <span>{{ t('schedule.albergueModal.reportTown') }}</span>
                </button>
                <button
                  type="button"
                  @click="emit('close')"
                  class="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition cursor-pointer"
                >
                  {{ t('schedule.albergueModal.close') }}
                </button>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </div>
    </Dialog>
  </TransitionRoot>
</template>
