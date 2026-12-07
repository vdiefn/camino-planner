import {
  DEFAULT_TREND_COUNTRIES,
  MAX_TREND_COUNTRIES,
  STATS_COUNTRIES,
  TOP_RANKING_LIMIT,
  YEARLY_PILGRIM_STATS,
} from '@/data/stats'
import type {
  CountryMeta,
  CountryTrendSeries,
  CountryYearRankingItem,
  StatsTab,
  YearPilgrimStats,
  YearRankingResult,
} from '@/types/stats'

function extractSingleParam(raw: unknown): string {
  if (Array.isArray(raw)) return String(raw[0] ?? '')
  return raw == null ? '' : String(raw)
}

export function parseStatsTab(raw: unknown): StatsTab {
  const value = extractSingleParam(raw).trim().toLowerCase()
  return value === 'country' ? 'country' : 'year'
}

export function getAvailableYears(statsList: YearPilgrimStats[] = YEARLY_PILGRIM_STATS): number[] {
  return [...statsList].map((item) => item.year).sort((a, b) => a - b)
}

export function parseStatsYear(
  raw: unknown,
  availableYears: number[] = getAvailableYears(),
): number {
  const latestYear = availableYears[availableYears.length - 1] ?? 2025
  const str = extractSingleParam(raw).trim()
  if (!/^\d{4}$/.test(str)) return latestYear
  const parsed = Number(str)
  return availableYears.includes(parsed) ? parsed : latestYear
}

export function parseTrendCountries(
  raw: unknown,
  countriesList: CountryMeta[] = STATS_COUNTRIES,
  maxCount: number = MAX_TREND_COUNTRIES,
  fallback: string[] = DEFAULT_TREND_COUNTRIES,
): string[] {
  const validCodes = new Set(countriesList.map((c) => c.code.toUpperCase()))
  const rawStr = extractSingleParam(raw)
  if (!rawStr.trim()) {
    return [...fallback].filter((c) => validCodes.has(c)).slice(0, maxCount)
  }

  const seen = new Set<string>()
  const result: string[] = []

  for (const part of rawStr.split(',')) {
    const code = part.trim().toUpperCase()
    if (!code || !validCodes.has(code) || seen.has(code)) continue
    seen.add(code)
    result.push(code)
    if (result.length >= maxCount) break
  }

  if (result.length === 0) {
    return [...fallback].filter((c) => validCodes.has(c)).slice(0, maxCount)
  }
  return result
}

export function calculateYoyPct(current: number, previous: number | undefined): number | null {
  if (previous === undefined || previous <= 0) return null
  return Number((((current - previous) / previous) * 100).toFixed(1))
}

export function computeYearRanking(
  targetYear: number,
  statsList: YearPilgrimStats[] = YEARLY_PILGRIM_STATS,
  countriesList: CountryMeta[] = STATS_COUNTRIES,
  topLimit: number = TOP_RANKING_LIMIT,
): YearRankingResult | null {
  const sortedStats = [...statsList].sort((a, b) => a.year - b.year)
  const currentIndex = sortedStats.findIndex((s) => s.year === targetYear)
  if (currentIndex === -1) return null

  const current = sortedStats[currentIndex]
  const previous = currentIndex > 0 ? sortedStats[currentIndex - 1] : undefined
  const countryMap = new Map(countriesList.map((c) => [c.code, c]))

  const allEntries: CountryYearRankingItem[] = Object.entries(current.byCountry)
    .filter(([code, count]) => countryMap.has(code) && typeof count === 'number' && count >= 0)
    .map(([code, count]) => {
      const meta = countryMap.get(code)!
      const prevCount = previous?.byCountry[code]
      const sharePct =
        current.totalPilgrims > 0 ? Number(((count / current.totalPilgrims) * 100).toFixed(2)) : 0
      return {
        rank: 0,
        code,
        nameZh: meta.nameZh,
        nameEn: meta.nameEn,
        count,
        sharePct,
        yoyPct: calculateYoyPct(count, prevCount),
      }
    })
    .sort((a, b) => b.count - a.count)

  allEntries.forEach((item, idx) => {
    item.rank = idx + 1
  })

  const topItems = allEntries.slice(0, topLimit)

  const listedTotal = topItems.reduce((sum, item) => sum + item.count, 0)
  const othersCount = Math.max(0, current.totalPilgrims - listedTotal)
  const othersSharePct =
    current.totalPilgrims > 0
      ? Number(((othersCount / current.totalPilgrims) * 100).toFixed(2))
      : 0

  const spainCount = current.byCountry.ES ?? 0
  const internationalTotal = Math.max(0, current.totalPilgrims - spainCount)
  const internationalSharePct =
    current.totalPilgrims > 0
      ? Number(((internationalTotal / current.totalPilgrims) * 100).toFixed(1))
      : 0

  const topCountry = allEntries[0] ?? null

  return {
    year: current.year,
    totalPilgrims: current.totalPilgrims,
    internationalTotal,
    internationalSharePct,
    topCountryCode: topCountry?.code ?? null,
    topCountryCount: topCountry?.count ?? 0,
    isHolyYear: Boolean(current.isHolyYear),
    noteZh: current.noteZh,
    noteEn: current.noteEn,
    items: topItems,
    othersCount,
    othersSharePct,
  }
}

export function buildCountryTrendSeries(
  codes: string[],
  statsList: YearPilgrimStats[] = YEARLY_PILGRIM_STATS,
  countriesList: CountryMeta[] = STATS_COUNTRIES,
): { years: number[]; series: CountryTrendSeries[] } {
  const sortedStats = [...statsList].sort((a, b) => a.year - b.year)
  const countryMap = new Map(countriesList.map((c) => [c.code, c]))
  const years = sortedStats.map((s) => s.year)

  const series: CountryTrendSeries[] = codes
    .filter((code) => countryMap.has(code))
    .map((code) => {
      const meta = countryMap.get(code)!
      return {
        code,
        nameZh: meta.nameZh,
        nameEn: meta.nameEn,
        data: sortedStats.map((yearItem) => {
          const val = yearItem.byCountry[code]
          return typeof val === 'number' ? val : null
        }),
      }
    })

  return { years, series }
}
