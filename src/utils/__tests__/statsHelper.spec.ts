import { describe, expect, it } from 'vitest'
import {
  buildCountryTrendSeries,
  calculateYoyPct,
  computeYearRanking,
  parseStatsTab,
  parseStatsYear,
  parseTrendCountries,
} from '@/utils/statsHelper'
import type { CountryMeta, YearPilgrimStats } from '@/types/stats'

const MOCK_COUNTRIES: CountryMeta[] = [
  { code: 'ES', nameZh: '西班牙', nameEn: 'Spain' },
  { code: 'US', nameZh: '美國', nameEn: 'United States' },
  { code: 'IT', nameZh: '義大利', nameEn: 'Italy' },
  { code: 'DE', nameZh: '德國', nameEn: 'Germany' },
  { code: 'PT', nameZh: '葡萄牙', nameEn: 'Portugal' },
  { code: 'FR', nameZh: '法國', nameEn: 'France' },
  { code: 'TW', nameZh: '台灣', nameEn: 'Taiwan' },
]

const MOCK_STATS: YearPilgrimStats[] = [
  {
    year: 2023,
    totalPilgrims: 1000,
    byCountry: { ES: 400, US: 200, IT: 100, DE: 50, PT: 40, FR: 30, TW: 0 },
  },
  {
    year: 2024,
    totalPilgrims: 1200,
    byCountry: { ES: 480, US: 250, IT: 120, DE: 80, PT: 60, FR: 40, TW: 10 },
  },
]

describe('statsHelper 朝聖人數統計運算與邊界防呆測試', () => {
  it('TC-01: parseStatsTab 與 parseStatsYear 應對無效參數安全降級回預設值', () => {
    expect(parseStatsTab('country')).toBe('country')
    expect(parseStatsTab('COUNTRY')).toBe('country')
    expect(parseStatsTab('invalid')).toBe('year')
    expect(parseStatsTab(undefined)).toBe('year')

    const years = [2023, 2024, 2025]
    expect(parseStatsYear('2024', years)).toBe(2024)
    expect(parseStatsYear('1999', years)).toBe(2025)
    expect(parseStatsYear('abc', years)).toBe(2025)
    expect(parseStatsYear(undefined, years)).toBe(2025)
  })

  it('TC-02: parseTrendCountries 應過濾無效代碼、去重並截斷最多 5 國，空值時退回預設值', () => {
    const parsed = parseTrendCountries(
      'es,TW,INVALID,tw,US,DE,FR,IT',
      MOCK_COUNTRIES,
      5,
      ['ES', 'US', 'IT'],
    )
    expect(parsed).toEqual(['ES', 'TW', 'US', 'DE', 'FR'])

    expect(parseTrendCountries(undefined, MOCK_COUNTRIES, 5, ['ES', 'US', 'IT'])).toEqual([
      'ES',
      'US',
      'IT',
    ])
    expect(parseTrendCountries('INVALID,NOPE', MOCK_COUNTRIES, 5, ['ES', 'US', 'IT'])).toEqual([
      'ES',
      'US',
      'IT',
    ])
  })

  it('TC-03: computeYearRanking 應正確排序並對帳「其他國家」人數', () => {
    const result = computeYearRanking(2024, MOCK_STATS, MOCK_COUNTRIES, 3)
    expect(result).not.toBeNull()
    expect(result!.items.map((i) => i.code)).toEqual(['ES', 'US', 'IT'])
    expect(result!.items[0].rank).toBe(1)
    expect(result!.items[2].rank).toBe(3)
    // 1200 - (480 + 250 + 120) = 350
    expect(result!.othersCount).toBe(350)
  })

  it('TC-04: calculateYoyPct 在前一年為 0 或缺值時應回傳 null，不產生 NaN 或 Infinity', () => {
    expect(calculateYoyPct(10, 0)).toBeNull()
    expect(calculateYoyPct(10, undefined)).toBeNull()
    expect(calculateYoyPct(250, 200)).toBe(25)
  })

  it('TC-05: buildCountryTrendSeries 應依年份升冪組裝多國序列', () => {
    const trend = buildCountryTrendSeries(['ES', 'TW'], MOCK_STATS, MOCK_COUNTRIES)
    expect(trend.years).toEqual([2023, 2024])
    expect(trend.series).toHaveLength(2)
    expect(trend.series[0].data).toEqual([400, 480])
    expect(trend.series[1].data).toEqual([0, 10])
  })
})
