export type ValidationError = {
  field: 'identifier' | 'listing' | 'industry' | 'registry' | 'year' | 'companyType'
    | 'registration' | 'prefix' | 'hyphen' | 'suffix'
  code: 'empty' | 'length' | 'format' | 'unsupported' | 'zero' | 'future' | 'early' | 'invisible'
  position?: number
  character?: string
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

// String.trim() drops U+FEFF, hiding a pasted zero-width character.
export function trimOuterSpaces(input: string) {
  if (!input.includes('\uFEFF')) return input.trim()
  let start = 0
  let end = input.length
  while (start < end && /\p{White_Space}/u.test(input[start]!)) start++
  while (end > start && /\p{White_Space}/u.test(input[end - 1]!)) end--
  return input.slice(start, end)
}

const invisible = /[\p{Default_Ignorable_Code_Point}\p{Cf}]/u
const codePoint = (char: string) => 'U+' + char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')

export function removeInvisible(value: string) {
  return value.replace(new RegExp(invisible, 'gu'), '')
}

export function visibleText(value: string) {
  return value.replace(new RegExp(invisible, 'gu'), char => '[' + codePoint(char) + ']')
}

export function invisibleError(value: string): ValidationError | undefined {
  const match = invisible.exec(value)
  if (!match) return
  const position = Array.from(value.slice(0, match.index)).length + 1
  const character = codePoint(match[0])
  return {
    field: 'identifier', code: 'invisible', position, character,
    message: `Invisible character ${character} at position ${position}. Remove hidden characters and check again.`,
  }
}

export function normalizeIdentifier(input: string): string {
  // Full Unicode uppercasing could turn ß into SS or ı into I.
  return trimOuterSpaces(input).replace(/[a-z]/g, letter => letter.toUpperCase())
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
