import { caminoCalendarEvents } from '@/data/calendar/holidays'
import type { CaminoCalendarEvent } from '@/types/calendar'
import type { RouteId } from '@/types/route'

/**
 * 檢查 YYYY-MM-DD 日期是否落於事件起訖區間內（含邊界）
 */
export function isDateInRange(dateStr: string, startDate: string, endDate: string): boolean {
  if (!dateStr) return false
  return dateStr >= startDate && dateStr <= endDate
}

/**
 * 檢查事件是否適用於指定路線（'all' 表示全路線）
 */
export function matchesRoute(
  event: CaminoCalendarEvent,
  routeFilter: RouteId | 'all',
): boolean {
  if (routeFilter === 'all' || event.routes === 'all') {
    return true
  }
  return event.routes.includes(routeFilter)
}

/**
 * 取得指定年月（1-12）與路線篩選下有交集的所有日曆事件（依 startDate 排序）
 */
export function getEventsForMonth(
  year: number,
  month: number,
  routeFilter: RouteId | 'all' = 'all',
): CaminoCalendarEvent[] {
  const mm = String(month).padStart(2, '0')
  const monthStart = `${year}-${mm}-01`
  const monthEnd = `${year}-${mm}-31`

  return caminoCalendarEvents
    .filter((ev) => {
      if (!matchesRoute(ev, routeFilter)) return false
      return ev.endDate >= monthStart && ev.startDate <= monthEnd
    })
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
}

/**
 * 取得指定單日（YYYY-MM-DD）與路線篩選下的所有事件（依嚴重程度排序）
 */
export function getEventsForDate(
  dateStr: string,
  routeFilter: RouteId | 'all' = 'all',
): CaminoCalendarEvent[] {
  const severityRank: Record<CaminoCalendarEvent['severity'], number> = {
    critical: 0,
    warning: 1,
    info: 2,
  }

  return caminoCalendarEvents
    .filter((ev) => matchesRoute(ev, routeFilter) && isDateInRange(dateStr, ev.startDate, ev.endDate))
    .sort((a, b) => severityRank[a.severity] - severityRank[b.severity])
}

/**
 * 取得單日行程階段（StageCard）實際會受到影響的日曆事件：
 * 若事件限定特定航點（waypointIds），僅當該日抵達（或停留）航點符合時才回傳，避免誤報。
 */
export function getEventsForStage(
  routeId: RouteId,
  dateStr: string,
  endWaypointId?: string,
): CaminoCalendarEvent[] {
  const dateEvents = getEventsForDate(dateStr, routeId)
  return dateEvents.filter((ev) => {
    if (!ev.waypointIds || ev.waypointIds.length === 0) return true
    if (!endWaypointId) return false
    return ev.waypointIds.includes(endWaypointId)
  })
}

export interface ItineraryCalendarMatch {
  dayIndex: number
  date: string
  event: CaminoCalendarEvent
}

/**
 * 彙整整趟行程中所有撞期的假日與節慶事件
 */
export function summarizeItineraryEvents(
  routeId: RouteId,
  stages: Array<{ dayIndex: number; date: string; endWaypointId: string }>,
): ItineraryCalendarMatch[] {
  const matches: ItineraryCalendarMatch[] = []
  for (const stage of stages) {
    const dayEvents = getEventsForStage(routeId, stage.date, stage.endWaypointId)
    for (const event of dayEvents) {
      matches.push({
        dayIndex: stage.dayIndex,
        date: stage.date,
        event,
      })
    }
  }
  return matches
}
