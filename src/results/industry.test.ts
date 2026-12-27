import { expect, it } from 'vitest'
import { processBatch } from '../batch/process'
import classes from '../reference/industryClasses.json'
import codes from '../reference/industryCodes.json'
import { industryFor, industryDescription } from './industry'
import { defaults, filterRows } from './filter'
import { toCsv } from './csv'

const cin = (code: string, year = '2000') => 'U' + code + 'DL' + year + 'PTC000001'
const batch = (values: string[]) => processBatch(values.join('\n'), 2026)
const row = (code: string, year?: string) => batch([cin(code, year)]).rows[0]!

it('covers every exact five-digit key and all printed variants with a localized label', () => {
  const old = Object.keys(codes['2004'])
  const next = Object.keys(codes['2008'])
  const keys = new Set([...old, ...next])
  expect([old.length, Object.keys(codes['2004A']).length, next.length, keys.size]).toEqual([1184, 7, 1304, 2343])
  const rows = batch([...keys].map(k => cin(k))).rows
  const matches = rows.flatMap(r => industryFor(r)!.matches)
  expect(matches).toHaveLength(2495)
  expect(matches.every(m => m.english.trim() && /[अ-ह]/.test(m.hi))).toBe(true)
  expect([...keys].every(k => /^[0-9]{5}$/.test(k))).toBe(true)
})

it('reads positions 2 to 6 from the existing decoded value and preserves leading zeroes', () => {
  const r = batch(['  u01302dl2000ptc000001 ']).rows[0]!
  expect(r.details).toMatchObject({ industryCode: '01302' })
  expect(industryFor(r)).toMatchObject({ code: '01302', matches: [{ edition: '2008', english: expect.stringContaining('tree nurseries') }] })
})

it('reports edition matches independent of the incorporation year', () => {
  expect(industryDescription(row('65993', '2026'))).toContain('NIC-2004: Non-operating financial holding companies')
  expect(industryDescription(row('62011', '1950'))).toContain('NIC-2008: Writing')
  expect(industryFor(row('62011', '1950'))).toEqual(industryFor(row('62011', '2026')))
  expect(industryDescription(row('01611'))).toContain('harvesting')
})

it('keeps distinct meanings and same-edition variants visible', () => {
  const shared = industryFor(row('01111'))!
  expect(shared.notice).toBe('multiple')
  expect(shared.matches.map(m => m.english)).toEqual(['Growing of food grain crops (cereals and pulses)', 'Growing of wheat'])
  expect(industryDescription(row('28998'))).toContain('NIC-2004 (A): Repair')
  expect(industryFor(row('20313'))?.notice).toBe('source')
})

it('keeps unsupported, historical and narrower class prefixes valid without a guessed label', () => {
  const { rows, summary } = batch(['L17110MH1973PLC019786', cin('99999'), cin('00000'), 'AAC-9147', 'X65993DL2000PTC000001', 'unknown'])
  expect(summary.valid).toBe(4)
  expect(rows.map(r => industryFor(r)?.notice)).toEqual(['broader','unavailable','historical','llp',undefined,undefined])
  expect(industryDescription(rows[0]!)).toContain('NIC-2004 class 1711:')
  expect(industryDescription(rows[1]!)).toBe('Industry description unavailable in local dataset.')
  expect(industryDescription(rows[3]!)).toBe('Industry not encoded in LLPIN.')
  expect(industryDescription(rows[4]!)).toBe('')
})

it('provides class context offline for 22210 without inventing a five-digit match', () => {
  const { rows } = batch(['L22210MH1995PLC084781', cin('22211'), cin('22217'), 'X22210MH1995PLC084781'])
  expect(industryFor(rows[0]!)).toMatchObject({
    code: '22210', notice: 'broader',
    matches: [{ edition: '2004', english: 'Printing', hi: 'मुद्रण (छपाई)' }],
  })
  expect(industryDescription(rows[1]!)).toContain('NIC-2004: Printing but not publishing of newspapers')
  expect(industryFor(rows[2]!)?.notice).toBe('unavailable')
  expect(industryFor(rows[3]!)).toBeNull()
  expect(toCsv(rows)).toContain('NIC-2004 class 2221: Printing')
  expect(filterRows(rows, { ...defaults, search: 'छपाई' }).map(r => r.line)).toEqual([1])
  expect(filterRows(rows, { ...defaults, search: 'printing' }).map(r => r.line)).toEqual([1, 2])
})

it('keeps class references separate and includes competing four-digit classes', () => {
  const keys = new Set([...Object.keys(classes['2004']), ...Object.keys(classes['2008'])])
  expect(keys.size).toBe(391)
  const references = [...keys].map(key => industryFor(row(key + '0'))!)
  expect(references.every(result => result.notice === 'broader')).toBe(true)
  expect(references.flatMap(result => result.matches)).toHaveLength(422)
  expect(industryFor(row('01110'))?.matches.map(m => m.edition)).toEqual(['2004','2008'])
  expect(industryDescription(row('26939'))).not.toContain('cement')
})

it('searches localized descriptions and both alternatives while preserving filters and repeats', () => {
  const { rows } = batch([cin('01111'),cin('65993'),cin('01111'),'AAC-9147','X01111DL2000PTC000001'])
  for (const search of ['wHeat', 'गेहूँ', 'cereals', 'दलहन']) {
    expect(filterRows(rows, { ...defaults, search }).map(r => r.line)).toEqual([1, 3])
    expect(filterRows(rows, { ...defaults, search, duplicates: true }).map(r => r.line)).toEqual([3])
  }
})

it('appends one quoted English column with no false attribution for an invalid row', () => {
  const csv = toCsv(batch([cin('01111'), 'X65993DL2000PTC000001']).rows).split('\r\n')
  expect(csv[0]).toMatch(/"Errors","Industry description"$/)
  expect(csv[1]).toContain('NIC-2008: Growing of wheat')
  expect(csv[2]).toMatch(/,""$/)
})

it('looks up and filters 10,000 valid CINs', () => {
  const keys = Object.keys(codes['2008'])
  const { rows } = batch(Array.from({ length: 10000 }, (_, i) => cin(keys[i % keys.length]!)))
  const start = performance.now()
  const descriptions = rows.map(industryDescription)
  const search = performance.now()
  const matches = filterRows(rows, { ...defaults, search: 'wheat' })
  const end = performance.now()
  console.log(`10,000 CINs: descriptions ${(search-start).toFixed(2)} ms, search ${(end-search).toFixed(2)} ms`)
  expect(descriptions.every(text => text.includes('NIC-2008'))).toBe(true)
  expect(matches.length).toBeGreaterThan(0)
})
