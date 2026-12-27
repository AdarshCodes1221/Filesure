import { expect, it } from 'vitest'
import { countIdentifiers, processBatch } from './process'
import { defaults, filterRows } from '../results/filter'
import { toCsv } from '../results/csv'
import { removeInvisible, visibleText } from '../validation/shared'

const cin = 'L22210MH1995PLC084781'

it.each(['\u200b', '\u200c', '\u200d', '\u2060', '\ufeff', '\u202e', '\ufe0f'])(
  'keeps and identifies hidden characters %j, including at the edges', char => {
    const values = [char + cin, cin + char, 'AA' + char + 'C-9147', char, 'AAC-9147', cin]
    const input = values.join('\n')
    const { rows } = processBatch(input, 2026)
    expect(countIdentifiers(input)).toBe(6)
    expect(rows.map(row => row.kind)).toEqual(['CIN', 'CIN', 'LLPIN', 'Unknown', 'LLPIN', 'CIN'])
    for (const [i, row] of rows.slice(0, 4).entries()) {
      expect(row).toMatchObject({ normalized: values[i], original: values[i], valid: false,
        errors: [{ code: 'invisible', position: [1, 22, 3, 1][i] }] })
      expect(visibleText(row.original)).toContain('[U+')
    }
    expect(rows.every(row => !row.duplicate)).toBe(true)
    const cleaned = processBatch(removeInvisible(input), 2026)
    expect(cleaned.summary).toMatchObject({ total: 5, valid: 5, duplicates: 3 })
    expect(cleaned.rows.at(-1)?.line).toBe(6)
  },
)

it('separates review from invalid, including duplicates, filters and CSV', () => {
  const list = [cin, cin.replace('MH','ZZ'), cin.replace('MH','zz'),
    cin.replace('MH','M1'), cin.replace('MH1995','ZZ1000')]
  const { rows, summary } = processBatch(list.join('\n'), 2026)
  expect(summary).toMatchObject({ total: 5, review: 2, valid: 1, invalid: 2, duplicates: 1 })
  for (const [validity, lines] of Object.entries({ valid: [1], review: [2, 3], invalid: [4, 5] })) {
    expect(filterRows(rows, { ...defaults, validity }).map(row => row.line)).toEqual(lines)
  }
  expect(rows[4]).toMatchObject({ valid: false, errors: [{ code: 'early' }], warning: { field: 'registry' } })
  expect(toCsv(rows).split('\r\n')[2]).toMatch(/"Review".*"ZZ".*Review: Registry code ""ZZ""/)
})
