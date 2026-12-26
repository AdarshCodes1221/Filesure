import { companyTypes, type CompanyTypeCode } from '../reference/companyTypes'
import { registries, type RegistryCode } from '../reference/registries'
import { normalizeIdentifier, sizeError, type ValidationError, type ValidationResult } from './shared'

const CIN_PATTERN = /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/

export type CinDetails = {
  listingCode: 'L' | 'U'
  listing: 'Listed' | 'Unlisted'
  entityType: 'Company'
  industryCode: string
  registryCode: RegistryCode
  state: string
  year: string
  companyTypeCode: CompanyTypeCode
  companyType: string
  registrationNumber: string
}

export type CinResult = ValidationResult<'CIN', CinDetails>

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

function checkRegistry(value: string, errors: ValidationError[]): value is RegistryCode {
  if (!/^[A-Z]{2}$/.test(value)) {
    errors.push({ field: 'registry', code: 'format', message: 'State or registry code must be two letters (A-Z) at positions 7-8.' })
  } else if (!Object.hasOwn(registries, value)) {
    errors.push({ field: 'registry', code: 'unsupported', message: `State or registry code "${value}" is unsupported by the current reference list. Check the source record.` })
  } else {
    return true
  }
  return false
}

function checkYear(value: string, currentYear: number, errors: ValidationError[]) {
  if (!/^[0-9]{4}$/.test(value)) {
    errors.push({ field: 'year', code: 'format', message: 'Incorporation year must be four digits (0-9) at positions 9-12.' })
  } else if (value === '0000') {
    errors.push({ field: 'year', code: 'zero', message: 'Incorporation year cannot be 0000.' })
  } else if (Number(value) > currentYear) {
    errors.push({ field: 'year', code: 'future', message: `Incorporation year cannot be later than ${currentYear}.` })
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
  if (chars.length !== 21) {
    return { ...base, valid: false, details: null, errors: [sizeError('CIN', chars.length, 21)] }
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
  const registryOk = checkRegistry(registryCode, errors)
  checkYear(year, currentYear, errors)
  const typeOk = checkCompanyType(companyTypeCode, errors)
  if (!structured) checkRegistration(registrationNumber, errors)

  if (!listingOk || !registryOk || !typeOk || errors.length > 0) {
    return { ...base, valid: false, details: null, errors }
  }

  return {
    ...base,
    valid: true,
    errors: [],
    details: {
      entityType: 'Company',
      listingCode,
      listing: listingCode === 'L' ? 'Listed' : 'Unlisted',
      industryCode,
      registryCode,
      state: registries[registryCode],
      year,
      companyTypeCode,
      companyType: companyTypes[companyTypeCode],
      registrationNumber,
    },
  }
}
