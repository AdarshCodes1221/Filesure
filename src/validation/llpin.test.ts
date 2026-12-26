import { describe, expect, it } from 'vitest'
import { validateLlpin } from './llpin'

describe('LLPIN decoding', () => {
  it.each(['AAC-9147', 'AAJ-7333', 'AAA-0000'])('accepts %s', value => {
    expect(validateLlpin(value)).toMatchObject({ valid: true, normalized: value, errors: [] })
  })

  it('normalizes ASCII, keeps original text and only returns encoded information', () => {
    const original = '\u00a0AaC-0007\r\n'
    expect(validateLlpin(original)).toEqual({
      kind: 'LLPIN',
      original,
      normalized: 'AAC-0007',
      valid: true,
      errors: [],
      details: {
        entityType: 'LLP',
        listing: 'Not applicable',
        companyType: 'Limited Liability Partnership',
        year: 'Not encoded',
        state: 'Not encoded',
        prefix: 'AAC',
        suffix: '0007',
      },
    })
  })
})

describe('LLPIN diagnostics', () => {
  it.each([
    ['', ['identifier']],
    [' \t ', ['identifier']],
    ['ABC1234', ['identifier', 'hyphen']],
    ['ABC–1234', ['hyphen']],
    ['ABC 1234', ['hyphen']],
    ['ABC_1234', ['hyphen']],
    ['A-C-1234', ['prefix']],
    ['AB-1234', ['identifier', 'prefix', 'hyphen']],
    ['ABCD-1234', ['identifier', 'prefix', 'hyphen']],
    ['ABC-', ['identifier', 'suffix']],
    ['ABC-123', ['identifier', 'suffix']],
    ['ABC-12345', ['identifier', 'suffix']],
    ['ABC--1234', ['identifier', 'suffix']],
    ['ABC-12 34', ['identifier', 'suffix']],
    ['A1C-1234', ['prefix']],
    ['A C-1234', ['prefix']],
    ['ABÇ-1234', ['prefix']],
    ['ＡBC-1234', ['prefix']],
    ['A😀C-1234', ['prefix']],
    ['ABı-1234', ['prefix']],
    ['Aß-1234', ['identifier', 'prefix', 'hyphen']],
    ['ABC-1２34', ['suffix']],
    ['ABC-१२३४', ['suffix']],
    ['ABC-12O4', ['suffix']],
    ['ABC-1\n34', ['suffix']],
    ['ABC-1\u000034', ['suffix']],
    ['A1C-123X', ['prefix', 'suffix']],
    ['A1C/12!4', ['prefix', 'hyphen', 'suffix']],
  ] as const)('explains %j without silently fixing it', (input, fields) => {
    const result = validateLlpin(input)
    expect(result).toMatchObject({ valid: false, details: null, normalized: input.trim(), original: input })
    expect(result.errors.map(error => error.field)).toEqual(fields)
    for (const error of result.errors) expect(error.message).toMatch(/\S/)
  })

  it('distinguishes empty input from a short identifier', () => {
    expect(validateLlpin('   ').errors[0]?.code).toBe('empty')
    expect(validateLlpin('ABC1234').errors[0]?.code).toBe('length')
  })
})
