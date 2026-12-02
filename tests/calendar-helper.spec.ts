import { describe, it, expect } from 'vitest'
import {
  getEventsForMonth,
  getEventsForDate,
  getEventsForStage,
  summarizeItineraryEvents,
} from '../src/utils/calendarHelper'

describe('朝聖日曆查詢與排程比對工具 (calendarHelper)', () => {
  it('依路線篩選時，法國之路不應出現葡萄牙專屬假日，葡萄牙之路應出現', () => {
    const francesJune = getEventsForMonth(2027, 6, 'frances')
    const portuguesJune = getEventsForMonth(2027, 6, 'portugues')

    expect(francesJune.some((e) => e.id === 'pt-nat-2027-0610')).toBe(false)
    expect(portuguesJune.some((e) => e.id === 'pt-nat-2027-0610')).toBe(true)
    expect(portuguesJune.some((e) => e.id === 'pt-loc-2027-0624-porto')).toBe(true)
  })

  it('跨日節慶區間（如 2027 聖週與奔牛節）應在區間內每天皆可查詢', () => {
    const sanFerminMid = getEventsForDate('2027-07-10', 'frances')
    expect(sanFerminMid.some((e) => e.id === 'es-loc-2027-0706-pamplona')).toBe(true)

    const semanaSantaMid = getEventsForDate('2027-03-25', 'norte')
    expect(semanaSantaMid.some((e) => e.id === 'es-pilgrimage-2027-semana-santa')).toBe(true)
  })

  it('單日行程比對（getEventsForStage）應僅在抵達對應航點時觸發城鎮專屬節慶', () => {
    // 7/10 在法國之路但不經過 Pamplona（例如在 Burgos）不應觸發奔牛節警告
    const atBurgos = getEventsForStage('frances', '2027-07-10', 'BURGOS')
    expect(atBurgos.some((e) => e.id === 'es-loc-2027-0706-pamplona')).toBe(false)

    // 7/10 抵達 PAMPLONA 應觸發奔牛節 critical 警告
    const atPamplona = getEventsForStage('frances', '2027-07-10', 'PAMPLONA')
    expect(atPamplona.some((e) => e.id === 'es-loc-2027-0706-pamplona')).toBe(true)
    expect(atPamplona[0]?.severity).toBe('critical')
  })

  it('彙整整趟行程撞期事件應正確回傳對應天數與事件', () => {
    const matches = summarizeItineraryEvents('frances', [
      { dayIndex: 1, date: '2027-07-24', endWaypointId: 'ARCA_O_PEDROUZO' },
      { dayIndex: 2, date: '2027-07-25', endWaypointId: 'SANTIAGO_DE_COMPOSTELA' },
    ])

    expect(matches.length).toBe(1)
    expect(matches[0]?.dayIndex).toBe(2)
    expect(matches[0]?.event.id).toBe('es-pilgrimage-2027-0725-santiago')
  })
})
