import { describe, expect, it } from 'vitest'
import { countIdentifiers, processBatch } from './process'

const cin = 'L65993PN2007PLC130076'
const run = (input: string) => processBatch(input, 2026)

describe('batch input', () => {
  it.each(['', '\r\n \t\r  \n\n', '\u00a0'])('ignores empty lines %j', input => {
    expect(countIdentifiers(input)).toBe(0)
    expect(run(input)).toEqual({ rows: [], summary: {
      total: 0, review: 0, valid: 0, invalid: 0, companies: 0, llps: 0, unknown: 0, duplicates: 0,
    } })
  })

  it('preserves physical line numbers, text and zeroes across mixed line endings', () => {
    const input = '\r\n  aac-0001 \r \n' + cin + '\r\n\t\raac-0001'
    const { rows } = run(input)
    expect(countIdentifiers(input)).toBe(3)
    expect(rows.map(r => r.line)).toEqual([2, 4, 6])
    expect(rows[0]).toMatchObject({ original: '  aac-0001 ', normalized: 'AAC-0001', duplicate: false })
    expect(rows[2]).toMatchObject({ duplicate: true, firstLine: 2 })
  })

  it('counts only later occurrences, regardless of validity', () => {
    const input = [cin, ' '+cin.toLowerCase(), cin, 'AAA-12X4', 'aaa-12x4 ', 'xyz', 'XYZ', 'AAA-0001'].join('\n')
    const { summary, rows } = run(input)
    expect(summary).toEqual({ total: 8, review: 0, valid: 4, invalid: 4, duplicates: 4, companies: 3, llps: 3, unknown: 2 })
    expect(rows.map(r => r.firstLine)).toEqual([1,1,1,4,4,6,6,8])
    expect(rows.filter(r => r.duplicate).map(r => r.line)).toEqual([2,3,5,7])
  })

  it('never collapses internal errors or Unicode lookalikes', () => {
    const { rows } = run('ABC-1234\nABC–1234\nABC 1234\nABC-１２３４\nABı-1234\nABI-1234')
    expect(rows.map(r => r.valid)).toEqual([true,false,false,false,false,true])
    expect(rows.every(r => !r.duplicate)).toBe(true)
  })

  it.each([
    [cin.slice(1), 'CIN', 'identifier'], [cin.slice(0,-1), 'CIN', 'identifier'],
    [cin + '1', 'CIN', 'identifier'], ['L65993 PN2007PLC130076', 'CIN', 'identifier'],
    ['X65993ZZ9999PLC130076', 'CIN', 'listing'], ['L65993PN2007XYZ130076', 'CIN', 'companyType'],
    ['U00000DL2000PTC10849!', 'CIN', 'registration'], ['L65A93PN2007PLC130076','CIN','industry'],
    ['AAA1234','LLPIN','hyphen'], ['AAA-12X4','LLPIN','suffix'], ['1AB-1234','LLPIN','prefix'],
    ['AAA-123','LLPIN','identifier'], ['AA-1234','LLPIN','prefix'], ['AAA_1234','LLPIN','hyphen'],
    ['AA💡-1234','LLPIN','prefix'], ['AAA-','LLPIN','suffix'],
  ])('routes %s to field diagnostics', (input, kind, field) => {
    const row = run(input).rows[0]!
    expect(row).toMatchObject({ kind, valid: false })
    expect(row.errors.map(error => error.field)).toContain(field)
  })

  it('preserves the family through single CIN insertions, deletions and replacements', () => {
    for (let i = 0; i < cin.length; i++) {
      const left = cin.slice(0, i)
      const right = cin.slice(i + 1)
      for (const input of [left + right, left + '!' + right, left + '!' + cin.slice(i)]) {
        expect(run(input).rows[0], input).toMatchObject({ kind: 'CIN', valid: false })
      }
    }
  })

  it.each(['random text','not-an-id','ABCDE1234F','27ABCDE1234F1Z5','12345678','123456789012345678901',
    'this is a random line', 'HELLO-THERE','<script>alert(1)</script>', 'U12345678901234567890',
  ])('rejects unrelated %j', value => {
    expect(run(value).rows[0]).toMatchObject({ valid: false, kind: 'Unknown', errors: [{ code: 'unsupported' }] })
  })

  it('retains a very long row without losing the next one', () => {
    const long = 'x'.repeat(150000)
    const { rows } = run(long + '\n' + cin)
    expect(rows[0]).toMatchObject({ kind: 'Unknown', original: long })
    expect(rows[1]?.valid).toBe(true)
  })

  it.each([100, 1000, 10000])('checks %i mixed identifiers', size => {
    const input = Array.from({ length: size / 5 }, (_, i) =>
      [cin, 'ABC-' + String(i).padStart(4, '0'), 'AAA-12X4', 'X65993ZZ9999PLC130076', 'unknown'].join('\n')
    ).join('\n')
    const start = performance.now()
    const { summary, rows } = run(input)
    console.info(size, 'rows in', (performance.now() - start).toFixed(2), 'ms')
    expect(summary).toEqual({ total: size, review: 0, valid: size * 0.4, invalid: size * 0.6,
      companies: size * 0.4, llps: size * 0.4, unknown: size / 5, duplicates: size * 0.8 - 4 })
    expect(countIdentifiers(input)).toBe(size)
    expect(rows.at(-1)?.line).toBe(size)
  })
})
