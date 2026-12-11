import { createI18n } from 'vue-i18n'
import { extractLocaleFromPath, type SupportedLocale } from '@/utils/localeRoute'

export type { SupportedLocale }

const STORAGE_KEY = 'camino_locale'
const loadedLocales = new Set<SupportedLocale>()
const loadingPromises = new Map<SupportedLocale, Promise<void>>()

export function getInitialLocale(): SupportedLocale {
  if (typeof window === 'undefined') return 'zh-TW'

  const pathLocale = extractLocaleFromPath(window.location.pathname)
  if (pathLocale === 'en') {
    return 'en'
  }

  // 向下相容舊版 ?lang=en 連結，實際網址重導向交由 router.beforeEach 處理
  const langParam = new URLSearchParams(window.location.search).get('lang')
  if (langParam === 'en' || langParam === 'zh-TW') {
    return langParam
  }

  // URL 為語系唯一真實來源，無 /en 前綴時預設繁體中文，不因 localStorage 覆寫網址語系
  return 'zh-TW'
}

export const i18n = createI18n({
  legacy: false,
  locale: getInitialLocale(),
  fallbackLocale: 'zh-TW',
  messages: {},
})

export async function ensureLocaleLoaded(locale: SupportedLocale): Promise<void> {
  if (loadedLocales.has(locale)) return

  const pending = loadingPromises.get(locale)
  if (pending) return pending

  const task = (async () => {
    const mod =
      locale === 'en'
        ? await import('./locales/en')
        : await import('./locales/zh-TW')
    i18n.global.setLocaleMessage(locale, mod.default)
    loadedLocales.add(locale)
  })().finally(() => {
    loadingPromises.delete(locale)
  })

  loadingPromises.set(locale, task)
  return task
}

export async function setAppLocale(locale: SupportedLocale): Promise<void> {
  try {
    await ensureLocaleLoaded(locale)
  } catch (error) {
    console.error('[i18n] 載入語系檔失敗:', { locale, error })
  }
  if (i18n.global.locale.value !== locale) {
    i18n.global.locale.value = locale
  }
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, locale)
    document.documentElement.lang = locale === 'zh-TW' ? 'zh-Hant-TW' : 'en'
  }
}

// 初始化網頁根標籤語言
if (typeof document !== 'undefined') {
  const current = getInitialLocale()
  document.documentElement.lang = current === 'zh-TW' ? 'zh-Hant-TW' : 'en'
}

export default i18n
