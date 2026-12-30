<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  Sparkles,
  ClipboardCheck,
  Wrench,
  ArrowRight,
  CalendarDays,
} from 'lucide-vue-next'
import AppHeader from '@/components/common/AppHeader.vue'
import AppFooter from '@/components/common/AppFooter.vue'
import {
  CHANGELOG_ENTRIES,
  type ChangelogCategory,
} from '@/data/changelog'

const { t, locale } = useI18n()
const lang = computed<'zh-TW' | 'en'>(() => (locale.value.startsWith('en') ? 'en' : 'zh-TW'))

type FilterOption = 'all' | ChangelogCategory
const activeFilter = ref<FilterOption>('all')

const filterTabs: Array<{
  id: FilterOption
  labelKey: string
  icon?: typeof Sparkles
  activeClass: string
}> = [
  {
    id: 'all',
    labelKey: 'changelog.filters.all',
    activeClass: 'bg-slate-700 text-white border-slate-700 shadow-xs',
  },
  {
    id: 'feature',
    labelKey: 'changelog.filters.feature',
    icon: Sparkles,
    activeClass: 'bg-indigo-600 text-white border-indigo-600 shadow-xs',
  },
  {
    id: 'data',
    labelKey: 'changelog.filters.data',
    icon: ClipboardCheck,
    activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
  },
  {
    id: 'improvement',
    labelKey: 'changelog.filters.improvement',
    icon: Wrench,
    activeClass: 'bg-sky-600 text-white border-sky-600 shadow-xs',
  },
]

const CATEGORY_BADGE_MAP: Record<
  ChangelogCategory,
  {
    labelKey: string
    icon: typeof Sparkles
    badgeClass: string
    iconClass: string
  }
> = {
  feature: {
    labelKey: 'changelog.categories.feature',
    icon: Sparkles,
    badgeClass: 'bg-indigo-50 text-indigo-700',
    iconClass: 'text-indigo-600',
  },
  data: {
    labelKey: 'changelog.categories.data',
    icon: ClipboardCheck,
    badgeClass: 'bg-emerald-50 text-emerald-700',
    iconClass: 'text-emerald-600',
  },
  improvement: {
    labelKey: 'changelog.categories.improvement',
    icon: Wrench,
    badgeClass: 'bg-sky-50 text-sky-700',
    iconClass: 'text-sky-600',
  },
}

const filteredEntries = computed(() => {
  if (activeFilter.value === 'all') return CHANGELOG_ENTRIES

  return CHANGELOG_ENTRIES.map((entry) => ({
    ...entry,
    items: entry.items.filter((item) => item.category === activeFilter.value),
  })).filter((entry) => entry.items.length > 0)
})

function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  if (!y || !m || !d) return dateStr
  const dt = new Date(Date.UTC(y, m - 1, d))
  return new Intl.DateTimeFormat(lang.value === 'en' ? 'en-US' : 'zh-TW', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(dt)
}
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
    <AppHeader />

    <main class="flex-1 py-8 sm:py-12 px-4 sm:px-6">
      <div class="mx-auto max-w-5xl rounded-2xl bg-white p-6 sm:p-10 shadow-xs border border-slate-200/70 space-y-8">
        <!-- 頁面標題、說明與分類篩選 -->
        <header class="space-y-5 pb-6 border-b border-slate-100">
          <div class="space-y-2">
            <h1 class="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
              {{ t('changelog.title') }}
            </h1>
            <p class="text-sm sm:text-base font-medium text-slate-700 leading-relaxed">
              {{ t('changelog.subtitle') }}
            </p>
            <p class="text-xs sm:text-sm text-slate-500 leading-relaxed">
              <span>{{ t('changelog.descriptionPrefix') }}</span>
              <LocaleLink
                to="/contact"
                class="text-amber-700 hover:text-amber-800 font-medium underline underline-offset-4 transition-colors"
              >
                {{ t('changelog.contactLink') }}
              </LocaleLink>
              <span>{{ t('changelog.descriptionSuffix') }}</span>
            </p>
          </div>

          <div
            class="flex flex-wrap items-center gap-2 pt-1"
            role="group"
            :aria-label="t('changelog.filterAriaLabel')"
          >
            <button
              v-for="tab in filterTabs"
              :key="tab.id"
              type="button"
              :aria-pressed="activeFilter === tab.id"
              @click="activeFilter = tab.id"
              :class="[
                'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition-colors cursor-pointer',
                activeFilter === tab.id
                  ? tab.activeClass
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900',
              ]"
            >
              <component v-if="tab.icon" :is="tab.icon" class="w-3.5 h-3.5 shrink-0" />
              <span>{{ t(tab.labelKey) }}</span>
            </button>
          </div>
        </header>

        <!-- Linear 雙欄線性時間軸 -->
        <section
          v-if="filteredEntries.length > 0"
          class="space-y-0"
          :aria-label="t('changelog.timelineAriaLabel')"
        >
          <article
            v-for="(entry, index) in filteredEntries"
            :key="entry.id"
            class="relative flex flex-col md:flex-row gap-3 md:gap-8"
          >
            <!-- 桌機版左側黏性日期欄 -->
            <aside class="hidden md:block md:w-44 md:shrink-0 md:pt-1">
              <div class="sticky top-24 space-y-2 text-right pr-2">
                <div class="inline-flex items-center justify-end gap-1.5 text-sm font-semibold text-slate-700 tabular-nums">
                  <CalendarDays class="w-3.5 h-3.5 text-slate-400" />
                  <time :datetime="entry.date">{{ formatDate(entry.date) }}</time>
                </div>
                <div v-if="entry.importance === 'major'">
                  <span
                    class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700"
                  >
                    {{ t('changelog.importance.major') }}
                  </span>
                </div>
              </div>
            </aside>

            <!-- 右側線性時間軸與內容卡片 -->
            <div
              :class="[
                'relative flex-1 pl-6 sm:pl-8 border-l border-slate-200',
                index === filteredEntries.length - 1 ? 'pb-2' : 'pb-8 sm:pb-10',
              ]"
            >
              <!-- 時間軸節點圓點 -->
              <span
                aria-hidden="true"
                :class="[
                  'absolute -left-[6.5px] top-2 w-3 h-3 rounded-full',
                  entry.importance === 'major'
                    ? 'bg-amber-500 ring-4 ring-amber-50 border border-amber-600/20'
                    : 'bg-slate-300 ring-4 ring-white border border-slate-400/30',
                ]"
              />

              <!-- 手機版頂部日期與層級 -->
              <div class="flex flex-wrap items-center gap-2 mb-2.5 md:hidden">
                <time
                  :datetime="entry.date"
                  class="text-xs font-semibold text-slate-600 tabular-nums"
                >
                  {{ formatDate(entry.date) }}
                </time>
                <span
                  v-if="entry.importance === 'major'"
                  class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700"
                >
                  {{ t('changelog.importance.major') }}
                </span>
              </div>

              <!-- 里程碑內容（純淨無內框排版） -->
              <div class="space-y-3 pb-2">
                <div class="space-y-1">
                  <h2 class="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                    {{ entry.title[lang] }}
                  </h2>
                  <p class="text-xs sm:text-sm text-slate-500 leading-relaxed">
                    {{ entry.summary[lang] }}
                  </p>
                </div>

                <ul class="space-y-2 pt-1">
                  <li
                    v-for="(item, itemIdx) in entry.items"
                    :key="itemIdx"
                    class="flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed"
                  >
                    <span
                      :class="[
                        'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold shrink-0 self-start',
                        CATEGORY_BADGE_MAP[item.category].badgeClass,
                      ]"
                    >
                      <component
                        :is="CATEGORY_BADGE_MAP[item.category].icon"
                        :class="['w-3 h-3', CATEGORY_BADGE_MAP[item.category].iconClass]"
                      />
                      <span>{{ t(CATEGORY_BADGE_MAP[item.category].labelKey) }}</span>
                    </span>

                    <p class="flex-1">
                      <span>{{ item.text[lang] }}</span>
                      <LocaleLink
                        v-if="item.link"
                        :to="item.link.to"
                        class="inline-flex items-center gap-0.5 ml-2 text-xs font-semibold text-amber-700 hover:text-amber-800 underline underline-offset-4 transition-colors whitespace-nowrap"
                      >
                        <span>{{ item.link.label[lang] }}</span>
                        <ArrowRight class="w-3 h-3" />
                      </LocaleLink>
                    </p>
                  </li>
                </ul>
              </div>
            </div>
          </article>
        </section>
      </div>
    </main>

    <AppFooter />
  </div>
</template>
