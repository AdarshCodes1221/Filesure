import { companyTypes, type CompanyTypeCode } from '../reference/companyTypes'
import { registries, type RegistryCode } from '../reference/registries'
import { invisibleError, normalizeIdentifier, sizeError, type ValidationError, type ValidationResult } from './shared'

// Plausibility policy based on the 1857 incorporation act and MCA records.
// See docs/research.md for evidence and limitations.
export const FIRST_CIN_YEAR = 1857

export const cinSegments = [
  ['listing', 0, 1], ['industry', 1, 6], ['registry', 6, 8],
  ['year', 8, 12], ['companyType', 12, 15], ['registration', 15, 21],
] as const

const CIN_PATTERN = /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/

export type CinDetails<Code extends string = RegistryCode> = {
  listingCode: 'L' | 'U'
  listing: 'Listed' | 'Unlisted'
  entityType: 'Company'
  industryCode: string
  registryCode: Code
  state: string
  year: string
  companyTypeCode: CompanyTypeCode
  companyType: string
  registrationNumber: string
}

export type CinResult = (ValidationResult<'CIN', CinDetails> | {
  kind: 'CIN'
  original: string
  normalized: string
  valid: null
  details: CinDetails<string>
  errors: []
  warning: ValidationError
}) & { warning?: ValidationError }

function checkListing(value: string, errors: ValidationError[]): value is 'L' | 'U' {
  if (value === 'L' || value === 'U') return true
  errors.push({ field: 'listing', code: 'format', message: 'Use L (listed) or U (unlisted) at position 1.' })
  return false
}

function checkIndustry(value: string, errors: ValidationError[]) {
  if (!/^[0-9]{5}$/.test(value)) {
    errors.push({ field: 'industry', code: 'format', message: 'Industry code must be five digits (0-9) at positions 2-6.' })
  }
}

function knownRegistry(value: string): value is RegistryCode {
  return Object.hasOwn(registries, value)
}

function checkYear(value: string, currentYear: number, errors: ValidationError[]) {
  if (!/^[0-9]{4}$/.test(value)) {
    errors.push({ field: 'year', code: 'format', message: 'Incorporation year must be four digits (0-9) at positions 9-12.' })
  } else if (value === '0000') {
    errors.push({ field: 'year', code: 'zero', message: `Incorporation year cannot be 0000. Enter a year from ${FIRST_CIN_YEAR} to ${currentYear}.` })
  } else if (Number(value) < FIRST_CIN_YEAR) {
    errors.push({ field: 'year', code: 'early', message: `Incorporation year ${value} is too early. Enter a year from ${FIRST_CIN_YEAR} to ${currentYear}.` })
  } else if (Number(value) > currentYear) {
    errors.push({ field: 'year', code: 'future', message: `Incorporation year ${value} is in the future. Enter a year from ${FIRST_CIN_YEAR} to ${currentYear}.` })
  }
}

function checkCompanyType(value: string, errors: ValidationError[]): value is CompanyTypeCode {
  if (!/^[A-Z]{3}$/.test(value)) {
    errors.push({ field: 'companyType', code: 'format', message: 'Company type must be three letters (A-Z) at positions 13-15.' })
  } else if (!Object.hasOwn(companyTypes, value)) {
    errors.push({ field: 'companyType', code: 'unsupported', message: `Company type "${value}" is unsupported by the current reference list. Check the source record.` })
  } else {
    return true
  }
  return false
}

function checkRegistration(value: string, errors: ValidationError[]) {
  if (!/^[0-9]{6}$/.test(value)) {
    errors.push({ field: 'registration', code: 'format', message: 'Registration number must be six digits (0-9) at positions 16-21.' })
  }
}

export function validateCin(original: string, currentYear: number): CinResult {
  const normalized = normalizeIdentifier(original)
  const base = { kind: 'CIN', original, normalized } as const
  // Count Unicode code points so one emoji doesn't shift the rest of the fields.
  const chars = Array.from(normalized)
  const hidden = invisibleError(normalized)
  if (chars.length !== 21) {
    if (hidden) return { ...base, valid: false, details: null, errors: [hidden] }
    // Attribute a shifted length to the year only if both neighbouring fields align.
    const digits = /^[LU][0-9]{5}[A-Z]{2}([0-9]{1,9})[A-Z]{3}[0-9]{6}$/.exec(normalized)?.[1]
    const issue: ValidationError = digits
      ? { field: 'year', code: 'length', message: `Incorporation year “${digits}” must have exactly four digits at positions 9–12.` }
      : sizeError('CIN', chars.length, 21)
    return { ...base, valid: false, details: null, errors: [issue] }
  }

  const listingCode = chars[0]!
  const industryCode = chars.slice(1, 6).join('')
  const registryCode = chars.slice(6, 8).join('')
  const year = chars.slice(8, 12).join('')
  const companyTypeCode = chars.slice(12, 15).join('')
  const registrationNumber = chars.slice(15).join('')

  const errors: ValidationError[] = []
  const structured = CIN_PATTERN.test(normalized)
  const listingOk = checkListing(listingCode, errors)
  if (!structured) checkIndustry(industryCode, errors)
  const registryShape = /^[A-Z]{2}$/.test(registryCode)
  if (!registryShape) {
    errors.push({ field: 'registry', code: 'format', message: 'State or registry code must be two letters (A-Z) at positions 7–8.' })
  }
  const registryWarning = (): ValidationError => ({
    field: 'registry', code: 'unsupported',
    message: `Registry code "${registryCode}" is unsupported by the local reference list. Check the original MCA record for a regional or historical code.`,
  })
  checkYear(year, currentYear, errors)
  const typeOk = checkCompanyType(companyTypeCode, errors)
  if (!structured) checkRegistration(registrationNumber, errors)

  if (hidden) {
    const field = cinSegments.find(([, , end]) => hidden.position! <= end)?.[0] ?? 'identifier'
    const index = errors.findIndex(e => e.field === field)
    if (index === -1) errors.push({ ...hidden, field })
    else errors[index] = { ...hidden, field }
  }
  if (!listingOk || !typeOk || errors.length > 0) {
    const warning = registryShape && !knownRegistry(registryCode) ? registryWarning() : undefined
    return { ...base, valid: false, details: null, errors, ...(warning && { warning }) }
  }

  const shared = {
    entityType: 'Company', listingCode, listing: listingCode === 'L' ? 'Listed' : 'Unlisted',
    industryCode, year, companyTypeCode, companyType: companyTypes[companyTypeCode], registrationNumber,
  } as const
  if (!knownRegistry(registryCode)) {
    return { ...base, valid: null, errors: [], warning: registryWarning(),
      details: { ...shared, registryCode, state: registryCode } }
  }
  return { ...base, valid: true, errors: [],
    details: { ...shared, registryCode, state: registries[registryCode] } }
}
