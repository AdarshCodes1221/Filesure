import { validateCin, type CinResult } from '../validation/cin'
import { validateLlpin, type LlpinResult } from '../validation/llpin'
import { invisibleError, removeInvisible, trimOuterSpaces, normalizeIdentifier, type ValidationError } from '../validation/shared'

type UnknownResult = {
  kind: 'Unknown'
  original: string
  normalized: string
  valid: false
  details: null
  errors: ValidationError[]
}

type Check = CinResult | LlpinResult | UnknownResult
export type Row = Check & {
  line: number
  firstLine: number
  duplicate: boolean
}

export type Summary = {
  total: number
  valid: number
  invalid: number
  review: number
  companies: number
  llps: number
  unknown: number
  duplicates: number
}

export type Batch = { rows: Row[]; summary: Summary }

const newline = /\r\n?|\n/

export function countIdentifiers(input: string) {
  return input.split(newline).reduce((n, line) => n + Number(Boolean(trimOuterSpaces(line))), 0)
}

// Shape clues only. Even when a lookalike helps identify the family,
// the validator still receives the original, untouched text.
function checkLine(original: string, normalized: string, year: number): Check {
  // Strip only from the detection hint, never from the validated or stored value.
  const value = normalized.length <= 64 ? removeInvisible(normalized) : normalized
  if (value.length >= 16 && value.length <= 26) {
    const start = /^[LU]\p{Nd}{3}|^.\p{Nd}{5}/u.test(value)
    const middle = /[A-Z]{2}\p{Nd}{4}[A-Z]{2}/u.test(value)
    const end = /[A-Z]{3}\p{Nd}{5,7}$/u.test(value)
    // Allow a one-character edit inside the company type when both sides align.
    const typeEdit = /^.\p{Nd}{5}[A-Z]{2}\p{Nd}{4}.{2,4}\p{Nd}{6}$/u.test(value)
    if (typeEdit || (start && (middle || end)) || (middle && end)) {
      return validateCin(original, year)
    }
  }

  if (value.length >= 4 && value.length <= 12) {
    const prefix = /^\p{L}{3}/u.test(value)
    const separator = /^.{2,4}[-\u2010-\u2015\u2212]/u.test(value)
    const numericTail = /\p{Nd}{4}$/u.test(value)
    const digits = value.match(/\p{Nd}/gu)?.length ?? 0
    const plausiblePrefix = prefix && (digits > 0 || /^\p{L}{3}-(?:\p{L}{4})?$/u.test(value))
    if ((separator && (plausiblePrefix || numericTail || digits >= 3))
      || (prefix && /^\p{L}{3}.?\p{Nd}{3,5}$/u.test(value))
      || (prefix && value.length === 8 && digits >= 3)) {
      return validateLlpin(original)
    }
  }

  const hidden = invisibleError(normalized)
  return {
    kind: 'Unknown', original, normalized, valid: false, details: null,
    errors: [hidden ?? {
      field: 'identifier', code: 'unsupported',
      message: 'Unrecognized format. Enter one 21-character CIN or an LLPIN like ABC-1234 per line.',
    }],
  }
}

export function processBatch(input: string, year: number): Batch {
  const rows: Row[] = []
  const first = new Map<string, number>()
  const summary: Summary = { total: 0, valid: 0, invalid: 0, review: 0, companies: 0, llps: 0, unknown: 0, duplicates: 0 }

  input.split(newline).forEach((original, index) => {
    const normalized = normalizeIdentifier(original)
    if (!normalized) return
    const line = index + 1
    const firstLine = first.get(normalized) ?? line
    const duplicate = firstLine !== line
    if (duplicate) summary.duplicates++
    else first.set(normalized, line)

    const result = checkLine(original, normalized, year)
    rows.push({ ...result, line, firstLine, duplicate })
    summary.total++
    summary[result.valid === null ? 'review' : result.valid ? 'valid' : 'invalid']++
    summary[result.kind === 'CIN' ? 'companies' : result.kind === 'LLPIN' ? 'llps' : 'unknown']++
  })
  return { rows, summary }
}
