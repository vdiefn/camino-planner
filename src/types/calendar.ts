import type { RouteId } from './route'

/**
 * 假日或節慶影響範圍層級
 */
export type CalendarScope =
  | 'national-es'
  | 'national-pt'
  | 'regional'
  | 'local'
  | 'pilgrimage'

/**
 * 朝聖路線沿途所屬自治區與葡萄牙北部區域代碼
 */
export type CaminoRegionId =
  | 'navarra'
  | 'la-rioja'
  | 'castilla-y-leon'
  | 'galicia'
  | 'pais-vasco'
  | 'cantabria'
  | 'asturias'
  | 'pt-north'

/**
 * 對朝聖者的實質影響標籤（須有官方或朝聖統計依據始得標示）
 */
export type CalendarImpact =
  | 'shop-closed'
  | 'crowd-high'
  | 'booking-critical'
  | 'route-event'

/**
 * 視覺與排程警示等級（由 impacts 與影響程度依確定性矩陣推導）
 */
export type CalendarSeverity = 'info' | 'warning' | 'critical'

/**
 * 朝聖之路假日與宗教節慶資料介面
 */
export interface CaminoCalendarEvent {
  id: string
  year: number
  startDate: string
  endDate: string
  scope: CalendarScope
  routes: RouteId[] | 'all'
  regions?: CaminoRegionId[]
  waypointIds?: string[]
  impacts: CalendarImpact[]
  severity: CalendarSeverity
  title: string
  titleEn: string
  summary: string
  summaryEn: string
  pilgrimTip: string
  pilgrimTipEn: string
  sourceUrl: string
  verifiedAt: string
}
