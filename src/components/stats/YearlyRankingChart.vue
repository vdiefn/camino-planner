<script setup lang="ts">
import { ref, shallowRef, watch, onMounted, onUnmounted, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  Chart,
  BarController,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  type ChartConfiguration,
} from 'chart.js'
import type { CountryYearRankingItem } from '@/types/stats'

Chart.register(BarController, CategoryScale, LinearScale, BarElement, Tooltip)

interface Props {
  items: CountryYearRankingItem[]
  year: number
}

const props = defineProps<Props>()
const { t, locale } = useI18n()
const isEn = computed(() => locale.value.startsWith('en'))
const canvasRef = ref<HTMLCanvasElement | null>(null)
const chartInstance = shallowRef<Chart<'bar'> | null>(null)
const canvasFailed = ref(false)

const topItems = computed(() => props.items.slice(0, 15))

function buildConfig(): ChartConfiguration<'bar'> {
  const labels = topItems.value.map((item) =>
    isEn.value ? `${item.rank}. ${item.nameEn}` : `${item.rank}. ${item.nameZh}`,
  )
  const values = topItems.value.map((item) => item.count)

  return {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: t('stats.chart.pilgrimsLabel'),
          data: values,
          backgroundColor: topItems.value.map((_, idx) =>
            idx === 0 ? 'rgba(245, 158, 11, 0.92)' : 'rgba(251, 191, 36, 0.65)',
          ),
          borderWidth: 0,
          borderRadius: 6,
          barThickness: 18,
        },
      ],
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const item = topItems.value[ctx.dataIndex]
              const countStr = Number(ctx.parsed.x).toLocaleString()
              return item
                ? `${countStr} (${item.sharePct}%)`
                : countStr
            },
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          grid: { color: 'rgba(226, 232, 240, 0.7)' },
          ticks: {
            color: '#64748b',
            font: { size: 11 },
            callback: (val) => Number(val).toLocaleString(),
          },
        },
        y: {
          grid: { display: false },
          ticks: {
            color: '#334155',
            font: { size: 12, weight: 500 },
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
  () => [props.items, props.year, isEn.value],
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
    <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
      <div>
        <h2 class="text-base sm:text-lg font-bold text-slate-900">
          {{ t('stats.chart.yearlyRankingTitle', { year }) }}
        </h2>
        <p class="text-xs text-slate-500 mt-0.5">
          {{ t('stats.chart.yearlyRankingSubtitle') }}
        </p>
      </div>
    </div>

    <div
      v-if="canvasFailed"
      class="rounded-xl bg-slate-50 border border-slate-200 p-6 text-center text-sm text-slate-500"
    >
      {{ t('stats.chart.canvasFallback') }}
    </div>
    <div v-else class="relative h-[420px] sm:h-[460px] w-full">
      <canvas ref="canvasRef" :aria-label="t('stats.chart.yearlyRankingTitle', { year })" />
    </div>
  </div>
</template>
