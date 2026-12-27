import { invisibleError, normalizeIdentifier, sizeError, type ValidationError, type ValidationResult } from './shared'

const LLPIN_PATTERN = /^([A-Z]{3})-([0-9]{4})$/

export type LlpinDetails = {
  entityType: 'LLP'
  companyType: 'Limited Liability Partnership'
  listing: 'Not applicable'
  state: 'Not encoded'
  year: 'Not encoded'
  prefix: string
  suffix: string
}

export type LlpinResult = ValidationResult<'LLPIN', LlpinDetails>

function explainMismatch(value: string): ValidationError[] {
  const chars = Array.from(value)
  const errors: ValidationError[] = []
  if (chars.length !== 8) errors.push(sizeError('LLPIN', chars.length, 8))
  if (!chars.length) return errors

  // A visible separator can still identify a short prefix or suffix.
  // Without one, only use fixed offsets when the overall width is intact.
  const separator = chars[3] === '-' ? 3 : chars.indexOf('-')
  const canSplit = separator !== -1 || chars.length === 8
  const splitAt = separator === -1 ? 3 : separator
  if (canSplit && !/^[A-Z]{3}$/.test(chars.slice(0, splitAt).join(''))) {
    errors.push({ field: 'prefix', code: 'format', message: 'Start the LLPIN with exactly three letters (A-Z).' })
  }
  if (chars[3] !== '-') {
    errors.push({ field: 'hyphen', code: 'format', message: 'Use a standard hyphen (-) at position 4, as in AAA-1234.' })
  }
  if (canSplit && !/^[0-9]{4}$/.test(chars.slice(splitAt + 1).join(''))) {
    errors.push({ field: 'suffix', code: 'format', message: 'End the LLPIN with exactly four digits (0-9) after the hyphen.' })
  }
  return errors
}

export function validateLlpin(original: string): LlpinResult {
  const normalized = normalizeIdentifier(original)
  const base = { kind: 'LLPIN', original, normalized } as const
  const hidden = invisibleError(normalized)
  if (hidden) return { ...base, valid: false, details: null, errors: [hidden] }
  const match = LLPIN_PATTERN.exec(normalized)
  if (!match) {
    return { ...base, valid: false, details: null, errors: explainMismatch(normalized) }
  }
  return {
    ...base,
    valid: true,
    errors: [],
    details: {
      entityType: 'LLP',
      companyType: 'Limited Liability Partnership',
      listing: 'Not applicable',
      state: 'Not encoded',
      year: 'Not encoded',
      prefix: match[1]!,
      suffix: match[2]!,
    },
  }
}
