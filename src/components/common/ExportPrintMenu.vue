<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { Menu, MenuButton, MenuItems, MenuItem } from '@headlessui/vue'
import { Download, ChevronDown, FileSpreadsheet, Printer } from 'lucide-vue-next'

defineProps<{
  isPrinting?: boolean
  disabled?: boolean
}>()

const emit = defineEmits<{
  (e: 'download-excel'): void
  (e: 'print-pdf'): void
}>()

const { t } = useI18n()
</script>

<template>
  <Menu as="div" class="relative">
    <MenuButton
      :disabled="disabled"
      class="px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0 bg-amber-500 hover:bg-amber-600 text-white disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <Download class="w-3.5 h-3.5 shrink-0" />
      <span>{{ t('common.exportMenu.exportPrint') }}</span>
      <ChevronDown class="w-3.5 h-3.5 opacity-90 shrink-0" />
    </MenuButton>

    <transition
      enter-active-class="transition duration-100 ease-out"
      enter-from-class="transform scale-95 opacity-0"
      enter-to-class="transform scale-100 opacity-100"
      leave-active-class="transition duration-75 ease-in"
      leave-from-class="transform scale-100 opacity-100"
      leave-to-class="transform scale-95 opacity-0"
    >
      <MenuItems
        class="absolute right-0 mt-1.5 w-40 origin-top-right rounded-xl bg-white shadow-lg border border-slate-200 py-1 focus:outline-none z-30"
      >
        <MenuItem v-slot="{ active }">
          <button
            type="button"
            @click="emit('download-excel')"
            class="w-full px-3 py-2 text-left text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer"
            :class="active ? 'bg-slate-100 text-slate-900' : 'text-slate-700'"
          >
            <FileSpreadsheet class="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{{ t('common.exportMenu.downloadExcel') }}</span>
          </button>
        </MenuItem>
        <MenuItem v-slot="{ active }">
          <button
            type="button"
            :disabled="isPrinting"
            @click="emit('print-pdf')"
            class="w-full px-3 py-2 text-left text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            :class="active ? 'bg-slate-100 text-slate-900' : 'text-slate-700'"
          >
            <Printer class="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>{{ isPrinting ? t('common.exportMenu.preparing') : t('common.exportMenu.printPdf') }}</span>
          </button>
        </MenuItem>
      </MenuItems>
    </transition>
  </Menu>
</template>
