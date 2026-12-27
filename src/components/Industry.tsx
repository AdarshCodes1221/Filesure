import type { Row } from '../batch/process'
import { usePreferences } from '../i18n/Preferences'
import { editionLabel, industryFor, industryNotice } from '../results/industry'

export function Industry({ row, expanded = false }: { row: Row; expanded?: boolean }) {
  const { t, lang } = usePreferences()
  const result = industryFor(row)
  if (!result) return null
  const { code, matches, notice } = result
  const broader = notice === 'broader'
  const showLabels = expanded || !notice || broader
  return (
    <div className="space-y-1 text-sm wrap-anywhere">
      {expanded && <p className="font-semibold">{t.industryDescription}</p>}
      {!expanded && code && (
        <p className="font-medium">
          {t.industry} <code>{code}</code>
        </p>
      )}
      {notice && !broader && <p className="muted">
        {industryNotice(notice, lang)}
        {!expanded && matches.length > 0 && <span className="block accent">{t.details} · {matches.map(m => editionLabel(m.edition)).join(' / ')}</span>}
      </p>}
      {showLabels && matches.map(match => (
        <div key={match.edition} className="space-y-1">
          <p className="accent text-xs font-semibold" lang="en">{editionLabel(match.edition)}
            {broader && <span lang={lang}> · {lang === 'hi' ? 'वर्ग' : 'Class'} {code.slice(0, 4)}</span>}
          </p>
          {lang === 'hi' && <p>{match.group && 'उद्योग समूह · '}{match.hi}</p>}
          {(lang === 'en' || expanded || match.group) && (
            <p lang="en">{!expanded && match.english.length > 140
              ? match.english.slice(0, 135).replace(/\s+\S*$/, '') + '…'
              : match.english}</p>
          )}
        </div>
      ))}
      {notice === 'broader' && <p className="muted">{industryNotice(notice, lang)}</p>}
      {expanded && code && <p className="muted">{t.industryScope}</p>}
    </div>
  )
}
