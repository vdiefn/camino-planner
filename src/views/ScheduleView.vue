<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { extractLocaleFromPath, localizePath } from "@/utils/localeRoute";
import { useScheduleStore } from "@/stores/schedule";
import StageCard from "@/components/schedule/StageCard.vue";
import ChangeWaypointModal from "@/components/schedule/ChangeWaypointModal.vue";
import WaypointSelect from "@/components/schedule/WaypointSelect.vue";
import AlbergueModal from "@/components/schedule/AlbergueModal.vue";
import PrintScheduleModal from "@/components/schedule/PrintScheduleModal.vue";
import TipsModal from "@/components/common/TipsModal.vue";
import GoogleAd from "@/components/common/GoogleAd.vue";
import type { UserStage } from "@/types/camino";
import type { RouteId, FinisterreOption } from "@/types/route";
import { calculateRouteDistance } from "@/utils/scheduleCalculator";
import { summarizeItineraryEvents } from "@/utils/calendarHelper";
import { finisterreOptionLabels } from "@/data/routes/finisterre";
import {
  AlertTriangle,
  Calendar,
  Plus,
  Minus,
  RotateCcw,
  CheckCircle2,
  ChevronDown,
  MessageCircleWarning,
  Coffee,
  Printer,
  X,
} from "lucide-vue-next";

const scheduleStore = useScheduleStore();
const route = useRoute();
const router = useRouter();
const { t, locale } = useI18n();

const isEnglish = computed(() => locale.value === 'en');

const getRouteName = (route: any) => {
  if (!route) return '';
  return isEnglish.value ? (route.name || route.chineseName) : route.chineseName;
};

const getFinisterreTitle = (key: FinisterreOption) => {
  switch (key) {
    case 'NONE':
      return t('schedule.finisterre.none');
    case 'FINISTERRE_ONLY':
      return t('schedule.finisterre.finisterreOnly');
    case 'MUXIA_ONLY':
      return t('schedule.finisterre.muxiaOnly');
    case 'BOTH_FINISTERRE_FIRST':
      return t('schedule.finisterre.bothFinisterreFirst');
    case 'BOTH_MUXIA_FIRST':
      return t('schedule.finisterre.bothMuxiaFirst');
    default:
      return '';
  }
};

// 手機版折疊狀態（預設收合以釋放手機垂直空間）
const isMobileSettingsOpen = ref(false);
// 彈性排程小提醒 Modal 狀態
const isScheduleTipsModalOpen = ref(false);
// 紙本行程路書預覽與列印 Modal 狀態
const isPrintScheduleModalOpen = ref(false);

// 當前分支名稱（供路書頁首顯示，支援中英雙語）
const currentBranchName = computed(() => {
  const branchId = scheduleStore.currentDraft?.branchId;
  const branch = scheduleStore.currentRouteMetadata?.branches?.find(
    (b) => b.id === branchId,
  );
  if (!branch) return '';
  return isEnglish.value ? (branch.name || branch.chineseName) : branch.chineseName;
});

// 計算兩航點間的總距離（依據當前路線航點列表）
const calculateSelectedDistance = (startId: string, endId: string) => {
  return calculateRouteDistance(startId, endId, scheduleStore.currentMainWaypoints);
};

// 本地暫存設定，避免每次調整立即覆蓋現有行程
const draftConfig = ref({
  startWaypointId: scheduleStore.config.startWaypointId,
  endWaypointId: scheduleStore.config.endWaypointId,
  startDate: scheduleStore.config.startDate,
  targetDays: scheduleStore.config.targetDays,
  finisterreOption: scheduleStore.currentDraft.finisterreOption || "NONE",
  finisterreDays: scheduleStore.currentDraft.finisterreDays || 3,
});

// 分支選單文字格式化（包含冬季封山與里程天數資訊，避免在 option 內使用 template 標籤）
const formatBranchOption = (branch: any) => {
  let note = "";
  if (scheduleStore.isWinterLocked && branch.id === "napoleon") {
    note = t('schedule.settings.winterClosed');
  } else if (scheduleStore.isWinterLocked && branch.id === "valcarlos") {
    note = t('schedule.settings.winterRecommended');
  }
  const distInfo = t('schedule.settings.approxDays', {
    km: Math.round(branch.totalDistanceKm || 0),
    days: branch.recommendedDays,
  });
  const name = isEnglish.value ? (branch.name || branch.chineseName) : branch.chineseName;
  return `${name}${note ? note : ""}${distInfo}`;
};

// 當 store 外部或切換路線有更新時，同步回 draftConfig
watch(
  () => [
    scheduleStore.currentRouteId,
    scheduleStore.config.startWaypointId,
    scheduleStore.config.endWaypointId,
    scheduleStore.config.startDate,
    scheduleStore.config.targetDays,
    scheduleStore.currentDraft.finisterreOption,
    scheduleStore.currentDraft.finisterreDays,
  ],
  () => {
    draftConfig.value.startWaypointId = scheduleStore.config.startWaypointId;
    draftConfig.value.endWaypointId = scheduleStore.config.endWaypointId;
    draftConfig.value.startDate = scheduleStore.config.startDate;
    draftConfig.value.targetDays = scheduleStore.config.targetDays;
    draftConfig.value.finisterreOption =
      scheduleStore.currentDraft.finisterreOption || "NONE";
    draftConfig.value.finisterreDays =
      scheduleStore.currentDraft.finisterreDays || 3;
  },
  { immediate: true },
);

// 依據目前暫存起訖點、天數與目前休息天數，動態計算參考日均公里數（具備 Number.isFinite 邊界守護防禦 NaN）
const draftDailyAvgKm = computed(() => {
  const selectedRouteDistanceKm = calculateSelectedDistance(
    draftConfig.value.startWaypointId,
    draftConfig.value.endWaypointId,
  );
  const rawTargetDays = Number(draftConfig.value.targetDays);
  const validTargetDays =
    Number.isFinite(rawTargetDays) && rawTargetDays > 0 ? rawTargetDays : 1;
  const restDays = scheduleStore.config.restDays || 0;
  const walkingDays = Math.max(1, validTargetDays - restDays);

  if (selectedRouteDistanceKm > 0 && walkingDays > 0) {
    return (selectedRouteDistanceKm / walkingDays).toFixed(1);
  }
  return "0.0";
});

// 目前選擇的起訖點名稱（向 Store 集中查找地名）
const currentStartName = computed(() => {
  const wp = scheduleStore.getWaypoint(draftConfig.value.startWaypointId);
  return wp ? wp.localName || wp.spanishName : "";
});

const currentEndName = computed(() => {
  const wp = scheduleStore.getWaypoint(draftConfig.value.endWaypointId);
  return wp ? wp.localName || wp.spanishName : "";
});

// 判斷是否有未套用的變更
const isDirty = computed(() => {
  return (
    draftConfig.value.startWaypointId !==
      scheduleStore.config.startWaypointId ||
    draftConfig.value.endWaypointId !== scheduleStore.config.endWaypointId ||
    draftConfig.value.startDate !== scheduleStore.config.startDate ||
    draftConfig.value.targetDays !== scheduleStore.config.targetDays ||
    draftConfig.value.finisterreOption !==
      (scheduleStore.currentDraft.finisterreOption || "NONE") ||
    draftConfig.value.finisterreDays !==
      (scheduleStore.currentDraft.finisterreDays || 3)
  );
});

// 世界盡頭延伸段相關計算屬性（依據 draftConfig 計算）
const currentFinisterreInfo = computed(() => {
  const opt = draftConfig.value.finisterreOption;
  return finisterreOptionLabels[opt] || { totalKm: 0, days: 0 };
});

const isFinisterreBoth = computed(() => {
  const opt = draftConfig.value.finisterreOption;
  return opt === "BOTH_FINISTERRE_FIRST" || opt === "BOTH_MUXIA_FIRST";
});

const minFinisterreDays = computed(() => (isFinisterreBoth.value ? 3 : 2));
const maxFinisterreDays = computed(() => (isFinisterreBoth.value ? 15 : 8));

const finisterreDailyAvgKm = computed(() => {
  const km = currentFinisterreInfo.value.totalKm;
  const days = draftConfig.value.finisterreDays;
  if (days > 0 && km > 0) {
    return (km / days).toFixed(1);
  }
  return "0.0";
});

// 處理路線切換（同步更新 URL 路由，確保長尾網址與瀏覽器歷程一致）
const handleSwitchRoute = (routeId: RouteId) => {
  scheduleStore.switchRoute(routeId);
  const currentLocale = extractLocaleFromPath(route.path);
  const branchId = scheduleStore.currentDraft?.branchId;
  if (routeId === "portugues" && branchId === "costa") {
    router.push(localizePath(`/schedule/portugues/costa`, currentLocale));
  } else {
    router.push(localizePath(`/schedule/${routeId}`, currentLocale));
  }
};

// 處理分支切換（葡萄牙中央線 vs 海岸線等長尾路徑連動）
const handleSwitchBranch = (branchId: string) => {
  scheduleStore.switchBranch(branchId);
  const currentLocale = extractLocaleFromPath(route.path);
  if (scheduleStore.currentRouteId === "portugues") {
    if (branchId === "costa") {
      router.push(localizePath(`/schedule/portugues/costa`, currentLocale));
    } else {
      router.push(localizePath(`/schedule/portugues/central`, currentLocale));
    }
  }
};

// 處理起訖點變更時，若天數超出合理範圍進行保護
const handleWaypointChange = () => {
  const wps = scheduleStore.currentMainWaypoints;
  const startWp = wps.find((w) => w.id === draftConfig.value.startWaypointId);
  const endWp = wps.find((w) => w.id === draftConfig.value.endWaypointId);
  if (wps.length >= 2 && startWp && endWp && startWp.cumulativeKm >= endWp.cumulativeKm) {
    if (startWp.id === wps[wps.length - 1].id) {
      draftConfig.value.startWaypointId = wps[0].id;
    }
    draftConfig.value.endWaypointId = wps[wps.length - 1].id;
  }
  const dist = calculateSelectedDistance(
    draftConfig.value.startWaypointId,
    draftConfig.value.endWaypointId,
  );
  if (dist > 0) {
    // 預設建議天數以約 23.5km 為基準
    draftConfig.value.targetDays = Math.max(1, Math.round(dist / 23.5));
  }
};

// 調整主線天數
const handleIncreaseDays = () => {
  if (draftConfig.value.targetDays < 60) {
    draftConfig.value.targetDays += 1;
  }
};

const handleDecreaseDays = () => {
  if (draftConfig.value.targetDays > 3) {
    draftConfig.value.targetDays -= 1;
  }
};

// 世界盡頭選項切換
const handleFinisterreOptionChange = (option: FinisterreOption) => {
  draftConfig.value.finisterreOption = option;
  if (option !== "NONE") {
    draftConfig.value.finisterreDays = finisterreOptionLabels[option]?.days || 3;
  }
};

// 調整延伸線徒步天數
const handleIncreaseFinisterreDays = () => {
  if (draftConfig.value.finisterreDays < maxFinisterreDays.value) {
    draftConfig.value.finisterreDays += 1;
  }
};

const handleDecreaseFinisterreDays = () => {
  if (draftConfig.value.finisterreDays > minFinisterreDays.value) {
    draftConfig.value.finisterreDays -= 1;
  }
};

// 套用變更並重新計算（依照使用者調整的日期、主線與延伸段全體設定）
const handleApplyChanges = () => {
  scheduleStore.updateDraftConfig({
    startWaypointId: draftConfig.value.startWaypointId,
    endWaypointId: draftConfig.value.endWaypointId,
    startDate: draftConfig.value.startDate,
    targetDays: draftConfig.value.targetDays,
    finisterreOption: draftConfig.value.finisterreOption,
    finisterreDays: draftConfig.value.finisterreDays,
  });
};

// 點擊重設按鈕：還原回當前路線之官方預設設定
const handleResetToOfficial = () => {
  scheduleStore.resetToDefaults();
  draftConfig.value.startWaypointId = scheduleStore.config.startWaypointId;
  draftConfig.value.endWaypointId = scheduleStore.config.endWaypointId;
  draftConfig.value.startDate = scheduleStore.config.startDate;
  draftConfig.value.targetDays = scheduleStore.config.targetDays;
  draftConfig.value.finisterreOption =
    scheduleStore.currentDraft.finisterreOption || "NONE";
  draftConfig.value.finisterreDays =
    scheduleStore.currentDraft.finisterreDays || 3;
};

// 放棄變更，還原為當前排程設定
const handleDiscardDraft = () => {
  draftConfig.value.startWaypointId = scheduleStore.config.startWaypointId;
  draftConfig.value.endWaypointId = scheduleStore.config.endWaypointId;
  draftConfig.value.startDate = scheduleStore.config.startDate;
  draftConfig.value.targetDays = scheduleStore.config.targetDays;
  draftConfig.value.finisterreOption =
    scheduleStore.currentDraft.finisterreOption || "NONE";
  draftConfig.value.finisterreDays =
    scheduleStore.currentDraft.finisterreDays || 3;
};

// 彈窗狀態
const isChangeModalOpen = ref(false);
const isAlbergueModalOpen = ref(false);
const activeStage = ref<UserStage | null>(null);

// 處理開啟庇護所彈窗
const handleOpenAlbergue = (stage: UserStage) => {
  activeStage.value = stage;
  isAlbergueModalOpen.value = true;
};

// 處理開啟更換結束點彈窗
const handleChangeWaypoint = (stage: UserStage) => {
  activeStage.value = stage;
  isChangeModalOpen.value = true;
};

// 確認更換結束城鎮
const handleConfirmChange = (dayIndex: number, newWaypointId: string) => {
  scheduleStore.updateEndWaypoint(dayIndex, newWaypointId);
};

// 切換休息日（若當天為休息日則移除，反之則在該日之後插入）
const handleToggleRest = (dayIndex: number) => {
  const targetStage = scheduleStore.stages.find((s) => s.dayIndex === dayIndex);
  if (targetStage?.isRestDay) {
    scheduleStore.removeRestDay(dayIndex);
  } else {
    scheduleStore.insertRestDay(dayIndex);
  }
};

// 一鍵追加一天主線抵達聖地牙哥大教堂
const handleAppendMainDay = () => {
  scheduleStore.appendMainDayToSantiago();
  draftConfig.value.targetDays = scheduleStore.config.targetDays;
};

// 一鍵追加一天世界盡頭抵達海角終點
const handleAppendFinisterreDay = () => {
  scheduleStore.appendFinisterreDayToDestination();
  draftConfig.value.finisterreDays = scheduleStore.currentDraft.finisterreDays || 3;
};

// 計算日均公里
const dailyAverageKm = computed(() => {
  const walkingDays = scheduleStore.totalWalkingDays;
  if (walkingDays === 0) return 0;
  return Number((scheduleStore.totalDistanceKm / walkingDays).toFixed(1));
});

// 主線是否成功抵達聖地牙哥大教堂
const isMainReachedSantiago = computed(() => {
  const stages = scheduleStore.stages;
  if (!stages || stages.length === 0) return true;
  const mainStagesList = stages.filter((s) => !s.isExtensionStage);
  if (mainStagesList.length === 0) return true;
  const lastMain = mainStagesList[mainStagesList.length - 1];
  return (
    lastMain.endWaypointId === "SANTIAGO_DE_COMPOSTELA" ||
    lastMain.endWaypointId.endsWith(":santiago")
  );
});

// 主線最後落腳城鎮名稱
const lastMainWaypointName = computed(() => {
  const mainStagesList = scheduleStore.stages.filter((s) => !s.isExtensionStage);
  if (mainStagesList.length === 0) return "";
  const lastMain = mainStagesList[mainStagesList.length - 1];
  const wp = scheduleStore.getWaypoint(lastMain.endWaypointId);
  return wp ? wp.localName || wp.chineseName : lastMain.endWaypointId;
});

// 主線最後一天分段（用於精準定位「未達聖地牙哥提醒」在該天卡片之後）
const lastMainStage = computed(() => {
  const mainStagesList = scheduleStore.stages.filter((s) => !s.isExtensionStage);
  if (mainStagesList.length === 0) return null;
  return mainStagesList[mainStagesList.length - 1];
});

const isLastMainStage = (stage: UserStage) => {
  return lastMainStage.value?.dayIndex === stage.dayIndex && !stage.isExtensionStage;
};

// 世界盡頭目標終點航點 ID
const targetFinisterreEndWaypointId = computed(() => {
  const opt = scheduleStore.currentDraft.finisterreOption;
  if (opt === "FINISTERRE_ONLY" || opt === "BOTH_MUXIA_FIRST") {
    return "finisterre:fisterra";
  }
  if (opt === "MUXIA_ONLY" || opt === "BOTH_FINISTERRE_FIRST") {
    return "finisterre:muxia";
  }
  return null;
});

// 世界盡頭最後一天落腳城鎮名稱
const lastExtensionWaypointName = computed(() => {
  const extStages = scheduleStore.stages.filter((s) => s.isExtensionStage);
  if (extStages.length === 0) return "";
  const lastExt = extStages[extStages.length - 1];
  const wp = scheduleStore.getWaypoint(lastExt.endWaypointId);
  return wp ? wp.localName || wp.chineseName : lastExt.endWaypointId;
});

// 世界盡頭是否成功抵達目標海角
const isExtensionReachedDestination = computed(() => {
  const opt = scheduleStore.currentDraft.finisterreOption;
  if (opt === "NONE") return true;
  const targetId = targetFinisterreEndWaypointId.value;
  if (!targetId) return true;
  const extStages = scheduleStore.stages.filter((s) => s.isExtensionStage);
  if (extStages.length === 0) return true;
  const lastExt = extStages[extStages.length - 1];
  return lastExt.endWaypointId === targetId;
});

// 目標海角雙語名稱
const targetDestinationName = computed(() => {
  const opt = scheduleStore.currentDraft.finisterreOption;
  if (opt === "FINISTERRE_ONLY" || opt === "BOTH_MUXIA_FIRST") {
    return t("schedule.gapWarning.finisterreName");
  }
  if (opt === "MUXIA_ONLY" || opt === "BOTH_FINISTERRE_FIRST") {
    return t("schedule.gapWarning.muxiaName");
  }
  return "";
});

// 判斷某個 stage 是否為延伸段之最後一天
const isLastExtensionStage = (stage: UserStage) => {
  const extStages = scheduleStore.stages.filter((s) => s.isExtensionStage);
  if (extStages.length === 0) return false;
  return (
    extStages[extStages.length - 1].dayIndex === stage.dayIndex &&
    stage.isExtensionStage
  );
};

// 手機/平板折疊摘要列計算：總天數（主線 + 世界盡頭）
const mobileDisplayTotalDays = computed(() => {
  const mainDays = draftConfig.value.targetDays;
  if (draftConfig.value.finisterreOption === "NONE") {
    return mainDays;
  }
  const extDays = draftConfig.value.finisterreDays || 3;
  return mainDays + extDays;
});

// 行程全體總天數（包含主線與世界盡頭延伸段）
const totalTripDays = computed(() => {
  return scheduleStore.stages.length;
});

// 手機/平板折疊摘要列計算：完整起訖停靠站序列 (以箭頭一貫串聯：例如 SJPP → Santiago → Fisterra → Muxía)
const collapsedRouteFlow = computed(() => {
  const stops: string[] = [
    currentStartName.value || "SJPP",
    currentEndName.value || "Santiago",
  ];
  const opt = draftConfig.value.finisterreOption;
  if (opt === "FINISTERRE_ONLY") {
    stops.push("Fisterra");
  } else if (opt === "MUXIA_ONLY") {
    stops.push("Muxía");
  } else if (opt === "BOTH_FINISTERRE_FIRST") {
    stops.push("Fisterra", "Muxía");
  } else if (opt === "BOTH_MUXIA_FIRST") {
    stops.push("Muxía", "Fisterra");
  }
  return stops;
});

// 頁面滾動監聽：判斷下方卡片資料是否已滾入吸頂列下方
const isScrolled = ref(false);
const handleScroll = () => {
  isScrolled.value = window.scrollY > 10;
};

// 頂部吸頂列與桌面版動態頂部偏移量
const stickyHeaderRef = ref<HTMLElement | null>(null);
const sidebarTopOffset = ref<number>(154);
let resizeObserver: ResizeObserver | null = null;

const updateSidebarLayout = () => {
  if (stickyHeaderRef.value) {
    // sm/lg 以上 AppHeader 高度為 64px (h-16)，吸頂列下外距為 16px (mb-4)
    const headerHeight = stickyHeaderRef.value.offsetHeight;
    sidebarTopOffset.value = 64 + headerHeight + 16;
  }
};

// 行程期間撞期的假日與宗教節慶彙整
const itineraryCalendarMatches = computed(() =>
  summarizeItineraryEvents(scheduleStore.currentRouteId, scheduleStore.stages),
);

const isCalendarBannerDismissed = ref(false);
watch(
  () => [scheduleStore.currentRouteId, scheduleStore.config.startDate],
  () => {
    isCalendarBannerDismissed.value = false;
  },
);

const calendarLinkQuery = computed(() => {
  const startMonth = (scheduleStore.config.startDate || "").slice(0, 7);
  return {
    route: scheduleStore.currentRouteId,
    ...( /^\d{4}-\d{2}$/.test(startMonth) ? { month: startMonth } : {} ),
  };
});

// 從朝聖日曆帶入 ?start=YYYY-MM-DD 時自動套用出發日
const applyStartDateFromQuery = () => {
  const rawStart = Array.isArray(route.query.start) ? route.query.start[0] : route.query.start;
  if (typeof rawStart === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rawStart)) {
    if (scheduleStore.config.startDate !== rawStart) {
      scheduleStore.updateDraftConfig({ startDate: rawStart });
    }
    draftConfig.value.startDate = rawStart;
  }
};

watch(
  () => route.query.start,
  () => {
    applyStartDateFromQuery();
  },
);

onMounted(() => {
  applyStartDateFromQuery();
  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();

  updateSidebarLayout();

  // 優先使用 ResizeObserver 響應式觀察（杜絕 window.resize 重複觸發 Layout Thrashing）
  if (stickyHeaderRef.value && typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(() => {
      updateSidebarLayout();
    });
    resizeObserver.observe(stickyHeaderRef.value);
  } else {
    // 舊型環境降級備援
    window.addEventListener("resize", updateSidebarLayout);
  }
});

onUnmounted(() => {
  window.removeEventListener("scroll", handleScroll);
  window.removeEventListener("resize", updateSidebarLayout);
  resizeObserver?.disconnect();
  resizeObserver = null;
});
</script>

<template>
  <div class="container mx-auto px-4 pt-0 pb-6 max-w-360">
    <!-- 頂部吸頂列：左側大標題 ＋ 右側數據看板與列印行程按鈕（Sticky 黏性吸頂，回歸原本經典佈局） -->
    <div
      ref="stickyHeaderRef"
      :class="[
        'sticky top-14 sm:top-16 z-30 -mx-4 px-4 py-2 sm:py-2.5 mb-3 sm:mb-4 transition-[background-color,backdrop-filter] duration-200',
        isScrolled
          ? 'bg-slate-50/75 backdrop-blur-md'
          : 'bg-transparent',
      ]"
    >
      <div class="max-w-360 mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-2 sm:gap-4">
        <!-- 左側：大標題 ＋ 列印行程操作按鈕 -->
        <div class="flex items-center justify-between md:justify-start gap-2.5 sm:gap-3 w-full md:w-auto shrink-0">
          <h1
            class="text-base sm:text-lg md:text-xl font-bold text-slate-900 flex items-center gap-2 shrink-0"
          >
            {{ $t('schedule.title') }}
          </h1>

          <!-- 列印行程按鈕（手機端靠最右側對齊，與全站一致） -->
          <button
            type="button"
            @click="isPrintScheduleModalOpen = true"
            class="text-xs border border-slate-200 hover:bg-slate-50 hover:border-slate-300 hover:text-slate-800 text-slate-600 px-2.5 sm:px-3 py-1.5 rounded-lg shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-1.5 shrink-0"
            :title="$t('schedule.printTooltip')"
          >
            <Printer class="w-3.5 h-3.5 text-slate-500" />
            <span class="sm:hidden">{{ $t('schedule.print') }}</span>
            <span class="hidden sm:inline">{{ $t('schedule.printSchedule') }}</span>
          </button>
        </div>

        <!-- 右側：獨立純粹的數據看板條（左右對稱、完美平衡） -->
        <div
          class="px-4 sm:px-6 py-2 rounded-xl bg-white border border-slate-200 shadow-2xs grid grid-cols-4 sm:flex sm:items-center sm:justify-around text-xs sm:text-sm gap-1 sm:gap-6 shrink-0 w-full md:w-auto"
        >
          <!-- 總徒步里程 -->
          <div class="flex flex-col items-center justify-center">
            <span class="text-slate-400 text-xs sm:text-sm whitespace-nowrap">{{ $t('schedule.stats.totalDistance') }}</span>
            <div class="flex items-baseline gap-0.5 whitespace-nowrap">
              <span class="font-bold text-slate-900 font-mono text-sm sm:text-base">{{
                scheduleStore.totalDistanceKm.toFixed(1)
              }}</span>
              <span class="text-xs text-slate-400 font-normal">km</span>
            </div>
          </div>

          <!-- 日均徒步 -->
          <div class="flex flex-col items-center justify-center">
            <span class="text-slate-400 text-xs sm:text-sm whitespace-nowrap">{{ $t('schedule.stats.dailyAverage') }}</span>
            <div class="flex items-baseline gap-0.5 whitespace-nowrap">
              <span class="font-bold text-slate-900 font-mono text-sm sm:text-base">{{
                dailyAverageKm.toFixed(1)
              }}</span>
              <span class="text-xs text-slate-400 font-normal">{{ $t('schedule.stats.dailyAverageUnit') }}</span>
            </div>
          </div>

          <!-- 總天數 -->
          <div class="flex flex-col items-center justify-center">
            <span class="text-slate-400 text-xs sm:text-sm whitespace-nowrap">{{ $t('schedule.stats.totalDays') }}</span>
            <div class="flex items-baseline gap-0.5 whitespace-nowrap">
              <span class="font-bold text-slate-900 font-mono text-sm sm:text-base">{{
                totalTripDays
              }}</span>
              <span class="text-xs text-slate-400 font-normal">{{ $t('schedule.stats.dayUnit') }}</span>
              <span
                v-if="scheduleStore.currentDraft.finisterreOption !== 'NONE' && isMainReachedSantiago"
                class="hidden sm:inline text-xs text-slate-400 font-mono ml-0.5"
              >
                ({{ scheduleStore.config.targetDays }}+{{ scheduleStore.currentDraft.finisterreDays || 3 }})
              </span>
            </div>
          </div>

          <!-- 休息停留 -->
          <div class="flex flex-col items-center justify-center">
            <span class="text-slate-400 text-xs sm:text-sm whitespace-nowrap">{{ $t('schedule.stats.restDays') }}</span>
            <div class="flex items-baseline gap-0.5 whitespace-nowrap">
              <span class="font-bold text-slate-900 font-mono text-sm sm:text-base">{{
                scheduleStore.totalRestDays
              }}</span>
              <span class="text-xs text-slate-400 font-normal">{{ $t('schedule.stats.dayUnit') }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 三欄響應式佈局（設定最小高度為視窗可視高度，空間充足時下邊界永不提早懸空） -->
    <div
      class="grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-4 lg:gap-6 items-start lg:min-h-[calc(100vh-10rem)]"
    >
      <!-- 左欄：排程設定控制台（Sticky 吸頂，隨螢幕高度自適應伸縮，拉到底絕不上跑） -->
      <div
        class="lg:col-span-4 space-y-2.5 sm:space-y-3 lg:sticky"
        :style="{ top: `${sidebarTopOffset}px` }"
      >
        <!-- 控制台卡片（自適應內距與彈性間距，隨螢幕高低自然伸縮） -->
        <div
          class="p-3.5 sm:p-4 rounded-xl bg-white border border-slate-200 shadow-xs"
        >
          <!-- 標題列：手機版支援點擊整列切換折疊 -->
          <div
            @click="isMobileSettingsOpen = !isMobileSettingsOpen"
            class="flex items-center justify-between cursor-pointer lg:cursor-default select-none"
          >
            <div class="flex items-center gap-1.5">
              <h2 class="text-base text-slate-900">{{ $t('schedule.settings.title') }}</h2>
              <div class="inline-flex items-center" @click.stop>
                <button
                  type="button"
                  @click.stop="isScheduleTipsModalOpen = true"
                  class="text-amber-500 hover:text-amber-600 p-1 rounded-lg hover:bg-amber-50 transition cursor-pointer flex items-center"
                  :title="$t('schedule.settings.tipsTitle')"
                  :aria-label="$t('schedule.settings.tipsTitle')"
                >
                  <MessageCircleWarning class="w-4 h-4" />
                </button>
              </div>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                @click.stop="handleResetToOfficial"
                class="text-xs text-slate-400 hover:text-rose-500 items-center gap-1 transition cursor-pointer"
                :class="isMobileSettingsOpen ? 'flex' : 'hidden lg:flex'"
              >
                <RotateCcw class="w-3.5 h-3.5" /> {{ $t('schedule.settings.reset') }}
              </button>

              <!-- 手機版折疊按鈕 -->
              <button
                type="button"
                class="lg:hidden p-1 text-slate-500 hover:text-slate-700 transition"
                :aria-expanded="isMobileSettingsOpen"
                aria-label="切換行程設定展開收合"
              >
                <ChevronDown
                  class="w-4 h-4 transition-transform duration-200"
                  :class="{ 'rotate-180': isMobileSettingsOpen }"
                />
              </button>
            </div>
          </div>

          <!-- 手機版收合時呈現的精簡摘要列（桌機版隱藏，完整呈現主線與世界盡頭資訊） -->
          <div
            v-if="!isMobileSettingsOpen"
            @click="isMobileSettingsOpen = true"
            class="lg:hidden mt-2.5 pt-2.5 border-t border-slate-100 flex flex-col gap-1.5 cursor-pointer"
          >
            <!-- 第一行：起訖走向（獨佔一整行，地名獲得完整伸展空間，杜絕因空間擠壓導致過度截斷） -->
            <div class="flex items-center gap-1.5 min-w-0 text-xs sm:text-sm text-slate-700">
              <template v-for="(stop, idx) in collapsedRouteFlow" :key="idx">
                <span class="font-medium text-slate-800 truncate">{{ stop }}</span>
                <span
                  v-if="idx < collapsedRouteFlow.length - 1"
                  class="text-slate-400 shrink-0 text-xs"
                  >→</span
                >
              </template>
            </div>

            <!-- 第二行：路線中文名稱、天數明細與狀態標籤 -->
            <div class="flex items-center justify-between text-xs sm:text-sm text-slate-500">
              <div class="flex items-center gap-2 min-w-0">
                <span class="text-xs text-slate-600 truncate">
                  {{ scheduleStore.currentRouteMetadata?.chineseName }}
                </span>
                <span class="text-slate-300">·</span>
                <span class="font-bold text-slate-800 font-mono text-xs sm:text-sm">
                  {{ mobileDisplayTotalDays }} {{ $t('schedule.stats.dayUnit') }}
                  <span
                    v-if="draftConfig.finisterreOption !== 'NONE'"
                    class="text-[11px] text-slate-400 font-normal font-sans ml-0.5"
                  >
                    ({{ draftConfig.targetDays }}+{{ draftConfig.finisterreDays }})
                  </span>
                </span>
              </div>
              <span
                v-if="isDirty"
                class="inline-flex items-center gap-1 text-xs text-amber-600 font-medium shrink-0"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>{{ $t('schedule.settings.pendingApply') }}
              </span>
            </div>
          </div>

          <!-- 可折疊內容區塊：手機版依 isMobileSettingsOpen 顯示/隱藏，桌機版永遠顯示（lg:block） -->
          <div
            class="space-y-2.5 sm:space-y-3 mt-3"
            :class="isMobileSettingsOpen ? 'block' : 'hidden lg:block'"
          >
            <!-- 主路線切換：手機版下拉選單 (sm:hidden) / 電腦平板網格按鈕 (hidden sm:grid) -->
            <div>
              <label class="text-xs text-slate-700 mb-1 flex items-center gap-1.5">
                <span>{{ $t('schedule.settings.selectRoute') }}</span>
              </label>

              <!-- 手機版：單行精簡下拉選單（省空間且支援多路線無縫擴充） -->
              <div class="sm:hidden">
                <select
                  :value="scheduleStore.currentRouteId"
                  @change="handleSwitchRoute(($event.target as HTMLSelectElement).value as RouteId)"
                  class="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <option
                    v-for="route in scheduleStore.availableRoutes"
                    :key="route.id"
                    :value="route.id"
                  >
                    {{ getRouteName(route) }} ({{ scheduleStore.getRouteDisplayDistance(route.id) }}km)
                  </option>
                </select>
              </div>

              <!-- 平板與桌機版：保留一鍵點選的網格按鈕 -->
              <div class="hidden sm:grid sm:grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
                <button
                  v-for="route in scheduleStore.availableRoutes"
                  :key="route.id"
                  type="button"
                  @click="handleSwitchRoute(route.id)"
                  class="py-1.5 px-1 text-center rounded-lg text-xs transition cursor-pointer"
                  :class="[
                    scheduleStore.currentRouteId === route.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-800'
                  ]"
                >
                  <div class="text-sm sm:text-base truncate text-slate-900">{{ getRouteName(route) }}</div>
                  <div class="text-xs text-slate-400 mt-0.5 truncate">
                    {{ scheduleStore.getRouteDisplayDistance(route.id) }}km
                  </div>
                </button>
              </div>
            </div>

            <!-- 路線專屬：分支切換（資料驅動，統一配色下拉選單） -->
            <div v-if="scheduleStore.currentRouteMetadata?.branches?.length">
              <div class="flex items-center justify-between mb-1">
                <label class="block text-xs text-slate-600">
                  {{ isEnglish ? scheduleStore.currentRouteMetadata?.name : scheduleStore.currentRouteMetadata?.chineseName }} {{ $t('schedule.settings.branchVariant') }}
                </label>
                <span class="text-[12px] text-slate-400">
                  {{ scheduleStore.currentRouteId === 'frances' ? $t('schedule.settings.mergesAtRoncesvalles') : $t('schedule.settings.mergesAtRedondela') }}
                </span>
              </div>
              <select
                :value="scheduleStore.currentDraft.branchId"
                @change="handleSwitchBranch(($event.target as HTMLSelectElement).value)"
                class="w-full px-3 py-1.5 text-xs sm:text-sm rounded-lg border border-slate-200 bg-slate-50 text-slate-900 focus:ring-slate-300 outline-hidden"
              >
                <option
                  v-for="branch in scheduleStore.currentRouteMetadata.branches"
                  :key="branch.id"
                  :value="branch.id"
                  :disabled="scheduleStore.isWinterLocked && branch.id === 'napoleon'"
                >
                  {{ formatBranchOption(branch) }}
                </option>
              </select>
            </div>

            <!-- 起點（獨立佔一行，支援搜尋與自訂防反彈下拉） -->
            <WaypointSelect
              v-model="draftConfig.startWaypointId"
              :label="$t('schedule.settings.startTownLabel')"
              :waypoints="scheduleStore.currentMainWaypoints"
              @change="handleWaypointChange"
            />

            <!-- 終點（獨立佔一行，支援搜尋與自訂防反彈下拉） -->
            <WaypointSelect
              v-model="draftConfig.endWaypointId"
              :label="$t('schedule.settings.endTownLabel')"
              :waypoints="scheduleStore.currentMainWaypoints"
              @change="handleWaypointChange"
            />

            <!-- 出發日期與預計總天數（各佔一半） -->
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs text-slate-600 mb-1">
                  {{ $t('schedule.settings.startDate') }}
                </label>
                <input
                  type="date"
                  v-model="draftConfig.startDate"
                  class="w-full px-2.5 py-1.5 text-xs sm:text-sm rounded-lg border border-slate-200 bg-slate-50 text-slate-900 focus:ring-slate-300 outline-hidden"
                />
              </div>

              <div>
                <div class="flex items-center justify-between mb-1">
                  <label class="block text-xs text-slate-600">
                    {{
                      draftConfig.finisterreOption !== 'NONE'
                        ? $t('schedule.settings.mainDays')
                        : $t('schedule.settings.targetDaysLabel')
                    }}
                  </label>
                  <span class="text-[11px] text-slate-500 font-mono">
                    ~ {{ draftDailyAvgKm }} {{ $t('schedule.stats.dailyAverageUnit') }}
                  </span>
                </div>
                <div
                  class="flex items-center border border-slate-200 rounded-lg bg-slate-50 overflow-hidden h-8.5"
                >
                  <button
                    type="button"
                    @click="handleDecreaseDays"
                    class="px-2 h-full text-slate-600 hover:bg-slate-200 transition cursor-pointer flex items-center justify-center"
                  >
                    <Minus class="w-3.5 h-3.5" />
                  </button>
                  <span
                    class="flex-1 text-center text-xs font-bold text-slate-900 font-mono"
                  >
                    {{ draftConfig.targetDays }} {{ $t('schedule.stats.dayUnit') }}
                  </span>
                  <button
                    type="button"
                    @click="handleIncreaseDays"
                    class="px-2 h-full text-slate-600 hover:bg-slate-200 transition cursor-pointer flex items-center justify-center"
                  >
                    <Plus class="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <!-- 世界盡頭全域延伸段 (Finisterre & Muxía Extension，選單與天數並排同一列) -->
            <div class="pt-1.5 border-t border-slate-100">
              <div
                class="grid gap-2 items-end"
                :class="draftConfig.finisterreOption !== 'NONE' ? 'grid-cols-1 sm:grid-cols-12' : 'grid-cols-1'"
              >
                <!-- 延伸路線下拉選單 -->
                <div :class="draftConfig.finisterreOption !== 'NONE' ? 'sm:col-span-7' : 'w-full'">
                  <label class="text-xs text-slate-800 block mb-0.5">
                    {{ $t('schedule.settings.finisterreTitle') }}
                  </label>
                  <select
                    :value="draftConfig.finisterreOption"
                    @change="handleFinisterreOptionChange(($event.target as HTMLSelectElement).value as FinisterreOption)"
                    class="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 text-slate-900 focus:ring-slate-300 outline-hidden truncate"
                  >
                    <option
                      v-for="(_, key) in finisterreOptionLabels"
                      :key="key"
                      :value="key"
                    >
                      {{ getFinisterreTitle(key) }}
                    </option>
                  </select>
                </div>

                <!-- 延伸徒步天數 Stepper（並排於同一列右側） -->
                <div
                  v-if="draftConfig.finisterreOption !== 'NONE'"
                  class="sm:col-span-5"
                >
                  <div class="flex items-center justify-between mb-1">
                    <label class="block text-xs text-slate-600">
                      {{ $t('schedule.settings.finisterreDays') }}
                    </label>
                    <span class="text-[10px] text-slate-400 font-mono">
                      ~{{ finisterreDailyAvgKm }} {{ $t('schedule.stats.dailyAverageUnit') }}
                    </span>
                  </div>
                  <div
                    class="flex items-center border border-slate-200 rounded-lg bg-slate-50 overflow-hidden h-8.5"
                  >
                    <button
                      type="button"
                      @click="handleDecreaseFinisterreDays"
                      :disabled="draftConfig.finisterreDays <= minFinisterreDays"
                      class="px-2 h-full text-slate-600 hover:bg-slate-200 transition cursor-pointer flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <Minus class="w-3.5 h-3.5" />
                    </button>
                    <span
                      class="flex-1 text-center text-xs font-bold text-slate-900 font-mono"
                    >
                      {{ draftConfig.finisterreDays }} {{ $t('schedule.stats.dayUnit') }}
                    </span>
                    <button
                      type="button"
                      @click="handleIncreaseFinisterreDays"
                      :disabled="draftConfig.finisterreDays >= maxFinisterreDays"
                      class="px-2 h-full text-slate-600 hover:bg-slate-200 transition cursor-pointer flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <Plus class="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- 確認按照變更重新規劃按鈕 -->
            <div class="pt-0.5">
              <button
                type="button"
                @click="handleApplyChanges"
                :disabled="!isDirty"
                class="w-full py-2 px-3 rounded-lg text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer font-medium"
                :class="[
                  isDirty
                    ? 'bg-orange-400 text-white hover:bg-orange-500 shadow-xs'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed',
                ]"
              >
                <CheckCircle2 class="w-4 h-4" />
                {{ $t('schedule.settings.applyChanges') }}
              </button>
              <div
                v-if="isDirty"
                class="mt-2 flex items-center justify-between text-xs text-slate-700 px-2.5 py-1.5 rounded-lg bg-stone-100 border border-stone-200"
              >
                <span class="flex items-center gap-1">
                  {{ $t('schedule.settings.changedHint') }}
                </span>
                <button
                  type="button"
                  @click="handleDiscardDraft"
                  class="text-slate-500 hover:text-slate-800 underline cursor-pointer"
                >
                  {{ $t('schedule.settings.discard') }}
                </button>
              </div>
            </div>
            <!-- 冬季庇里牛斯山安全提醒 -->
            <div
              v-if="scheduleStore.isWinterLocked"
              class="p-3 rounded-xl text-xs text-slate-800 flex items-start gap-2"
            >
              <AlertTriangle class="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <p>{{ $t('schedule.settings.winterAlertTitle') }}</p>
                <p class="mt-0.5 opacity-90">
                  {{ $t('schedule.settings.winterAlertDesc') }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- 側邊商業廣告欄位 -->
        <GoogleAd slot-id="schedule-sidebar-ad" format="rectangle" />
      </div>

      <!-- 中欄：每日分段時間軸清單 (lg: 8 欄，全域原生平滑滾動) -->
      <div class="lg:col-span-8 space-y-3 sm:space-y-4">
        <!-- 行程期間朝聖日曆撞期總覽橫條 -->
        <div
          v-if="itineraryCalendarMatches.length > 0 && !isCalendarBannerDismissed"
          class="rounded-xl border border-amber-200 bg-amber-50/60 text-slate-700 px-3.5 py-2.5 flex items-start sm:items-center justify-between gap-3 text-xs sm:text-sm"
        >
          <div class="flex items-start sm:items-center gap-2 min-w-0">
            <Calendar
              class="w-4 h-4 shrink-0 mt-0.5 sm:mt-0"
              :class="
                itineraryCalendarMatches.some((m) => m.event.severity === 'critical')
                  ? 'text-rose-600'
                  : 'text-amber-600'
              "
            />
            <span class="leading-relaxed">
              <template v-if="isEnglish">
                <strong class="font-bold text-slate-900">{{ itineraryCalendarMatches.length }}</strong>
                holiday or festival during your trip — tap a badge or open the
                <LocaleLink
                  :to="{ path: '/calendar', query: calendarLinkQuery }"
                  class="font-semibold text-slate-900 underline underline-offset-2 decoration-slate-400 hover:text-slate-600 hover:decoration-slate-600 transition-colors"
                >
                  Camino Calendar
                </LocaleLink>
                for details
              </template>
              <template v-else>
                行程期間有
                <strong class="font-bold text-slate-900">{{ itineraryCalendarMatches.length }}</strong>
                個假日／節日，點擊標籤即可查看詳情，或前往<LocaleLink
                  :to="{ path: '/calendar', query: calendarLinkQuery }"
                  class="text-slate-900 underline underline-offset-2 decoration-slate-400 hover:text-slate-600 hover:decoration-slate-600 transition-colors"
                  >朝聖日曆</LocaleLink
                >查看。
              </template>
            </span>
          </div>
          <button
            type="button"
            @click="isCalendarBannerDismissed = true"
            :aria-label="isEnglish ? 'Dismiss notice' : '關閉提醒'"
            class="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer shrink-0"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <!-- 每日分段卡片清單與那一天之精準提醒 -->
        <template
          v-for="(stage, index) in scheduleStore.stages"
          :key="`${stage.dayIndex}-${stage.startWaypointId}-${stage.endWaypointId}`"
        >
          <StageCard
            :stage="stage"
            :is-first="index === 0"
            :is-last="index === scheduleStore.stages.length - 1"
            @open-albergue="handleOpenAlbergue"
            @change-waypoint="handleChangeWaypoint"
            @toggle-rest="handleToggleRest"
          />

          <!-- 主線未抵達聖地牙哥時之提醒橫條：精準置於「主線最後一天（那一天）」下方，一眼即可看見 -->
          <div
            v-if="isLastMainStage(stage) && !isMainReachedSantiago"
            class="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2.5 shadow-xs"
          >
            <AlertTriangle class="w-4.5 h-4.5 text-amber-600 shrink-0 mt-0.5" />
            <div class="flex-1">
              <div class="font-bold text-sm text-amber-950">
                {{ t("schedule.gapWarning.mainTitle", { day: stage.dayIndex, town: lastMainWaypointName }) }}
              </div>
              <div class="mt-1 text-slate-700 leading-relaxed">
                {{ t("schedule.gapWarning.mainDesc", { town: lastMainWaypointName }) }}
              </div>
              <div class="mt-2.5 flex items-center gap-2 flex-wrap">
                <button
                  v-if="stage.isRestDay"
                  type="button"
                  @click="handleToggleRest(stage.dayIndex)"
                  class="px-2.5 py-1 rounded-lg text-xs font-medium bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 transition cursor-pointer flex items-center gap-1 shadow-2xs"
                >
                  <Coffee class="w-3.5 h-3.5 text-amber-600" />
                  {{ t("schedule.gapWarning.cancelMainRest") }}
                </button>
                <button
                  type="button"
                  @click="handleAppendMainDay"
                  class="px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-600 hover:bg-amber-700 text-white transition cursor-pointer flex items-center gap-1 shadow-xs"
                >
                  <Plus class="w-3.5 h-3.5" />
                  {{ t("schedule.gapWarning.appendMainDay") }}
                </button>
              </div>
            </div>
          </div>

          <!-- 世界盡頭未抵達終點時之提醒橫條：精準置於「世界盡頭最後一天（那一天）」下方，一眼即可看見 -->
          <div
            v-if="isLastExtensionStage(stage) && !isExtensionReachedDestination"
            class="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-start gap-2.5 shadow-xs"
          >
            <AlertTriangle class="w-4.5 h-4.5 text-amber-600 shrink-0 mt-0.5" />
            <div class="flex-1">
              <div class="font-bold text-sm text-amber-950">
                {{ t("schedule.gapWarning.extTitle", { dest: targetDestinationName, day: stage.dayIndex, town: lastExtensionWaypointName }) }}
              </div>
              <div class="mt-1 text-slate-700 leading-relaxed">
                {{ t("schedule.gapWarning.extDesc", { town: lastExtensionWaypointName }) }}
              </div>
              <div class="mt-2.5 flex items-center gap-2 flex-wrap">
                <button
                  v-if="stage.isRestDay"
                  type="button"
                  @click="handleToggleRest(stage.dayIndex)"
                  class="px-2.5 py-1 rounded-lg text-xs font-medium bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 transition cursor-pointer flex items-center gap-1 shadow-2xs"
                >
                  <Coffee class="w-3.5 h-3.5 text-amber-600" />
                  {{ t("schedule.gapWarning.cancelExtRest") }}
                </button>
                <button
                  v-if="(scheduleStore.currentDraft.finisterreDays || 3) < maxFinisterreDays"
                  type="button"
                  @click="handleAppendFinisterreDay"
                  class="px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-600 hover:bg-amber-700 text-white transition cursor-pointer flex items-center gap-1 shadow-xs"
                >
                  <Plus class="w-3.5 h-3.5" />
                  {{ t("schedule.gapWarning.appendExtDay") }}
                </button>
              </div>
            </div>
          </div>
        </template>
      </div>
    </div>

    <!-- 彈窗群 -->
    <ChangeWaypointModal
      :is-open="isChangeModalOpen"
      :stage="activeStage"
      @close="isChangeModalOpen = false"
      @confirm="handleConfirmChange"
    />

    <AlbergueModal
      :is-open="isAlbergueModalOpen"
      :stage="activeStage"
      @close="isAlbergueModalOpen = false"
    />

    <!-- 彈性排程小提醒對話框 -->
    <TipsModal
      :is-open="isScheduleTipsModalOpen"
      :title="$t('schedule.settings.flexibleTipsTitle')"
      @close="isScheduleTipsModalOpen = false"
    >
      <p class="leading-relaxed">
        {{ $t('schedule.settings.flexibleTipsDesc') }}
      </p>
    </TipsModal>

    <!-- A4 橫向紙本行程路書預覽與列印對話框 -->
    <PrintScheduleModal
      :is-open="isPrintScheduleModalOpen"
      :stages="scheduleStore.stages"
      :route-meta="scheduleStore.currentRouteMetadata"
      :branch-name="currentBranchName"
      :start-date="scheduleStore.config.startDate"
      @close="isPrintScheduleModalOpen = false"
    />
  </div>
</template>
