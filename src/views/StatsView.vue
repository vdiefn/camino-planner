<script setup lang="ts">
import { ref, computed, watch, defineAsyncComponent } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/vue'
import {
  BarChart3,
  TrendingUp,
  Globe2,
  Users,
  Sparkles,
  ArrowUpDown,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Search,
  Check,
  X,
  Info,
  CalendarDays,
} from 'lucide-vue-next'
import AppHeader from '@/components/common/AppHeader.vue'
import AppFooter from '@/components/common/AppFooter.vue'
import EditorialGuideSection from '@/components/common/EditorialGuideSection.vue'
import YearlyRankingChart from '@/components/stats/YearlyRankingChart.vue'
const CountryTrendChart = defineAsyncComponent(
  () => import('@/components/stats/CountryTrendChart.vue'),
)
import {
  DEFAULT_TREND_COUNTRIES,
  MAX_TREND_COUNTRIES,
  STATS_COUNTRIES,
  STATS_PRESET_GROUPS,
  YEARLY_PILGRIM_STATS,
} from '@/data/stats'
import {
  buildCountryTrendSeries,
  computeYearRanking,
  getAvailableYears,
  parseStatsTab,
  parseStatsYear,
  parseTrendCountries,
} from '@/utils/statsHelper'
import type { SortField, SortOrder, StatsTab } from '@/types/stats'

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const isEn = computed(() => locale.value.startsWith('en'))

const availableYears = getAvailableYears(YEARLY_PILGRIM_STATS)
const latestYear = availableYears[availableYears.length - 1] ?? 2025
const holyYears = YEARLY_PILGRIM_STATS.filter((y) => y.isHolyYear).map((y) => y.year)

const activeTab = ref<StatsTab>(parseStatsTab(route.query.tab))
const selectedYear = ref<number>(parseStatsYear(route.query.year, availableYears))
const selectedCountries = ref<string[]>(
  parseTrendCountries(route.query.countries, STATS_COUNTRIES, MAX_TREND_COUNTRIES, DEFAULT_TREND_COUNTRIES),
)
const useLogScale = ref(false)
const sortField = ref<SortField>('count')
const sortOrder = ref<SortOrder>('desc')
const limitNoticeVisible = ref(false)
const dismissedNoteYears = ref<number[]>([])
const PAGE_SIZE = 10
const currentPage = ref(1)

function syncQueryToUrl() {
  const nextQuery: Record<string, string> = {
    tab: activeTab.value,
  }
  if (activeTab.value === 'year') {
    nextQuery.year = String(selectedYear.value)
  } else {
    nextQuery.countries = selectedCountries.value.join(',')
  }
  router.replace({ query: nextQuery })
}

watch(
  () => [route.query.tab, route.query.year, route.query.countries],
  ([qTab, qYear, qCountries]) => {
    activeTab.value = parseStatsTab(qTab)
    selectedYear.value = parseStatsYear(qYear, availableYears)
    selectedCountries.value = parseTrendCountries(
      qCountries,
      STATS_COUNTRIES,
      MAX_TREND_COUNTRIES,
      DEFAULT_TREND_COUNTRIES,
    )
  },
)

function setTab(tab: StatsTab) {
  if (activeTab.value === tab) return
  activeTab.value = tab
  syncQueryToUrl()
}

function setYear(year: number) {
  selectedYear.value = year
  currentPage.value = 1
  syncQueryToUrl()
}

function dismissYearNote(year: number) {
  if (!dismissedNoteYears.value.includes(year)) {
    dismissedNoteYears.value = [...dismissedNoteYears.value, year]
  }
}

function toggleCountry(code: string) {
  limitNoticeVisible.value = false
  const idx = selectedCountries.value.indexOf(code)
  if (idx !== -1) {
    if (selectedCountries.value.length <= 1) return
    selectedCountries.value = selectedCountries.value.filter((c) => c !== code)
    syncQueryToUrl()
    return
  }
  if (selectedCountries.value.length >= MAX_TREND_COUNTRIES) {
    limitNoticeVisible.value = true
    return
  }
  selectedCountries.value = [...selectedCountries.value, code]
  syncQueryToUrl()
}

function applyPresetGroup(codes: string[]) {
  limitNoticeVisible.value = false
  selectedCountries.value = codes.slice(0, MAX_TREND_COUNTRIES)
  syncQueryToUrl()
}

function isPresetActive(codes: string[]): boolean {
  const target = codes.slice(0, MAX_TREND_COUNTRIES)
  return (
    selectedCountries.value.length === target.length &&
    target.every((code, idx) => selectedCountries.value[idx] === code)
  )
}

function toggleSort(field: SortField) {
  if (sortField.value === field) {
    sortOrder.value = sortOrder.value === 'desc' ? 'asc' : 'desc'
  } else {
    sortField.value = field
    sortOrder.value = 'desc'
  }
  currentPage.value = 1
}

const latestSummary = computed(() => computeYearRanking(latestYear, YEARLY_PILGRIM_STATS, STATS_COUNTRIES))

const topCountryName = computed(() => {
  const code = latestSummary.value?.topCountryCode
  const found = STATS_COUNTRIES.find((c) => c.code === code)
  if (!found) return '—'
  return isEn.value ? found.nameEn : found.nameZh
})

const yearRanking = computed(() =>
  computeYearRanking(selectedYear.value, YEARLY_PILGRIM_STATS, STATS_COUNTRIES),
)

const sortedRankingItems = computed(() => {
  const items = [...(yearRanking.value?.items ?? [])]
  const factor = sortOrder.value === 'desc' ? -1 : 1
  return items.sort((a, b) => {
    if (sortField.value === 'count') return (a.count - b.count) * factor
    if (sortField.value === 'share') return (a.sharePct - b.sharePct) * factor
    const aYoy = a.yoyPct ?? Number.NEGATIVE_INFINITY
    const bYoy = b.yoyPct ?? Number.NEGATIVE_INFINITY
    return (aYoy - bYoy) * factor
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(sortedRankingItems.value.length / PAGE_SIZE)))

const paginatedRankingItems = computed(() => {
  const start = (currentPage.value - 1) * PAGE_SIZE
  return sortedRankingItems.value.slice(start, start + PAGE_SIZE)
})

const pageRangeInfo = computed(() => {
  const total = sortedRankingItems.value.length
  if (total === 0) return { start: 0, end: 0, total: 0 }
  const start = (currentPage.value - 1) * PAGE_SIZE + 1
  const end = Math.min(currentPage.value * PAGE_SIZE, total)
  return { start, end, total }
})

const trendData = computed(() =>
  buildCountryTrendSeries(selectedCountries.value, YEARLY_PILGRIM_STATS, STATS_COUNTRIES),
)

const countrySearch = ref('')

const filteredCountries = computed(() => {
  const q = countrySearch.value.trim().toLowerCase()
  if (!q) return STATS_COUNTRIES
  return STATS_COUNTRIES.filter(
    (c) =>
      c.nameZh.toLowerCase().includes(q) ||
      c.nameEn.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q),
  )
})

const selectedCountryMetas = computed(() =>
  selectedCountries.value
    .map((code) => STATS_COUNTRIES.find((c) => c.code === code))
    .filter((c): c is (typeof STATS_COUNTRIES)[number] => Boolean(c)),
)
</script>

<template>
  <div class="min-h-screen flex flex-col bg-slate-50/80 text-slate-800">
    <AppHeader :highlight-guide="true" />

    <main class="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6 sm:space-y-8">
      <!-- 頁面標題區 -->
      <header class="space-y-2">
        <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          {{ t('stats.title') }}
        </h1>
        <p class="text-sm sm:text-base text-slate-600 leading-relaxed">
          {{ t('stats.subtitle') }}
        </p>
      </header>

      <!-- 客觀摘要卡（手機版 2x2 排列、桌機版 4 欄） -->
      <section v-if="latestSummary" class="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div class="rounded-2xl border border-slate-200/90 bg-white p-3 sm:p-4 shadow-xs">
          <div class="flex items-center justify-between gap-1 text-[11px] sm:text-xs text-slate-500">
            <span class="truncate">{{ t('stats.kpi.latestTotal', { year: latestSummary.year }) }}</span>
            <Users class="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-500 shrink-0" />
          </div>
          <p class="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-bold text-slate-900 tabular-nums">
            {{ latestSummary.totalPilgrims.toLocaleString() }}
          </p>
          <p class="mt-1 text-[11px] sm:text-xs text-slate-500 line-clamp-1">
            {{ t('stats.kpi.compostelaNote') }}
          </p>
        </div>

        <div class="rounded-2xl border border-slate-200/90 bg-white p-3 sm:p-4 shadow-xs">
          <div class="flex items-center justify-between gap-1 text-[11px] sm:text-xs text-slate-500">
            <span class="truncate">{{ t('stats.kpi.internationalShare') }}</span>
            <Globe2 class="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 shrink-0" />
          </div>
          <p class="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-bold text-slate-900 tabular-nums">
            {{ latestSummary.internationalSharePct }}%
          </p>
          <p class="mt-1 text-[11px] sm:text-xs text-slate-500 truncate">
            {{ t('stats.kpi.internationalCount', { count: latestSummary.internationalTotal.toLocaleString() }) }}
          </p>
        </div>

        <div class="rounded-2xl border border-slate-200/90 bg-white p-3 sm:p-4 shadow-xs">
          <div class="flex items-center justify-between gap-1 text-[11px] sm:text-xs text-slate-500">
            <span class="truncate">{{ t('stats.kpi.topOrigin') }}</span>
            <TrendingUp class="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 shrink-0" />
          </div>
          <p class="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-bold text-slate-900 truncate">
            {{ topCountryName }}
          </p>
          <p class="mt-1 text-[11px] sm:text-xs text-slate-500 tabular-nums truncate">
            {{ t('stats.kpi.topOriginCount', { count: latestSummary.topCountryCount.toLocaleString() }) }}
          </p>
        </div>

        <LocaleLink
          to="/calendar"
          class="group rounded-2xl border border-slate-200/90 bg-white hover:border-slate-300 p-3 sm:p-4 shadow-xs transition-colors"
        >
          <div class="flex items-center justify-between gap-1 text-[11px] sm:text-xs text-slate-500">
            <span class="truncate">{{ t('stats.kpi.holyYearTitle') }}</span>
            <Sparkles class="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-500 shrink-0" />
          </div>
          <p class="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-bold text-slate-900 truncate">
            {{ t('stats.kpi.holyYearHeadline') }}
          </p>
          <p class="mt-1 inline-flex items-center gap-1 text-[11px] sm:text-xs text-sky-600 group-hover:text-sky-700 transition-colors">
            <CalendarDays class="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span class="truncate">{{ t('stats.kpi.holyYearLink') }}</span>
            <ArrowRight class="w-3 h-3 shrink-0 transition-transform group-hover:translate-x-0.5" />
          </p>
        </LocaleLink>
      </section>

      <!-- 雙視角 Tab 切換列 -->
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div role="tablist" class="inline-flex rounded-xl bg-slate-200/70 p-1">
          <button
            type="button"
            role="tab"
            :aria-selected="activeTab === 'year'"
            @click="setTab('year')"
            :class="[
              'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all cursor-pointer',
              activeTab === 'year'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900',
            ]"
          >
            <BarChart3
              :class="[
                'w-4 h-4',
                activeTab === 'year' ? 'text-amber-500' : 'text-slate-400',
              ]"
            />
            <span>{{ t('stats.tabs.byYear') }}</span>
          </button>

          <button
            type="button"
            role="tab"
            :aria-selected="activeTab === 'country'"
            @click="setTab('country')"
            :class="[
              'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all cursor-pointer',
              activeTab === 'country'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900',
            ]"
          >
            <TrendingUp
              :class="[
                'w-4 h-4',
                activeTab === 'country' ? 'text-amber-500' : 'text-slate-400',
              ]"
            />
            <span>{{ t('stats.tabs.byCountry') }}</span>
          </button>
        </div>

        <!-- 年份快速切換（僅在「依年份」顯示） -->
        <div v-if="activeTab === 'year'" class="flex items-center gap-2">
          <label for="stats-year-select" class="text-xs font-medium text-slate-600">
            {{ t('stats.controls.selectYear') }}
          </label>
          <select
            id="stats-year-select"
            :value="selectedYear"
            @change="setYear(Number(($event.target as HTMLSelectElement).value))"
            class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 shadow-2xs focus:border-amber-500 focus:outline-hidden"
          >
            <option v-for="y in [...availableYears].reverse()" :key="y" :value="y">
              {{ y }}{{ holyYears.includes(y) ? (isEn ? ' (Holy Year)' : '（聖年）') : '' }}
            </option>
          </select>
        </div>
      </div>

      <!-- 視角 1：依年份看各國 -->
      <section v-if="activeTab === 'year' && yearRanking" class="space-y-6">
        <div
          v-if="(yearRanking.noteZh || yearRanking.noteEn) && !dismissedNoteYears.includes(yearRanking.year)"
          class="flex items-center justify-between gap-3 rounded-xl border border-sky-200/80 bg-sky-50/70 px-4 py-2.5 text-xs sm:text-sm text-sky-900"
        >
          <div class="flex items-center gap-2 min-w-0">
            <Info class="w-4 h-4 text-sky-600 shrink-0" />
            <span>
              <strong>{{ yearRanking.year }}：</strong>
              {{ isEn ? yearRanking.noteEn : yearRanking.noteZh }}
            </span>
          </div>
          <button
            type="button"
            @click="dismissYearNote(yearRanking.year)"
            :aria-label="t('nav.closeMenu')"
            class="rounded-md p-1 text-sky-600/80 hover:bg-sky-100 hover:text-sky-900 transition-colors cursor-pointer shrink-0"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <YearlyRankingChart :items="yearRanking.items" :year="yearRanking.year" />

        <!-- 各國明細排序表 -->
        <div class="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
          <div class="px-4 sm:px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-base font-bold text-slate-900">
              {{ t('stats.table.yearlyTitle', { year: yearRanking.year }) }}
            </h2>
            <span class="text-xs text-slate-500">
              {{ t('stats.table.totalBadge', { total: yearRanking.totalPilgrims.toLocaleString() }) }}
            </span>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm whitespace-nowrap">
              <thead class="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                <tr>
                  <th class="py-3 px-3 sm:px-4 font-semibold w-12">#</th>
                  <th class="py-3 px-3 sm:px-4 font-semibold sticky left-0 bg-slate-50 z-10">{{ t('stats.table.country') }}</th>
                  <th class="py-3 px-3 sm:px-4 font-semibold text-right">
                    <button
                      type="button"
                      @click="toggleSort('count')"
                      class="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      <span>{{ t('stats.table.count') }}</span>
                      <ArrowUpDown class="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th class="py-3 px-3 sm:px-4 font-semibold text-right">
                    <button
                      type="button"
                      @click="toggleSort('share')"
                      class="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      <span>{{ t('stats.table.share') }}</span>
                      <ArrowUpDown class="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th class="py-3 px-3 sm:px-4 font-semibold text-right">
                    <button
                      type="button"
                      @click="toggleSort('yoy')"
                      class="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      <span>{{ t('stats.table.yoy') }}</span>
                      <ArrowUpDown class="w-3.5 h-3.5" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr
                  v-for="item in paginatedRankingItems"
                  :key="item.code"
                  class="group hover:bg-slate-100/80 transition-colors"
                >
                  <td class="py-3 px-3 sm:px-4 font-mono text-xs text-slate-500">
                    {{ item.rank }}
                  </td>
                  <td class="py-3 px-3 sm:px-4 font-medium text-slate-800 sticky left-0 bg-white group-hover:bg-slate-100/80 transition-colors">
                    <span>{{ isEn ? item.nameEn : item.nameZh }}</span>
                    <span class="ml-1.5 text-xs text-slate-400 font-mono">{{ item.code }}</span>
                  </td>
                  <td class="py-3 px-3 sm:px-4 text-right font-semibold tabular-nums text-slate-900">
                    {{ item.count.toLocaleString() }}
                  </td>
                  <td class="py-3 px-3 sm:px-4 text-right tabular-nums text-slate-600">
                    {{ item.sharePct.toFixed(2) }}%
                  </td>
                  <td class="py-3 px-3 sm:px-4 text-right tabular-nums">
                    <span
                      v-if="item.yoyPct !== null"
                      :class="
                        item.yoyPct >= 0
                          ? 'text-emerald-600 font-medium'
                          : 'text-rose-600 font-medium'
                      "
                    >
                      {{ item.yoyPct > 0 ? `+${item.yoyPct}%` : `${item.yoyPct}%` }}
                    </span>
                    <span v-else class="text-slate-400">—</span>
                  </td>
                </tr>
                <!-- 其他國家合計列 -->
                <tr class="bg-slate-50/70 text-slate-600">
                  <td class="py-3 px-3 sm:px-4 font-mono text-xs">—</td>
                  <td class="py-3 px-3 sm:px-4 font-medium sticky left-0 bg-slate-50">
                    {{ t('stats.table.others') }}
                  </td>
                  <td class="py-3 px-3 sm:px-4 text-right font-semibold tabular-nums">
                    {{ yearRanking.othersCount.toLocaleString() }}
                  </td>
                  <td class="py-3 px-3 sm:px-4 text-right tabular-nums">
                    {{ yearRanking.othersSharePct.toFixed(2) }}%
                  </td>
                  <td class="py-3 px-3 sm:px-4 text-right text-slate-400">—</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- 分頁控制列（每頁 10 筆） -->
          <div
            v-if="totalPages > 1"
            class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-white px-4 sm:px-6 py-3"
          >
            <span class="text-xs text-slate-500 tabular-nums">
              {{ t('stats.table.paginationRange', pageRangeInfo) }}
            </span>
            <div class="inline-flex items-center gap-1">
              <button
                type="button"
                :disabled="currentPage <= 1"
                @click="currentPage--"
                :aria-label="t('stats.table.prevPage')"
                class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft class="w-4 h-4" />
              </button>
              <button
                v-for="page in totalPages"
                :key="page"
                type="button"
                @click="currentPage = page"
                :aria-current="currentPage === page ? 'page' : undefined"
                :class="[
                  'inline-flex h-8 min-w-[32px] items-center justify-center rounded-lg border px-2 text-xs font-semibold transition-all cursor-pointer',
                  currentPage === page
                    ? 'border-amber-500 bg-amber-500 text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-amber-300',
                ]"
              >
                {{ page }}
              </button>
              <button
                type="button"
                :disabled="currentPage >= totalPages"
                @click="currentPage++"
                :aria-label="t('stats.table.nextPage')"
                class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronRight class="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- 視角 2：依國家看歷年 -->
      <section v-if="activeTab === 'country'" class="space-y-6">
        <!-- 國家選擇器與快捷群組 -->
        <div class="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-sm font-bold text-slate-900">
                {{ t('stats.controls.pickCountries', { max: MAX_TREND_COUNTRIES }) }}
              </h2>
              <p class="text-xs text-slate-500 mt-0.5">
                {{ t('stats.controls.pickedCount', { count: selectedCountries.length, max: MAX_TREND_COUNTRIES }) }}
              </p>
            </div>

            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="preset in STATS_PRESET_GROUPS"
                :key="preset.id"
                type="button"
                @click="applyPresetGroup(preset.codes)"
                :class="[
                  'rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer',
                  isPresetActive(preset.codes)
                    ? 'border-amber-500 bg-amber-500 text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-amber-300',
                ]"
              >
                {{ isEn ? preset.labelEn : preset.labelZh }}
              </button>
            </div>
          </div>

          <!-- 已選國家標籤 ＋ 可搜尋多選下拉面板 -->
          <div class="flex flex-wrap items-center gap-2">
            <Popover class="relative">
              <PopoverButton
                class="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:border-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition-colors cursor-pointer focus:outline-hidden"
              >
                <span>{{ t('stats.controls.chooseCountriesBtn') }}</span>
                <span class="text-slate-400 font-normal">({{ selectedCountries.length }}/{{ MAX_TREND_COUNTRIES }})</span>
                <ChevronDown class="w-3.5 h-3.5 text-slate-400" />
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
                  class="absolute left-0 z-30 mt-2 w-72 sm:w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl focus:outline-hidden space-y-2.5"
                >
                  <div class="relative">
                    <Search class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      v-model="countrySearch"
                      type="text"
                      :placeholder="t('stats.controls.searchCountryPlaceholder')"
                      class="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-hidden"
                    />
                  </div>

                  <div class="max-h-60 overflow-y-auto divide-y divide-slate-100/80 pr-1">
                    <button
                      v-for="c in filteredCountries"
                      :key="c.code"
                      type="button"
                      @click="toggleCountry(c.code)"
                      :class="[
                        'w-full flex items-center justify-between gap-2 px-2.5 py-2 text-xs rounded-lg transition-colors text-left cursor-pointer',
                        selectedCountries.includes(c.code)
                          ? 'bg-amber-50/70 text-slate-900 font-semibold'
                          : selectedCountries.length >= MAX_TREND_COUNTRIES
                            ? 'text-slate-400 hover:bg-slate-50'
                            : 'text-slate-700 hover:bg-slate-50',
                      ]"
                    >
                      <span class="flex items-center gap-2 min-w-0">
                        <span class="truncate">{{ isEn ? c.nameEn : c.nameZh }}</span>
                        <span class="text-[11px] font-mono text-slate-400">{{ c.code }}</span>
                      </span>
                      <span
                        :class="[
                          'flex h-4 w-4 items-center justify-center rounded border shrink-0 transition-colors',
                          selectedCountries.includes(c.code)
                            ? 'border-amber-500 bg-amber-500 text-white'
                            : 'border-slate-300 bg-white',
                        ]"
                      >
                        <Check v-if="selectedCountries.includes(c.code)" class="w-3 h-3" />
                      </span>
                    </button>
                    <p
                      v-if="filteredCountries.length === 0"
                      class="py-4 text-center text-xs text-slate-400"
                    >
                      {{ t('stats.controls.noCountryMatch') }}
                    </p>
                  </div>
                </PopoverPanel>
              </transition>
            </Popover>

            <button
              v-for="c in selectedCountryMetas"
              :key="c.code"
              type="button"
              @click="toggleCountry(c.code)"
              :disabled="selectedCountries.length <= 1"
              class="inline-flex items-center gap-1.5 rounded-full border border-amber-500 bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-all cursor-pointer disabled:opacity-90 disabled:cursor-default"
            >
              <span>{{ isEn ? c.nameEn : c.nameZh }}</span>
              <span class="text-[11px] font-mono text-white/90">{{ c.code }}</span>
              <X v-if="selectedCountries.length > 1" class="w-3 h-3 text-white/90 hover:text-white" />
            </button>
          </div>

          <p v-if="limitNoticeVisible" class="text-xs text-amber-700 font-medium">
            {{ t('stats.controls.maxLimitWarning', { max: MAX_TREND_COUNTRIES }) }}
          </p>
        </div>

        <CountryTrendChart
          :years="trendData.years"
          :series="trendData.series"
          :holy-years="holyYears"
          v-model:use-log-scale="useLogScale"
        />

        <!-- 選定國家歷年明細表 -->
        <div class="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
          <div class="px-4 sm:px-6 py-4 border-b border-slate-100">
            <h2 class="text-base font-bold text-slate-900">
              {{ t('stats.table.trendTitle') }}
            </h2>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                <tr>
                  <th class="py-3 px-4 font-semibold sticky left-0 bg-slate-50 z-10">
                    {{ t('stats.table.country') }}
                  </th>
                  <th
                    v-for="y in trendData.years"
                    :key="y"
                    class="py-3 px-4 font-semibold text-right whitespace-nowrap"
                  >
                    {{ y }}{{ holyYears.includes(y) ? ' ★' : '' }}
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr
                  v-for="row in trendData.series"
                  :key="row.code"
                  class="group hover:bg-slate-100/80 transition-colors"
                >
                  <td class="py-3 px-4 font-medium text-slate-800 sticky left-0 bg-white group-hover:bg-slate-100/80 transition-colors whitespace-nowrap">
                    {{ isEn ? row.nameEn : row.nameZh }}
                    <span class="ml-1 text-xs text-slate-400 font-mono">{{ row.code }}</span>
                  </td>
                  <td
                    v-for="(val, idx) in row.data"
                    :key="trendData.years[idx]"
                    class="py-3 px-4 text-right tabular-nums text-slate-700"
                  >
                    {{ val !== null ? val.toLocaleString() : '—' }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- 數據解讀與統計口徑說明 -->
      <EditorialGuideSection i18n-prefix="editorial.statsGuide" />

      <!-- 資料收錄範圍聲明與官方來源連結 -->
      <footer class="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 text-xs sm:text-sm text-slate-600">
        <div class="flex items-start gap-2.5">
          <Info class="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <div class="space-y-2 leading-relaxed">
            <p class="font-semibold text-slate-800">{{ t('stats.disclaimer.title') }}</p>
            <p>{{ t('stats.disclaimer.body') }}</p>
            <ul class="space-y-1 pl-4 list-disc text-slate-600">
              <li>
                <a
                  href="https://oficinadelperegrino.com/en/statistics/"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-sky-600 hover:text-sky-700 font-medium underline underline-offset-2 transition-colors"
                >{{ t('stats.disclaimer.statsLinkText') }}</a>
                <span class="text-slate-500"> — {{ t('stats.disclaimer.statsLinkDesc') }}</span>
              </li>
              <li>
                <a
                  href="https://oficinadelperegrino.com/en/pilgrimage/the-compostela/"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-sky-600 hover:text-sky-700 font-medium underline underline-offset-2 transition-colors"
                >{{ t('stats.disclaimer.rulesLinkText') }}</a>
                <span class="text-slate-500"> — {{ t('stats.disclaimer.rulesLinkDesc') }}</span>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </main>

    <AppFooter />
  </div>
</template>
