<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/vue'
import {
  ArrowRight,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  Store,
  Users,
  BedDouble,
  Flag,
} from 'lucide-vue-next'
import AppHeader from '@/components/common/AppHeader.vue'
import AppFooter from '@/components/common/AppFooter.vue'
import EditorialGuideSection from '@/components/common/EditorialGuideSection.vue'
import { getEventsForMonth, getEventsForDate } from '@/utils/calendarHelper'
import { useScheduleStore } from '@/stores/schedule'
import { extractLocaleFromPath, localizePath } from '@/utils/localeRoute'
import type { CalendarImpact, CaminoCalendarEvent } from '@/types/calendar'
import type { RouteId } from '@/types/route'

const route = useRoute()
const router = useRouter()
const { locale } = useI18n()
const isEn = computed(() => locale.value.startsWith('en'))
const scheduleStore = useScheduleStore()

type RouteFilter = RouteId | 'all'

const ROUTE_FILTER_OPTIONS: { id: RouteFilter; labelZh: string; labelEn: string }[] = [
  { id: 'all', labelZh: '全部路線', labelEn: 'All Routes' },
  { id: 'frances', labelZh: '法國之路', labelEn: 'Camino Francés' },
  { id: 'portugues', labelZh: '葡萄牙之路', labelEn: 'Camino Portugués' },
  { id: 'norte', labelZh: '北方之路', labelEn: 'Camino del Norte' },
]

const YEAR_OPTIONS = [2026, 2027]

const MONTH_NAMES_ZH = [
  '1月', '2月', '3月', '4月', '5月', '6月',
  '7月', '8月', '9月', '10月', '11月', '12月',
]
const MONTH_NAMES_EN = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

const WEEKDAYS_ZH = ['週一', '週二', '週三', '週四', '週五', '週六', '週日']
const WEEKDAYS_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function parseRouteFilter(val: unknown): RouteFilter {
  const s = Array.isArray(val) ? val[0] : val
  if (s === 'frances' || s === 'portugues' || s === 'norte' || s === 'all') return s
  return 'all'
}

function parseMonthQuery(val: unknown): { year: number; month: number } | null {
  const s = String(Array.isArray(val) ? val[0] : val || '')
  const match = s.match(/^(\d{4})-(0[1-9]|1[0-2])$/)
  if (!match) return null
  const y = Number(match[1])
  const m = Number(match[2])
  if (!YEAR_OPTIONS.includes(y)) return null
  return { year: y, month: m }
}

const initialMonth = parseMonthQuery(route.query.month)
const selectedYear = ref<number>(initialMonth?.year ?? 2027)
const selectedMonth = ref<number>(initialMonth?.month ?? 5)
const selectedRoute = ref<RouteFilter>(parseRouteFilter(route.query.route))
const selectedRouteOption = computed(
  () => ROUTE_FILTER_OPTIONS.find((o) => o.id === selectedRoute.value) ?? ROUTE_FILTER_OPTIONS[0],
)
const hasHighlightQuery =
  typeof route.query.highlight === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(route.query.highlight)

const selectedDate = ref<string>(hasHighlightQuery ? (route.query.highlight as string) : '2027-05-01')
const isFilteredBySelectedDay = ref<boolean>(hasHighlightQuery)

watch(
  () => [route.query.route, route.query.month, route.query.highlight],
  ([qRoute, qMonth, qHighlight]) => {
    if (qRoute) selectedRoute.value = parseRouteFilter(qRoute)
    const parsedMonth = parseMonthQuery(qMonth)
    if (parsedMonth) {
      selectedYear.value = parsedMonth.year
      selectedMonth.value = parsedMonth.month
    }
    if (typeof qHighlight === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(qHighlight)) {
      selectedDate.value = qHighlight
      isFilteredBySelectedDay.value = true
      const y = Number(qHighlight.slice(0, 4))
      const m = Number(qHighlight.slice(5, 7))
      if (YEAR_OPTIONS.includes(y)) {
        selectedYear.value = y
        selectedMonth.value = m
      }
    }
  },
)

watch([selectedYear, selectedMonth], ([y, m]) => {
  isFilteredBySelectedDay.value = false
  if (y === 2026 && m < 12) {
    selectedMonth.value = 12
    return
  }
  const prefix = `${y}-${String(m).padStart(2, '0')}`
  if (!selectedDate.value.startsWith(prefix)) {
    selectedDate.value = `${prefix}-01`
  }
})

const canGoPrevMonth = computed(() => !(selectedYear.value === 2026 && selectedMonth.value === 12))
const canGoNextMonth = computed(() => !(selectedYear.value === 2027 && selectedMonth.value === 12))

function goPrevMonth() {
  if (!canGoPrevMonth.value) return
  if (selectedMonth.value === 1) {
    selectedYear.value -= 1
    selectedMonth.value = 12
  } else {
    selectedMonth.value -= 1
  }
}

function goNextMonth() {
  if (!canGoNextMonth.value) return
  if (selectedMonth.value === 12) {
    selectedYear.value += 1
    selectedMonth.value = 1
  } else {
    selectedMonth.value += 1
  }
}

const monthEvents = computed<CaminoCalendarEvent[]>(() =>
  getEventsForMonth(selectedYear.value, selectedMonth.value, selectedRoute.value),
)

const selectedDateEvents = computed<CaminoCalendarEvent[]>(() =>
  getEventsForDate(selectedDate.value, selectedRoute.value),
)

type CalendarColorTone = 'national' | 'local' | 'pilgrimage'

interface CalendarLabel {
  id: string
  label: string
  tone: CalendarColorTone
}

interface CalendarCell {
  dateStr: string
  day: number
  isSunday: boolean
  events: CaminoCalendarEvent[]
  eventTones: CalendarColorTone[]
  startLabels: CalendarLabel[]
  topTone: CalendarColorTone | null
}

function getScopeTone(scope: CaminoCalendarEvent['scope']): CalendarColorTone {
  if (scope === 'national-es' || scope === 'national-pt') return 'national'
  if (scope === 'pilgrimage') return 'pilgrimage'
  return 'local'
}

function resolveTopTone(events: CaminoCalendarEvent[]): CalendarColorTone | null {
  if (events.length === 0) return null
  const tones = events.map((ev) => getScopeTone(ev.scope))
  if (tones.includes('national')) return 'national'
  if (tones.includes('pilgrimage')) return 'pilgrimage'
  return 'local'
}

function getShortEventLabel(ev: CaminoCalendarEvent): string {
  const raw = isEn.value ? ev.titleEn : ev.title
  return raw.replace(/\s*[（(][^）)]*[）)]/g, '').trim()
}

const calendarLeadingBlanks = computed(() => {
  const firstDay = new Date(selectedYear.value, selectedMonth.value - 1, 1).getDay()
  return (firstDay + 6) % 7
})

const calendarCells = computed<CalendarCell[]>(() => {
  const daysInMonth = new Date(selectedYear.value, selectedMonth.value, 0).getDate()
  const cells: CalendarCell[] = []
  const mm = String(selectedMonth.value).padStart(2, '0')

  for (let d = 1; d <= daysInMonth; d++) {
    const dd = String(d).padStart(2, '0')
    const dateStr = `${selectedYear.value}-${mm}-${dd}`
    const dayOfWeek = new Date(selectedYear.value, selectedMonth.value - 1, d).getDay()
    const events = getEventsForDate(dateStr, selectedRoute.value)
    const startLabels = events
      .filter((ev) => ev.startDate === dateStr)
      .map((ev) => ({
        id: ev.id,
        label: getShortEventLabel(ev),
        tone: getScopeTone(ev.scope),
      }))
    const eventTones = Array.from(new Set(events.map((ev) => getScopeTone(ev.scope))))
    cells.push({
      dateStr,
      day: d,
      isSunday: dayOfWeek === 0,
      events,
      eventTones,
      startLabels,
      topTone: resolveTopTone(events),
    })
  }
  return cells
})

function isEventHighlighted(ev: CaminoCalendarEvent): boolean {
  return selectedDate.value >= ev.startDate && selectedDate.value <= ev.endDate
}

const isDayFocused = computed(
  () => isFilteredBySelectedDay.value && selectedDateEvents.value.length > 0,
)

const displayedEvents = computed<CaminoCalendarEvent[]>(() =>
  isDayFocused.value ? selectedDateEvents.value : monthEvents.value,
)

function selectCalendarDay(cell: CalendarCell) {
  selectedDate.value = cell.dateStr
  isFilteredBySelectedDay.value = cell.events.length > 0
}

function getImpactLabel(impact: CalendarImpact): string {
  const map: Record<CalendarImpact, { zh: string; en: string }> = {
    'shop-closed': { zh: '郵局 / 商店休市', en: 'Post / Shops Closed' },
    'crowd-high': { zh: '人潮增加', en: 'High Crowds' },
    'booking-critical': { zh: '住宿緊繃', en: 'Booking Critical' },
    'route-event': { zh: '慶典活動', en: 'Festival / Event' },
  }
  return isEn.value ? map[impact].en : map[impact].zh
}

function startPlannerWithDate(dateStr: string) {
  const targetRoute: RouteId =
    selectedRoute.value === 'all' ? scheduleStore.currentRouteId || 'frances' : selectedRoute.value
  const localized = localizePath(`/schedule/${targetRoute}`, extractLocaleFromPath(route.path))
  router.push({
    path: localized,
    query: { start: dateStr },
  })
}
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
    <AppHeader highlight-guide />

    <main class="flex-1 mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <!-- Hero 與篩選控制列 -->
      <section class="mb-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-xs">
        <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          {{ isEn ? 'Camino de Santiago Calendar' : '朝聖之路假日與宗教節慶日曆' }}
        </h1>
        <p class="mt-2 text-sm sm:text-base text-slate-600">
          {{
            isEn
              ? 'Filter by route to check Spanish & Portuguese public holidays, Holy Week, San Fermín, and 2027 Holy Year peaks—then launch the stage planner with your chosen start date.'
              : '依路線切換檢視西班牙與葡萄牙沿途的國定假日、聖週、聖費爾明節與 2027 聖年重點日期，點選任一天即可直接帶入排程器模擬出發日。'
          }}
        </p>

        <!-- 控制區：路線篩選 + 年份 -->
        <div class="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-4">
          <!-- 路線篩選（手機版：Headless UI 下拉選單；平板／電腦版：一鍵按鈕） -->
          <Popover class="relative sm:hidden">
            <PopoverButton
              class="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/70 px-3 py-1.5 text-sm font-semibold text-slate-800 whitespace-nowrap cursor-pointer focus:outline-none transition-colors"
              :aria-label="isEn ? 'Select route' : '選擇路線'"
            >
              <span>
                {{ isEn ? selectedRouteOption?.labelEn : selectedRouteOption?.labelZh }}
              </span>
              <ChevronDown class="h-4 w-4 text-slate-500" />
            </PopoverButton>

            <transition
              enter-active-class="transition duration-100 ease-out"
              enter-from-class="transform scale-95 opacity-0"
              enter-to-class="transform scale-100 opacity-100"
              leave-active-class="transition duration-75 ease-in"
              leave-from-class="transform scale-100 opacity-100"
              leave-to-class="transform scale-95 opacity-0"
            >
              <PopoverPanel
                v-slot="{ close }"
                class="absolute left-0 z-30 mt-2 w-48 rounded-xl bg-white p-1.5 shadow-lg border border-slate-200/80 focus:outline-none"
              >
                <div class="space-y-0.5">
                  <button
                    v-for="opt in ROUTE_FILTER_OPTIONS"
                    :key="opt.id"
                    type="button"
                    class="w-full rounded-lg px-3 py-2 text-left text-sm transition-colors cursor-pointer flex items-center justify-between gap-2"
                    :class="
                      selectedRoute === opt.id
                        ? 'bg-amber-50 text-amber-700 font-semibold'
                        : 'text-slate-700 font-medium hover:bg-slate-100'
                    "
                    @click="selectedRoute = opt.id; close()"
                  >
                    <span>{{ isEn ? opt.labelEn : opt.labelZh }}</span>
                    <Check v-if="selectedRoute === opt.id" class="h-4 w-4 text-amber-600 shrink-0" />
                  </button>
                </div>
              </PopoverPanel>
            </transition>
          </Popover>

          <div class="hidden sm:flex flex-wrap items-center gap-1.5">
            <button
              v-for="opt in ROUTE_FILTER_OPTIONS"
              :key="opt.id"
              type="button"
              class="rounded-xl px-3.5 py-1.5 text-sm font-medium transition-colors cursor-pointer"
              :class="
                selectedRoute === opt.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
              "
              @click="selectedRoute = opt.id"
            >
              {{ isEn ? opt.labelEn : opt.labelZh }}
            </button>
          </div>

          <!-- 年份切換 -->
          <div class="inline-flex rounded-xl bg-slate-100 p-1 whitespace-nowrap">
            <button
              v-for="yr in YEAR_OPTIONS"
              :key="yr"
              type="button"
              class="rounded-lg px-3.5 py-1 text-sm font-semibold transition-colors cursor-pointer"
              :class="
                selectedYear === yr
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              "
              @click="selectedYear = yr"
            >
              {{ yr }}{{ yr === 2027 ? (isEn ? ' (Holy Year)' : ' 聖年') : '' }}
            </button>
          </div>
        </div>
      </section>

      <!-- 主體：左側月曆 + 右側事件清單（桌面版等高對齊，清單超長時內部捲動） -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <!-- 左側月曆格 -->
        <section class="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4 mb-4">
            <div class="flex items-center justify-between sm:justify-start gap-2">
              <button
                type="button"
                :disabled="!canGoPrevMonth"
                :aria-label="isEn ? 'Previous month' : '上一個月'"
                class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors"
                :class="canGoPrevMonth ? 'hover:bg-slate-100 hover:text-slate-900 cursor-pointer' : 'opacity-35 cursor-not-allowed'"
                @click="goPrevMonth"
              >
                <ChevronLeft class="h-4 w-4" />
              </button>
              <div class="flex items-center gap-1.5 text-lg font-bold text-slate-900 px-1 whitespace-nowrap">
                <span class="whitespace-nowrap">{{ selectedYear }}{{ isEn ? '' : ' 年' }}</span>
                <Popover class="relative">
                  <PopoverButton
                    class="inline-flex items-center gap-1 rounded-lg bg-slate-100/80 hover:bg-slate-100 px-2.5 py-0.5 text-base sm:text-lg font-bold text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none transition-colors"
                    :aria-label="isEn ? 'Select month' : '選擇月份'"
                  >
                    <span class="whitespace-nowrap">{{ isEn ? MONTH_NAMES_EN[selectedMonth - 1] : MONTH_NAMES_ZH[selectedMonth - 1] }}</span>
                    <ChevronDown class="h-4 w-4 text-slate-500" />
                  </PopoverButton>

                  <transition
                    enter-active-class="transition duration-100 ease-out"
                    enter-from-class="transform scale-95 opacity-0"
                    enter-to-class="transform scale-100 opacity-100"
                    leave-active-class="transition duration-75 ease-in"
                    leave-from-class="transform scale-100 opacity-100"
                    leave-to-class="transform scale-95 opacity-0"
                  >
                    <PopoverPanel
                      v-slot="{ close }"
                      class="absolute left-1/2 -translate-x-1/2 z-30 mt-2 w-56 rounded-xl bg-white p-2 shadow-lg border border-slate-200/90 focus:outline-hidden"
                    >
                      <div class="grid grid-cols-3 gap-1">
                        <button
                          v-for="m in 12"
                          :key="m"
                          type="button"
                          :disabled="selectedYear === 2026 && m < 12"
                          class="rounded-lg py-2 text-xs sm:text-sm font-medium transition-colors"
                          :class="[
                            selectedYear === 2026 && m < 12
                              ? 'text-slate-300 cursor-not-allowed'
                              : selectedMonth === m
                                ? 'bg-amber-50 text-amber-800 font-semibold border border-amber-200 cursor-pointer'
                                : 'text-slate-700 hover:bg-slate-100 cursor-pointer',
                          ]"
                          @click="selectedMonth = m; close()"
                        >
                          {{ isEn ? MONTH_NAMES_EN[m - 1] : MONTH_NAMES_ZH[m - 1] }}
                        </button>
                      </div>
                    </PopoverPanel>
                  </transition>
                </Popover>
              </div>
              <button
                type="button"
                :disabled="!canGoNextMonth"
                :aria-label="isEn ? 'Next month' : '下一個月'"
                class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors"
                :class="canGoNextMonth ? 'hover:bg-slate-100 hover:text-slate-900 cursor-pointer' : 'opacity-35 cursor-not-allowed'"
                @click="goNextMonth"
              >
                <ChevronRight class="h-4 w-4" />
              </button>
            </div>

            <div class="flex flex-wrap items-center justify-center sm:justify-end gap-3 text-xs text-slate-500">
              <span class="inline-flex items-center gap-1 whitespace-nowrap">
                <span class="h-2.5 w-2.5 rounded-xs bg-rose-200 border border-rose-300" />
                {{ isEn ? 'National' : '國定假日' }}
              </span>
              <span class="inline-flex items-center gap-1 whitespace-nowrap">
                <span class="h-2.5 w-2.5 rounded-xs bg-amber-200 border border-amber-300" />
                {{ isEn ? 'Local' : '地方假日' }}
              </span>
              <span class="inline-flex items-center gap-1 whitespace-nowrap">
                <span class="h-2.5 w-2.5 rounded-xs bg-sky-200 border border-sky-300" />
                {{ isEn ? 'Pilgrimage' : '宗教活動' }}
              </span>
            </div>
          </div>

          <!-- 星期表頭 -->
          <div class="grid grid-cols-7 gap-1 mb-1.5 text-center text-xs font-semibold text-slate-500">
            <div v-for="(wd, idx) in isEn ? WEEKDAYS_EN : WEEKDAYS_ZH" :key="wd" :class="idx === 6 ? 'text-slate-400' : ''">
              {{ wd }}
            </div>
          </div>

          <!-- 日期格 -->
          <div class="grid grid-cols-7 gap-1 sm:gap-1.5">
            <div v-for="blank in calendarLeadingBlanks" :key="`b-${blank}`" class="aspect-square sm:aspect-auto sm:min-h-[82px] rounded-xl bg-slate-50/40" />

            <button
              v-for="cell in calendarCells"
              :key="cell.dateStr"
              type="button"
              class="relative flex flex-col items-center sm:items-start justify-center sm:justify-start gap-1 sm:gap-1.5 rounded-xl border p-1 sm:p-2 aspect-square sm:aspect-auto sm:min-h-[82px] text-center sm:text-left transition-all cursor-pointer overflow-hidden"
              :class="[
                cell.topTone === 'national'
                  ? 'bg-rose-50/90 border-rose-200'
                  : cell.topTone === 'local'
                    ? 'bg-amber-50/80 border-amber-200'
                    : cell.topTone === 'pilgrimage'
                      ? 'bg-sky-50/85 border-sky-200'
                      : 'bg-white border-slate-100 hover:border-slate-300',
                selectedDate === cell.dateStr
                  ? cell.topTone === 'national'
                    ? 'ring-1 ring-rose-300 border-rose-300!'
                    : cell.topTone === 'pilgrimage'
                      ? 'ring-1 ring-sky-300 border-sky-300!'
                      : 'ring-1 ring-amber-300 border-amber-300!'
                  : cell.topTone === 'national'
                    ? 'hover:border-rose-300'
                    : cell.topTone === 'pilgrimage'
                      ? 'hover:border-sky-300'
                      : 'hover:border-amber-300',
              ]"
              @click="selectCalendarDay(cell)"
            >
              <span
                class="text-xs sm:text-sm font-semibold leading-none"
                :class="
                  cell.topTone === 'national'
                    ? 'text-rose-900'
                    : cell.topTone === 'local'
                      ? 'text-amber-900'
                      : cell.topTone === 'pilgrimage'
                        ? 'text-sky-900'
                        : cell.isSunday
                          ? 'text-slate-400'
                          : 'text-slate-700'
                "
              >
                {{ cell.day }}
              </span>

              <!-- 手機版：以彩色圓點指示，避免文字截斷，並固定高度維持列高整齊 -->
              <div class="flex sm:hidden items-center justify-center gap-1 w-full h-2">
                <span
                  v-for="tone in cell.eventTones"
                  :key="tone"
                  class="h-1.5 w-1.5 rounded-full"
                  :class="
                    tone === 'national'
                      ? 'bg-rose-500'
                      : tone === 'local'
                        ? 'bg-amber-500'
                        : 'bg-sky-500'
                  "
                />
              </div>

              <!-- 電腦／平板版：顯示節慶名稱標籤 -->
              <div v-if="cell.startLabels.length > 0" class="hidden sm:block w-full space-y-0.5 mt-1">
                <div
                  v-for="lbl in cell.startLabels.slice(0, 2)"
                  :key="lbl.id"
                  class="text-[11px] font-medium leading-tight line-clamp-2 break-words"
                  :class="
                    lbl.tone === 'national'
                      ? 'text-rose-800'
                      : lbl.tone === 'local'
                        ? 'text-amber-900'
                        : 'text-sky-800'
                  "
                >
                  {{ lbl.label }}
                </div>
              </div>
            </button>
          </div>

          <!-- 選定日期行動列 -->
          <div class="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div class="text-xs font-medium text-slate-400">
                {{ isEn ? 'Selected Start Date' : '已選取日期' }}
              </div>
              <div class="text-base font-bold text-slate-900 mt-0.5">
                {{ selectedDate }}
              </div>
            </div>

            <button
              type="button"
              class="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-600 transition-colors cursor-pointer shrink-0"
              @click="startPlannerWithDate(selectedDate)"
            >
              <span>{{ isEn ? 'Plan This Date' : '以此日出發規劃' }}</span>
              <ArrowRight class="h-4 w-4" />
            </button>
          </div>
        </section>

        <!-- 右側當月節慶清單（限制最大高度與左側月曆齊平，避免多筆資料拉長頁面） -->
        <section class="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs flex flex-col">
          <div class="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100 shrink-0">
            <h2 class="text-base sm:text-lg font-bold text-slate-900">
              <template v-if="isDayFocused">
                {{ isEn ? 'Selected Date' : '當日節慶詳情' }}
              </template>
              <template v-else>
                {{
                  isEn
                    ? `${MONTH_NAMES_EN[selectedMonth - 1]} Holidays & Events`
                    : `${selectedMonth} 月假日與節慶`
                }}
              </template>
            </h2>
            <button
              v-if="isDayFocused"
              type="button"
              class="rounded-lg bg-slate-100 hover:bg-slate-200/80 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors cursor-pointer shrink-0"
              @click="isFilteredBySelectedDay = false"
            >
              {{ isEn ? 'View All' : '查看本月全部' }}
            </button>
          </div>

          <div
            v-if="displayedEvents.length === 0"
            class="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center text-sm text-slate-500"
          >
            {{
              isEn
                ? 'No national holidays or major pilgrimage events recorded for this route in this month. Note: rural village shops may still close on Sundays.'
                : '本月在此路線無全國假日或大型慶典記錄。仍請留意西班牙與葡萄牙鄉村小鎮週日多數商店公休。'
            }}
          </div>

          <div v-else class="calendar-scroll space-y-3 lg:max-h-[560px] lg:overflow-y-auto lg:pr-1.5">
            <article
              v-for="ev in displayedEvents"
              :key="ev.id"
              class="rounded-xl border p-3.5 transition-all"
              :class="
                isEventHighlighted(ev)
                  ? 'border-slate-300 bg-slate-50/70 shadow-xs'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              "
            >
              <div class="text-xs font-mono font-medium text-slate-400 mb-1">
                {{ ev.startDate === ev.endDate ? ev.startDate : `${ev.startDate} ~ ${ev.endDate}` }}
              </div>
              <h3 class="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                {{ isEn ? ev.titleEn : ev.title }}
              </h3>

              <p class="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                {{ isEn ? ev.summaryEn : ev.summary }}
              </p>

              <!-- 影響標籤（無灰框，順應 icon 色系） -->
              <div class="mt-2.5 flex flex-wrap gap-1.5">
                <span
                  v-for="imp in ev.impacts"
                  :key="imp"
                  class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium"
                  :class="
                    imp === 'shop-closed'
                      ? 'bg-violet-50/80 text-violet-800'
                      : imp === 'crowd-high'
                        ? 'bg-amber-50/90 text-amber-800'
                        : imp === 'booking-critical'
                          ? 'bg-rose-50/90 text-rose-800'
                          : 'bg-sky-50/90 text-sky-800'
                  "
                >
                  <Store v-if="imp === 'shop-closed'" class="h-3 w-3 text-violet-600" />
                  <Users v-else-if="imp === 'crowd-high'" class="h-3 w-3 text-amber-500" />
                  <BedDouble v-else-if="imp === 'booking-critical'" class="h-3 w-3 text-rose-500" />
                  <Flag v-else class="h-3 w-3 text-sky-500" />
                  {{ getImpactLabel(imp) }}
                </span>
              </div>

              <!-- 行前提醒（無外框純文字段落） -->
              <p class="mt-2.5 pt-2 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                <span class="font-semibold text-slate-800">{{ isEn ? 'Note: ' : '行前提醒：' }}</span>
                {{ isEn ? ev.pilgrimTipEn : ev.pilgrimTip }}
              </p>

              <div class="mt-2.5 flex items-center justify-start pt-2 border-t border-slate-100 text-xs">
                <a
                  :href="ev.sourceUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-1 text-slate-400 hover:text-slate-700 transition-colors"
                >
                  <span>{{ isEn ? 'Source' : '資料來源' }}</span>
                  <ExternalLink class="h-3 w-3" />
                </a>
              </div>
            </article>
          </div>
        </section>
      </div>

      <!-- 知識導讀區（SEO 深度內容） -->
      <EditorialGuideSection i18n-prefix="editorial.calendarGuide" class="mt-10" />
    </main>

    <AppFooter />
  </div>
</template>

<style scoped>
.calendar-scroll::-webkit-scrollbar {
  width: 6px;
}
.calendar-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.calendar-scroll::-webkit-scrollbar-thumb {
  background-color: #cbd5e1;
  border-radius: 9999px;
}
.calendar-scroll::-webkit-scrollbar-thumb:hover {
  background-color: #94a3b8;
}
</style>
