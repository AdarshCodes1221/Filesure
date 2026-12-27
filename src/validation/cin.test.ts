import { describe, expect, it } from 'vitest'
import { validateCin } from './cin'
import { currentIndiaYear } from './shared'

const listed = 'L65993PN2007PLC130076'
const unlisted = 'U00000DL2000PTC108492'

describe('CIN decoding', () => {
  it('decodes a published listed CIN and keeps the exact input', () => {
    const original = ' \tl65993pN2007plc130076\r\n'
    expect(validateCin(original, 2026)).toEqual({
      kind: 'CIN',
      original,
      normalized: listed,
      valid: true,
      errors: [],
      details: {
        entityType: 'Company',
        listing: 'Listed',
        listingCode: 'L',
        industryCode: '65993',
        registryCode: 'PN',
        state: 'Pune, Maharashtra',
        year: '2007',
        companyTypeCode: 'PLC',
        companyType: 'Public limited company',
        registrationNumber: '130076',
      },
    })
  })

  it('accepts a documented unlisted CIN with industry 00000', () => {
    expect(validateCin(unlisted, 2026)).toMatchObject({
      valid: true,
      details: { listing: 'Unlisted', industryCode: '00000', companyType: 'Private limited company' },
    })
  })

  it('preserves leading zeroes and does not enforce allocation or cross-field rules', () => {
    expect(validateCin('L00001MH1901PTC000000', 2026)).toMatchObject({
      valid: true,
      details: { industryCode: '00001', year: '1901', registrationNumber: '000000' },
    })
  })

  it.each(['0001', '1000', '1856'])('rejects implausible incorporation year %s', year => {
    const result = validateCin(`L22210MH${year}PLC084781`, 2026)
    expect(result).toMatchObject({ valid: false, errors: [{ field: 'year', code: 'early' }] })
    expect(result.errors[0]?.message).toContain(year)
    expect(result.errors[0]?.message).toContain('1857 to 2026')
  })

  it('identifies a five-digit year 10000 without shifting later fields', () => {
    const result = validateCin('L22210MH10000PLC084781', 2026)
    expect(result).toMatchObject({ valid: false, details: null, errors: [{ field: 'year', code: 'length' }] })
    expect(result.errors[0]?.message).toMatch(/10000.*four digits/)
  })

  it('accepts the earliest year documented in the MCA list and later records', () => {
    for (const cin of ['U74999RJ1857PLC000649','L50403WB1862PLC000114','L99999MH1863PLC000002']) {
      expect(validateCin(cin, 2026)).toMatchObject({ valid: true, details: { year: cin.slice(8, 12) } })
    }
  })

  it('accepts the current year starting at midnight in India', () => {
    const before = currentIndiaYear(new Date('2026-12-31T18:29:59.999Z'))
    const after = currentIndiaYear(new Date('2026-12-31T18:30:00.000Z'))
    expect([before, after]).toEqual([2026, 2027])
    const cin = 'U01234MH2027PTC000005'
    expect(validateCin(cin, before).errors[0]?.message).toContain('2026')
    expect(validateCin(cin, after).valid).toBe(true)
  })
})

describe('CIN diagnostics', () => {
  it('localizes a replacement at every boundary and avoids decoding insertions or deletions', () => {
    const fields = [
      'listing', ...Array(5).fill('industry'), ...Array(2).fill('registry'),
      ...Array(4).fill('year'), ...Array(3).fill('companyType'), ...Array(6).fill('registration'),
    ]
    for (let i = 0; i < listed.length; i++) {
      const left = listed.slice(0, i)
      const right = listed.slice(i + 1)
      const replaced = validateCin(left + '!' + right, 2026)
      expect(replaced.errors.map(error => error.field)).toEqual([fields[i]])
      for (const shifted of [left + right, left + '!' + listed.slice(i)]) {
        expect(validateCin(shifted, 2026).errors.map(error => error.code)).toEqual(['length'])
      }
    }
  })

  it.each([
    ['', 'empty'],
    [' \n\t ', 'empty'],
    [listed.slice(1), 'length'],
    [listed.slice(0, -1), 'length'],
    [listed + '9', 'length'],
    ['U1234MH2019PTC123456', 'length'],
    ['U12345 MH2019PTC123456', 'length'],
    ['U12345MH2019P-TC123456', 'length'],
    [listed + '\n' + unlisted, 'length'],
  ])('does not decode shifted fields in %j', (input, code) => {
    const result = validateCin(input, 2026)
    expect(result.valid).toBe(false)
    expect(result.details).toBeNull()
    expect(result.errors).toEqual([{ field: 'identifier', code, message: expect.any(String) }])
  })

  it.each([
    ['X65993PN2007PLC130076', 'listing', 'format'],
    ['L65O93PN2007PLC130076', 'industry', 'format'],
    ['L65 93PN2007PLC130076', 'industry', 'format'],
    ['L65\t93PN2007PLC130076', 'industry', 'format'],
    ['L65993P12007PLC130076', 'registry', 'format'],
    ['L65993PN2O07PLC130076', 'year', 'format'],
    ['L65993PN0000PLC130076', 'year', 'zero'],
    ['L65993PN2027PLC130076', 'year', 'future'],
    ['L65993PN2007P-C130076', 'companyType', 'format'],
    ['L65993PN2007XYZ130076', 'companyType', 'unsupported'],
    ['L65993PN2007PLC13_076', 'registration', 'format'],
    ['L65993PN2007PLC13007O', 'registration', 'format'],
    ['L65993PN2007PLC13007\u0000', 'registration', 'format'],
    ['L65０93PN2007PLC130076', 'industry', 'format'],
    ['L65993PN200७PLC130076', 'year', 'format'],
    ['L65993PN2007PLC13007٣', 'registration', 'format'],
    ['L65993P😀2007PLC130076', 'registry', 'format'],
    ['L65993PN2007PℓC130076', 'companyType', 'format'],
  ])('isolates the error in %j', (input, field, code) => {
    const result = validateCin(input, 2026)
    expect(result).toMatchObject({ original: input, normalized: input, valid: false, details: null })
    expect(result.errors).toEqual([{ field, code, message: expect.stringMatching(/\S/) }])
  })

  it('marks an unfamiliar two-letter registry for review, retaining all other fields', () => {
    const result = validateCin('L65993ZZ2007PLC130076', 2026)
    expect(result).toMatchObject({ valid: null, errors: [], warning: { field: 'registry', code: 'unsupported' },
      details: { registryCode: 'ZZ', state: 'ZZ', year: '2007', registrationNumber: '130076' } })
  })

  it('identifies a replaced registration digit as an invisible character', () => {
    expect(validateCin('L65993PN2007PLC13\u200b076', 2026)).toMatchObject({
      valid: false, errors: [{ field: 'registration', code: 'invisible', position: 18, character: 'U+200B' }],
    })
  })

  it('explains unsupported values without claiming a registry lookup', () => {
    const { warning, errors } = validateCin('U12345ZZ2000XYZ123456', 2026)
    expect(warning?.message).toMatch(/ZZ.*unsupported.*reference list/)
    expect(errors[0]?.message).toMatch(/XYZ.*unsupported.*reference list/)
  })

  it('reports a bad listing, unknown registry and future year together', () => {
    const result = validateCin('X65993ZZ9999PLC130076', 2026)
    expect(result.warning).toMatchObject({ field: 'registry', code: 'unsupported' })
    expect(result.errors.map(({ field, code }) => [field, code])).toEqual([
      ['listing', 'format'], ['year', 'future'],
    ])
  })

  it('reports all six malformed fields in reading order', () => {
    const result = validateCin('X6*993P120A7P1C13007!', 2026)
    expect(result.errors.map(error => error.field)).toEqual([
      'listing', 'industry', 'registry', 'year', 'companyType', 'registration',
    ])
  })
})
