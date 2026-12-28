import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const DIST_DIR = path.join(ROOT_DIR, 'dist')
const SITEMAP_PATH = path.join(ROOT_DIR, 'public', 'sitemap.xml')

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}

/**
 * 從 public/sitemap.xml 解析所有公開路由路徑，確保預渲染清單與 Sitemap 單一來源同步。
 */
function parseSitemapRoutes() {
  const xml = fs.readFileSync(SITEMAP_PATH, 'utf-8')
  const matches = [...xml.matchAll(/<loc>\s*(https?:\/\/[^<\s]+)\s*<\/loc>/g)]
  const routes = matches.map((m) => {
    const url = new URL(m[1])
    return url.pathname || '/'
  })

  if (routes.length === 0) {
    throw new Error('找不到任何可預渲染的路由，請檢查 public/sitemap.xml')
  }
  return [...new Set(routes)]
}

/**
 * 讀取原始空白 SPA 外殼至記憶體，避免改動 dist/_redirects 觸發 Cloudflare Pages 308 迴圈。
 */
function loadSpaShell() {
  const indexPath = path.join(DIST_DIR, 'index.html')
  if (!fs.existsSync(indexPath)) {
    throw new Error('找不到 dist/index.html，請先執行 vite build')
  }
  return fs.readFileSync(indexPath)
}

/**
 * 啟動本機靜態伺服器伺服 dist/，找不到靜態資產時一律回傳乾淨的 SPA 外殼。
 */
function startStaticServer(spaHtml) {
  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', 'http://127.0.0.1')
    const safePath = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, '')
    const candidatePath = path.resolve(DIST_DIR, safePath)

    // 防止路徑穿越並僅直接回應靜態資源檔（非路由）
    if (
      safePath &&
      candidatePath.startsWith(DIST_DIR) &&
      fs.existsSync(candidatePath) &&
      fs.statSync(candidatePath).isFile()
    ) {
      const ext = path.extname(candidatePath).toLowerCase()
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' })
      fs.createReadStream(candidatePath).pipe(res)
      return
    }

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(spaHtml)
  })

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      resolve({ server, port: address.port })
    })
  })
}

function resolveOutputPath(routePath) {
  if (routePath === '/') {
    return path.join(DIST_DIR, 'index.html')
  }
  const clean = routePath.replace(/^\/+|\/+$/g, '')
  return path.join(DIST_DIR, `${clean}.html`)
}

async function prerender() {
  const routes = parseSitemapRoutes()
  const spaHtml = loadSpaShell()
  const { server, port } = await startStaticServer(spaHtml)
  const origin = `http://127.0.0.1:${port}`

  const browser = await chromium.launch({ headless: true })
  try {
    const context = await browser.newContext()
    const page = await context.newPage()

    page.on('pageerror', (err) => {
      console.error('[prerender] 頁面執行階段錯誤:', err.message)
    })

    // 封鎖所有外部網路請求（AdSense、字型、分析腳本等），確保離線純淨渲染
    await page.route('**/*', (route) => {
      const url = route.request().url()
      if (url.startsWith(origin) || url.startsWith('data:') || url.startsWith('blob:')) {
        return route.continue()
      }
      return route.abort()
    })

    console.log(`[prerender] 開始預渲染 ${routes.length} 個公開路由與 404 頁面...`)

    const renderTargets = [...routes, '/404-not-found']

    for (const routePath of renderTargets) {
      const isNotFoundPage = routePath === '/404-not-found'
      const expectedLang = routePath === '/en' || routePath.startsWith('/en/') ? 'en' : 'zh-Hant-TW'

      await page.goto(`${origin}${routePath}`, { waitUntil: 'domcontentloaded' })

      // 等待 Vue 接管 #app、<main> 內實質內容渲染完畢，且 <html lang> 與目標語系完全一致
      await page.waitForFunction(
        (targetLang) => {
          const app = document.querySelector('#app')
          const main = document.querySelector('#app main')
          return Boolean(
            app &&
              !app.querySelector('noscript') &&
              main &&
              main.textContent &&
              main.textContent.trim().length > 50 &&
              document.documentElement.lang === targetLang,
          )
        },
        expectedLang,
        { timeout: 15000 },
      )

      // 預留短暫時間讓 router.afterEach 與 watchEffect 完成 SEO Meta / hreflang / JSON-LD 寫入
      await page.waitForTimeout(150)

      // 自動化 SEO 迴歸檢查：確保每頁僅有唯一 <h1>、具備正確 canonical、非空 description、合法且不重複之 JSON-LD、hreflang 齊全且未誤掛 noindex
      const seoAudit = await page.evaluate(() => {
        const h1Count = document.querySelectorAll('h1').length
        const canonicalHref = document.querySelector('link[rel="canonical"]')?.getAttribute('href') || ''
        const robotsContent = document.querySelector('meta[name="robots"]')?.getAttribute('content') || ''
        const description = document.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() || ''
        const hreflangCount = document.querySelectorAll('link[rel="alternate"][hreflang]').length
        let breadcrumbCount = 0
        const jsonLdValid = [...document.querySelectorAll('script[type="application/ld+json"]')].every((el) => {
          try {
            const parsed = JSON.parse(el.textContent || '')
            const nodes = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed]
            breadcrumbCount += nodes.filter((n) => n && n['@type'] === 'BreadcrumbList').length
            return true
          } catch {
            return false
          }
        })
        return { h1Count, canonicalHref, robotsContent, description, hreflangCount, breadcrumbCount, jsonLdValid }
      })
      if (seoAudit.h1Count !== 1) {
        throw new Error(`[SEO Audit] ${routePath} 的 <h1> 數量應為 1，實際為 ${seoAudit.h1Count}`)
      }
      if (!isNotFoundPage && !seoAudit.canonicalHref.startsWith('https://camino-plan.com/')) {
        throw new Error(`[SEO Audit] ${routePath} 缺少有效的 canonical URL: "${seoAudit.canonicalHref}"`)
      }
      if (!isNotFoundPage && seoAudit.hreflangCount < 3) {
        throw new Error(`[SEO Audit] ${routePath} 缺少完整成對的 hreflang 標籤，實際數量為 ${seoAudit.hreflangCount}`)
      }
      if (!seoAudit.description) {
        throw new Error(`[SEO Audit] ${routePath} 缺少非空的 <meta name="description">`)
      }
      if (!seoAudit.jsonLdValid) {
        throw new Error(`[SEO Audit] ${routePath} 存在無法解析的 JSON-LD 結構化資料`)
      }
      if (seoAudit.breadcrumbCount > 1) {
        throw new Error(`[SEO Audit] ${routePath} 出現重複的 BreadcrumbList Schema（數量: ${seoAudit.breadcrumbCount}）`)
      }
      if (!isNotFoundPage && seoAudit.robotsContent.toLowerCase().includes('noindex')) {
        throw new Error(`[SEO Audit] 公開路由 ${routePath} 誤掛了 noindex: "${seoAudit.robotsContent}"`)
      }
      if (isNotFoundPage && !seoAudit.robotsContent.toLowerCase().includes('noindex')) {
        throw new Error(`[SEO Audit] 404 頁面應包含 noindex: "${seoAudit.robotsContent}"`)
      }

      const rawHtml = await page.content()
      // 清除預渲染本機伺服器 Origin，避免動態 modulepreload 殘留 http://127.0.0.1:<port>
      const html = rawHtml.replaceAll(origin, '')
      const title = await page.title()
      const outPath = isNotFoundPage ? path.join(DIST_DIR, '404.html') : resolveOutputPath(routePath)

      fs.mkdirSync(path.dirname(outPath), { recursive: true })
      fs.writeFileSync(outPath, html, 'utf-8')

      const relOut = path.relative(ROOT_DIR, outPath).replace(/\\/g, '/')
      console.log(`  ✓ [${expectedLang}] ${routePath.padEnd(32)} -> ${relOut} (${title})`)
    }

    console.log('[prerender] 全部路由預渲染完成。')
  } finally {
    await browser.close()
    server.close()
  }
}

prerender().catch((err) => {
  console.error('[prerender] 執行失敗:', err)
  process.exit(1)
})
