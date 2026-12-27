import type { Row } from '../batch/process'
import { industryDescription } from './industry'
import { fields } from './fields'

const headers = [
  'Line', 'Original identifier', 'Normalized identifier', 'Format', 'Validity',
  'Entity type', 'Listing', 'State or registry', 'Incorporation year', 'Company type',
  'Industry code', 'Registration number', 'Duplicate', 'First line', 'Errors', 'Industry description',
]

// CSV has no native text type. Quote every cell and protect formula starters,
// including full-width variants hidden behind spaces or control characters.
export function csvCell(value: string) {
  const hazardous = /^[\s\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}]*[=+@\-＝＋＠－]/u.test(value) || /^[\t\n\r]/.test(value)
  return '"' + (hazardous ? "'" : '') + value.replaceAll('"', '""') + '"'
}

export function toCsv(rows: Row[]) {
  const records = rows.map(row => {
    const data = fields(row)
    const diagnostics = row.errors.map(error => error.message)
    if (row.kind === 'CIN' && row.warning) diagnostics.push('Review: ' + row.warning.message)
    return [
      String(row.line), row.original, row.normalized, row.kind, row.valid === null ? 'Review' : row.valid ? 'Valid' : 'Invalid',
      data.entity, data.listing, data.state, data.year, data.type, data.industry, data.registration,
      row.duplicate ? 'Yes' : 'No', String(row.firstLine), diagnostics.join(' | '),
      industryDescription(row),
    ]
  })
  return [headers, ...records].map(record => record.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

export function downloadCsv(rows: Row[], filtered: boolean) {
  const blob = new Blob(['\uFEFF', toCsv(rows)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  try {
    const link = document.createElement('a')
    link.href = url
    link.download = `identifiers-${filtered ? 'filtered' : 'all'}.csv`
    link.click()
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}
