import type { Row } from '../batch/process'
import classes from '../reference/industryClasses.json'
import codes from '../reference/industryCodes.json'
import hindi from '../i18n/industryHindi.json'

type Edition = keyof typeof codes
type Match = { edition: Edition; english: string; hi: string; group: boolean }
type Notice = 'llp' | 'historical' | 'unavailable' | 'multiple' | 'source' | 'broader'
type Industry = { code: string; matches: Match[]; notice?: Notice }

const messages = {
  llp: ['Industry not encoded in LLPIN.', 'LLPIN में उद्योग की जानकारी नहीं होती।'],
  historical: [
    'Historical code 00000 occurs in company records. It does not identify a specific industry here.',
    'पुराने रिकॉर्ड में 00000 मिलता है। इस कोड से किसी विशेष उद्योग का पता नहीं चलता।',
  ],
  unavailable: ['Industry description unavailable in local dataset.', 'स्थानीय सूची में उद्योग का विवरण उपलब्ध नहीं है।'],
  broader: ['No exact five-digit match. Only the broader class is shown.', 'पाँच अंकों का सटीक मिलान नहीं मिला। केवल व्यापक वर्ग दिखाया गया है।'],
  multiple: [
    'Multiple NIC entries match. The CIN alone cannot distinguish them.',
    'एक से अधिक NIC प्रविष्टियाँ मिलीं। केवल CIN से सही प्रविष्टि तय नहीं होती।',
  ],
  source: [
    'The NIC-2008 workbook and printed table disagree on the code. Check the source record.',
    'NIC-2008 की स्प्रेडशीट और मुद्रित तालिका में कोड अलग हैं। मूल रिकॉर्ड देखें।',
  ],
} as const

export function industryNotice(notice: Notice, lang: 'en' | 'hi') {
  return messages[notice][lang === 'hi' ? 1 : 0]
}

// These are reference matches, independent of validation and incorporation year.
// The seven (A) entries share their five digits with another NIC-2004 activity.
const editions: Edition[] = ['2004', '2004A', '2008']
const tables: Record<Edition, Record<string, string>> = codes
const classTables: Record<keyof typeof classes, Record<string, string>> = classes
const translations: Record<keyof typeof hindi, Record<string, string>> = hindi

function lookup(code: string): Industry {
  const matches: Match[] = []
  if (code === '00000') return { code, matches, notice: 'historical' }
  for (const edition of editions) {
    const english = tables[edition][code]
    if (!english) continue
    const labels = translations[edition === '2008' ? '2008' : '2004']
    const exact = labels[code]
    matches.push({ edition, english, hi: exact ?? labels[code.slice(0, 3)]!, group: !exact })
  }
  // Some CINs end their industry segment in zero without an exact subclass.
  // Keep the four-digit reference visibly distinct from an exact assignment.
  if (!matches.length && code.endsWith('0')) {
    const prefix = code.slice(0, 4)
    for (const edition of ['2004', '2008'] as const) {
      const english = classTables[edition][prefix]
      if (!english) continue
      const labels = translations[edition]
      const hi = labels[prefix]
      matches.push({ edition, english, hi: hi ?? labels[prefix.slice(0, 3)]!, group: !hi })
    }
    if (matches.length) return { code, matches, notice: 'broader' }
  }
  if (!matches.length) return { code, matches, notice: 'unavailable' }
  if (['20213', '20313', '85494'].includes(code)) return { code, matches, notice: 'source' }
  if (matches.length > 1) return { code, matches, notice: 'multiple' }
  return { code, matches }
}

export function industryFor(row: Row): Industry | null {
  if (row.valid === false) return null
  if (row.kind === 'LLPIN') return { code: '', matches: [], notice: 'llp' }
  return lookup(row.details.industryCode)
}

export function editionLabel(edition: Edition) {
  return edition === '2004A' ? 'NIC-2004 (A)' : 'NIC-' + edition
}

export function industryDescription(row: Row) {
  const result = industryFor(row)
  if (!result) return ''
  const prefix = result.notice === 'broader' ? ' class ' + result.code.slice(0, 4) : ''
  const parts = result.matches.map(m => editionLabel(m.edition) + prefix + ': ' + m.english)
  if (result.notice) parts.unshift(industryNotice(result.notice, 'en'))
  return parts.join(' | ')
}

export function matchesIndustry(row: Row, query: string) {
  if (row.valid === false || row.kind !== 'CIN') return false
  return lookup(row.details.industryCode).matches.some(m =>
    m.english.toUpperCase().includes(query) || m.hi.includes(query))
}
