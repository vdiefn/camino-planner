export type ChangelogCategory = 'feature' | 'data' | 'improvement'

export type ChangelogImportance = 'major' | 'normal'

export interface ChangelogItem {
  category: ChangelogCategory
  text: {
    'zh-TW': string
    en: string
  }
  link?: {
    to: string
    label: {
      'zh-TW': string
      en: string
    }
  }
}

export interface ChangelogEntry {
  id: string
  date: string
  importance: ChangelogImportance
  title: {
    'zh-TW': string
    en: string
  }
  summary: {
    'zh-TW': string
    en: string
  }
  items: ChangelogItem[]
}

/**
 * 網站重要功能與資料更新日誌（單一真實來源）
 * 日期採該波更新完成發佈之單一日期，由新到舊排列。
 */
export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    id: '2026-12-31-budget-currency-and-transport-update',
    date: '2026-12-31',
    importance: 'major',
    title: {
      'zh-TW': '預算試算支援多國本幣與起點交通版面調整',
      en: 'Multi-Currency Budget Planner & Trailhead Transit Refinement',
    },
    summary: {
      'zh-TW': '預算試算新增 10 種常用結算本幣切換與獨立匯率設定，並調整起點交通頁面版面與指南內容。',
      en: 'Added 10-currency support and custom exchange rates to the budget planner, alongside updated trailhead transit layouts and guides.',
    },
    items: [
      {
        category: 'feature',
        text: {
          'zh-TW': '預算試算支援多國本幣：新增 10 種常用結算本幣切換與獨立匯率設定',
          en: 'Multi-currency budget support: added 10 common home currencies with independent exchange rate settings',
        },
        link: {
          to: '/budget',
          label: { 'zh-TW': '前往預算試算', en: 'Open Budget Planner' },
        },
      },
      {
        category: 'improvement',
        text: {
          'zh-TW': '調整起點交通頁面版面與官方參考來源排版，並補齊跨國訂票、背包尺寸與完步證書指南內容',
          en: 'Refined trailhead transit page layout and official sources, and expanded rail booking, baggage, and Compostela guides',
        },
        link: {
          to: '/transport/frances',
          label: { 'zh-TW': '查看起點交通', en: 'View Trailhead Transit' },
        },
      },
    ],
  },
  {
    id: '2026-12-29-packing-redesign',
    date: '2026-12-29',
    importance: 'major',
    title: {
      'zh-TW': '裝備清單全面改版與年終資料校對',
      en: 'Packing List Redesign & Year-End Data Audit',
    },
    summary: {
      'zh-TW': '重新設計裝備負重計算介面，並完成統計方法論揭露與全路線住宿資料更新。',
      en: 'Redesigned the packing weight interface, published stats methodology disclosures, and updated accommodation records.',
    },
    items: [
      {
        category: 'feature',
        text: {
          'zh-TW': '裝備清單頁改版：新增頂部黏性負重狀態列與行內三欄打包指南',
          en: 'Redesigned packing page with a sticky weight status bar and inline 3-column guide',
        },
        link: {
          to: '/packing',
          label: { 'zh-TW': '前往裝備清單', en: 'Open Packing List' },
        },
      },
      {
        category: 'feature',
        text: {
          'zh-TW': '朝聖統計頁新增官方數據來源說明與統計方法論指南',
          en: 'Added objective methodology guide and official source disclosures on the stats page',
        },
        link: {
          to: '/stats',
          label: { 'zh-TW': '查看朝聖統計', en: 'View Pilgrim Stats' },
        },
      },
      {
        category: 'data',
        text: {
          'zh-TW': '更新各路線庇護所價格、開放季節與官方預訂連結',
          en: 'Updated accommodation prices, seasonal schedules, and booking links across routes',
        },
      },
    ],
  },
  {
    id: '2026-12-28-year-end-albergue-audit',
    date: '2026-12-28',
    importance: 'normal',
    title: {
      'zh-TW': '十二月下旬全路線庇護所大稽核',
      en: 'Late-December Multi-Route Albergue Audit',
    },
    summary: {
      'zh-TW': '針對冬季與來年旺季，逐段盤點三大經典路線的庇護所營業狀態與備援資訊。',
      en: 'Verified winter and upcoming seasonal status for accommodations across all three major routes.',
    },
    items: [
      {
        category: 'data',
        text: {
          'zh-TW': '完成法國之路（SJPP 至 Logroño 路段）庇護所資訊與季節狀態校對',
          en: 'Audited Camino Francés accommodations from SJPP to Logroño and seasonal statuses',
        },
      },
      {
        category: 'data',
        text: {
          'zh-TW': '校對葡萄牙之路與北方之路（含 Santiago 終點路段）住宿清單並補齊缺漏',
          en: 'Audited Camino Portugués and del Norte (including Santiago) listings and added missing entries',
        },
      },
    ],
  },
  {
    id: '2026-12-09-export-and-schedule-ux',
    date: '2026-12-09',
    importance: 'major',
    title: {
      'zh-TW': 'Excel CSV 匯出支援與行程互動最佳化',
      en: 'Excel CSV Export & Schedule Interaction Upgrades',
    },
    summary: {
      'zh-TW': '全面升級行程、裝備與預算的匯出能力，並加強每日行程與節慶資訊的聯動體驗。',
      en: 'Added Excel-ready CSV export across core planners and enriched daily stage calendar popovers.',
    },
    items: [
      {
        category: 'feature',
        text: {
          'zh-TW': '行程、裝備與預算頁面全面支援 Excel CSV 匯出與整合式列印選單',
          en: 'Added Excel CSV export and unified export/print menu for schedule, packing, and budget',
        },
      },
      {
        category: 'feature',
        text: {
          'zh-TW': '行程表新增「每日階段日曆彈窗」、可關閉假日橫幅與庇護所「廚房設施」徽章',
          en: 'Added stage calendar popover, dismissible holiday banner, and kitchen badges on albergue cards',
        },
        link: {
          to: '/schedule/frances',
          label: { 'zh-TW': '體驗行程規劃', en: 'Try Schedule Planner' },
        },
      },
      {
        category: 'improvement',
        text: {
          'zh-TW': '最佳化行動版日曆排版與路由切換頂部載入進度條',
          en: 'Improved mobile calendar layout and added top route transition progress bar',
        },
      },
    ],
  },
  {
    id: '2026-12-07-pilgrim-stats',
    date: '2026-12-07',
    importance: 'major',
    title: {
      'zh-TW': '全球朝聖統計專頁上線',
      en: 'Global Pilgrim Statistics Page Launch',
    },
    summary: {
      'zh-TW': '彙整官方朝聖者辦公室歷年數據，視覺化呈現各國出發人數趨勢與熱門路線排行。',
      en: 'Visualized historical Oficina del Peregrino statistics with country trends and yearly rankings.',
    },
    items: [
      {
        category: 'feature',
        text: {
          'zh-TW': '新增朝聖統計頁：支援多國趨勢對比圖表與歷年總人數排行查詢',
          en: 'Launched Pilgrim Stats page featuring multi-country trend charts and yearly rankings',
        },
        link: {
          to: '/stats',
          label: { 'zh-TW': '前往統計專頁', en: 'Explore Stats' },
        },
      },
    ],
  },
  {
    id: '2026-12-02-camino-calendar',
    date: '2026-12-02',
    importance: 'major',
    title: {
      'zh-TW': '2026–2027 朝聖日曆與雙向行程預警',
      en: '2026–2027 Camino Calendar & Bidirectional Alerts',
    },
    summary: {
      'zh-TW': '掌握西班牙與葡萄牙國定假日及宗教節慶，避開庇護所滿房與商家休市高峰。',
      en: 'Track Spanish and Portuguese public holidays and religious feasts directly alongside your itinerary.',
    },
    items: [
      {
        category: 'feature',
        text: {
          'zh-TW': '新增朝聖日曆頁：收錄 2026–2027 西葡國定假日、聖年活動與地方節慶',
          en: 'Launched Camino Calendar covering 2026–2027 Spanish/Portuguese holidays and feast days',
        },
        link: {
          to: '/calendar',
          label: { 'zh-TW': '查看朝聖日曆', en: 'Open Calendar' },
        },
      },
      {
        category: 'feature',
        text: {
          'zh-TW': '行程規劃與日曆雙向連動，抵達日遇假日自動跳出提前訂房提醒',
          en: 'Connected calendar alerts to daily itinerary stages for proactive accommodation booking reminders',
        },
      },
    ],
  },
  {
    id: '2026-11-25-guides-expansion',
    date: '2026-11-25',
    importance: 'major',
    title: {
      'zh-TW': '實戰攻略文章庫擴充與工具頁導讀整合',
      en: 'Field Guides Expansion & Tool View Integration',
    },
    summary: {
      'zh-TW': '一口氣新增 6 篇深度中英雙語實戰文章，並於各工具頁下方補齊行前延伸閱讀。',
      en: 'Published six new bilingual field guides and integrated contextual reading sections across tool views.',
    },
    items: [
      {
        category: 'feature',
        text: {
          'zh-TW': '新增 6 篇雙語實戰攻略（涵蓋防床蝨策略、eSIM 導航、獨行安全與庇護所禮儀等）',
          en: 'Added 6 bilingual field guides covering bedbug prevention, eSIM navigation, solo safety, and etiquette',
        },
        link: {
          to: '/guides',
          label: { 'zh-TW': '瀏覽攻略專區', en: 'Browse Field Guides' },
        },
      },
    ],
  },
  {
    id: '2026-11-23-weather-and-bilingual-urls',
    date: '2026-11-23',
    importance: 'major',
    title: {
      'zh-TW': '歷史氣候專頁上線與雙語獨立網址支援',
      en: 'Historical Climate Guide & Bilingual URL Routing',
    },
    summary: {
      'zh-TW': '依據西葡官方氣象機構歷年數據提供選季依據，並正式啟用 /en/ 英文獨立網址架構。',
      en: 'Introduced official climate data from AEMET & IPMA and enabled dedicated /en/ URL routing.',
    },
    items: [
      {
        category: 'feature',
        text: {
          'zh-TW': '新增氣候與天氣建議頁：彙整 AEMET 與 IPMA 歷年氣溫、降雨與穿衣建議',
          en: 'Launched Climate & Weather page with AEMET/IPMA monthly temperature, rainfall, and layering advice',
        },
        link: {
          to: '/weather',
          label: { 'zh-TW': '查看歷史氣候', en: 'Check Weather Guide' },
        },
      },
      {
        category: 'improvement',
        text: {
          'zh-TW': '全面支援 /en/ 雙語獨立路徑切換與語系狀態保留',
          en: 'Added dedicated /en/ bilingual URL routing with seamless language switching',
        },
      },
    ],
  },
  {
    id: '2026-11-19-seasonal-closure-badges',
    date: '2026-11-19',
    importance: 'normal',
    title: {
      'zh-TW': '庇護所季節性營業與歇業狀態標記',
      en: 'Seasonal & Temporary Closure Status Badges',
    },
    summary: {
      'zh-TW': '於住宿彈窗加入明確的營業狀態標示，協助冬季與淡季徒步者提早規劃備案。',
      en: 'Added explicit seasonal and temporary closure indicators to prevent off-season surprises.',
    },
    items: [
      {
        category: 'feature',
        text: {
          'zh-TW': '庇護所卡片新增「季節性營業」與「暫時歇業」狀態標籤',
          en: 'Added seasonal opening and temporary closure status badges on albergue cards',
        },
      },
      {
        category: 'data',
        text: {
          'zh-TW': '完成 11 月份法國之路與北方之路住宿點資訊校對',
          en: 'Completed November accommodation verification across Camino Francés and del Norte',
        },
      },
    ],
  },
  {
    id: '2026-11-16-guides-and-trust-pages',
    date: '2026-11-16',
    importance: 'major',
    title: {
      'zh-TW': '實戰攻略專區與品牌信任頁面登場',
      en: 'Field Guides Hub & Trust Pages Launch',
    },
    summary: {
      'zh-TW': '建立獨立的行前攻略索引頁，並補齊網站理念說明與勘誤聯絡管道。',
      en: 'Opened the field guides directory along with dedicated About and Contact pages.',
    },
    items: [
      {
        category: 'feature',
        text: {
          'zh-TW': '新增實戰攻略列表頁，支援依主題分類標籤快速篩選文章',
          en: 'Launched Field Guides directory with color-coded category filter pills',
        },
        link: {
          to: '/guides',
          label: { 'zh-TW': '前往攻略專區', en: 'Open Guides' },
        },
      },
      {
        category: 'feature',
        text: {
          'zh-TW': '新增「關於我們」與「聯絡我們（資料勘誤回報）」頁面',
          en: 'Added About Us and Contact (data correction & feedback) pages',
        },
      },
    ],
  },
  {
    id: '2026-11-13-full-i18n',
    date: '2026-11-13',
    importance: 'major',
    title: {
      'zh-TW': '全站中英雙語（i18n）正式支援',
      en: 'Full Bilingual (zh-TW / EN) Support',
    },
    summary: {
      'zh-TW': '從行程表、裝備清單、預算試算到路線攻略全面完成英語在地化，服務全球朝聖者。',
      en: 'Completed full English localization across all planners, checklists, calculators, and guides.',
    },
    items: [
      {
        category: 'feature',
        text: {
          'zh-TW': '行程規劃、裝備清單、預算試算、交通指南與歷史文化全面支援繁中／英文切換',
          en: 'Enabled Traditional Chinese and English switching across all planning tools and knowledge pages',
        },
      },
    ],
  },
  {
    id: '2026-11-05-landing-routes-history-faq',
    date: '2026-11-05',
    importance: 'major',
    title: {
      'zh-TW': '全新首頁改版、路線攻略與歷史 FAQ 上線',
      en: 'New Landing Page, Route Guides, History & FAQ',
    },
    summary: {
      'zh-TW': '打造整合式網站首頁，並將三大路線深度解析、千年朝聖歷史與常見問題獨立成篇。',
      en: 'Introduced a unified landing experience alongside dedicated route guides, history, and FAQ pages.',
    },
    items: [
      {
        category: 'feature',
        text: {
          'zh-TW': '全新網站首頁（Landing Page）整合所有行前規劃工具入口',
          en: 'Launched new Landing Page unifying entry points to all planning tools',
        },
      },
      {
        category: 'feature',
        text: {
          'zh-TW': '新增「三大經典路線攻略」、「朝聖歷史文化」與「常見問題 FAQ」專區',
          en: 'Added Route Guides (Francés / Portugués / Norte), Camino History, and FAQ pages',
        },
        link: {
          to: '/routes/frances',
          label: { 'zh-TW': '查看路線攻略', en: 'Explore Routes' },
        },
      },
    ],
  },
  {
    id: '2026-11-04-budget-planner',
    date: '2026-11-04',
    importance: 'major',
    title: {
      'zh-TW': '雙幣朝聖預算計算機上線',
      en: 'Dual-Currency Camino Budget Calculator',
    },
    summary: {
      'zh-TW': '協助徒步者精準估算機票、裝備、庇護所住宿、朝聖者套餐與突發預備金。',
      en: 'Estimate total pilgrimage expenses across flights, gear, albergues, meals, and emergency buffer.',
    },
    items: [
      {
        category: 'feature',
        text: {
          'zh-TW': '新增預算試算頁：支援 EUR / TWD 雙幣動態換算與分類明細列印',
          en: 'Launched Budget Calculator with real-time EUR/TWD conversion and printable breakdown',
        },
        link: {
          to: '/budget',
          label: { 'zh-TW': '試算朝聖預算', en: 'Open Budget Calculator' },
        },
      },
    ],
  },
  {
    id: '2026-10-26-camino-plan-and-qr-sync',
    date: '2026-10-26',
    importance: 'major',
    title: {
      'zh-TW': '正式定名 Camino Plan 與跨裝置 QR 同步系統',
      en: 'Camino Plan Rebrand & Cross-Device QR Sync',
    },
    summary: {
      'zh-TW': '確立品牌名稱，並推出免登入即可透過 QR Code 或 JSON 備份轉移行程的功能。',
      en: 'Established the Camino Plan brand and launched login-free QR Code sync and JSON backup.',
    },
    items: [
      {
        category: 'feature',
        text: {
          'zh-TW': '新增跨裝置 QR Code 掃描同步與完整 JSON 備份還原機制',
          en: 'Added cross-device QR Code synchronization and full JSON backup/restore system',
        },
      },
    ],
  },
  {
    id: '2026-10-05-multi-routes-and-winter-defense',
    date: '2026-10-05',
    importance: 'major',
    title: {
      'zh-TW': '多路線擴充與冬季庇利牛斯山封山防禦',
      en: 'Multi-Route Support & Winter Pyrenees Safeguards',
    },
    summary: {
      'zh-TW': '從單一法國之路擴充支援葡萄牙與北方之路，並加入實務行走安全與延伸段規劃。',
      en: 'Expanded beyond Camino Francés to Portugués and del Norte with seasonal safety warnings.',
    },
    items: [
      {
        category: 'feature',
        text: {
          'zh-TW': '行程與交通指南新增「葡萄牙之路（含海岸線）」與「北方之路」',
          en: 'Expanded itinerary and transport guides to Camino Portugués (incl. Coastal) and del Norte',
        },
      },
      {
        category: 'feature',
        text: {
          'zh-TW': '新增冬季庇利牛斯山拿破崙路線封山提醒、草稿暫存與世界盡頭（Finisterre）延伸段自訂天數',
          en: 'Added winter Pyrenees closure alerts, draft auto-save, and custom Finisterre extension days',
        },
      },
    ],
  },
  {
    id: '2026-09-21-initial-launch',
    date: '2026-09-21',
    importance: 'major',
    title: {
      'zh-TW': 'Camino Planner 初版誕生',
      en: 'Initial Launch of Camino Planner',
    },
    summary: {
      'zh-TW': '專案正式啟航，提供法國之路每日行程試算、10% 體重裝備清單與起點交通攻略基礎工具。',
      en: 'Launched the first version with Camino Francés stage calculator, 10% weight packing list, and trailhead transit guide.',
    },
    items: [
      {
        category: 'feature',
        text: {
          'zh-TW': '上線法國之路每日分段行程規劃、庇護所清單與 10% 體重負重裝備檢查表',
          en: 'Released Camino Francés stage planner, albergue directory, and 10% body weight packing checklist',
        },
      },
    ],
  },
]
