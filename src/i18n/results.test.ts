import { expect, it } from 'vitest'
import { processBatch } from '../batch/process'
import { registries } from '../reference/registries'
import { companyTypes } from '../reference/companyTypes'
import { fields } from '../results/fields'
import { toCsv } from '../results/csv'
import { displayFields, explain, states, types } from './results'

const rows = (text: string) => processBatch(text, 2026).rows

it('covers the full registry and type dictionaries with Hindi names', () => {
  expect(Object.keys(states).sort()).toEqual(Object.keys(registries).sort())
  expect(Object.keys(types).sort()).toEqual(Object.keys(companyTypes).sort())
  for (const label of [...Object.values(states), ...Object.values(types)]) expect(label).toMatch(/[अ-ह]/)
})

it('decodes for display without changing any business fields or the exported data', () => {
  const batch = rows(' u00000pn1901ptc000012 \nAAC-9147\nXYZ\nAAC-9147')
  const original = structuredClone(batch)
  const csv = toCsv(batch)
  for (const row of batch) expect(displayFields(row, 'en')).toEqual(fields(row))
  expect(displayFields(batch[0]!, 'hi')).toMatchObject({
    state: 'पुणे, महाराष्ट्र', listing: 'गैर-सूचीबद्ध', type: 'प्राइवेट लिमिटेड कंपनी',
    year: '1901', industry: '00000', registration: '000012',
  })
  expect(displayFields(batch[1]!, 'hi')).toMatchObject({
    listing: 'लागू नहीं', state: 'नंबर में नहीं है', year: 'नंबर में नहीं है', entity: 'LLP',
  })
  expect(displayFields(batch[2]!, 'hi').entity).toBe('अज्ञात')
  expect(toCsv(batch)).toBe(csv)
  expect(batch).toEqual(original)
})

it.each([
  ['X65993ZZ9999XYZ130076', ['पहले स्थान', 'मौजूदा साल', 'XYZ', 'ZZ']],
  ['U00000DL0000PTC000001', ['0000']],
  ['L65993PN2007PLC13007', ['21 चिह्न']],
  ['AAA1234', ['8 चिह्न', 'हाइफ़न']],
  ['A1C-12X4', ['अंग्रेज़ी', 'चार अंक']],
  ['unrelated', ['पहचान में नहीं आया']],
] as const)('localizes all reported errors for %s by code and field', (input, phrases) => {
  const row = rows(input)[0]!
  const issues = row.kind === 'CIN' && row.warning ? [...row.errors, row.warning] : row.errors
  expect(issues).toHaveLength(phrases.length)
  issues.forEach((error, i) => {
    expect(explain(row, error, 'en')).toBe(error.message)
    expect(explain(row, { ...error, message: 'changed' }, 'hi')).toContain(phrases[i])
  })
})
