<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { BookOpen } from 'lucide-vue-next'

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
}

const props = defineProps<Props>()
const { t, tm } = useI18n()

const blocks = computed<EditorialBlock[]>(() => {
  const raw = tm(`${props.i18nPrefix}.blocks`)
  return Array.isArray(raw) ? (raw as EditorialBlock[]) : []
})

const links = computed<EditorialLink[]>(() => {
  const raw = tm(`${props.i18nPrefix}.links`)
  return Array.isArray(raw) ? (raw as EditorialLink[]) : []
})

const LINK_TONE_PALETTE = [
  'border-sky-200/80 bg-sky-50/50 text-slate-700 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800',
  'border-violet-200/80 bg-violet-50/50 text-slate-700 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-800',
  'border-amber-200/80 bg-amber-50/50 text-slate-700 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-900',
  'border-emerald-200/80 bg-emerald-50/50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800',
]

function getLinkToneClass(to: string, index: number): string {
  if (to.startsWith('/weather')) return LINK_TONE_PALETTE[0]!
  if (to.startsWith('/guides') && index === 0) return LINK_TONE_PALETTE[1]!
  if (to.startsWith('/calendar')) return LINK_TONE_PALETTE[2]!
  return LINK_TONE_PALETTE[(index + 1) % LINK_TONE_PALETTE.length]!
}
</script>

<template>
  <article
    class="mt-8 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-8 shadow-xs space-y-6"
  >
    <header class="space-y-1.5 border-b border-slate-100 pb-4">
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

    <div class="space-y-6">
      <section
        v-for="block in blocks"
        :key="block.heading"
        class="space-y-2.5"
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
      <div class="flex flex-wrap items-center gap-2.5">
        <LocaleLink
          v-for="(link, idx) in links"
          :key="link.to"
          :to="link.to"
          class="inline-flex items-center rounded-lg border px-3 py-1 text-xs sm:text-sm font-medium transition-colors"
          :class="getLinkToneClass(link.to, idx)"
        >
          <span>{{ link.label }}</span>
        </LocaleLink>
      </div>
    </div>
  </article>
</template>
