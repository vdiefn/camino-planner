<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { Compass, CheckCircle2, BookOpen, Mail } from 'lucide-vue-next'
import AppHeader from '@/components/common/AppHeader.vue'
import AppFooter from '@/components/common/AppFooter.vue'

const { t } = useI18n()
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
    <AppHeader />

    <!-- 關於我們主體內容 -->
    <main class="flex-1 py-8 sm:py-12 px-4 sm:px-6">
      <article class="mx-auto max-w-3xl rounded-2xl bg-white p-6 sm:p-10 shadow-xs border border-slate-200/60 space-y-8">
        <div class="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div class="p-2.5 rounded-xl bg-amber-50 text-amber-600">
            <Compass class="w-6 h-6" />
          </div>
          <div>
            <h1 class="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight">
              {{ t('about.title') }}
            </h1>
            <p class="text-xs sm:text-sm text-slate-500 mt-1">
              {{ t('about.subtitle') }}
            </p>
          </div>
        </div>

        <section class="space-y-3 text-xs sm:text-sm md:text-base text-slate-600 leading-relaxed">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">
            {{ t('about.missionTitle') }}
          </h2>
          <p>{{ t('about.missionP1') }}</p>
          <p>{{ t('about.missionP2') }}</p>
        </section>

        <section class="space-y-3 text-xs sm:text-sm md:text-base text-slate-600 leading-relaxed">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">
            {{ t('about.standardsTitle') }}
          </h2>
          <ul class="space-y-2.5">
            <li class="flex items-start gap-2.5">
              <CheckCircle2 class="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
              <span>{{ t('about.standardsItem1') }}</span>
            </li>
            <li class="flex items-start gap-2.5">
              <CheckCircle2 class="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
              <span>{{ t('about.standardsItem2') }}</span>
            </li>
            <li class="flex items-start gap-2.5">
              <CheckCircle2 class="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
              <span>{{ t('about.standardsItem3') }}</span>
            </li>
          </ul>
        </section>

        <section class="rounded-xl bg-slate-50 p-4 sm:p-5 border border-slate-200/70 space-y-2">
          <h2 class="text-sm sm:text-base font-bold text-slate-800">
            {{ t('about.disclaimerTitle') }}
          </h2>
          <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {{ t('about.disclaimerText') }}
          </p>
        </section>

        <div class="flex flex-wrap items-center gap-3 pt-2">
          <LocaleLink
            to="/routes/frances"
            class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors"
          >
            <BookOpen class="w-4 h-4" />
            <span>{{ t('about.ctaRoutes') }}</span>
          </LocaleLink>
          <LocaleLink
            to="/contact"
            class="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium transition-colors"
          >
            <Mail class="w-4 h-4" />
            <span>{{ t('about.ctaContact') }}</span>
          </LocaleLink>
        </div>
      </article>
    </main>

    <AppFooter />
  </div>
</template>
