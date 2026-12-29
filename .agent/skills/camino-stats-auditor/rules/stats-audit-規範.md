# Rule 1 - [MUST] 單一權威資料來源原則 (Single Source of Truth)

- 所有年度總人數、各國籍完步人數與資格口徑，一律以西班牙聖地牙哥朝聖者辦公室（Oficina de Acogida al Peregrino）官方網站作為唯一資料依據：
  - **統計數據入口**：`https://oficinadelperegrino.com/en/statistics/`（包含年度 PDF 報告與月份／國籍統計查詢）
  - **完步證書資格規定**：`https://oficinadelperegrino.com/en/pilgrimage/the-compostela/`（包含徒步 100 km／單車 200 km 及海外起步須於西班牙境內完成至少 70 km 規定）
- **嚴禁混用二手來源**：禁止採信第三方旅遊部落格、商業代辦網站或新聞媒體轉載之估算數字覆蓋官方資料，避免結算時間點或統計口徑不一致。
- **Exception（例外豁免）**：若官方網站暫時無法連線或僅釋出年度總數而尚未公布完整國籍 PDF，應於變更報告中明確標註「待官方釋出完整明細」，不得自行推估填補。

## Good Example

- 發現 2025 年西班牙籍人數出現歧異時，直接回溯 `oficinadelperegrino.com/en/statistics/` 年度報告確認官方實數並附註來源 URL，排除二手轉載數字。

```markdown
查證標的：2025 年西班牙籍完步人數（ES）
官方來源：https://oficinadelperegrino.com/en/statistics/
核對結果：官方 2025 年度報告載明 totalPilgrims = 530,987，ES = 228,527。
決策：依官方實數修正 stats.ts，並於變更報告註明官方來源連結。
```

## Bad Example

- 同一查證情境下，直接引用旅遊部落格的近似整百數字或混用不同年份口徑的媒體報導更新 `stats.ts`。

```markdown
查證標的：2025 年西班牙籍完步人數（ES）
來源：某旅遊部落格文章提到「西班牙人約 215,400 名，佔四成左右」
決策：直接將 ES 寫為 215400 覆蓋官方資料，未核對 oficinadelperegrino.com 原始報表。
```

---

# Rule 2 - [MUST] 數值精確度、一致性與防呆校驗 (Precision, Consistency & Sanity Checks)

- **禁止以整百估算值覆蓋實數**：更新 [src/data/stats.ts](../../../src/data/stats.ts) 時，必須保留官方報表之精確整數，不得四捨五入為 `00` 結尾之估算值。
- **加總與結構一致性**：
  - `YEARLY_PILGRIM_STATS` 各年度的 `byCountry` 國家代碼必須存在於 `STATS_COUNTRIES`（ISO 3166-1 alpha-2）。
  - 所有列出的 `byCountry` 人數加總不得超過該年度 `totalPilgrims`（其餘差額由系統自動歸入「其他國家合計」）。
  - 若官方數值較現有紀錄出現異常大幅變動（例如單年總數暴跌超過 50% 或特定大國變成 `0`），必須先視為資料異常並中斷自動寫入，改以人工複核。
- **`isHolyYear` 聖年標記規則**：僅當該年 7 月 25 日為星期日，或經教宗正式頒布延展（如 2021–2022 疫情延展聖年）時，始得標記 `isHolyYear: true`。

## Good Example

- 寫入前先確認所有國家代碼皆在 `STATS_COUNTRIES` 內、數值為官方精確整數，且前 30 大國加總小於 `totalPilgrims`。

```typescript
{
  year: 2025,
  totalPilgrims: 530987,
  byCountry: {
    ES: 228527,
    // ... 其餘各國皆為官方精確整數，總和 <= 530987
  },
}
```

## Bad Example

- 未確認加總是否超過 `totalPilgrims`，或將非聖年標記為 `isHolyYear: true`，甚至使用四捨五入整百數字寫入。

```typescript
{
  year: 2025,
  totalPilgrims: 530987,
  isHolyYear: true, // 錯誤：2025 年 7 月 25 日非星期日
  byCountry: {
    ES: 228500, // 錯誤：擅自四捨五入
  },
}
```

---

# Rule 3 - [SHOULD] 定期自動化排程之通報與寫入邊界 (Automation Schedule Boundary)

- **無異動不觸動檔案**：於定期自動化排程中執行查證時，若官方最新數據與 [src/data/stats.ts](../../../src/data/stats.ts) 完全一致，應直接回報「目前無數據異動，無需更新」，嚴禁對檔案做無意義的格式更動。
- **有異動先通報 Diff**：若偵測到新年度資料釋出或官方歷史數字修正，應優先輸出依 [stats-audit-report.md](../templates/stats-audit-report.md) 產生之差異報告供使用者核對。
- **Exception（例外豁免）**：當使用者於自動化排程指令（Prompt）中明確授予預先更新權限（例如「發現官方更新且通過防呆校驗與測試時，直接更新 `src/data/stats.ts` 並回報 Diff」），得直接執行 `edit_file` 並以驗證結果結案。

## Good Example

- 定期排程執行後發現 `stats.ts` 與官方 2025 年最新數據完全一致，僅回報查證無異動，不更動任何程式碼。

```markdown
【定期稽核結果】2026-02-01
查證範圍：2025 年度統計（對照 https://oficinadelperegrino.com/en/statistics/）
結果：與 src/data/stats.ts 完全一致，無任何數值異動，本次不進行檔案變更。
```

## Bad Example

- 官方數字明明沒有變動，卻重新排序 `byCountry` 或修改註解空行並執行 commit／寫檔，造成無意義的版本噪音。

```markdown
【定期稽核結果】2026-02-01
結果：數字沒變，但我順手幫你把 stats.ts 的欄位順序重排並修改了幾行註解。
```

---

# Rule 4 - [MUST] 網頁導讀文案與資料年份連動原則 (Editorial Content Synchronization)

- 當 [src/data/stats.ts](../../../src/data/stats.ts) 新增了新年度資料（如 2026 年），或既有年度的 `totalPilgrims` 最高紀錄產生異動時，必須同步比對 [zh-TW.ts](../../../src/i18n/locales/zh-TW.ts) 與 [en.ts](../../../src/i18n/locales/en.ts) 中的 `editorial.statsGuide`。
- 稽核報告中**必須一併列出網頁文案的同步檢查結果**（包含標題／副標題的年份區間如 `2019–2025`、歷年最高紀錄年份與總數、以及來源資格規範變動），並明確詢問使用者「是否一併更新網頁導讀內容」。
- 嚴禁只更新 `stats.ts` 數據卻忽略 `editorial.statsGuide` 年份與最高紀錄文字，造成圖表與頁面長文自相矛盾。

## Good Example

- 偵測到 2026 年官方結算釋出（例如總計 575,000 人）時，在稽核報告中同步附上 `editorial.statsGuide` 的年份區間與最高紀錄更新建議，一併詢問使用者是否確認更新。

```markdown
## 4. 網頁內容連動更新建議（i18n）
- **需連動檢查項目**：`editorial.statsGuide` 之年份區間（`2019–2025` ➔ `2019–2026`）與最高紀錄敘述（更新為 2026 年數值）。
- **詢問確認**：請問是否核准同時更新 `src/data/stats.ts` 與中／英文網頁導讀文案（`zh-TW.ts` / `en.ts`）？
```

## Bad Example

- 同一場景下，只報告 `stats.ts` 新增 2026 年數據並請使用者確認寫入，完全沒檢查 `editorial.statsGuide` 還寫著「`2019–2025` 最高紀錄為 530,987 人」。

```markdown
## 2. 數值異動對照表
| 2026 | totalPilgrims | 未收錄 | 575,000 | +575,000 | 新增 2026 年數據 |
（未檢查也未詢問是否同步更新網頁導讀文案，導致圖表顯示 2026、底下文字卻只寫到 2025）
```

