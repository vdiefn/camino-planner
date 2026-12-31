<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import {
  Train,
  Bus,
  Plane,
  Car,
  Footprints,
  ExternalLink,
  Clock,
  Euro,
  Calendar,
  Compass,
  ChevronDown,
  ArrowRight,
} from "lucide-vue-next";
import { transportRoutes } from "@/data/transportRoutes";
import type { OriginCity, TransportType, TransportTargetRoute } from "@/types/camino";
import { useScheduleStore } from "@/stores/schedule";
import GoogleAd from "@/components/common/GoogleAd.vue";
import EditorialGuideSection from "@/components/common/EditorialGuideSection.vue";
import { extractLocaleFromPath, localizePath } from "@/utils/localeRoute";

const { t, tm, locale } = useI18n();
const route = useRoute();
const router = useRouter();
const scheduleStore = useScheduleStore();

function getTipPoints(key: string): string[] {
  const raw = tm(key);
  return Array.isArray(raw) ? (raw as string[]) : [];
}

function splitTipPoint(point: string): { lead: string; body: string } {
  const match = point.match(/^([^：:]+[：:])\s*(.*)$/);
  if (!match) return { lead: "", body: point };
  return { lead: `${match[1]} `, body: match[2] };
}

function formatStepDuration(minutes: number): string {
  const isEn = locale.value.startsWith("en");
  if (minutes < 60) {
    return isEn ? `${minutes}m` : `${minutes} 分鐘`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (isEn) {
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }
  return mins > 0 ? `${hours} 小時 ${mins} 分` : `${hours} 小時`;
}

// 支援的三大朝聖起點路線定義 (響應式多國語系)
const targetRouteOptions = computed<{
  id: TransportTargetRoute;
  name: string;
  startTown: string;
  shortTown: string;
  flag: string;
}[]>(() => [
  {
    id: "frances",
    name: t("transport.routes.frances.name"),
    startTown: t("transport.routes.frances.startTown"),
    shortTown: t("transport.routes.frances.shortTown"),
    flag: "🇫🇷",
  },
  {
    id: "portugues",
    name: t("transport.routes.portugues.name"),
    startTown: t("transport.routes.portugues.startTown"),
    shortTown: t("transport.routes.portugues.shortTown"),
    flag: "🇵🇹",
  },
  {
    id: "norte",
    name: t("transport.routes.norte.name"),
    startTown: t("transport.routes.norte.startTown"),
    shortTown: t("transport.routes.norte.shortTown"),
    flag: "🌊",
  },
]);

// 依據 URL 參數或 store 預選對應起點
const getInitialTargetRoute = (): TransportTargetRoute => {
  const param = route.params.routeId as string;
  if (param && (param === "frances" || param === "portugues" || param === "norte")) {
    return param as TransportTargetRoute;
  }
  const current = scheduleStore.currentRouteId || "";
  if (current.startsWith("portugues")) return "portugues";
  if (current === "norte") return "norte";
  return "frances";
};

const selectedTargetRoute = ref<TransportTargetRoute>(getInitialTargetRoute());

// 監聽 URL 參數改變（支援上一頁/下一頁與外部長尾連結進入）
watch(
  () => route.params.routeId,
  (newParam) => {
    if (newParam && (newParam === "frances" || newParam === "portugues" || newParam === "norte")) {
      selectedTargetRoute.value = newParam as TransportTargetRoute;
    }
  }
);

// 處理起點路線切換（同步更新 URL 保持長尾網址獨立）
const handleSelectTargetRoute = (routeId: TransportTargetRoute) => {
  selectedTargetRoute.value = routeId;
  if (route.params.routeId !== routeId) {
    router.push(localizePath(`/transport/${routeId}`, extractLocaleFromPath(route.path)));
  }
};

// 各路線專屬的出發城市定義字典 (響應式多國語系)
const routeCityMap = computed<
  Record<
    TransportTargetRoute,
    { id: OriginCity; flag: string; name: string; summary: string }[]
  >
>(() => ({
  frances: [
    {
      id: "PARIS",
      flag: "🇫🇷",
      name: t("transport.cities.frances.PARIS.name"),
      summary: t("transport.cities.frances.PARIS.summary"),
    },
    {
      id: "MADRID",
      flag: "🇪🇸",
      name: t("transport.cities.frances.MADRID.name"),
      summary: t("transport.cities.frances.MADRID.summary"),
    },
    {
      id: "BARCELONA",
      flag: "🇪🇸",
      name: t("transport.cities.frances.BARCELONA.name"),
      summary: t("transport.cities.frances.BARCELONA.summary"),
    },
  ],
  portugues: [
    {
      id: "PORTO_AIRPORT",
      flag: "🇵🇹",
      name: t("transport.cities.portugues.PORTO_AIRPORT.name"),
      summary: t("transport.cities.portugues.PORTO_AIRPORT.summary"),
    },
    {
      id: "LISBON",
      flag: "🇵🇹",
      name: t("transport.cities.portugues.LISBON.name"),
      summary: t("transport.cities.portugues.LISBON.summary"),
    },
    {
      id: "MADRID",
      flag: "🇪🇸",
      name: t("transport.cities.portugues.MADRID.name"),
      summary: t("transport.cities.portugues.MADRID.summary"),
    },
  ],
  norte: [
    {
      id: "PARIS",
      flag: "🇫🇷",
      name: t("transport.cities.norte.PARIS.name"),
      summary: t("transport.cities.norte.PARIS.summary"),
    },
    {
      id: "MADRID",
      flag: "🇪🇸",
      name: t("transport.cities.norte.MADRID.name"),
      summary: t("transport.cities.norte.MADRID.summary"),
    },
    {
      id: "SAN_SEBASTIAN_AIRPORT",
      flag: "🇪🇸",
      name: t("transport.cities.norte.SAN_SEBASTIAN_AIRPORT.name"),
      summary: t("transport.cities.norte.SAN_SEBASTIAN_AIRPORT.summary"),
    },
  ],
}));

// 當前路線可用的出發城市列表
const currentCityOptions = computed(() => {
  return routeCityMap.value[selectedTargetRoute.value] || routeCityMap.value.frances;
});

// 當前選擇的出發城市
const selectedCity = ref<OriginCity>(currentCityOptions.value[0].id);

// 當路線切換時，自動將出發城市重設為該路線的第一個推薦城市
watch(selectedTargetRoute, (newRoute) => {
  const cities = routeCityMap.value[newRoute];
  if (cities && cities.length > 0) {
    selectedCity.value = cities[0].id;
  }
});

// 手機模式步驟卡片收合狀態管理
const collapsedSteps = ref<Record<number, boolean>>({});

function toggleStep(stepOrder: number) {
  collapsedSteps.value[stepOrder] = !collapsedSteps.value[stepOrder];
}

function isStepExpanded(stepOrder: number) {
  return !collapsedSteps.value[stepOrder];
}

const isAllCollapsed = computed(() => {
  return currentRoute.value.steps.every(
    (s) => collapsedSteps.value[s.stepOrder],
  );
});

function toggleAllSteps() {
  const target = !isAllCollapsed.value;
  currentRoute.value.steps.forEach((s) => {
    collapsedSteps.value[s.stepOrder] = target;
  });
}

// 官方購票平台快速連結設定 (響應式多國語系)
const bookingPlatforms = computed(() => [
  { name: t("transport.platforms.sncf"), url: "https://www.sncf-connect.com/" },
  { name: t("transport.platforms.renfe"), url: "https://www.renfe.com/" },
  { name: t("transport.platforms.cp"), url: "https://www.cp.pt/" },
  { name: t("transport.platforms.alsa"), url: "https://www.alsa.es/" },
  { name: t("transport.platforms.euskotren"), url: "https://www.euskotren.eus/" },
  { name: t("transport.platforms.omio"), url: "https://www.omio.com/" },
]);

const officialReferenceSources = computed(() => [
  { name: t("transport.officialSources.aenaBilbao"), url: "https://www.aena.es/en/bilbao/getting-there/bus.html" },
  { name: t("transport.officialSources.metroPorto"), url: "https://www.metrodoporto.pt/" },
  { name: t("transport.officialSources.aGuardaTourism"), url: "https://www.turismoaguarda.es/" },
  { name: t("transport.officialSources.xacobeoTransfer"), url: "https://xacobeotransfer.com/" },
  { name: t("transport.officialSources.taxiBoatPeregrinos"), url: "https://taxiboatperegrinos.com/" },
  { name: t("transport.officialSources.sjppOffice"), url: "https://www.aucoeurduchemin.org/" },
  { name: t("transport.officialSources.oficinaPeregrino"), url: "https://oficinadelperegrino.com/" },
]);

// 當前選擇的交通路線資料
const currentRoute = computed(() => {
  const matched = transportRoutes.find(
    (r) =>
      r.targetRoute === selectedTargetRoute.value &&
      r.originCity === selectedCity.value,
  );
  if (matched) return matched;
  // 安全備選：該路線的第一個方案
  const fallback = transportRoutes.find(
    (r) => r.targetRoute === selectedTargetRoute.value,
  );
  return fallback || transportRoutes[0];
});

// 交通工具圖示對應
function getTransportIcon(type: TransportType) {
  switch (type) {
    case "TRAIN":
      return Train;
    case "BUS":
      return Bus;
    case "FLIGHT":
      return Plane;
    case "TAXI":
      return Car;
    case "WALK":
      return Footprints;
    default:
      return Compass;
  }
}

// 交通工具標籤對應 (多國語系)
function getTransportBadge(type: TransportType) {
  switch (type) {
    case "TRAIN":
      return { label: t("transport.badges.TRAIN"), bg: "bg-blue-50 text-blue-700 border-blue-200" };
    case "BUS":
      return {
        label: t("transport.badges.BUS"),
        bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
      };
    case "FLIGHT":
      return {
        label: t("transport.badges.FLIGHT"),
        bg: "bg-purple-50 text-purple-700 border-purple-200",
      };
    case "TAXI":
      return {
        label: t("transport.badges.TAXI"),
        bg: "bg-amber-50 text-amber-700 border-amber-200",
      };
    case "WALK":
      return {
        label: t("transport.badges.WALK"),
        bg: "bg-slate-50 text-slate-700 border-slate-200",
      };
  }
}

// 頁面滾動監聽：判斷下方卡片資料是否已滾入吸頂列下方
const isScrolled = ref(false);
const handleScroll = () => {
  isScrolled.value = window.scrollY > 10;
};

const currentRouteTipsPrefix = computed(() => {
  if (selectedTargetRoute.value === "frances") return "transport.francesTips";
  if (selectedTargetRoute.value === "norte") return "transport.norteTips";
  return "transport.coastalTips";
});

onMounted(() => {
  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();
});

onUnmounted(() => {
  window.removeEventListener("scroll", handleScroll);
});
</script>

<template>
  <div class="container mx-auto px-4 pt-0 pb-6 max-w-[1440px]">
    <!-- 頂部吸頂列：標題 ＋ 路線起點切換（Sticky 零位移、無底線、無陰影，滾動純毛玻璃） -->
    <div
      :class="[
        'sticky top-14 sm:top-16 z-30 -mx-4 px-4 py-2 sm:py-2.5 mb-1.5 sm:mb-3 transition-[background-color,backdrop-filter] duration-200',
        isScrolled
          ? 'bg-slate-50/75 backdrop-blur-md'
          : 'bg-transparent',
      ]"
    >
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <h1
          class="text-base sm:text-lg md:text-xl font-bold text-slate-800 flex items-center gap-2 shrink-0"
        >
          {{ t('transport.title') }}
        </h1>

        <!-- 路線起點切換標籤膠囊列 -->
        <div class="flex items-center gap-1.5 shrink-0 overflow-x-auto no-scrollbar py-0.5">
          <div class="inline-flex rounded-xl bg-slate-100 p-1 gap-1">
            <button
              v-for="route in targetRouteOptions"
              :key="route.id"
              type="button"
              :class="[
                'inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs sm:text-sm transition-all cursor-pointer font-medium',
                selectedTargetRoute === route.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800',
              ]"
              @click="handleSelectTargetRoute(route.id)"
            >
              <span>{{ route.name }}</span>
              <span class="text-xs opacity-75 hidden sm:inline">（{{ route.shortTown }}）</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 1440px 雙大卡整合工作台（與全站主要工具等寬，全面採用 gap 排版） -->
    <div class="flex flex-col gap-6">
      <!-- 大卡 1：整合式起點交通工作台（左 5 欄控制與注意事項 / 右 7 欄線性時間軸） -->
      <section class="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
        <!-- 左半邊（lg:col-span-5）：出發城市切換 ＋ 起點報到注意事項 -->
        <div class="lg:col-span-5 p-5 sm:p-6 flex flex-col gap-5">
          <div class="flex flex-col gap-2.5">
            <h2 class="text-base sm:text-lg font-bold text-slate-900">
              {{ t('transport.selectOriginCity') }}
            </h2>

            <!-- 手機模式：下拉式選單 (md:hidden) -->
            <div class="w-full md:hidden">
              <select
                v-model="selectedCity"
                class="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:ring-2 focus:ring-amber-300 focus:border-amber-400 outline-hidden font-medium cursor-pointer transition-all"
                :aria-label="t('transport.selectOriginCity')"
              >
                <option
                  v-for="city in currentCityOptions"
                  :key="`${selectedTargetRoute}-${city.id}`"
                  :value="city.id"
                >
                  {{ city.flag }} {{ city.name }}
                </option>
              </select>
            </div>

            <!-- 平板與桌機版：垂直單選列（含左側 Radio 圓圈） -->
            <div
              class="hidden md:flex flex-col gap-2"
              role="radiogroup"
              :aria-label="t('transport.selectOriginCity')"
            >
              <button
                v-for="city in currentCityOptions"
                :key="`${selectedTargetRoute}-${city.id}`"
                type="button"
                role="radio"
                :aria-checked="selectedCity === city.id"
                :class="[
                  'w-full flex items-center justify-start gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-all cursor-pointer outline-hidden focus-visible:ring-2 focus-visible:ring-amber-400/60',
                  selectedCity === city.id
                    ? 'border-amber-400/80 bg-amber-50/50 text-slate-900 font-semibold shadow-2xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 font-medium',
                ]"
                @click="selectedCity = city.id"
              >
                <span
                  aria-hidden="true"
                  :class="[
                    'w-3.5 h-3.5 rounded-full bg-white shrink-0 transition-all',
                    selectedCity === city.id
                      ? 'border-[4.5px] border-amber-500'
                      : 'border-2 border-slate-300',
                  ]"
                />
                <span>{{ city.flag }}</span>
                <span>{{ city.name }}</span>
              </button>
            </div>
          </div>

          <!-- 該路線起點報到與在地注意事項 -->
          <div class="pt-4 border-t border-slate-100 flex flex-col gap-3">
            <h2 class="text-sm sm:text-base font-bold text-slate-900">
              {{ t(`${currentRouteTipsPrefix}.title`) }}
            </h2>

            <ul class="flex flex-col gap-2.5 text-xs sm:text-sm leading-relaxed text-slate-600">
              <li
                v-for="(point, pIdx) in getTipPoints(`${currentRouteTipsPrefix}.points`)"
                :key="pIdx"
                class="flex items-start gap-2.5"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 mt-1.5" />
                <span>
                  <strong v-if="splitTipPoint(point).lead" class="font-semibold text-slate-800">{{ splitTipPoint(point).lead }}</strong>{{ splitTipPoint(point).body }}
                </span>
              </li>
            </ul>
          </div>
        </div>

        <!-- 右半邊（lg:col-span-7）：方案摘要 ＋ 線性垂直轉乘時間軸 -->
        <div class="lg:col-span-7 p-5 sm:p-6 flex flex-col gap-5">
          <!-- 當前方案標題與指標摘要 -->
          <div class="rounded-xl bg-slate-50/80 px-4 py-3.5 flex flex-col gap-2.5">
            <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <h3 class="text-sm sm:text-base font-bold text-slate-900 sm:whitespace-nowrap">
                {{ locale === 'en' && currentRoute.titleEn ? currentRoute.titleEn : currentRoute.title }}
              </h3>
              <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm shrink-0">
                <div class="flex items-center gap-1.5 text-slate-600">
                  <Clock class="h-3.5 w-3.5 text-slate-400" />
                  <span>{{ t('transport.durationLabel') }}</span>
                  <span class="font-mono font-semibold text-slate-900">
                    {{ t('transport.durationValue', { hours: currentRoute.totalDurationHours }) }}
                  </span>
                </div>
                <div class="flex items-center gap-1.5 text-slate-600">
                  <Euro class="h-3.5 w-3.5 text-slate-400" />
                  <span>{{ t('transport.costLabel') }}</span>
                  <span class="font-mono font-semibold text-slate-900">
                    {{ t('transport.costRange', { min: currentRoute.totalCostEur.min, max: currentRoute.totalCostEur.max }) }}
                  </span>
                </div>
              </div>
            </div>
            <div class="flex items-center gap-1.5 text-xs text-slate-600 pt-2 border-t border-slate-200/60">
              <Calendar class="h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>{{ locale === 'en' && currentRoute.operatingMonthsEn ? currentRoute.operatingMonthsEn : currentRoute.operatingMonths }}</span>
            </div>
          </div>

          <div class="flex items-center justify-between">
            <h2 class="text-base sm:text-lg font-bold text-slate-900">
              {{ t('transport.stepsCount', { count: currentRoute.steps.length }) }}
            </h2>
            <!-- 手機模式專屬：一鍵全部收合/展開切換按鈕 -->
            <button
              type="button"
              @click="toggleAllSteps"
              class="md:hidden text-xs sm:text-sm text-slate-700 hover:text-slate-800 font-medium cursor-pointer"
            >
              {{ isAllCollapsed ? t('transport.expandAll') : t('transport.collapseAll') }}
            </button>
          </div>

          <div>
            <div
              v-for="(step, stepIdx) in currentRoute.steps"
              :key="step.stepOrder"
              :class="[
                'relative pl-10 sm:pl-11',
                stepIdx < currentRoute.steps.length - 1 ? 'pb-7' : 'pb-1',
              ]"
            >
              <!-- 垂直連接細線 -->
              <span
                v-if="stepIdx < currentRoute.steps.length - 1"
                aria-hidden="true"
                class="absolute left-[13px] top-7 bottom-0 w-px bg-slate-200"
              />
              <!-- 步驟圓形編號節點 -->
              <span
                class="absolute left-0 top-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-amber-400 bg-white font-mono text-xs sm:text-sm font-bold text-slate-700"
              >
                {{ step.stepOrder }}
              </span>

              <!-- 步驟標頭（桌機右側整合車程、票價與訂票按鈕，手機版支援點擊折疊） -->
              <div
                @click="toggleStep(step.stepOrder)"
                class="flex items-center justify-between cursor-pointer md:cursor-default select-none gap-2 min-h-[28px]"
              >
                <div class="flex items-center gap-2 flex-wrap min-w-0">
                  <span
                    :class="[
                      'inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs sm:text-sm border font-medium shrink-0',
                      getTransportBadge(step.type)?.bg,
                    ]"
                  >
                    <component
                      :is="getTransportIcon(step.type)"
                      class="h-3.5 w-3.5"
                    />
                    {{ getTransportBadge(step.type)?.label }}
                  </span>
                  <span class="text-xs sm:text-sm text-slate-800 truncate font-semibold">
                    {{ locale === 'en' && step.carrierNameEn ? step.carrierNameEn : step.carrierName }}
                  </span>
                </div>

                <!-- 桌機版右側：僅保留車程與票價 -->
                <div class="hidden md:flex items-center gap-4 shrink-0 text-xs sm:text-sm text-slate-600">
                  <span class="inline-flex items-center gap-1.5">
                    <Clock class="w-3.5 h-3.5 text-slate-400" />
                    <span class="font-medium text-slate-700">{{ formatStepDuration(step.durationMinutes) }}</span>
                  </span>
                  <span class="inline-flex items-center gap-1.5">
                    <Euro class="w-3.5 h-3.5 text-slate-400" />
                    <span class="font-mono font-medium text-slate-700">{{ step.estimatedCostEur.min }}–{{ step.estimatedCostEur.max }}</span>
                  </span>
                </div>

                <!-- 手機版右側折疊控制 Chevron（md:hidden） -->
                <button
                  type="button"
                  class="md:hidden p-1 text-slate-400 hover:text-slate-600 transition shrink-0"
                  :aria-expanded="isStepExpanded(step.stepOrder)"
                  :aria-label="t('transport.toggleStepAria')"
                >
                  <ChevronDown
                    class="w-4 h-4 transition-transform duration-200"
                    :class="[isStepExpanded(step.stepOrder) ? 'rotate-180' : '']"
                  />
                </button>
              </div>

              <!-- 步驟內容區（橫向排列起訖點 ＋ 避坑提示） -->
              <div
                :class="[
                  'mt-2.5 space-y-2',
                  isStepExpanded(step.stepOrder) ? 'block' : 'hidden md:block',
                ]"
              >
                <!-- 橫向起訖點流（桌機單行，手機自動折行） -->
                <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs sm:text-sm">
                  <div class="inline-flex items-center gap-1.5">
                    <span class="px-1.5 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                      {{ t('transport.badgeFrom') }}
                    </span>
                    <span class="font-medium text-slate-800">
                      {{ locale === 'en' && step.fromEn ? step.fromEn : step.from }}
                    </span>
                  </div>
                  <ArrowRight class="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:inline" />
                  <div class="inline-flex items-center gap-1.5">
                    <span class="px-1.5 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                      {{ t('transport.badgeTo') }}
                    </span>
                    <span class="font-medium text-slate-800">
                      {{ locale === 'en' && step.toEn ? step.toEn : step.to }}
                    </span>
                  </div>
                </div>

                <!-- 手機版補充顯示車程與票價 -->
                <div class="flex flex-wrap items-center gap-3 md:hidden text-xs text-slate-600 pt-0.5">
                  <span class="inline-flex items-center gap-1">
                    <Clock class="w-3.5 h-3.5 text-slate-400" />
                    {{ formatStepDuration(step.durationMinutes) }}
                  </span>
                  <span class="inline-flex items-center gap-1 font-mono">
                    <Euro class="w-3.5 h-3.5 text-slate-400" />
                    {{ step.estimatedCostEur.min }}–{{ step.estimatedCostEur.max }}
                  </span>
                </div>

                <!-- 轉乘提醒 -->
                <p
                  v-if="step.warningTip"
                  class="text-xs sm:text-sm text-slate-500 leading-relaxed"
                >
                  {{ t('transport.stepWarning', { tip: locale === 'en' && step.warningTipEn ? step.warningTipEn : step.warningTip }) }}
                </p>

                <!-- 前往官方預訂（置於轉乘提醒右下方） -->
                <div v-if="step.bookingUrl" class="flex justify-end pt-0.5">
                  <a
                    :href="step.bookingUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="group inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-amber-600 hover:text-amber-700 transition-colors"
                  >
                    <span>{{ t('transport.bookOfficial') }}</span>
                    <ArrowRight class="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </a>
                </div>
              </div>
          </div>
          </div>
        </div>

      </section>

      <!-- 商業廣告欄位（自適應橫幅呈現） -->
      <GoogleAd slot-id="transport-sidebar-ad" format="auto" />

      <!-- 大卡 2：頁面底部深度攻略（2×2 四宮格吃滿 1440px） -->
      <EditorialGuideSection i18n-prefix="editorial.transportGuide" :columns="2" no-top-margin />

      <!-- 大卡 3：獨立官方購票平台與參考資料來源（不隨路線變動） -->
      <section class="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs flex flex-col gap-5">
        <header class="flex flex-col gap-1">
          <h2 class="text-base sm:text-lg font-bold text-slate-900">
            {{ t('transport.officialSources.title') }}
          </h2>
          <p class="text-xs sm:text-sm text-slate-500 leading-relaxed">
            {{ t('transport.officialSources.subtitle') }}
          </p>
        </header>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-5">
          <div class="lg:col-span-5 flex flex-col gap-3">
            <h3 class="text-xs font-semibold tracking-wide text-slate-400 uppercase">
              {{ t('transport.officialSources.bookingGroupTitle') }}
            </h3>
            <ul class="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-2.5">
              <li
                v-for="platform in bookingPlatforms"
                :key="platform.name"
              >
                <a
                  :href="platform.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-700 hover:text-amber-600 transition-colors cursor-pointer sm:whitespace-nowrap"
                >
                  <span>{{ platform.name }}</span>
                  <ExternalLink class="h-3.5 w-3.5 text-slate-400 shrink-0 transition-all group-hover:text-amber-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </li>
            </ul>
          </div>

          <div class="lg:col-span-7 flex flex-col gap-3 pt-4 border-t border-slate-100 lg:pt-0 lg:border-t-0 lg:border-l lg:border-slate-100 lg:pl-5">
            <h3 class="text-xs font-semibold tracking-wide text-slate-400 uppercase">
              {{ t('transport.officialSources.agencyGroupTitle') }}
            </h3>
            <ul class="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-2.5">
              <li
                v-for="source in officialReferenceSources"
                :key="source.name"
              >
                <a
                  :href="source.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-700 hover:text-amber-600 transition-colors cursor-pointer sm:whitespace-nowrap"
                >
                  <span>{{ source.name }}</span>
                  <ExternalLink class="h-3.5 w-3.5 text-slate-400 shrink-0 transition-all group-hover:text-amber-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
