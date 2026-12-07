<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue";
import { useI18n } from "vue-i18n";
import {
  AlertOctagon,
  ShieldCheck,
  PlusCircle,
  RotateCcw,
  X,
  ChevronDown,
  Trash2,
  GripVertical,
  MessageCircleWarning,
  Printer,
  BookOpen,
} from "lucide-vue-next";
import { usePackingStore } from "@/stores/packing";
import type { PackingCategory, PackingItem } from "@/types/camino";
import PackingItemRow from "@/components/packing/PackingItemRow.vue";
import ProTipsModal from "@/components/packing/ProTipsModal.vue";
import AddCustomItemModal from "@/components/packing/AddCustomItemModal.vue";
import PrintChecklistModal from "@/components/packing/PrintChecklistModal.vue";
import ConfirmModal from "@/components/common/ConfirmModal.vue";
import TipsModal from "@/components/common/TipsModal.vue";
import { useStickySidebar } from "@/composables/useStickySidebar";
import GoogleAd from "@/components/common/GoogleAd.vue";
import EditorialGuideDrawer from "@/components/common/EditorialGuideDrawer.vue";

const { t, tm } = useI18n();
const packingStore = usePackingStore();

// 官方 10 大分類代碼與圖示
const officialCategoryList: {
  id: PackingCategory;
  icon: string;
}[] = [
  { id: "PACK", icon: "🎒" },
  { id: "CLOTHING", icon: "👕" },
  { id: "FOOTWEAR", icon: "👟" },
  { id: "SLEEP", icon: "🛏️" },
  { id: "MEDICAL", icon: "💊" },
  { id: "HYGIENE", icon: "🧼" },
  { id: "ELECTRONICS", icon: "🔌" },
  { id: "DOCS", icon: "📄" },
  { id: "GEAR", icon: "🦯" },
  { id: "OTHER", icon: "📦" },
];

const officialCategoryIds = new Set(officialCategoryList.map((c) => c.id));

// 動態聚合官方分類與使用者自訂之新分類（防重複集合，官方分類依語系動態本地化）
const allCategories = computed(() => {
  const list = officialCategoryList.map((c) => ({
    id: c.id,
    label: t(`packing.categories.${c.id}`),
    icon: c.icon,
  }));
  const knownIds = new Set(list.map((c) => c.id));

  for (const item of packingStore.packingItems) {
    if (!knownIds.has(item.category)) {
      knownIds.add(item.category);
      list.push({
        id: item.category,
        label: item.category,
        icon: "📦",
      });
    }
  }
  return list;
});

// 提取目前已自訂過的獨立分類清單（供新增彈窗快速選取）
const existingCustomCategories = computed(() => {
  const officialIds = officialCategoryIds;
  const customSet = new Set<string>();
  for (const item of packingStore.customItems) {
    if (!officialIds.has(item.category)) {
      customSet.add(item.category);
    }
  }
  return Array.from(customSet);
});

// 刪除自訂分類二次確認控制
const isDeleteCategoryModalOpen = ref(false);
const categoryToDelete = ref("");

const categoryToDeleteItemCount = computed(() => {
  if (!categoryToDelete.value) return 0;
  return packingStore.getItemsByCategory(categoryToDelete.value).length;
});

function promptDeleteCategory(catId: string) {
  categoryToDelete.value = catId;
  isDeleteCategoryModalOpen.value = true;
}

function handleConfirmDeleteCategory() {
  if (categoryToDelete.value) {
    packingStore.removeCustomCategory(categoryToDelete.value);
  }
  isDeleteCategoryModalOpen.value = false;
  categoryToDelete.value = "";
}

// 排除分類二次確認控制
const isRemoveCategoryModalOpen = ref(false);
const categoryToRemove = ref<{ id: PackingCategory; label: string } | null>(
  null,
);

function promptRemoveCategory(cat: { id: PackingCategory; label: string }) {
  categoryToRemove.value = cat;
  isRemoveCategoryModalOpen.value = true;
}

function handleConfirmRemoveCategory() {
  if (categoryToRemove.value) {
    packingStore.removeActiveCategory(categoryToRemove.value.id);
  }
  isRemoveCategoryModalOpen.value = false;
  categoryToRemove.value = null;
}

// 畫面目前啟用顯示的分類集合（直接連動 store 以確保負重計算與畫面完全同步）
const activeCategorySet = computed(
  () => new Set(packingStore.activeCategories),
);

function toggleCategory(catId: PackingCategory) {
  packingStore.toggleCategory(catId);
}

// 分類卡片收合狀態控制（預設全展開）
const collapsedCategories = ref<Record<string, boolean>>({});

function toggleCategoryCollapse(catId: string) {
  collapsedCategories.value[catId] = !collapsedCategories.value[catId];
}

// 依據使用者自訂排序的已啟用分類列表
const sortedActiveCategories = computed(() => {
  const activeSet = activeCategorySet.value;
  const activeCats = allCategories.value.filter((c) => activeSet.has(c.id));
  const orderList = packingStore.categoryOrder || [];
  const orderMap = new Map(orderList.map((id, idx) => [id, idx]));
  return [...activeCats].sort((a, b) => {
    const orderA = orderMap.has(a.id) ? orderMap.get(a.id)! : 999;
    const orderB = orderMap.has(b.id) ? orderMap.get(b.id)! : 999;
    return orderA - orderB;
  });
});

// 分類卡片拖曳排序狀態（同時支援桌面與手機觸控）
const draggedCatId = ref<string | null>(null);
const REORDER_COOLDOWN_MS = 220;
const REORDER_MIN_MOVE_PX = 8;
let lastSwapAt = 0;
let lastSwapPos = { x: 0, y: 0 };
let initialOrderSnapshot: string[] | null = null;
let hasDropped = false;

/** 檢查是否滿足交換冷卻時間與游標位移閾值，避免 DOM 重排瞬間來回閃爍 */
function canTriggerReorder(clientX: number, clientY: number): boolean {
  const now = Date.now();
  if (now - lastSwapAt < REORDER_COOLDOWN_MS) return false;
  const dx = clientX - lastSwapPos.x;
  const dy = clientY - lastSwapPos.y;
  if (Math.hypot(dx, dy) < REORDER_MIN_MOVE_PX) return false;
  return true;
}

function recordReorder(clientX: number, clientY: number) {
  lastSwapAt = Date.now();
  lastSwapPos = { x: clientX, y: clientY };
}

function resetDragState() {
  draggedCatId.value = null;
  lastSwapAt = 0;
  lastSwapPos = { x: 0, y: 0 };
  initialOrderSnapshot = null;
  hasDropped = false;
}

// 桌面 HTML5 Drag & Drop（即時插入式平滑排序）
function handleDragStart(catId: string, event: DragEvent) {
  draggedCatId.value = catId;
  initialOrderSnapshot = [...packingStore.categoryOrder];
  hasDropped = false;
  recordReorder(event.clientX, event.clientY);
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", catId);
  }
}

function handleDragOver(catId: string, event: DragEvent) {
  event.preventDefault();
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = "move";
  }
  if (!draggedCatId.value || draggedCatId.value === catId) return;
  if (!canTriggerReorder(event.clientX, event.clientY)) return;

  recordReorder(event.clientX, event.clientY);
  packingStore.reorderCategories(draggedCatId.value, catId);
}

function handleDrop() {
  hasDropped = true;
  resetDragState();
}

function handleDragEnd() {
  if (!hasDropped && initialOrderSnapshot) {
    packingStore.categoryOrder = initialOrderSnapshot;
  }
  resetDragState();
}

// 行動裝置 Touch 觸控拖曳支援（滑動過程中即時插入移動）
function handleTouchStart(catId: string, event: TouchEvent) {
  draggedCatId.value = catId;
  initialOrderSnapshot = [...packingStore.categoryOrder];
  hasDropped = true;
  const touch = event.touches[0];
  recordReorder(touch?.clientX ?? 0, touch?.clientY ?? 0);
}

function handleTouchMove(event: TouchEvent) {
  if (!draggedCatId.value) return;
  const touch = event.touches[0];
  if (!touch) return;
  if (!canTriggerReorder(touch.clientX, touch.clientY)) return;

  const element = document.elementFromPoint(touch.clientX, touch.clientY);
  const cardElement = element?.closest(
    "[data-category-id]",
  ) as HTMLElement | null;
  if (cardElement) {
    const targetId = cardElement.dataset.categoryId;
    if (targetId && targetId !== draggedCatId.value) {
      recordReorder(touch.clientX, touch.clientY);
      packingStore.reorderCategories(draggedCatId.value, targetId);
    }
  }
}

function handleTouchEnd() {
  resetDragState();
}

// 手機與平板折疊狀態（預設收合以釋放垂直空間，桌機版始終展開）
const isWeightSettingsOpen = ref(false);
// 減重黃金法則 Modal 顯示狀態（平板與手機模式點擊開啟）
const isRulesModalOpen = ref(false);
const weightRulesTips = computed(() => {
  return (tm("packing.rulesTips") as string[]) || [];
});

// 彈窗狀態
const isCustomModalOpen = ref(false);
const isTipsModalOpen = ref(false);
const currentTipsItem = ref<PackingItem | null>(null);

function handleShowTips(item: PackingItem) {
  currentTipsItem.value = item;
  isTipsModalOpen.value = true;
}

function handleAddCustomItem(
  item: Parameters<typeof packingStore.addCustomItem>[0],
) {
  packingStore.addCustomItem(item);
}

// 計算單一分類的已勾選總重 (克) 與項目數
function getCategoryStats(catId: PackingCategory) {
  const items = packingStore.getItemsByCategory(catId);
  const checkedItems = items.filter((i) => i.isChecked);
  const totalGrams = checkedItems.reduce(
    (sum, i) => sum + i.unitWeightGrams * i.quantity,
    0,
  );
  return {
    itemCount: items.length,
    checkedCount: checkedItems.length,
    totalGrams,
  };
}

// 二次確認對話框狀態控制
const isResetModalOpen = ref(false);
// 紙本清單預覽與列印對話框狀態控制
const isPrintModalOpen = ref(false);
// 右側打包攻略抽屜狀態控制
const isGuideDrawerOpen = ref(false);

function handleConfirmReset() {
  packingStore.resetToDefaults();
  isResetModalOpen.value = false;
}

// 頁面滾動監聽：判斷下方卡片資料是否已滾入吸頂列下方
const isScrolled = ref(false);
const handleScroll = () => {
  isScrolled.value = window.scrollY > 10;
};

const stickyHeaderRef = ref<HTMLElement | null>(null);
const sidebarTopOffset = useStickySidebar(stickyHeaderRef);

onMounted(() => {
  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();
});

onUnmounted(() => {
  window.removeEventListener("scroll", handleScroll);
});
</script>

<template>
  <div class="container mx-auto px-4 pt-0 pb-6 max-w-7xl">
    <!-- 頂部吸頂列：標題 ＋ 功能按鈕群（Sticky 零位移、無底線、無陰影，滾動純毛玻璃） -->
    <div
      ref="stickyHeaderRef"
      :class="[
        'sticky top-14 sm:top-16 z-30 -mx-4 px-4 py-2 sm:py-2.5 mb-1.5 sm:mb-3 transition-[background-color,backdrop-filter] duration-200',
        isScrolled
          ? 'bg-slate-50/75 backdrop-blur-md'
          : 'bg-transparent',
      ]"
    >
      <div class="flex items-center justify-between gap-2 sm:gap-3">
        <h1
          class="text-base sm:text-lg md:text-xl text-slate-800 flex items-center gap-2 truncate"
        >
          <span class="sm:hidden">{{ t('packing.title') }}</span>
          <span class="hidden sm:inline font-bold">{{ t('packing.titleLong') }}</span>
        </h1>

        <!-- 右側精巧功能按鈕群（手機端精簡文字防折行） -->
        <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            @click="isGuideDrawerOpen = true"
            class="text-xs border border-slate-200 hover:bg-slate-50 hover:border-slate-300 hover:text-slate-800 text-slate-600 px-2 sm:px-2.5 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1 sm:gap-1.5"
            :title="t('packing.guideBtn')"
          >
            <BookOpen class="w-3.5 h-3.5 text-amber-500" />
            <span class="sm:hidden">{{ t('packing.guideShort') }}</span>
            <span class="hidden sm:inline">{{ t('packing.guideBtn') }}</span>
          </button>

          <button
            type="button"
            @click="isPrintModalOpen = true"
            class="text-xs border border-slate-200 hover:bg-slate-50 hover:border-slate-300 hover:text-slate-800 text-slate-600 px-2 sm:px-2.5 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1 sm:gap-1.5"
            :title="t('packing.printList')"
          >
            <Printer class="w-3.5 h-3.5 text-slate-500" />
            <span class="sm:hidden">{{ t('packing.print') }}</span>
            <span class="hidden sm:inline">{{ t('packing.printList') }}</span>
          </button>

          <button
            type="button"
            @click="isResetModalOpen = true"
            class="text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-50 px-2 sm:px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 transition-colors cursor-pointer inline-flex items-center gap-1 sm:gap-1.5"
          >
            <RotateCcw class="w-3.5 h-3.5" />
            <span class="sm:hidden">{{ t('packing.reset') }}</span>
            <span class="hidden sm:inline">{{ t('packing.resetList') }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 二欄式響應式佈局 (左:負重儀表板與減重法則 / 右:裝備分類清單) -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-4 lg:gap-6 items-start">
      <!-- 左欄：Sticky 負重儀表板、減重法則與廣告 (lg: 4 欄) -->
      <div
        class="lg:col-span-4 space-y-3 sm:space-y-4 lg:sticky"
        :style="{ top: `${sidebarTopOffset}px` }"
      >
        <!-- 負重儀表板卡片 (獨佔整行) -->
        <div
          class="p-4 sm:p-5 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between"
        >
          <div>
            <!-- 標題列：手機與平板支援點擊整列切換折疊（桌機直接展開） -->
            <div
              @click="isWeightSettingsOpen = !isWeightSettingsOpen"
              class="flex items-center justify-between cursor-pointer lg:cursor-default select-none"
            >
              <div class="flex items-center gap-1.5">
                <h3 class="text-sm sm:text-base text-slate-800">
                  {{ t('packing.weightDashboard') }}
                </h3>

                <!-- 減重黃金法則符號按鈕 (點擊開啟 Modal) -->
                <button
                  type="button"
                  @click.stop="isRulesModalOpen = true"
                  class="p-1 rounded-full text-amber-500 hover:bg-amber-50 hover:text-amber-600 transition cursor-pointer flex items-center"
                  :title="t('packing.goldenRules')"
                  :aria-label="t('packing.goldenRules')"
                >
                  <MessageCircleWarning class="w-4 h-4" />
                </button>
              </div>

              <div class="flex items-center gap-2">
                <!-- 手機與平板折疊按鈕（桌機隱藏） -->
                <button
                  type="button"
                  class="lg:hidden p-1 text-slate-500 hover:text-slate-700 transition"
                  :aria-expanded="isWeightSettingsOpen"
                  aria-label="切換負重設定展開收合"
                >
                  <ChevronDown
                    class="w-4 h-4 transition-transform duration-200"
                    :class="{ 'rotate-180': isWeightSettingsOpen }"
                  />
                </button>
              </div>
            </div>

            <!-- 手機與平板收合時呈現的精簡摘要列（桌機版隱藏，無多餘橫線更通透） -->
            <div
              v-if="!isWeightSettingsOpen"
              @click="isWeightSettingsOpen = true"
              class="lg:hidden mt-2 flex items-center justify-between text-xs text-slate-600 cursor-pointer gap-2"
            >
              <div class="flex items-center gap-1.5">
                <span class="text-slate-400">{{ t('packing.bodyWeightShort') }}</span>
                <span class="font-bold text-slate-800 font-mono"
                  >{{ packingStore.bodyWeightKg }}kg</span
                >
                <span class="text-slate-300">·</span>
                <span class="text-slate-400">{{ t('packing.backpackNetWeightShort') }}</span>
                <span
                  class="font-bold font-mono"
                  :class="
                    packingStore.isOverweight
                      ? 'text-rose-600'
                      : 'text-slate-800'
                  "
                >
                  {{ packingStore.backpackWeightKg }}kg
                </span>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <span
                  class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium"
                  :class="
                    packingStore.isOverweight
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-emerald-100 text-emerald-700'
                  "
                >
                  {{ packingStore.isOverweight ? t('packing.statusExceeded') : t('packing.statusQualified') }} ({{
                    packingStore.weightPercentage
                  }}%)
                </span>
              </div>
            </div>

            <!-- 可折疊內容區塊：手機與平板依 isWeightSettingsOpen 顯示/隱藏，桌機永遠顯示（lg:block） -->
            <div
              class="space-y-4 mt-4"
              :class="isWeightSettingsOpen ? 'block' : 'hidden lg:block'"
            >
              <!-- 體重輸入框 -->
              <div class="rounded-xl flex items-center justify-between">
                <label class="text-sm text-slate-500">{{ t('packing.bodyWeight') }}</label>
                <div class="flex items-center gap-1.5">
                  <input
                    v-model.number="packingStore.bodyWeightKg"
                    type="number"
                    min="20"
                    max="150"
                    step="0.5"
                    class="w-20 rounded-lg border border-slate-200 bg-white px-0 py-1 text-center font-mono text-base text-slate-900 focus:border-amber-500 focus:outline-hidden [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                  <span class="text-xs text-slate-500">kg</span>
                </div>
              </div>

              <!-- 負重進度條儀表 -->
              <div class="space-y-2">
                <div class="flex items-baseline justify-between text-xs">
                  <span class="text-slate-500 text-sm"
                    >{{ t('packing.backpackNetWeight') }}</span
                  >
                  <span
                    class="font-mono text-base"
                    :class="
                      packingStore.isOverweight
                        ? 'text-rose-600'
                        : 'text-slate-900'
                    "
                  >
                    {{ packingStore.backpackWeightKg }}
                    <span class="text-xs font-normal">kg</span>
                  </span>
                </div>

                <!-- 進度條軌道 -->
                <div
                  class="h-3 w-full overflow-hidden rounded-full bg-slate-100 p-0.5"
                >
                  <div
                    class="h-full rounded-full transition-all duration-300"
                    :class="[
                      packingStore.isOverweight
                        ? 'bg-rose-300'
                        : packingStore.weightPercentage >= 9.0
                          ? 'bg-amber-300'
                          : 'bg-emerald-500',
                    ]"
                    :style="{
                      width: `${Math.min(100, (packingStore.weightPercentage / 10) * 100)}%`,
                    }"
                  />
                </div>

                <div class="flex justify-between text-xs sm:text-sm text-slate-500">
                  <span>{{ t('packing.currentWeightPercent', { pct: packingStore.weightPercentage }) }}</span>
                  <span
                    >{{ t('packing.warningLimit', { limit: packingStore.maxRecommendedWeightKg }) }}</span
                  >
                </div>
              </div>

              <!-- 狀態提示框 -->
              <div
                :class="[
                  'flex items-start gap-2.5 rounded-xl p-3.5 text-xs sm:text-sm',
                  packingStore.isOverweight
                    ? 'bg-rose-50 text-rose-900 border border-rose-200'
                    : 'bg-emerald-50 text-emerald-900 border border-emerald-200',
                ]"
              >
                <AlertOctagon
                  v-if="packingStore.isOverweight"
                  class="h-4 w-4 shrink-0 text-rose-600 mt-0.5"
                />
                <ShieldCheck
                  v-else
                  class="h-4 w-4 shrink-0 text-emerald-800 mt-0.5"
                />
                <div>
                  <div class="font-medium text-sm sm:text-base">
                    {{
                      packingStore.isOverweight
                        ? t('packing.statusOverweight')
                        : t('packing.statusSafe')
                    }}
                  </div>
                  <div
                    class="mt-0.5 text-xs sm:text-sm leading-relaxed opacity-90 font-normal"
                    v-if="packingStore.isOverweight"
                  >
                    {{
                      t('packing.statusOverweightDesc', {
                        over: (packingStore.backpackWeightKg - packingStore.maxRecommendedWeightKg).toFixed(2)
                      })
                    }}
                  </div>
                </div>
              </div>

              <!-- 身上穿戴總重統計 -->
              <div
                class="rounded-xl text-xs flex items-center justify-between"
              >
                <div class="font-normal text-sm text-slate-500">
                  {{ t('packing.wornWeight') }}
                </div>
                <div class="font-mono font-medium text-slate-500 text-sm">
                  {{ packingStore.wornWeightKg }} kg
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 側邊商業廣告欄位 -->
        <GoogleAd slot-id="packing-sidebar-ad" format="rectangle" />
      </div>

      <!-- 右欄：頂部分類標籤開關 + 瀑布流分類卡片 (lg: 8 欄) -->
      <div class="lg:col-span-8 space-y-3 sm:space-y-4">
        <!-- 頂部分類 Chips 快速開關列 -->
        <div
          class="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-2.5"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-sm sm:text-base font-medium text-slate-800">{{ t('packing.categoryFilter') }}</span>
            <button
              type="button"
              @click="isCustomModalOpen = true"
              class="text-xs border border-slate-200 hover:bg-slate-50 hover:border-slate-300 hover:text-slate-800 text-slate-600 px-2.5 py-1.5 rounded-lg shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5 shrink-0"
            >
              <PlusCircle class="w-3.5 h-3.5 text-slate-500" />
              <span class="sm:hidden">{{ t('packing.add') }}</span>
              <span class="hidden sm:inline">{{ t('packing.addItem') }}</span>
            </button>
          </div>

          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="cat in allCategories"
              :key="cat.id"
              type="button"
              :class="[
                'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs sm:text-sm font-normal transition-all cursor-pointer',
                activeCategorySet.has(cat.id)
                  ? 'border border-amber-300 bg-amber-50 font-medium text-slate-800 shadow-xs'
                  : 'border border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100',
              ]"
              @click="toggleCategory(cat.id)"
            >
              <span>{{ cat.label }}</span>
              <!-- 自訂分類專屬：直接在頂部標籤刪除 -->
              <span
                v-if="!officialCategoryIds.has(cat.id)"
                role="button"
                tabindex="0"
                class="ml-0.5 -mr-1 p-0.5 rounded text-slate-400 hover:bg-rose-100 hover:text-rose-600 transition-colors"
                :title="t('packing.deleteCustomCategory')"
                @click.stop="promptDeleteCategory(cat.id)"
              >
                <Trash2 class="h-3 w-3" />
              </span>
            </button>
          </div>
        </div>

        <!-- 緊湊多欄瀑布流排版區（支援即時位置交換） -->
        <div
          class="columns-1 md:columns-2 gap-4 space-y-4"
          @dragover.prevent
          @drop.prevent="handleDrop"
        >
          <div
            v-for="cat in sortedActiveCategories"
            :key="cat.id"
            :data-category-id="cat.id"
            :draggable="true"
            @dragstart="handleDragStart(cat.id, $event)"
            @dragover.prevent="handleDragOver(cat.id, $event)"
            @drop="handleDrop"
            @dragend="handleDragEnd"
            class="break-inside-avoid rounded-xl border bg-white p-4 transition-all duration-200"
            :class="[
              collapsedCategories[cat.id] ? 'shadow-xs' : 'space-y-3 shadow-xs',
              draggedCatId === cat.id
                ? 'opacity-40 scale-[0.98] border-amber-300'
                : 'opacity-100 scale-100 border-slate-200',
            ]"
          >
            <!-- 分類標頭（點擊切換展開/收合） -->
            <div
              class="flex items-center justify-between cursor-pointer select-none"
              :class="{
                'border-b border-slate-100 pb-2.5':
                  !collapsedCategories[cat.id],
              }"
              @click="toggleCategoryCollapse(cat.id)"
            >
              <div class="flex items-center gap-1.5">
                <!-- 拖曳手柄（桌面與手機均可按住拖動） -->
                <div
                  class="cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-600 p-0.5 rounded touch-none"
                  :title="t('packing.dragToReorder')"
                  @click.stop
                  @touchstart.stop="handleTouchStart(cat.id, $event)"
                  @touchmove.prevent="handleTouchMove($event)"
                  @touchend.stop="handleTouchEnd"
                >
                  <GripVertical class="h-4 w-4" />
                </div>
                <h4 class="text-md font-medium text-slate-900">
                  {{ cat.label }}
                </h4>
                <ChevronDown
                  class="h-4 w-4 text-slate-400 transition-transform duration-200"
                  :class="{ '-rotate-90': collapsedCategories[cat.id] }"
                />
              </div>

              <div class="flex items-center gap-2">
                <span class="text-xs sm:text-sm text-slate-400 font-mono">
                  {{
                    t('packing.statsSummary', {
                      checked: getCategoryStats(cat.id).checkedCount,
                      total: getCategoryStats(cat.id).itemCount,
                      weight: getCategoryStats(cat.id).totalGrams,
                    })
                  }}
                </span>
                <button
                  type="button"
                  class="rounded-md p-1 text-slate-300 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                  :title="
                    officialCategoryIds.has(cat.id)
                      ? t('packing.excludeCategory')
                      : t('packing.deleteCategoryWithItems')
                  "
                  @click.stop="
                    officialCategoryIds.has(cat.id)
                      ? promptRemoveCategory(cat)
                      : promptDeleteCategory(cat.id)
                  "
                >
                  <X class="h-4 w-4" />
                </button>
              </div>
            </div>

            <!-- 該分類之裝備列表（收合時隱藏） -->
            <div v-show="!collapsedCategories[cat.id]" class="space-y-2.5">
              <PackingItemRow
                v-for="item in packingStore.getItemsByCategory(cat.id)"
                :key="item.id"
                :item="item"
                @toggle-check="packingStore.toggleItemCheck"
                @toggle-worn="packingStore.toggleWornOnBody"
                @update-weight="packingStore.updateItemWeight"
                @update-quantity="packingStore.updateItemQuantity"
                @remove-custom="packingStore.removeCustomItem"
                @show-tips="handleShowTips"
              />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 彈窗與右側攻略抽屜群 -->
    <AddCustomItemModal
      :is-open="isCustomModalOpen"
      :custom-categories="existingCustomCategories"
      @close="isCustomModalOpen = false"
      @add="handleAddCustomItem"
    />

    <ProTipsModal
      :is-open="isTipsModalOpen"
      :item="currentTipsItem"
      @close="isTipsModalOpen = false"
    />

    <!-- 二次確認排除分類對話框 -->
    <ConfirmModal
      :is-open="isRemoveCategoryModalOpen"
      :title="t('packing.confirmModals.removeCatTitle', { cat: categoryToRemove?.label })"
      :confirm-text="t('packing.confirmModals.confirmRemove')"
      :cancel-text="t('common.cancel')"
      @confirm="handleConfirmRemoveCategory"
      @close="isRemoveCategoryModalOpen = false"
    >
      <p>{{ t('packing.confirmModals.removeCatMsg', { cat: categoryToRemove?.label }) }}</p>
      <p class="mt-1 text-slate-500">
        {{ t('packing.confirmModals.removeCatDesc') }}
      </p>
    </ConfirmModal>

    <!-- 二次確認刪除自訂分類對話框 -->
    <ConfirmModal
      :is-open="isDeleteCategoryModalOpen"
      :title="t('packing.confirmModals.deleteCatTitle', { cat: categoryToDelete })"
      :confirm-text="t('packing.confirmModals.confirmDelete')"
      :cancel-text="t('common.cancel')"
      @confirm="handleConfirmDeleteCategory"
      @close="isDeleteCategoryModalOpen = false"
    >
      <p>{{ t('packing.confirmModals.deleteCatMsg', { cat: categoryToDelete }) }}</p>
      <p class="mt-1 text-slate-500">
        {{ t('packing.confirmModals.deleteCatDesc', { count: categoryToDeleteItemCount }) }}
      </p>
    </ConfirmModal>

    <!-- 二次確認重設對話框 -->
    <ConfirmModal
      :is-open="isResetModalOpen"
      :title="t('packing.confirmModals.resetTitle')"
      :confirm-text="t('packing.confirmModals.confirmReset')"
      :cancel-text="t('common.cancel')"
      @confirm="handleConfirmReset"
      @close="isResetModalOpen = false"
    >
      <p>{{ t('packing.confirmModals.resetMsg') }}</p>
      <p class="mt-1 text-slate-500">{{ t('packing.confirmModals.resetDesc') }}</p>
    </ConfirmModal>

    <!-- 減重黃金法則對話框 -->
    <TipsModal
      :is-open="isRulesModalOpen"
      :title="t('packing.goldenRules')"
      :tips="weightRulesTips"
      @close="isRulesModalOpen = false"
    />

    <!-- A4 紙本清單預覽與列印對話框 -->
    <PrintChecklistModal
      :is-open="isPrintModalOpen"
      :categories="sortedActiveCategories"
      @close="isPrintModalOpen = false"
    />

    <!-- 右側裝備打包攻略抽屜 -->
    <EditorialGuideDrawer
      :is-open="isGuideDrawerOpen"
      i18n-prefix="editorial.packingGuide"
      @close="isGuideDrawerOpen = false"
    />
  </div>
</template>
