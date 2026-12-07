export interface CountryMeta {
  code: string
  nameZh: string
  nameEn: string
}

export interface YearPilgrimStats {
  year: number
  totalPilgrims: number
  isHolyYear?: boolean
  noteZh?: string
  noteEn?: string
  byCountry: Record<string, number>
}

export type StatsTab = 'year' | 'country'

export type SortField = 'count' | 'share' | 'yoy'
export type SortOrder = 'asc' | 'desc'

export interface CountryYearRankingItem {
  rank: number
  code: string
  nameZh: string
  nameEn: string
  count: number
  sharePct: number
  yoyPct: number | null
}

export interface YearRankingResult {
  year: number
  totalPilgrims: number
  internationalTotal: number
  internationalSharePct: number
  topCountryCode: string | null
  topCountryCount: number
  isHolyYear: boolean
  noteZh?: string
  noteEn?: string
  items: CountryYearRankingItem[]
  othersCount: number
  othersSharePct: number
}

export interface CountryTrendSeries {
  code: string
  nameZh: string
  nameEn: string
  data: (number | null)[]
}
