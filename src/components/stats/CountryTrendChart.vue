<script setup lang="ts">
import { ref, shallowRef, watch, onMounted, onUnmounted, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  Chart,
  LineController,
  CategoryScale,
  LinearScale,
  LogarithmicScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  type ChartConfiguration,
} from 'chart.js'
import type { CountryTrendSeries } from '@/types/stats'

Chart.register(
  LineController,
  CategoryScale,
  LinearScale,
  LogarithmicScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
)

interface Props {
  years: number[]
  series: CountryTrendSeries[]
  holyYears: number[]
  useLogScale: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'update:useLogScale', value: boolean): void
}>()

const { t, locale } = useI18n()
const isEn = computed(() => locale.value.startsWith('en'))
const canvasRef = ref<HTMLCanvasElement | null>(null)
const chartInstance = shallowRef<Chart<'line'> | null>(null)
const canvasFailed = ref(false)

const LINE_PALETTE = [
  { border: 'rgb(217, 119, 6)', bg: 'rgba(217, 119, 6, 0.14)' },
  { border: 'rgb(14, 165, 233)', bg: 'rgba(14, 165, 233, 0.14)' },
  { border: 'rgb(16, 185, 129)', bg: 'rgba(16, 185, 129, 0.14)' },
  { border: 'rgb(139, 92, 246)', bg: 'rgba(139, 92, 246, 0.14)' },
  { border: 'rgb(244, 63, 94)', bg: 'rgba(244, 63, 94, 0.14)' },
]

function buildConfig(): ChartConfiguration<'line'> {
  const labels = props.years.map((y) => {
    if (props.holyYears.includes(y)) {
      return isEn.value ? `${y} ★` : `${y} (聖年)`
    }
    return String(y)
  })

  const datasets = props.series.map((s, idx) => {
    const palette = LINE_PALETTE[idx % LINE_PALETTE.length]
    const chartData = props.useLogScale
      ? s.data.map((v) => (v !== null && v > 0 ? v : null))
      : s.data

    return {
      label: isEn.value ? s.nameEn : s.nameZh,
      data: chartData,
      borderColor: palette.border,
      backgroundColor: palette.bg,
      borderWidth: 2.5,
      pointRadius: 4,
      pointHoverRadius: 6,
      tension: 0.28,
      spanGaps: false,
    }
  })

  return {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          position: 'top',
          labels: {
            usePointStyle: false,
            boxWidth: 14,
            boxHeight: 3,
            padding: 18,
            color: '#334155',
            font: { size: 12, weight: 500 },
          },
        },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const rawVal = props.series[ctx.datasetIndex]?.data[ctx.dataIndex]
              const display =
                rawVal === null || rawVal === undefined
                  ? '—'
                  : rawVal.toLocaleString()
              return `${ctx.dataset.label}: ${display}`
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: '#475569',
            font: { size: 12 },
          },
        },
        y: {
          type: props.useLogScale ? 'logarithmic' : 'linear',
          min: props.useLogScale ? 10 : 0,
          grid: { color: 'rgba(226, 232, 240, 0.7)' },
          ticks: {
            color: '#64748b',
            font: { size: 11 },
            callback: (val) => Number(val).toLocaleString(),
          },
        },
      },
    },
  }
}

function renderChart() {
  if (!canvasRef.value) return
  if (chartInstance.value) {
    chartInstance.value.destroy()
    chartInstance.value = null
  }
  try {
    chartInstance.value = new Chart(canvasRef.value, buildConfig())
    canvasFailed.value = false
  } catch {
    canvasFailed.value = true
  }
}

watch(
  () => [props.years, props.series, props.useLogScale, isEn.value],
  () => {
    renderChart()
  },
  { deep: true },
)

onMounted(() => {
  renderChart()
})

onUnmounted(() => {
  if (chartInstance.value) {
    chartInstance.value.destroy()
    chartInstance.value = null
  }
})
</script>

<template>
  <div class="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-xs">
    <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
      <div>
        <h2 class="text-base sm:text-lg font-bold text-slate-900">
          {{ t('stats.chart.countryTrendTitle') }}
        </h2>
        <p class="text-xs text-slate-500 mt-0.5">
          {{ t('stats.chart.countryTrendSubtitle') }}
        </p>
      </div>

      <div
        role="group"
        :aria-label="t('stats.chart.scaleGroupLabel')"
        class="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200/80 shrink-0"
      >
        <button
          type="button"
          @click="emit('update:useLogScale', false)"
          :aria-pressed="!useLogScale"
          :class="[
            'rounded-md px-3 py-1 text-xs font-medium transition-all cursor-pointer',
            !useLogScale
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-500 hover:text-slate-800',
          ]"
        >
          {{ t('stats.chart.scaleLinear') }}
        </button>
        <button
          type="button"
          @click="emit('update:useLogScale', true)"
          :aria-pressed="useLogScale"
          :class="[
            'rounded-md px-3 py-1 text-xs font-medium transition-all cursor-pointer',
            useLogScale
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-500 hover:text-slate-800',
          ]"
        >
          {{ t('stats.chart.scaleLog') }}
        </button>
      </div>
    </div>

    <p class="rounded-lg bg-slate-50 border border-slate-200/70 px-3 py-2 text-xs text-slate-600 leading-relaxed mb-4">
      {{ useLogScale ? t('stats.chart.scaleLogHint') : t('stats.chart.scaleLinearHint') }}
    </p>

    <div
      v-if="canvasFailed"
      class="rounded-xl bg-slate-50 border border-slate-200 p-6 text-center text-sm text-slate-500"
    >
      {{ t('stats.chart.canvasFallback') }}
    </div>
    <div v-else class="relative h-[320px] sm:h-[380px] w-full">
      <canvas ref="canvasRef" :aria-label="t('stats.chart.countryTrendTitle')" />
    </div>
  </div>
</template>
