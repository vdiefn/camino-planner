<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { AlertTriangle, RotateCw } from 'lucide-vue-next'

const props = defineProps<{
  error?: Error
  retry?: () => void
  fail?: () => void
}>()

watchEffect(() => {
  if (props.error) {
    console.error('[AsyncTab] Failed to load tab component:', props.error)
  }
})

const { locale } = useI18n()
const isEn = computed(() => locale.value === 'en')

const handleReload = (retry?: () => void) => {
  if (retry) {
    retry()
    return
  }
  window.location.reload()
}
</script>

<template>
  <div class="flex flex-col items-center justify-center py-16 px-4 text-center">
    <div class="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mb-3">
      <AlertTriangle class="w-5 h-5" />
    </div>
    <p class="text-sm font-medium text-slate-700 mb-1">
      {{ isEn ? 'Failed to load this section' : '頁面載入失敗' }}
    </p>
    <p class="text-xs text-slate-500 mb-4">
      {{ isEn ? 'Please check your connection and try again.' : '請檢查網路連線後重試。' }}
    </p>
    <button
      type="button"
      class="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
      @click="handleReload(retry)"
    >
      <RotateCw class="w-3.5 h-3.5" />
      <span>{{ isEn ? 'Retry' : '重新載入' }}</span>
    </button>
  </div>
</template>
