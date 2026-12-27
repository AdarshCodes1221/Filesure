import { normalizeIdentifier } from '../validation/shared'
import type { Row } from '../batch/process'
import { matchesIndustry } from './industry'

export const defaults = { search: '', validity: '', kind: '', duplicates: false }
export type Filters = typeof defaults

export function filterRows(rows: Row[], filters: Filters) {
  const query = normalizeIdentifier(filters.search)
  return rows.filter(row =>
    (!query || row.normalized.includes(query) || matchesIndustry(row, query))
    && (!filters.validity || filters.validity === (row.valid === null ? 'review' : row.valid ? 'valid' : 'invalid'))
    && (!filters.kind || row.kind === filters.kind)
    && (!filters.duplicates || row.duplicate))
}
