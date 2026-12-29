const DEFAULT_ADSENSE_CLIENT_ID = 'ca-pub-4625511774460523'
const ADSENSE_SCRIPT_SELECTOR = 'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'

let hasAdSenseLoadFailed = false
const errorListeners = new Set<() => void>()

/**
 * 允許載入 Google AdSense 主腳本的高價值頁面路由名稱。
 * 排除首頁（landing）、文章列表（guides）、政策信任頁（about/contact/privacy）與 404 頁面，
 * 以避免審查爬蟲將純導覽或行政頁面判定為低價值內容。
 */
export const ADSENSE_ELIGIBLE_ROUTES = new Set<string>([
  'guide-detail',
  'routes',
  'history',
  'faq',
  'budget',
  'weather',
  'calendar',
  'schedule',
  'packing',
  'transport',
  'stats',
])

export function isAdSenseEligibleRoute(routeName: unknown): boolean {
  return typeof routeName === 'string' && ADSENSE_ELIGIBLE_ROUTES.has(routeName)
}

function notifyLoadError(): void {
  hasAdSenseLoadFailed = true
  errorListeners.forEach((listener) => listener())
  errorListeners.clear()
}

/**
 * 僅於瀏覽器環境按需且冪等地將 adsbygoogle.js 注入 <head>，避免全站預先載入。
 * 若腳本因離線或 AdBlock 載入失敗，會觸發 onError 回呼以利元件降級隱藏佔位框。
 */
export function ensureAdSenseScriptLoaded(clientId?: string, onError?: () => void): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return

  if (onError) {
    if (hasAdSenseLoadFailed) {
      onError()
      return
    }
    errorListeners.add(onError)
  }

  const resolvedClientId =
    (clientId && clientId.trim()) ||
    import.meta.env.VITE_GOOGLE_ADSENSE_CLIENT_ID ||
    DEFAULT_ADSENSE_CLIENT_ID

  if (!resolvedClientId) return
  if (document.head.querySelector(ADSENSE_SCRIPT_SELECTOR)) return

  const script = document.createElement('script')
  script.async = true
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(resolvedClientId)}`
  script.crossOrigin = 'anonymous'
  script.dataset.adsenseLoader = 'dynamic'
  script.addEventListener('error', notifyLoadError, { once: true })
  document.head.appendChild(script)
}
