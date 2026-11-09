/**
 * Quotes a CSV value. One starting with = + - @ (or a tab/CR) gets an apostrophe so a spreadsheet shows it as text
 * instead of running it as a formula; names and emails come from users.
 */
export function csvCell(value: string | number | null | undefined): string {
  let text = value === null || value === undefined ? '' : String(value)
  if (text && '=+-@\t\r'.includes(text[0])) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

/** Starts a browser download of the rows as UTF-8 CSV with a BOM so Excel reads Vietnamese correctly. */
export function downloadCsv(filename: string, rows: Array<Array<string | number | null | undefined>>) {
  const content = `﻿${rows.map(row => row.map(csvCell).join(',')).join('\r\n')}`
  saveBlob(filename, new Blob([content], { type: 'text/csv;charset=utf-8' }))
}

export function saveBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
