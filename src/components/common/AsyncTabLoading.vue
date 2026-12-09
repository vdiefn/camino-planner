<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Loader2 } from 'lucide-vue-next'

const { locale } = useI18n()
const isEn = computed(() => locale.value === 'en')
</script>

<template>
  <div class="flex flex-col items-center justify-center py-20 px-4 text-slate-500">
    <Loader2 class="w-6 h-6 animate-spin text-amber-500 mb-2.5" />
    <p class="text-sm font-medium">
      {{ isEn ? 'Loading...' : '頁面載入中…' }}
    </p>
  </div>
</template>
