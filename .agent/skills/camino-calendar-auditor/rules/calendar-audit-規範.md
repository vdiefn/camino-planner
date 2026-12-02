# Rule 1 - [MUST] 三層官方與朝聖來源交叉查證鐵律 (Three-Tier Source Verification)

- 任何新增或更新的日曆事件，**嚴禁憑記憶填寫日期或推測影響**（特別是每年變動的復活節／聖週 Semana Santa、聖體聖血節與自治區補假）。
- 必須依事件所屬層級，透過官方或一級朝聖來源查證並於 `sourceUrl` 附上可公開檢索之網址、於 `verifiedAt` 填寫實際查證日期（`YYYY-MM-DD`）：
  1. **西班牙國家與自治區層級**：以西班牙官方公報（BOE）《Calendario Laboral》（每年 10 月前後公布隔年清單）為唯一法定準據，涵蓋全國假日與沿途 7 區（`navarra`、`la-rioja`、`castilla-y-leon`、`galicia`、`pais-vasco`、`cantabria`、`asturias`）。
  2. **葡萄牙國家與北部層級**：葡萄牙之路（Porto 至邊境）須獨立核對葡萄牙官方假日（*Feriados Obrigatórios*）與 Porto 地方節慶（如 6/24 São João），不可套用西班牙假日。
  3. **朝聖特定宗教與城鎮大節慶**：須對照 **Oficina del Peregrino**、**Gronze** 或地方市政府（*Ayuntamiento*）官方公告，確認聖年活動、聖週遊行、聖雅各日及大型地方慶典之起訖日。
- **Exception（例外豁免）**：若隔年 BOE 或地方自治區尚未公布個別地方假日（*Festivos Locales*），僅得先行收錄已確定之全國假日與天文／教會既定大節（如聖週、7/25），並於報告中明確標註「地方自治區補假待每年 10 月 BOE 公布後補齊」。

## Good Example

- 2027 年聖週與聖雅各日皆先經查證確認實際日期與來源網址，並依不同國家分開標註 `scope` 與 `sourceUrl`。

```ts
{
  id: 'es-pilgrimage-2027-semana-santa',
  year: 2027,
  startDate: '2027-03-21',
  endDate: '2027-03-28',
  scope: 'pilgrimage',
  routes: 'all',
  impacts: ['shop-closed', 'crowd-high', 'booking-critical', 'route-event'],
  severity: 'critical',
  sourceUrl: 'https://www.boe.es/',
  verifiedAt: '2026-12-02',
}
```

## Bad Example

- 憑記憶以為聖週每年都是 4 月初、或未附上真實來源網址與查證日期即直接寫入資料檔。

```ts
{
  id: 'es-semana-santa-2027',
  year: 2027,
  startDate: '2027-04-01', // 憑印象猜測日期
  endDate: '2027-04-07',
  scope: 'national-es',
  routes: 'all',
  impacts: ['booking-critical'],
  severity: 'critical',
  sourceUrl: '', // 缺乏來源
  verifiedAt: '',
}
```

---

# Rule 2 - [MUST] `impacts` 憑據綁定與 `severity` 確定性判定矩陣 (Evidence-Bound Impacts & Deterministic Severity)

- **`impacts` 憑據綁定**：不得無故同時全選標籤，每個標籤必須對應具體依據：
  - `shop-closed`：該日須為西班牙 BOE 或葡萄牙法定放假日（*Festivo* / *Feriado*）或明確之全國性公休日（影響鄉鎮超市與 Correos 收送）。
  - `booking-critical`：須具 Oficina del Peregrino / Gronze 高峰預警，或當地官方旅遊局針對特定朝聖城鎮的大型慶典住宿警告（如 Pamplona 聖費爾明節、聖週核心日）。
  - `crowd-high`：須符合歷年統計高峰或西班牙連假（*Puente*，假日鄰近週末帶動本地短程朝聖者）。
  - `route-event`：須具備地方政府或教區公告之具體儀式、遊行或聖年活動。
- **`severity` 確定性判定矩陣**（嚴禁主觀跳級或降級）：
  - `critical`：`impacts` 包含 `booking-critical` 時強制判定為 `critical`。
  - `warning`：未包含 `booking-critical`，但包含 `shop-closed` 或 `crowd-high` 時強制判定為 `warning`。
  - `info`：僅包含 `route-event` 時強制判定為 `info`。

## Good Example

- 5/1 勞動節屬於全國法定假日且可能形成連假，具 `shop-closed` 與 `crowd-high` 依據，依矩陣判定為 `warning`；Pamplona 聖費爾明節因具當地搶房事實標記 `booking-critical`，依矩陣判定為 `critical`。

```ts
// 全國法定假日（未達全城無床位，但影響補給與人潮）
impacts: ['shop-closed', 'crowd-high'],
severity: 'warning',

// 特定城鎮搶房大節慶
impacts: ['crowd-high', 'booking-critical', 'route-event'],
severity: 'critical',
```

## Bad Example

- 僅是一般法定假日卻主觀標成 `critical`，或已標註 `booking-critical` 卻只給 `warning`，違反確定性矩陣。

```ts
// 違反矩陣：已有 booking-critical 卻降級為 warning
impacts: ['booking-critical', 'crowd-high'],
severity: 'warning',

// 違反憑據：無搶房預警卻主觀升級為 critical
impacts: ['shop-closed'],
severity: 'critical',
```

---

# Rule 3 - [MUST] 航點關聯精準性與資料結構完整性 (Waypoint Integrity & Schema Completeness)

- **航點字面值校對**：若事件限定特定城鎮（如 `scope: 'local'`），`waypointIds` 必須填入 `src/data/routes/*.ts` 中**實際存在之精確 `id` 字面值**（例如 `'PAMPLONA'`、`'SANTIAGO_DE_COMPOSTELA'`），嚴禁自行拼湊小寫名稱或別名。
- **日期與雙語完整性**：`startDate` 與 `endDate` 皆須為合法 `YYYY-MM-DD` 且 `startDate <= endDate`；所有雙語顯示欄位（`title`/`titleEn`、`summary`/`summaryEn`、`pilgrimTip`/`pilgrimTipEn`）皆不得留空。
- **Exception（例外豁免）**：全國性（`national-es`、`national-pt`）或全路線宗教事件（`pilgrimage`）不限定單一城鎮時，得省略 `waypointIds`。

## Good Example

- 城鎮級事件明確對應路線檔中真實存在的 `'PAMPLONA'` 航點 ID，並限定 `routes: ['frances']`，不會誤報給葡萄牙之路。

```ts
scope: 'local',
routes: ['frances'],
regions: ['navarra'],
waypointIds: ['PAMPLONA'],
```

## Bad Example

- `waypointIds` 使用未經核實的小寫字串 `'pamplona'`，或將只發生在法國之路的城鎮節慶標記為 `routes: 'all'`。

```ts
scope: 'local',
routes: 'all', // 錯誤：會誤報到葡萄牙之路與北方之路
waypointIds: ['pamplona'], // 錯誤：與路線檔大寫 ID 不符
```
