---
name: camino-calendar-auditor
description: 當使用者要求「更新朝聖日曆」、「核對西班牙假日」、「核對葡萄牙假日」、「檢查宗教節慶」、「驗證聖年活動」或維護 src/data/calendar/holidays.ts 時觸發。專責執行西班牙與葡萄牙官方假日及朝聖宗教節慶之三層交叉查證、憑據標註與資料完整性檢核（若需查證庇護所住宿請改用 camino-accommodation-auditor，一般程式碼修改或元件開發請改用 base-skill 或 senior-architect-review）。
---

# SOP

## Phase 1 -- 準備與資料健康度初篩
1. READ 呼叫原生 `read_file` 讀取 [base-skill/rules/base-規範.md](../../../../../../.gemini/config/skills/base-skill/rules/base-規範.md) 與 [rules/calendar-audit-規範.md](./rules/calendar-audit-規範.md)，載入底層核心協定與三層日曆稽核規範。
2. READ 呼叫原生 `read_file` 讀取 [src/types/calendar.ts](../../../src/types/calendar.ts) 與 [src/data/calendar/holidays.ts](../../../src/data/calendar/holidays.ts) 目標年份區段，確認既有資料範圍。
3. DELEGATE 於單一 `run_command` 執行 [scripts/audit_calendar.mjs](./scripts/audit_calendar.mjs)，預先排查 ID 重複、日期區間倒置、`severity` 違反判定矩陣或無效 `waypointIds` 關聯。

## Phase 2 -- 三層交叉查證、變更報告與寫入驗收
1. THINK 依 [rules/calendar-audit-規範.md](./rules/calendar-audit-規範.md) 透過 `search_web` 逐項完成西班牙官方公報（BOE）、葡萄牙官方假日與朝聖宗教組織（Oficina del Peregrino / Gronze / 地方市政公告）三層交叉查證，嚴格依憑據標示 `impacts` 與推導 `severity`，並核對 `waypointIds` 精確字面值。
2. ASK 查證完畢後，依使用者雙軌權限規範於對話主戰場輸出單一份「年度日曆變更報告」（含新增、修正、來源 URL 與 `severity` 判定理由），等待使用者確認核准（若使用者已於對話中明確授權直接更新，得跳過暫停直接進入下一步）。
3. WRITE 取得授權後，依 [rules/calendar-audit-規範.md](./rules/calendar-audit-規範.md) 呼叫原生 `edit_file` 更新 [src/data/calendar/holidays.ts](../../../src/data/calendar/holidays.ts)。
4. DELEGATE 於單一 `run_command` 執行 `node .agent/skills/camino-calendar-auditor/scripts/audit_calendar.mjs`（若專案測試含日曆資料檢驗則一併以 `;` 串接 `npx vitest run`），確認全部通過。
5. READ 回頭檢核修改後的 [src/data/calendar/holidays.ts](../../../src/data/calendar/holidays.ts) 是否 100% 符合 [rules/calendar-audit-規範.md](./rules/calendar-audit-規範.md)；若不符合，立即修正直至達標。
