/**
 * 朝聖之路日曆與宗教節慶資料健康度稽核工具
 * 用途：
 * 1. 檢驗 src/data/calendar/holidays.ts 中事件 ID 唯一性與年份一致性
 * 2. 檢驗 startDate / endDate 格式合法性與區間正確性
 * 3. 依確定性矩陣驗證 impacts 與 severity 欄位是否完全一致
 * 4. 驗證 waypointIds 是否真實存在於 src/data/routes/*.ts 航點定義中
 *
 * 執行方式：node .agent/skills/camino-calendar-auditor/scripts/audit_calendar.mjs
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const projectRoot = path.resolve(__dirname, '../../../..')
const holidaysPath = path.join(projectRoot, 'src/data/calendar/holidays.ts')
const routeFiles = [
  path.join(projectRoot, 'src/data/routes/frances.ts'),
  path.join(projectRoot, 'src/data/routes/portugues.ts'),
  path.join(projectRoot, 'src/data/routes/norte.ts'),
  path.join(projectRoot, 'src/data/routes/finisterre.ts'),
]

const VALID_SCOPES = ['national-es', 'national-pt', 'regional', 'local', 'pilgrimage']
const VALID_ROUTES = ['frances', 'portugues', 'norte']
const VALID_IMPACTS = ['shop-closed', 'crowd-high', 'booking-critical', 'route-event']
const DATE_REGEX = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/

function extractWaypointIds(files) {
  const ids = new Set()
  const idRegex = /\bid:\s*['"]([^'"]+)['"]/g
  for (const file of files) {
    if (!fs.existsSync(file)) continue
    const content = fs.readFileSync(file, 'utf-8')
    let match
    while ((match = idRegex.exec(content)) !== null) {
      ids.add(match[1])
    }
  }
  return ids
}

function parseCalendarEvents(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`找不到日曆資料檔：${filePath}`)
  }
  const content = fs.readFileSync(filePath, 'utf-8')
  const match = content.match(/export const caminoCalendarEvents[^=]*=\s*(\[[\s\S]*?\n\]);?/)
  if (!match) {
    throw new Error(`無法在 ${filePath} 找到 caminoCalendarEvents 陣列定義`)
  }
  const rawJs = match[1]
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(
      /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`|\bas\s+[A-Za-z0-9_<>]+(?:\[\])?/g,
      (token) => (token.startsWith("'") || token.startsWith('"') || token.startsWith('`') ? token : ''),
    )
  const evaluator = new Function(`return ${rawJs}`)
  return evaluator()
}

function computeExpectedSeverity(impacts) {
  if (impacts.includes('booking-critical')) return 'critical'
  if (impacts.includes('shop-closed') || impacts.includes('crowd-high')) return 'warning'
  return 'info'
}

function main() {
  const validWaypoints = extractWaypointIds(routeFiles)
  const events = parseCalendarEvents(holidaysPath)

  const errors = []
  const seenIds = new Set()

  for (const ev of events) {
    if (!ev.id || typeof ev.id !== 'string') {
      errors.push('發現缺少有效 id 的事件項目')
      continue
    }
    if (seenIds.has(ev.id)) {
      errors.push(`[${ev.id}] 重複的事件 ID`)
    }
    seenIds.add(ev.id)

    if (!DATE_REGEX.test(ev.startDate) || !DATE_REGEX.test(ev.endDate)) {
      errors.push(`[${ev.id}] 日期格式須為 YYYY-MM-DD（目前：${ev.startDate} ~ ${ev.endDate}）`)
    } else if (ev.startDate > ev.endDate) {
      errors.push(`[${ev.id}] startDate (${ev.startDate}) 不可晚於 endDate (${ev.endDate})`)
    } else if (Number(ev.startDate.slice(0, 4)) !== ev.year) {
      errors.push(`[${ev.id}] year (${ev.year}) 與 startDate 年份不一致`)
    }

    if (!VALID_SCOPES.includes(ev.scope)) {
      errors.push(`[${ev.id}] 無效的 scope：${ev.scope}`)
    }

    if (ev.routes !== 'all') {
      if (!Array.isArray(ev.routes) || ev.routes.length === 0) {
        errors.push(`[${ev.id}] routes 須為 'all' 或非空 RouteId 陣列`)
      } else {
        for (const r of ev.routes) {
          if (!VALID_ROUTES.includes(r)) {
            errors.push(`[${ev.id}] 無效的 route ID：${r}`)
          }
        }
      }
    }

    if (!Array.isArray(ev.impacts) || ev.impacts.length === 0) {
      errors.push(`[${ev.id}] impacts 不可為空`)
    } else {
      for (const imp of ev.impacts) {
        if (!VALID_IMPACTS.includes(imp)) {
          errors.push(`[${ev.id}] 無效的 impact：${imp}`)
        }
      }
      const expectedSeverity = computeExpectedSeverity(ev.impacts)
      if (ev.severity !== expectedSeverity) {
        errors.push(
          `[${ev.id}] severity (${ev.severity}) 與判定矩陣不符，依 impacts [${ev.impacts.join(', ')}] 應為 ${expectedSeverity}`,
        )
      }
    }

    if (Array.isArray(ev.waypointIds)) {
      for (const wpId of ev.waypointIds) {
        if (!validWaypoints.has(wpId)) {
          errors.push(`[${ev.id}] 找不到對應航點 waypointId：${wpId}`)
        }
      }
    }

    const requiredTexts = ['title', 'titleEn', 'summary', 'summaryEn', 'pilgrimTip', 'pilgrimTipEn', 'sourceUrl', 'verifiedAt']
    for (const field of requiredTexts) {
      if (!ev[field] || typeof ev[field] !== 'string' || ev[field].trim() === '') {
        errors.push(`[${ev.id}] 缺少必填欄位或內容為空：${field}`)
      }
    }
    if (ev.verifiedAt && !DATE_REGEX.test(ev.verifiedAt)) {
      errors.push(`[${ev.id}] verifiedAt 須為 YYYY-MM-DD（目前：${ev.verifiedAt}）`)
    }
  }

  console.log(`已檢查 ${events.length} 筆朝聖日曆事件（已知航點數：${validWaypoints.size}）。`)
  if (errors.length > 0) {
    console.error(`發現 ${errors.length} 項異常：`)
    for (const err of errors) {
      console.error(`  - ${err}`)
    }
    process.exit(1)
  }
  console.log('所有日曆事件皆通過格式、憑據欄位、矩陣層級與航點關聯檢核。')
}

main()
