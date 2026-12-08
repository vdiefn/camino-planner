<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  Disclosure,
  DisclosureButton,
  DisclosurePanel,
  Popover,
  PopoverButton,
  PopoverPanel
} from '@headlessui/vue'
import {
  ChevronDown,
  MapPin,
  Coffee,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Calendar,
  ArrowRight
} from 'lucide-vue-next'
import type { UserStage, Waypoint } from '@/types/camino'
import { useScheduleStore } from '@/stores/schedule'
import { getEventsForStage } from '@/utils/calendarHelper'

const props = defineProps<{
  stage: UserStage
  isFirst: boolean
  isLast: boolean
}>()

const emit = defineEmits<{
  (e: 'open-albergue', stage: UserStage): void
  (e: 'change-waypoint', stage: UserStage): void
  (e: 'toggle-rest', dayIndex: number): void
}>()

const scheduleStore = useScheduleStore()
const { locale } = useI18n()
const isEnglish = computed(() => locale.value === 'en')

// 航點查找（改吃 Store 全域查找字典，支援多路線與世界盡頭）
const startWaypoint = computed<Waypoint | undefined>(() => {
  return scheduleStore.getWaypoint(props.stage.startWaypointId)
})

const endWaypoint = computed<Waypoint | undefined>(() => {
  return scheduleStore.getWaypoint(props.stage.endWaypointId)
})

// 當日與抵達航點所對應的朝聖日曆假日／節慶提醒
const stageCalendarEvents = computed(() => {
  return getEventsForStage(
    scheduleStore.currentRouteId,
    props.stage.date,
    props.stage.endWaypointId
  )
})

const getCalendarSeverityClass = (severity?: string) => {
  if (severity === 'critical') return 'bg-rose-50 border-rose-200 text-rose-900'
  if (severity === 'warning') return 'bg-amber-50 border-amber-200 text-amber-900'
  return 'bg-sky-50 border-sky-200 text-sky-900'
}

const getCalendarIconColor = (severity?: string) => {
  if (severity === 'critical') return 'text-rose-600'
  if (severity === 'warning') return 'text-amber-600'
  return 'text-sky-600'
}

// 日期格式化 (MM/DD 星期幾)
const formattedDate = computed(() => {
  const d = new Date(props.stage.date)
  if (isEnglish.value) {
    const enWeekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    return `${d.getMonth() + 1}/${d.getDate()} (${enWeekdays[d.getDay()]})`
  }
  const weekdays = ['日', '一', '二', '三', '四', '五', '六']
  return `${d.getMonth() + 1}/${d.getDate()} (週${weekdays[d.getDay()]})`
})

// 移除全形與半形括號備註的精簡中文名稱（防止手機版因括號內冗長說明導致文字截斷破版）
const cleanChineseName = (name?: string) => {
  return name ? name.replace(/\s*[（(][^）)]*[）)]/g, '').trim() : ''
}

// 將「中文（外文）」拆分為上下兩行顯示
const splitBilingualTitle = (title: string) => {
  const match = title.match(/^(.*?)\s*[（(]([^）)]+)[）)]\s*$/)
  if (!match) return { primary: title, secondary: '' }
  return { primary: match[1].trim(), secondary: match[2].trim() }
}

// Google 地圖外連搜尋
const openGoogleMapSearch = (queryType: 'supermarket' | 'pharmacy' | 'city') => {
  const townName = endWaypoint.value?.spanishName || endWaypoint.value?.chineseName || ''
  if (!townName) return

  let keyword = townName
  if (queryType === 'supermarket') {
    keyword = `${townName} Supermercado`
  } else if (queryType === 'pharmacy') {
    keyword = `${townName} Farmacia`
  }

  const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(keyword)}`
  window.open(url, '_blank', 'noopener,noreferrer')
}
</script>

<template>
  <div
    class="rounded-xl border transition-all duration-200 bg-white"
    :class="[
      stage.isRestDay
        ? 'border-purple-300'
        : stage.isExtensionStage
          ? 'border-sky-300 bg-sky-50/15'
          : 'border-slate-200 hover:border-orange-200'
    ]"
  >
    <!-- 電腦版視圖 (md 及以上：直接完整展開) -->
    <div class="hidden md:block p-5">
      <div class="flex items-start justify-between gap-4">
        <!-- 左側：天數標籤與路線 -->
        <div class="flex items-start gap-4">
          <div
            class="flex flex-col items-center justify-center w-14 h-14 rounded-xl text-center shrink-0 bg-white shadow-xs"
            :class="[
              stage.isRestDay
                ? 'border-2 border-purple-300'
                : stage.isExtensionStage
                  ? 'border-2 border-sky-400 bg-sky-50/40'
                  : 'border-2 border-orange-300'
            ]"
          >
            <span class="text-xs font-normal text-slate-700">DAY</span>
            <span class="text-lg leading-tight font-medium text-slate-900">{{ stage.dayIndex }}</span>
          </div>

          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-xs sm:text-sm text-slate-700 font-normal">
                {{ formattedDate }}
              </span>
              <span
                v-if="stage.isRestDay"
                class="px-2 py-0.5 rounded-full text-xs sm:text-sm font-normal bg-purple-100 text-purple-800"
              >
                {{ $t('schedule.badges.restDay') }}
              </span>
              <span
                v-if="stage.isExtensionStage && !stage.isRestDay"
                class="px-2 py-0.5 rounded-full text-xs sm:text-sm font-medium bg-sky-50 border border-sky-200 text-sky-900"
              >
                {{ $t('schedule.badges.extension') }}
              </span>
              <span
                v-if="stage.routeVariant === 'NAPOLEON'"
                class="px-2 py-0.5 rounded-full text-xs sm:text-sm font-medium bg-amber-50 text-amber-900 border border-amber-200"
              >
                {{ $t('schedule.badges.napoleon') }}
              </span>
              <span
                v-else-if="stage.routeVariant === 'VALCARLOS'"
                class="px-2 py-0.5 rounded-full text-xs sm:text-sm font-medium bg-sky-50 text-sky-900 border border-sky-200"
              >
                {{ $t('schedule.badges.valcarlos') }}
              </span>
              <span
                v-if="!stage.isRestDay && (stage.endWaypointId === 'SANTIAGO_DE_COMPOSTELA' || stage.endWaypointId.endsWith(':santiago'))"
                class="px-2 py-0.5 rounded-full text-xs sm:text-sm font-medium bg-amber-50 text-amber-800 border border-amber-200"
              >
                {{ $t('schedule.badges.destination') }}
              </span>
              <Popover v-if="stageCalendarEvents.length > 0" v-slot="{ open }" class="relative">
                <PopoverButton
                  class="px-2 py-0.5 rounded-full text-xs sm:text-sm font-medium inline-flex items-center gap-1 border cursor-pointer transition focus:outline-none"
                  :class="getCalendarSeverityClass(stageCalendarEvents[0]?.severity)"
                >
                  <span>{{ isEnglish ? stageCalendarEvents[0]?.titleEn : cleanChineseName(stageCalendarEvents[0]?.title) }}</span>
                  <span v-if="stageCalendarEvents.length > 1" class="opacity-75">
                    +{{ stageCalendarEvents.length - 1 }}
                  </span>
                  <ChevronDown
                    class="w-3.5 h-3.5 transition-transform duration-200"
                    :class="{ 'rotate-180': open }"
                  />
                </PopoverButton>
                <PopoverPanel
                  v-slot="{ close }"
                  class="absolute left-0 top-full mt-2 z-30 w-80 sm:w-96 p-5 rounded-xl bg-white border border-slate-200 shadow-lg divide-y divide-slate-100"
                >
                  <div
                    v-for="(ev, idx) in stageCalendarEvents"
                    :key="ev.id"
                    class="text-xs sm:text-sm space-y-2 font-normal"
                    :class="{ 'pt-3.5 mt-3.5': idx > 0 }"
                  >
                    <div class="flex items-start justify-between gap-3">
                      <div class="flex items-start gap-2 min-w-0">
                        <Calendar class="w-4 h-4 shrink-0 mt-0.5" :class="getCalendarIconColor(ev.severity)" />
                        <div class="min-w-0">
                          <div class="font-semibold text-slate-900 leading-snug">
                            {{ isEnglish ? ev.titleEn : splitBilingualTitle(ev.title).primary }}
                          </div>
                          <div
                            v-if="!isEnglish && splitBilingualTitle(ev.title).secondary"
                            class="text-xs text-slate-500 font-normal mt-0.5"
                          >
                            {{ splitBilingualTitle(ev.title).secondary }}
                          </div>
                        </div>
                      </div>
                      <LocaleLink
                        :to="{
                          path: '/calendar',
                          query: {
                            route: scheduleStore.currentRouteId,
                            month: stage.date.slice(0, 7),
                            highlight: stage.date,
                          },
                        }"
                        @click="close()"
                        class="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-0.5 transition-colors shrink-0 mt-0.5"
                      >
                        <span>{{ isEnglish ? 'Calendar' : '日曆詳情' }}</span>
                        <ArrowRight class="w-3 h-3" />
                      </LocaleLink>
                    </div>
                    <p class="text-xs text-slate-600 leading-relaxed">{{ isEnglish ? ev.pilgrimTipEn : ev.pilgrimTip }}</p>
                  </div>
                </PopoverPanel>
              </Popover>
            </div>

            <!-- 起訖城鎮 (西文/當地名稱為主，中文為輔) -->
            <div class="text-base sm:text-lg font-medium text-slate-900 mt-1 flex items-center gap-2">
              <span>{{ startWaypoint?.localName || startWaypoint?.spanishName || stage.startWaypointId }}</span>
              <span class="text-slate-600 font-normal">→</span>
              <button
                type="button"
                @click.stop="emit('change-waypoint', stage)"
                class="text-slate-900 hover:text-slate-400 cursor-pointer text-left transition-colors font-medium"
              >
                {{ endWaypoint?.localName || endWaypoint?.spanishName || stage.endWaypointId }}
              </button>
              <span
                v-if="endWaypoint?.isMajorCity"
                class="px-1.5 py-0.5 rounded text-xs font-normal bg-amber-100 text-amber-800"
              >
                {{ $t('schedule.badges.majorCity') }}
              </span>
            </div>
            <div v-if="!isEnglish" class="text-xs sm:text-sm text-slate-600 font-normal">
              {{ startWaypoint?.chineseName }} → {{ endWaypoint?.chineseName }}
            </div>
          </div>
        </div>

        <!-- 右側：數據統計 (里程、爬升、下降) -->
        <div class="flex items-center gap-6 text-right shrink-0">
          <div>
            <div class="text-xl font-medium text-slate-900 font-mono">
              {{ stage.distanceKm.toFixed(1) }} <span class="text-sm font-normal text-slate-700">km</span>
            </div>
            <div class="text-xs sm:text-sm text-slate-700 font-normal flex items-center justify-end gap-3 mt-1 font-mono">
              <span class="flex items-center text-rose-600 gap-0.5">
                <TrendingUp class="w-3.5 h-3.5" /> +{{ stage.elevationGainM }}m
              </span>
              <span class="flex items-center text-emerald-600 gap-0.5">
                <TrendingDown class="w-3.5 h-3.5" /> -{{ stage.elevationLossM }}m
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- 無住宿提醒橫條 -->
      <div
        v-if="!stage.isRestDay && !endWaypoint?.hasAlbergue"
        class="mt-3 p-2.5 bg-orange-50 border border-orange-200 rounded-xl text-xs sm:text-sm text-orange-800 flex items-center gap-2 font-normal"
      >
        <AlertTriangle class="w-4 h-4 shrink-0 text-orange-600" />
        <span>{{ $t('schedule.facilities.noAlbergueAlert') }}</span>
      </div>

      <!-- 中段：機能標籤與操作按鈕 -->
      <div class="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between gap-4">
        <div class="flex items-center gap-2 flex-wrap text-xs sm:text-sm font-normal">
          <MapPin class="w-4 h-4 text-amber-500 shrink-0" />
          <button
            v-if="endWaypoint?.hasAlbergue"
            type="button"
            @click.stop="emit('open-albergue', stage)"
            class="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded text-xs sm:text-sm cursor-pointer hover:bg-emerald-100 transition"
          >
            {{ $t('schedule.facilities.albergue') }}
          </button>
          <button
            v-if="endWaypoint?.hasSupermarket"
            type="button"
            @click.stop="openGoogleMapSearch('supermarket')"
            class="px-2 py-0.5 bg-blue-50 text-blue-800 border border-blue-200 rounded text-xs cursor-pointer hover:bg-blue-100 transition"
          >
            {{ $t('schedule.facilities.supermarket') }}
          </button>
          <button
            v-if="endWaypoint?.hasPharmacy"
            type="button"
            @click.stop="openGoogleMapSearch('pharmacy')"
            class="px-2 py-0.5 bg-rose-50 text-rose-800 border border-rose-200 rounded text-xs cursor-pointer hover:bg-rose-100 transition"
          >
            {{ $t('schedule.facilities.pharmacy') }}
          </button>
        </div>

        <div class="flex items-center gap-2">
          <!-- 休息日切換按鈕 -->
          <button
            type="button"
            @click.stop="emit('toggle-rest', stage.dayIndex)"
            class="px-2.5 py-1 text-xs font-medium rounded-lg border transition cursor-pointer flex items-center gap-1"
            :class="[
              stage.isRestDay
                ? 'bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-200'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            ]"
          >
            <Coffee class="w-3.5 h-3.5" />
            <span>{{ stage.isRestDay ? $t('schedule.actions.removeRest') : $t('schedule.actions.setRest') }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 手機版視圖 (md 以下：手風琴折疊模式) -->
    <div class="md:hidden">
      <Disclosure v-slot="{ open }">
        <DisclosureButton class="w-full p-4 flex items-start gap-3 text-left cursor-pointer">
          <div
            class="w-10 h-10 rounded-lg flex flex-col items-center justify-center shrink-0 text-xs bg-white text-slate-900 mt-0.5"
            :class="[
              stage.isRestDay
                ? 'border-2 border-purple-300'
                : stage.isExtensionStage
                  ? 'border-2 border-sky-400 bg-sky-50'
                  : 'border-2 border-orange-300'
            ]"
          >
            <span class="font-medium">D{{ stage.dayIndex }}</span>
          </div>
          <div class="min-w-0 flex-1">
            <!-- 頂行：日期與機能標籤（靠左）＋ 公里數與展開箭頭（靠右） -->
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-1.5 flex-wrap min-w-0">
                <span class="text-xs sm:text-sm text-slate-700 font-normal">
                  {{ formattedDate }}
                </span>
                <span
                  v-if="stage.isExtensionStage && !stage.isRestDay"
                  class="px-1.5 py-0.5 rounded text-xs font-medium bg-sky-100 text-sky-800"
                >
                  {{ $t('schedule.badges.extension') }}
                </span>
                <span
                  v-if="stage.routeVariant === 'NAPOLEON'"
                  class="px-1.5 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-900 border border-amber-300"
                >
                  ⛰️ {{ $t('schedule.badges.napoleon') }}
                </span>
                <span
                  v-else-if="stage.routeVariant === 'VALCARLOS'"
                  class="px-1.5 py-0.5 rounded text-xs font-medium bg-sky-100 text-sky-900 border border-sky-300"
                >
                  🌲 {{ $t('schedule.badges.valcarlos') }}
                </span>
                <span
                  v-if="!stage.isRestDay && (stage.endWaypointId === 'SANTIAGO_DE_COMPOSTELA' || stage.endWaypointId.endsWith(':santiago'))"
                  class="px-1.5 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800"
                >
                  {{ $t('schedule.badges.destination') }}
                </span>
                <span
                  v-if="endWaypoint?.isMajorCity"
                  class="px-1.5 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-800"
                >
                  {{ $t('schedule.badges.majorCity') }}
                </span>
                <span
                  v-if="stage.isRestDay"
                  class="px-1.5 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800"
                >
                  {{ $t('schedule.badges.restDay') }}
                </span>
                <span
                  v-if="stageCalendarEvents.length > 0"
                  class="px-1.5 py-0.5 rounded text-xs font-medium inline-flex items-center gap-1 border"
                  :class="getCalendarSeverityClass(stageCalendarEvents[0]?.severity)"
                >
                  <span>{{ isEnglish ? 'Holiday' : '節日' }}</span>
                  <span v-if="stageCalendarEvents.length > 1" class="opacity-75">
                    +{{ stageCalendarEvents.length - 1 }}
                  </span>
                </span>
              </div>

              <!-- 右側：公里數與折疊箭頭 -->
              <div class="flex items-center gap-1.5 shrink-0">
                <span class="font-medium text-slate-900 font-mono text-sm sm:text-base whitespace-nowrap">
                  {{ stage.distanceKm.toFixed(1) }} km
                </span>
                <ChevronDown
                  class="w-4 h-4 text-slate-600 transition-transform duration-200"
                  :class="{ 'rotate-180': open }"
                />
              </div>
            </div>

            <!-- 外文起訖走向（享有獨立滿寬，徹底解決地名與公里數擠壓黏著問題） -->
            <div class="font-medium text-slate-900 text-sm sm:text-base flex items-center gap-x-1.5 gap-y-0.5 flex-wrap leading-tight mt-1">
              <span>{{ startWaypoint?.localName || startWaypoint?.spanishName || stage.startWaypointId }}</span>
              <span class="text-slate-400 text-xs sm:text-sm font-normal">→</span>
              <button
                type="button"
                @click.stop="emit('change-waypoint', stage)"
                class="text-slate-900 hover:text-slate-400 active:text-slate-500 cursor-pointer text-left font-medium transition-colors"
              >
                {{ endWaypoint?.localName || endWaypoint?.spanishName || stage.endWaypointId }}
              </button>
            </div>

            <!-- 中文起訖走向（已過濾全形與半形括號特色冗長說明，不再被截斷） -->
            <div v-if="!isEnglish" class="text-xs sm:text-sm text-slate-500 font-normal mt-0.5 truncate">
              {{ cleanChineseName(startWaypoint?.chineseName) }} → {{ cleanChineseName(endWaypoint?.chineseName) }}
            </div>
          </div>
        </DisclosureButton>

        <DisclosurePanel class="px-4 pb-4 pt-2.5 border-t border-slate-200">
          <div class="space-y-3">
            <div
              v-if="!stage.isRestDay && !endWaypoint?.hasAlbergue"
              class="p-2 bg-orange-50 border border-orange-200 rounded-lg text-xs text-orange-900 font-normal flex items-center gap-1.5"
            >
              <AlertTriangle class="w-3.5 h-3.5 shrink-0 text-orange-600" />
              <span>{{ $t('schedule.facilities.noAlbergueAlert') }}</span>
            </div>

            <!-- 手機版：當日節日明細（直接融入原本的手風琴展開區） -->
            <div
              v-if="stageCalendarEvents.length > 0"
              class="pb-2.5 border-b border-slate-100 divide-y divide-slate-100"
            >
              <div
                v-for="(ev, idx) in stageCalendarEvents"
                :key="`m-${ev.id}`"
                class="text-xs font-normal space-y-2"
                :class="{ 'pt-3 mt-3': idx > 0 }"
              >
                <div class="flex items-start justify-between gap-3">
                  <div class="flex items-start gap-2 min-w-0">
                    <Calendar class="w-4 h-4 shrink-0 mt-0.5" :class="getCalendarIconColor(ev.severity)" />
                    <div class="min-w-0">
                      <div class="font-semibold text-slate-900 leading-snug">
                        {{ isEnglish ? ev.titleEn : splitBilingualTitle(ev.title).primary }}
                      </div>
                      <div
                        v-if="!isEnglish && splitBilingualTitle(ev.title).secondary"
                        class="text-[11px] text-slate-500 font-normal mt-0.5"
                      >
                        {{ splitBilingualTitle(ev.title).secondary }}
                      </div>
                    </div>
                  </div>
                  <LocaleLink
                    :to="{
                      path: '/calendar',
                      query: {
                        route: scheduleStore.currentRouteId,
                        month: stage.date.slice(0, 7),
                        highlight: stage.date,
                      },
                    }"
                    class="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-0.5 transition-colors shrink-0 mt-0.5"
                  >
                    <span>{{ isEnglish ? 'Calendar' : '日曆詳情' }}</span>
                    <ArrowRight class="w-3 h-3" />
                  </LocaleLink>
                </div>
                <p class="text-slate-600 leading-relaxed">{{ isEnglish ? ev.pilgrimTipEn : ev.pilgrimTip }}</p>
              </div>
            </div>

            <div class="flex items-center justify-between text-xs text-slate-700 pt-1 font-normal font-mono">
              <span>{{ $t('schedule.elevationGain') }}<strong class="text-rose-600 font-normal">+{{ stage.elevationGainM }}m</strong></span>
              <span>{{ $t('schedule.elevationLoss') }}<strong class="text-emerald-600 font-normal">-{{ stage.elevationLossM }}m</strong></span>
            </div>

            <!-- 機能標籤與操作按鈕：與電腦版樣式與佈局完全一致 -->
            <div class="mt-2 pt-2.5 border-t border-slate-200 flex items-center justify-between gap-2">
              <div class="flex items-center gap-1.5 flex-wrap text-xs font-normal">
                <MapPin class="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <button
                  v-if="endWaypoint?.hasAlbergue"
                  type="button"
                  @click.stop="emit('open-albergue', stage)"
                  class="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded text-xs cursor-pointer hover:bg-emerald-100 transition"
                >
                  {{ $t('schedule.facilities.albergue') }}
                </button>
                <button
                  v-if="endWaypoint?.hasSupermarket"
                  type="button"
                  @click.stop="openGoogleMapSearch('supermarket')"
                  class="px-2 py-0.5 bg-blue-50 text-blue-800 border border-blue-200 rounded text-xs cursor-pointer hover:bg-blue-100 transition"
                >
                  {{ $t('schedule.facilities.supermarket') }}
                </button>
                <button
                  v-if="endWaypoint?.hasPharmacy"
                  type="button"
                  @click.stop="openGoogleMapSearch('pharmacy')"
                  class="px-2 py-0.5 bg-rose-50 text-rose-800 border border-rose-200 rounded text-xs cursor-pointer hover:bg-rose-100 transition"
                >
                  {{ $t('schedule.facilities.pharmacy') }}
                </button>
              </div>

              <!-- 休息日切換按鈕：與電腦版完全一致 -->
              <button
                type="button"
                @click.stop="emit('toggle-rest', stage.dayIndex)"
                class="px-2.5 py-1 text-xs font-medium rounded-lg border transition cursor-pointer flex items-center gap-1 shrink-0"
                :class="[
                  stage.isRestDay
                    ? 'bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-200'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                ]"
              >
                <Coffee class="w-3.5 h-3.5" />
                <span>{{ stage.isRestDay ? $t('schedule.actions.removeRest') : $t('schedule.actions.setRest') }}</span>
              </button>
            </div>
          </div>
        </DisclosurePanel>
      </Disclosure>
    </div>
  </div>
</template>
