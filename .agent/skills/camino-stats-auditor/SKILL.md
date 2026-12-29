---
name: camino-stats-auditor
description: 當使用者要求「更新朝聖統計」、「核對朝聖人數」、「檢查統計資料」、「年度統計稽核」、維護 src/data/stats.ts，或由定期自動化排程執行統計查證時觸發。專責依據 Oficina del Peregrino 單一官方來源核對與更新各國歷年朝聖人數、聖年標記與統計口徑資料（若需查證庇護所住宿請改用 camino-accommodation-auditor，查證西葡假日與聖年行事曆請改用 camino-calendar-auditor，一般功能開發請改用 base-skill 或 senior-architect-review）。
---

# SOP

## Phase 1 -- 準備與資料完整性初篩
1. READ 呼叫原生 `read_file` 讀取 [base-skill/rules/base-規範.md](../../../../../../.gemini/config/skills/base-skill/rules/base-規範.md) 與 [rules/stats-audit-規範.md](./rules/stats-audit-規範.md)，載入底層核心協定與統計稽核規範。
2. READ 呼叫原生 `read_file` 讀取 [src/types/stats.ts](../../../src/types/stats.ts)、[src/data/stats.ts](../../../src/data/stats.ts)，以及 [zh-TW.ts](../../../src/i18n/locales/zh-TW.ts) 與 [en.ts](../../../src/i18n/locales/en.ts) 中的 `editorial.statsGuide` 區段，確認既有年份範圍、國家代碼清單、數值與網頁導讀文案狀態。
3. DELEGATE 於單一 `run_command` 執行 `npx vitest run src/utils/__tests__/statsHelper.spec.ts tests/data-integrity.spec.ts`，確認基準測試通過。

## Phase 2 -- 官方單一來源查證、報告與寫入驗收
1. THINK 依 [rules/stats-audit-規範.md](./rules/stats-audit-規範.md) 透過 `search_web` 或官方頁面／年度 PDF 查證 `https://oficinadelperegrino.com/en/statistics/` 與 `https://oficinadelperegrino.com/en/pilgrimage/the-compostela/`，比對各年度 `totalPilgrims`、前 30 大來源國明細、`isHolyYear` 與新年度數據，並同步盤點 `editorial.statsGuide`（年份區間與最高紀錄敘述）是否需要連動更新。
2. ASK 依 [templates/stats-audit-report.md](./templates/stats-audit-report.md)（對照 [templates/stats-audit-report.example.md](./templates/stats-audit-report.example.md)）於對話主戰場輸出「年度朝聖統計稽核報告」（含數值 Diff 與網頁內容連動更新建議），一併詢問使用者是否核准寫入資料與更新網頁內容（若查證後無任何數字與文案異動，直接回報無需更新並結束流程；若使用者於對話或自動化指令中已明確預先授權更新，得跳過暫停直接進入下一步）。
3. WRITE 取得授權後，依 [rules/stats-audit-規範.md](./rules/stats-audit-規範.md) 呼叫原生 `edit_file` 更新 [src/data/stats.ts](../../../src/data/stats.ts)，並依使用者核准範圍同步更新 [zh-TW.ts](../../../src/i18n/locales/zh-TW.ts) 與 [en.ts](../../../src/i18n/locales/en.ts) 中的 `editorial.statsGuide`。
4. DELEGATE 於單一 `run_command` 執行 `npx vitest run src/utils/__tests__/statsHelper.spec.ts tests/data-integrity.spec.ts; pnpm build`，確認統計運算與型別建置全部通過。
5. READ 回頭檢核修改後的 [src/data/stats.ts](../../../src/data/stats.ts) 與對應語系檔是否 100% 符合 [rules/stats-audit-規範.md](./rules/stats-audit-規範.md)；若不符合，立即重新修正直至達標。
