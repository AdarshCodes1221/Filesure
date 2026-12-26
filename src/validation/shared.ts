export type ValidationError = {
  field: 'identifier' | 'listing' | 'industry' | 'registry' | 'year' | 'companyType'
    | 'registration' | 'prefix' | 'hyphen' | 'suffix'
  code: 'empty' | 'length' | 'format' | 'unsupported' | 'zero' | 'future'
  message: string
}

export type ValidationResult<Kind extends 'CIN' | 'LLPIN', Details> = {
  kind: Kind
  original: string
  normalized: string
} & (
  | { valid: true; details: Details; errors: [] }
  | { valid: false; details: null; errors: ValidationError[] }
)

export function normalizeIdentifier(input: string): string {
  // Full Unicode uppercasing could turn ß into SS or ı into I.
  return input.trim().replace(/[a-z]/g, letter => letter.toUpperCase())
}

const indiaYear = new Intl.DateTimeFormat('en-IN', {
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
})

// Read once per submission and pass the same year to each pure CIN check.
export function currentIndiaYear(at = new Date()): number {
  return Number(indiaYear.format(at))
}

export function sizeError(kind: 'CIN' | 'LLPIN', actual: number, expected: number): ValidationError {
  if (actual === 0) {
    return { field: 'identifier', code: 'empty', message: `Enter ${kind === 'CIN' ? 'a CIN' : 'an LLPIN'}.` }
  }
  return {
    field: 'identifier',
    code: 'length',
    message: `Expected exactly ${expected} characters for ${kind}. Found ${actual}. Check for missing or extra characters, including spaces.`,
  }
}
