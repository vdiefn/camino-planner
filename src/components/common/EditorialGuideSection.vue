<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { BookOpen, ArrowRight } from 'lucide-vue-next'

interface EditorialBlock {
  heading: string
  paragraphs: string[]
}

interface EditorialLink {
  to: string
  label: string
}

interface Props {
  /** i18n 鍵值前綴，例如 "editorial.packingGuide" */
  i18nPrefix: string
  /** 內文區塊欄數：預設單欄，設為 2 或 3 時於桌機呈現多欄網格 */
  columns?: 1 | 2 | 3
  /** 是否移除頂部預設外距（供外層已使用 gap 排列的頁面使用） */
  noTopMargin?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  columns: 1,
  noTopMargin: false,
})
const { t, tm } = useI18n()

const blocks = computed<EditorialBlock[]>(() => {
  const raw = tm(`${props.i18nPrefix}.blocks`)
  return Array.isArray(raw) ? (raw as EditorialBlock[]) : []
})

const links = computed<EditorialLink[]>(() => {
  const raw = tm(`${props.i18nPrefix}.links`)
  return Array.isArray(raw) ? (raw as EditorialLink[]) : []
})
</script>

<template>
  <article
    :class="[
      'rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs flex flex-col gap-4',
      noTopMargin ? '' : 'mt-8',
    ]"
  >
    <header class="space-y-1.5 border-b border-slate-100 pb-3">
      <h2 class="text-base sm:text-xl font-bold text-slate-900 flex items-center gap-2">
        <BookOpen class="w-5 h-5 text-amber-500 shrink-0" />
        <span>{{ t(`${i18nPrefix}.title`) }}</span>
      </h2>
      <p
        v-if="t(`${i18nPrefix}.subtitle`)"
        class="text-xs sm:text-sm text-slate-500 leading-relaxed"
      >
        {{ t(`${i18nPrefix}.subtitle`) }}
      </p>
    </header>

    <div
      :class="
        columns === 3
          ? 'grid grid-cols-1 md:grid-cols-3 divide-y divide-slate-100 md:divide-y-0 md:divide-x'
          : columns === 2
            ? 'grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6'
            : 'flex flex-col gap-6'
      "
    >
      <section
        v-for="block in blocks"
        :key="block.heading"
        :class="
          columns === 3
            ? 'py-3 first:pt-0 last:pb-0 md:py-0 md:px-4 first:md:pl-0 last:md:pr-0 flex flex-col gap-2'
            : columns === 2
              ? 'flex flex-col gap-2 md:even:border-l md:even:border-slate-100 md:even:pl-8'
              : 'flex flex-col gap-2.5'
        "
      >
        <h3 class="text-sm sm:text-base font-bold text-slate-800">
          {{ block.heading }}
        </h3>
        <p
          v-for="(paragraph, pIdx) in block.paragraphs"
          :key="pIdx"
          class="text-xs sm:text-sm text-slate-600 leading-relaxed"
        >
          {{ paragraph }}
        </p>
      </section>
    </div>

    <div
      v-if="links.length > 0"
      class="pt-4 border-t border-slate-100 space-y-2.5"
    >
      <div class="text-xs font-semibold tracking-wide text-slate-400 uppercase">
        {{ t('editorial.relatedGuides') }}
      </div>
      <ul class="space-y-2">
        <li
          v-for="link in links"
          :key="link.to"
        >
          <LocaleLink
            :to="link.to"
            class="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowRight class="w-3.5 h-3.5 text-amber-500/80 shrink-0 group-hover:text-amber-600 group-hover:translate-x-0.5 transition-all" />
            <span>{{ link.label }}</span>
          </LocaleLink>
        </li>
      </ul>
    </div>
  </article>
</template>
