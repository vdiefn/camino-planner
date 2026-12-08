/**
 * 轉義單一 CSV 儲存格（防範 Excel 公式注入，並於含逗號、雙引號或換行時以雙引號包覆）
 */
export function escapeCsvCell(value: string | number): string {
  let str = String(value ?? '')
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

/**
 * 將二維陣列組裝為含 UTF-8 BOM 的 Excel 相容 CSV 字串
 */
export function buildBomCsv(rows: (string | number)[][]): string {
  return '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n')
}

/**
 * 觸發瀏覽器下載 CSV 檔案
 */
export function downloadCsvFile(csvContent: string, fileName: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
