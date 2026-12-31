<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import {
  CheckCircle2,
  Calendar,
  Backpack,
  TrainFront,
  Wallet,
  ArrowRight,
} from 'lucide-vue-next'
import AppHeader from '@/components/common/AppHeader.vue'
import AppFooter from '@/components/common/AppFooter.vue'

const { t } = useI18n()

const coreTools = [
  {
    key: 'schedule',
    to: '/schedule/frances',
    icon: Calendar,
    iconColor: 'text-amber-600',
  },
  {
    key: 'packing',
    to: '/packing',
    icon: Backpack,
    iconColor: 'text-emerald-600',
  },
  {
    key: 'transport',
    to: '/transport/frances',
    icon: TrainFront,
    iconColor: 'text-sky-600',
  },
  {
    key: 'budget',
    to: '/budget',
    icon: Wallet,
    iconColor: 'text-indigo-600',
  },
] as const

const wikiTopics = [
  {
    key: 'routes',
    links: [
      { key: 'routes', to: '/routes/frances' },
      { key: 'history', to: '/history' },
    ],
  },
  {
    key: 'weather',
    links: [
      { key: 'weather', to: '/weather' },
      { key: 'calendar', to: '/calendar' },
    ],
  },
  {
    key: 'living',
    links: [{ key: 'guides', to: '/guides' }],
  },
  {
    key: 'safety',
    links: [
      { key: 'faq', to: '/faq' },
      { key: 'stats', to: '/stats' },
    ],
  },
] as const
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
    <AppHeader />

    <!-- 關於我們主體內容 -->
    <main class="flex-1 py-8 sm:py-12 px-4 sm:px-6">
      <article class="mx-auto max-w-5xl rounded-2xl bg-white p-6 sm:p-10 shadow-xs border border-slate-200/60 space-y-10">
        <!-- 頁首標題 -->
        <div class="pb-4 border-b border-slate-100">
          <h1 class="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight">
            {{ t('about.title') }}
          </h1>
        </div>

        <!-- 為什麼建立 Camino Plan？ -->
        <section class="space-y-3 text-xs sm:text-sm md:text-base text-slate-600 leading-relaxed">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">
            {{ t('about.missionTitle') }}
          </h2>
          <p>{{ t('about.missionP1') }}</p>
          <p>{{ t('about.missionP2') }}</p>
          <p>{{ t('about.missionP3') }}</p>
          <p>{{ t('about.missionP4') }}</p>
        </section>

        <!-- 四大規劃工具：2x2 卡片網格 -->
        <section class="space-y-4">
          <div class="space-y-2">
            <h2 class="text-base sm:text-lg font-bold text-slate-800">
              {{ t('about.toolsTitle') }}
            </h2>
            <p class="text-xs sm:text-sm md:text-base text-slate-600 leading-relaxed">
              {{ t('about.toolsIntro') }}
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              v-for="tool in coreTools"
              :key="tool.key"
              class="rounded-xl bg-slate-50/70 p-5 border border-slate-200/70 flex flex-col justify-between gap-4"
            >
              <div class="space-y-2.5">
                <div class="flex items-center gap-2">
                  <component :is="tool.icon" :class="['w-5 h-5 shrink-0', tool.iconColor]" />
                  <h3 class="text-sm sm:text-base font-bold text-slate-800">
                    {{ t(`about.tools.${tool.key}.title`) }}
                  </h3>
                </div>
                <div class="space-y-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  <p>{{ t(`about.tools.${tool.key}.p1`) }}</p>
                  <p>{{ t(`about.tools.${tool.key}.p2`) }}</p>
                  <p>{{ t(`about.tools.${tool.key}.p3`) }}</p>
                </div>
              </div>

              <div class="pt-1 flex justify-end">
                <LocaleLink
                  :to="tool.to"
                  class="group inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-amber-600 hover:text-amber-700 transition-colors"
                >
                  <span>{{ t(`about.tools.${tool.key}.cta`) }}</span>
                  <ArrowRight class="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </LocaleLink>
              </div>
            </div>
          </div>
        </section>

        <!-- 為什麼我們也建立「朝聖百科」？ -->
        <section class="space-y-4 text-xs sm:text-sm md:text-base text-slate-600 leading-relaxed">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">
            {{ t('about.wikiTitle') }}
          </h2>
          <p>{{ t('about.wikiP1') }}</p>
          <p>{{ t('about.wikiP2') }}</p>
          <p>{{ t('about.wikiP3') }}</p>

          <div class="space-y-4 pt-2">
            <p class="text-sm sm:text-base font-bold text-slate-800">
              {{ t('about.wikiListIntro') }}
            </p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
              <div
                v-for="topic in wikiTopics"
                :key="topic.key"
                class="border-l-2 border-amber-400/60 pl-3.5 space-y-1.5"
              >
                <h3 class="text-xs sm:text-sm font-bold text-slate-800">
                  {{ t(`about.wikiItems.${topic.key}.label`).replace(/[：:]\s*$/, '') }}
                </h3>
                <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {{ t(`about.wikiItems.${topic.key}.desc`) }}
                </p>
                <div class="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5">
                  <LocaleLink
                    v-for="link in topic.links"
                    :key="link.key"
                    :to="link.to"
                    class="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 hover:text-amber-700 transition-colors"
                  >
                    <span>{{ t(`about.wikiItems.${topic.key}.links.${link.key}`) }}</span>
                    <ArrowRight class="w-3 h-3" />
                  </LocaleLink>
                </div>
              </div>
            </div>
          </div>

          <p>{{ t('about.wikiClosing') }}</p>
        </section>

        <!-- 希望讓每一段準備，都少一點摸索 -->
        <section class="space-y-3 text-xs sm:text-sm md:text-base text-slate-600 leading-relaxed pt-2 border-t border-slate-100">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">
            {{ t('about.closingTitle') }}
          </h2>
          <p>{{ t('about.closingP1') }}</p>
          <p>{{ t('about.closingP2') }}</p>
          <p>{{ t('about.closingP3') }}</p>
          <p class="font-bold text-amber-700 pt-1">
            {{ t('about.closingSignoff') }}
          </p>
        </section>

        <!-- 資料校對原則與非官方聲明（整合區塊） -->
        <section class="rounded-xl bg-slate-50/80 p-5 sm:p-6 border border-slate-200/70">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
            <div class="space-y-3">
              <h2 class="text-sm sm:text-base font-bold text-slate-800">
                {{ t('about.standardsTitle') }}
              </h2>
              <ul class="space-y-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                <li class="flex items-start gap-2">
                  <CheckCircle2 class="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{{ t('about.standardsItem1') }}</span>
                </li>
                <li class="flex items-start gap-2">
                  <CheckCircle2 class="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{{ t('about.standardsItem2') }}</span>
                </li>
                <li class="flex items-start gap-2">
                  <CheckCircle2 class="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{{ t('about.standardsItem3') }}</span>
                </li>
              </ul>
            </div>

            <div class="space-y-2.5 md:border-l md:border-slate-200/80 md:pl-8">
              <h2 class="text-sm sm:text-base font-bold text-slate-800">
                {{ t('about.disclaimerTitle') }}
              </h2>
              <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {{ t('about.disclaimerText') }}
              </p>
            </div>
          </div>
        </section>

        <!-- 底部導航橫幅（比照首頁設計） -->
        <section class="rounded-2xl border border-slate-200 bg-linear-to-r from-amber-50/70 via-white to-emerald-50/60 p-6 sm:p-8 flex flex-col lg:flex-row items-center justify-between gap-4 shadow-xs">
          <div class="space-y-1 text-center lg:text-left">
            <h2 class="text-base sm:text-lg font-bold text-slate-900">
              {{ t('about.bottomCta.title') }}
            </h2>
            <p class="text-xs sm:text-sm text-slate-600">
              {{ t('about.bottomCta.desc') }}
            </p>
          </div>
          <div class="flex flex-wrap items-center justify-center gap-2.5 shrink-0">
            <LocaleLink
              to="/routes/frances"
              class="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <span>{{ t('about.ctaRoutes') }}</span>
              <ArrowRight class="w-3.5 h-3.5" />
            </LocaleLink>
            <LocaleLink
              to="/contact"
              class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <span>{{ t('about.ctaContact') }}</span>
              <ArrowRight class="w-3.5 h-3.5" />
            </LocaleLink>
          </div>
        </section>
      </article>
    </main>

    <AppFooter />
  </div>
</template>
