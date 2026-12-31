import type { BudgetExportMeta } from '@/types/budget'
import {
  formatHomeCurrency,
  resolveExportHomeContext,
} from '@/utils/budgetCalculator'

/**
 * 產生供通訊軟體（LINE / 備忘錄）分享之極簡預算清單
 * 格式抗破版、無長折線、資訊分層清晰，支援所選結算本幣與歐元雙幣對照
 */
export function generateBudgetTextChecklist(
  meta: BudgetExportMeta,
  locale: string = 'zh-TW'
): string {
  const {
    isEn,
    homeCurrency,
    homeRate,
    isEurOnly,
    fixedHome,
    flightHome,
    gearHome,
    insHome,
    dailyHome,
    transitHome,
    emergencyHome,
    localHome,
    grandTotalHome,
  } = resolveExportHomeContext(meta, locale)

  const fmtHome = (amount: number) => formatHomeCurrency(amount, homeCurrency)

  const lines: string[] = []

  if (isEn) {
    lines.push('[Camino de Santiago · Budget Breakdown Sheet]')
    lines.push(`Route: ${meta.routeName} ｜ Planned Days: ${meta.totalDays} days`)
    lines.push(
      isEurOnly
        ? `Budget Style: ${meta.personaName}`
        : `Budget Style: ${meta.personaName} ｜ Rate: 1 EUR ≈ ${homeRate} ${homeCurrency}`
    )
    lines.push('')
    lines.push('----------------------------------------')
    lines.push('[Budget Breakdown]')
    lines.push('')

    // 1. Pre-trip Fixed Expenses
    lines.push(`1. Pre-trip Fixed Expenses: ~${fmtHome(fixedHome)}`)
    lines.push(`  · Round-trip Flights: ${fmtHome(flightHome)}`)
    lines.push(`  · Gear & Clothing: ${fmtHome(gearHome)}`)
    lines.push(`  · Travel Insurance & eSIM: ${fmtHome(insHome)}`)
    lines.push('')

    // 2. Daily Walking Expenses
    const dailyAvgStr = meta.dailyAvgEur.toFixed(2)
    lines.push(`2. Daily Walking Expenses (${meta.totalDays} days, ~€${dailyAvgStr}/day):`)
    lines.push(
      isEurOnly
        ? `  Subtotal: ~€${meta.totalDailyWalkingEur.toFixed(2)}`
        : `  Subtotal: ~€${meta.totalDailyWalkingEur.toFixed(2)} (~${fmtHome(dailyHome)})`
    )
    lines.push(`  · Lodging / Bed: €${meta.lodgingTotalEur.toFixed(2)}`)
    lines.push(`  · Meals & Food: €${meta.foodTotalEur.toFixed(2)}`)
    lines.push(`  · Laundry & Sundries: €${meta.laundryTotalEur.toFixed(2)}`)
    if (meta.luggageTotalEur > 0) {
      lines.push(`  · Luggage Transfer: €${meta.luggageTotalEur.toFixed(2)}`)
    }
    lines.push('')

    // 3. Transit
    lines.push(
      isEurOnly
        ? `3. Trailhead & Return Transit: ~€${meta.transitTotalEur.toFixed(2)}`
        : `3. Trailhead & Return Transit: ~€${meta.transitTotalEur.toFixed(2)} (~${fmtHome(transitHome)})`
    )
    lines.push('')

    // 4. Emergency Fund
    lines.push(
      isEurOnly
        ? `4. Emergency Contingency Fund: ~€${meta.emergencyFundEur.toFixed(2)}`
        : `4. Emergency Contingency Fund: ~€${meta.emergencyFundEur.toFixed(2)} (~${fmtHome(emergencyHome)})`
    )
    lines.push('----------------------------------------')
    lines.push('')

    // Summary
    lines.push(`[Total Estimated Expenses (${homeCurrency})]`)
    lines.push(
      isEurOnly
        ? `  · On-Trail Expenses: ~€${meta.totalEur.toFixed(2)}`
        : `  · On-Trail Expenses: ~€${meta.totalEur.toFixed(2)} (~${fmtHome(localHome)})`
    )
    lines.push(`  · Pre-trip Fixed: ~${fmtHome(fixedHome)}`)
    lines.push(`  · Grand Total: ~${fmtHome(grandTotalHome)}`)
    lines.push('')
    lines.push('Buen Camino! Wishing you a peaceful journey.')

    return lines.join('\n')
  }

  lines.push('【聖雅各朝聖之路 · 行程花費預算表】')
  lines.push(`路線：${meta.routeName} ｜ 規劃天數：${meta.totalDays} 天`)
  lines.push(
    isEurOnly
      ? `預算風格：${meta.personaName}`
      : `預算風格：${meta.personaName} ｜ 參考匯率：1 EUR ≈ ${homeRate} ${homeCurrency}`
  )
  lines.push('')
  lines.push('----------------------------------------')
  lines.push('【預算明細】')
  lines.push('')

  // 一、行前固定支出
  lines.push(`一、行前固定支出：約 ${fmtHome(fixedHome)}`)
  lines.push(`  · 來回機票：${fmtHome(flightHome)}`)
  lines.push(`  · 裝備增補採購：${fmtHome(gearHome)}`)
  lines.push(`  · 申根保險與網卡：${fmtHome(insHome)}`)
  lines.push('')

  // 二、徒步路上開銷
  const dailyAvgStr = meta.dailyAvgEur.toFixed(2)
  lines.push(`二、徒步路上每日開銷（共 ${meta.totalDays} 天，日均約 €${dailyAvgStr}）：`)
  lines.push(
    isEurOnly
      ? `  小計：約 €${meta.totalDailyWalkingEur.toFixed(2)}`
      : `  小計：約 €${meta.totalDailyWalkingEur.toFixed(2)} (約 ${fmtHome(dailyHome)})`
  )
  lines.push(`  · 庇護所住宿：€${meta.lodgingTotalEur.toFixed(2)}`)
  lines.push(`  · 三餐飲食補給：€${meta.foodTotalEur.toFixed(2)}`)
  lines.push(`  · 洗衣日常雜支：€${meta.laundryTotalEur.toFixed(2)}`)
  if (meta.luggageTotalEur > 0) {
    lines.push(`  · 行李托運服務：€${meta.luggageTotalEur.toFixed(2)}`)
  }
  lines.push('')

  // 三、前後接駁交通
  lines.push(
    isEurOnly
      ? `三、前後跨國接駁交通：約 €${meta.transitTotalEur.toFixed(2)}`
      : `三、前後跨國接駁交通：約 €${meta.transitTotalEur.toFixed(2)} (約 ${fmtHome(transitHome)})`
  )
  lines.push('')

  // 四、突發應急金
  lines.push(
    isEurOnly
      ? `四、突發應急預備金：約 €${meta.emergencyFundEur.toFixed(2)}`
      : `四、突發應急預備金：約 €${meta.emergencyFundEur.toFixed(2)} (約 ${fmtHome(emergencyHome)})`
  )
  lines.push('----------------------------------------')
  lines.push('')

  // 總計
  lines.push(isEurOnly ? '【預估總花費 (EUR)】' : `【預估總花費（${homeCurrency}／EUR 對照）】`)
  lines.push(
    isEurOnly
      ? `  · 歐洲當地開銷：約 €${meta.totalEur.toFixed(2)}`
      : `  · 歐洲當地開銷：約 €${meta.totalEur.toFixed(2)} (換算約 ${fmtHome(localHome)})`
  )
  lines.push(`  · 行前固定支出：約 ${fmtHome(fixedHome)}`)
  lines.push(`  · 全程預估總額：約 ${fmtHome(grandTotalHome)}`)
  lines.push('')
  lines.push('Buen Camino! 祝朝聖之路行前準備順利平安')

  return lines.join('\n')
}
