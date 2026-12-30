import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const SITEMAP_PATH = path.join(ROOT_DIR, 'public', 'sitemap.xml')
const GUIDES_DIR = path.join(ROOT_DIR, 'src', 'data', 'guides')
const CHANGELOG_PATH = path.join(ROOT_DIR, 'src', 'data', 'changelog.ts')
const SITE_ORIGIN = 'https://camino-plan.com'

/**
 * 讀取 src/data/changelog.ts 最新一筆更新的發佈日期作為 /changelog 之 lastmod。
 */
function loadLatestChangelogDate() {
  const content = fs.readFileSync(CHANGELOG_PATH, 'utf-8')
  const dateMatch = content.match(/date:\s*['"](\d{4}-\d{2}-\d{2})['"]/)
  return dateMatch ? dateMatch[1] : '2026-12-29'
}

/**
 * 自動掃描 src/data/guides/*.ts 取得所有實戰攻略 slug 與最後更新日期，
 * 確保 Sitemap 與前端文章資料源 100% 同步，消除新增文章時漏登之風險。
 */
function loadGuideRoutes() {
  const files = fs
    .readdirSync(GUIDES_DIR)
    .filter((file) => file.endsWith('.ts') && file !== 'index.ts' && file !== 'types.ts')
    .sort()

  return files.map((file) => {
    const content = fs.readFileSync(path.join(GUIDES_DIR, file), 'utf-8')
    const slugMatch = content.match(/slug:\s*['"]([^'"]+)['"]/)
    const updatedMatch = content.match(/updatedAt:\s*['"](\d{4}-\d{2}-\d{2})['"]/)
    if (!slugMatch) {
      throw new Error(`[sitemap] 攻略檔案 ${file} 缺少 slug 欄位`)
    }
    return {
      path: `/guides/${slugMatch[1]}`,
      lastmod: updatedMatch ? updatedMatch[1] : '2026-11-25',
    }
  })
}

/**
 * 全站公開路由單一真實來源（SSOT）。
 * 執行本腳本將自動展開為中英雙語（/ 與 /en）並附帶成對互指的 hreflang alternate 標籤。
 */
const PUBLIC_ROUTES = [
  // 網站核心首頁
  { path: '/', lastmod: '2026-12-02' },
  // 行程規劃三大路線專屬著陸頁
  { path: '/schedule/frances', lastmod: '2026-12-02' },
  { path: '/schedule/portugues', lastmod: '2026-12-02' },
  { path: '/schedule/portugues/costa', lastmod: '2026-12-02' },
  { path: '/schedule/norte', lastmod: '2026-12-02' },
  // 起點交通三大路線專屬著陸頁
  { path: '/transport/frances', lastmod: '2026-11-23' },
  { path: '/transport/portugues', lastmod: '2026-11-23' },
  { path: '/transport/portugues/costa', lastmod: '2026-11-23' },
  { path: '/transport/norte', lastmod: '2026-11-23' },
  // 核心工具與知識庫
  { path: '/packing', lastmod: '2026-12-29' },
  { path: '/budget', lastmod: '2026-11-23' },
  { path: '/faq', lastmod: '2026-12-02' },
  { path: '/history', lastmod: '2026-12-02' },
  { path: '/routes/frances', lastmod: '2026-11-23' },
  { path: '/routes/portugues', lastmod: '2026-11-23' },
  { path: '/routes/norte', lastmod: '2026-11-23' },
  // 實戰攻略文章專區（列表頁 + 自動掃描攻略文章）
  { path: '/guides', lastmod: '2026-11-23' },
  ...loadGuideRoutes(),
  { path: '/weather', lastmod: '2026-11-23' },
  { path: '/calendar', lastmod: '2026-12-02' },
  { path: '/stats', lastmod: '2026-12-29' },
  // 關於、更新日誌、聯絡與隱私權
  { path: '/about', lastmod: '2026-11-23' },
  { path: '/changelog', lastmod: loadLatestChangelogDate() },
  { path: '/contact', lastmod: '2026-11-23' },
  { path: '/privacy', lastmod: '2026-11-23' },
]

function toEnglishPath(zhPath) {
  return zhPath === '/' ? '/en' : `/en${zhPath}`
}

function renderUrlEntry(locUrl, zhUrl, enUrl, lastmod) {
  return [
    '  <url>',
    `    <loc>${locUrl}</loc>`,
    `    <lastmod>${lastmod}</lastmod>`,
    `    <xhtml:link rel="alternate" hreflang="zh-Hant-TW" href="${zhUrl}" />`,
    `    <xhtml:link rel="alternate" hreflang="en" href="${enUrl}" />`,
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${enUrl}" />`,
    '  </url>',
  ].join('\n')
}

function generateSitemap() {
  const entries = []

  for (const route of PUBLIC_ROUTES) {
    const zhUrl = `${SITE_ORIGIN}${route.path}`
    const enUrl = `${SITE_ORIGIN}${toEnglishPath(route.path)}`

    entries.push(renderUrlEntry(zhUrl, zhUrl, enUrl, route.lastmod))
    entries.push(renderUrlEntry(enUrl, zhUrl, enUrl, route.lastmod))
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n')

  fs.writeFileSync(SITEMAP_PATH, xml, 'utf-8')
  console.log(
    `[sitemap] 已自動產生雙語 sitemap.xml，共 ${PUBLIC_ROUTES.length} 組路由（${entries.length} 條雙語網址）。`,
  )
}

generateSitemap()
