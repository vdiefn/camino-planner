<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  Dialog,
  DialogPanel,
  DialogTitle,
  TransitionRoot,
  TransitionChild,
} from '@headlessui/vue'
import { BookOpen, X } from 'lucide-vue-next'

interface EditorialBlock {
  heading: string
  paragraphs: string[]
}

interface EditorialLink {
  to: string
  label: string
}

interface Props {
  isOpen: boolean
  i18nPrefix: string
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'close'): void
}>()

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
  <TransitionRoot as="template" :show="isOpen">
    <Dialog as="div" class="relative z-50" @close="emit('close')">
      <TransitionChild
        as="template"
        enter="transition-opacity ease-linear duration-200"
        enter-from="opacity-0"
        enter-to="opacity-100"
        leave="transition-opacity ease-linear duration-200"
        leave-from="opacity-100"
        leave-to="opacity-0"
      >
        <div class="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" />
      </TransitionChild>

      <div class="fixed inset-0 flex justify-end">
        <TransitionChild
          as="template"
          enter="transition ease-in-out duration-250 transform"
          enter-from="translate-x-full"
          enter-to="translate-x-0"
          leave="transition ease-in-out duration-250 transform"
          leave-from="translate-x-0"
          leave-to="translate-x-full"
        >
          <DialogPanel
            class="relative flex w-full max-w-[92vw] sm:max-w-lg flex-col bg-white shadow-2xl h-full"
          >
            <!-- 抽屜標題列 -->
            <div class="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 shrink-0">
              <div class="space-y-1 min-w-0">
                <DialogTitle class="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                  <BookOpen class="w-5 h-5 text-amber-500 shrink-0" />
                  <span>{{ t(`${i18nPrefix}.title`) }}</span>
                </DialogTitle>
                <p
                  v-if="t(`${i18nPrefix}.subtitle`)"
                  class="text-xs text-slate-500 leading-relaxed"
                >
                  {{ t(`${i18nPrefix}.subtitle`) }}
                </p>
              </div>
              <button
                type="button"
                @click="emit('close')"
                class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer shrink-0"
                :aria-label="t('nav.closeMenu')"
              >
                <X class="w-5 h-5" />
              </button>
            </div>

            <!-- 抽屜內文滾動區 -->
            <div class="flex-1 overflow-y-auto px-5 py-5 space-y-6">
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
                    @click="emit('close')"
                    class="inline-flex items-center rounded-lg border px-3 py-1 text-xs sm:text-sm font-medium transition-colors"
                    :class="getLinkToneClass(link.to, idx)"
                  >
                    <span>{{ link.label }}</span>
                  </LocaleLink>
                </div>
              </div>
            </div>
          </DialogPanel>
        </TransitionChild>
      </div>
    </Dialog>
  </TransitionRoot>
</template>
