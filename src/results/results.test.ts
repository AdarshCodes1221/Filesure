import { expect, it } from 'vitest'
import { processBatch } from '../batch/process'
import { defaults, filterRows } from './filter'
import { csvCell, toCsv } from './csv'

const { rows } = processBatch(' U00000dl2000ptc000001 \nAAC-9147\nABC1234\naac-9147\nabc1234\nunknown', 2026)

it('combines duplicate, kind, status and normalized substring filters without reordering', () => {
  const filters = { search: ' aaC ', kind: 'LLPIN', validity: 'valid', duplicates: true }
  expect(filterRows(rows, filters).map(r => r.line)).toEqual([4])
  expect(filterRows(rows, { ...filters, validity: 'invalid' })).toEqual([])
  expect(filterRows(rows, { ...defaults, duplicates: true }).map(r => r.line)).toEqual([4, 5])
  expect(filterRows(rows, { ...defaults, kind: 'Unknown' })).toEqual([rows[5]])
  expect(filterRows(rows, { ...defaults, kind: 'CIN' })).toEqual([rows[0]])
  expect(filterRows(rows, defaults)).toEqual(rows)
})

it('encodes all CSV fields, preserves zeroes, and retains original line references after filtering', () => {
  const csv = toCsv(rows)
  expect(csv.split('\r\n')).toHaveLength(8)
  expect(csv).toContain('"1"," U00000dl2000ptc000001 ","U00000DL2000PTC000001","CIN","Valid"')
  expect(csv).toContain('"00000","000001"')
  expect(csv).toContain('"Not applicable","Not encoded","Not encoded"')
  expect(csv).toContain('standard hyphen')
  expect(toCsv(rows.slice(3, 4))).toContain('"Yes","2",""')
})

it.each(['=1+1','+1','-1','@SUM(A1)',' \t=1','\r=1','\n+1','\u200b@x','\ufe0f=1','\u2060\t+2','\u034f-2','\uFEFF@x','\0=1','＠A','  ＝2','＋1','－1'])(
  'neutralizes spreadsheet formula prefixes in %j', value => {
    expect(csvCell(value).startsWith('"\'')).toBe(true)
  })

it('quotes commas, newlines and double quotes inside one field', () => {
  expect(csvCell('a,"b"\r\n=2')).toBe('"a,""b""\r\n=2"')
  expect(csvCell('000123')).toBe('"000123"')
  expect(toCsv(processBatch('=sum(1,2)', 2026).rows)).toContain(`"'=sum(1,2)","'=SUM(1,2)"`)
})
