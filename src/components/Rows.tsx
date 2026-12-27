import { cinSegments } from '../validation/cin'
import { visibleText } from '../validation/shared'
import { Industry } from './Industry'
import { useState } from 'react'
import { Clipboard, ChevronDown, CircleCheck, CircleX, Copy, TriangleAlert } from 'lucide-react'
import type { Row } from '../batch/process'
import { displayFields, explain } from '../i18n/results'
import { usePreferences } from '../i18n/Preferences'

function Status({ row }: { row: Row }) {
  const { t } = usePreferences()
  if (row.valid === null) {
    return <span className="badge warning"><TriangleAlert size={14} aria-hidden /> {t.review}</span>
  }
  return row.valid
    ? <span className="badge success"><CircleCheck size={14} aria-hidden /> {t.valid}</span>
    : <span className="badge failure"><CircleX size={14} aria-hidden /> {t.invalid}</span>
}

function Notes({ row }: { row: Row }) {
  const { t, lang } = usePreferences()
  const [first] = row.errors
  const warning = row.kind === 'CIN' && row.warning
  const count = row.errors.length + Number(Boolean(warning))
  return (
    <div className="space-y-2 text-sm">
      {row.duplicate && <span className="badge warning"><Copy size={13} aria-hidden /> {t.duplicate(row.firstLine)}</span>}
      {first && <p className="danger">
        {count > 1 && <strong className="block">{t.issues(count)} · {t.details}</strong>}
        {explain(row, first, lang)}
      </p>}
      {warning && !first && <p className="warning rounded-lg p-2">{explain(row, warning, lang)}</p>}
      {row.valid && !row.duplicate && <span className="sr-only">{t.validFormat}</span>}
      <Industry row={row} />
    </div>
  )
}

function Detail({ row }: { row: Row }) {
  const { t, lang } = usePreferences()
  const warning = row.kind === 'CIN' && row.warning
  const chars = row.normalized.length <= 42 ? Array.from(row.normalized) : []
  const segments = row.kind === 'CIN' && chars.length === 21
    ? cinSegments
    : row.kind === 'LLPIN' && chars.length === 8
      ? [['prefix', 0, 3], ['hyphen', 3, 4], ['suffix', 4, 8]] as const : []
  const labels = { ...t, identifier: t.problems, companyType: t.type }
  return (
    <div id={`detail-${row.line}`} className="space-y-3 rounded-lg subtle p-4 text-sm">
      <p className="font-semibold">{row.kind === 'Unknown' ? t.unknown : row.kind} · {t.line} {row.line}</p>
      <dl className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))]">
        <div><dt>{t.original}</dt><dd className="break-all whitespace-pre-wrap"><code>{visibleText(row.original)}</code></dd></div>
        <div><dt>{t.normalized}</dt><dd className="break-all"><code>{visibleText(row.normalized)}</code></dd></div>
      </dl>
      {(row.errors.length > 0 || warning) && <ul className="space-y-2">
        {row.errors.map(error => <li key={error.field} className="failure flex items-start gap-2 rounded-lg p-3">
          <CircleX aria-hidden size={17} className="mt-0.5 shrink-0" />
          <span>
            <strong>{labels[error.field]}</strong>
            <span className="block">{explain(row, error, lang)}</span>
            {error.code === 'invisible' && <a href="#clean-input" className="inline-flex min-h-11 items-center font-semibold underline">{t.reviewHidden}</a>}
          </span>
        </li>)}
        {warning && <li className="warning flex items-start gap-2 rounded-lg p-3">
          <TriangleAlert aria-hidden size={17} className="mt-0.5 shrink-0" />
          <span><strong>{t.reviewRegistry}</strong><span className="block">{explain(row, warning, lang)}</span></span>
        </li>}
      </ul>}
      {!!segments.length && <dl className="flex flex-wrap gap-x-7 gap-y-2">
        {segments.map(([field, start, end]) => {
          const label = labels[field]
          const bad = row.errors.some(error => error.field === field)
          return <div key={label} className={bad ? 'danger' : warning && field === 'registry' ? 'warning rounded px-1' : ''}><dt>{label}{bad && ' ×'}</dt>
            <dd className="font-mono font-semibold whitespace-pre-wrap break-all">{visibleText(chars.slice(start, end).join(''))}</dd>
          </div>
        })}
      </dl>}
      <Industry row={row} expanded />
      {row.kind === 'LLPIN' && row.valid && <p>{t.llpNote}</p>}
    </div>
  )
}

export function ResultRow({ row, table, copy }: { row: Row; table: boolean; copy: (rows: Row[]) => void }) {
  const [open, setOpen] = useState(false)
  const { t, lang } = usePreferences()
  const data = displayFields(row, lang)
  const actions = (
    <div className="flex items-center justify-between gap-1">
      <button type="button" className="quiet accent" aria-expanded={open}
        aria-controls={open ? `detail-${row.line}` : undefined}
        aria-label={t.detailLine(row.line)} onClick={() => setOpen(!open)}>
        {t.details} <ChevronDown aria-hidden size={16} className={open ? 'rotate-180' : ''} />
      </button>
      <button className="icon-button" title={t.copy} aria-label={t.copyLine(row.line)} onClick={() => copy([row])}>
        <Clipboard size={16} aria-hidden />
      </button>
    </div>
  )
  const identifier = <code className="block min-w-0 text-sm font-medium break-all">{visibleText(row.normalized.length > 256 ? row.normalized.slice(0, 256) + '…' : row.normalized)}</code>
  const values = [[t.entity, data.entity], [t.listing, data.listing], [t.state, data.state],
    [t.year, data.year], [t.type, data.type]] as const

  if (table) return (
    <>
      <tr>
        <th scope="row">{row.line}</th>
        <td>{identifier}{actions}</td>
        <td><Status row={row} /></td>
        {values.map(([name, value]) => <td key={name}>{value || '—'}</td>)}
        <td><Notes row={row} /></td>
      </tr>
      {open && <tr><td colSpan={9}><Detail row={row} /></td></tr>}
    </>
  )
  return (
    <article className="min-w-0 space-y-3 rounded-xl border p-4">
      <div className="flex items-center justify-between text-sm muted">{t.line} {row.line} <Status row={row} /></div>
      {identifier}
      <dl className="grid grid-cols-2 gap-2 text-sm wrap-anywhere">
        {values.map(([name, value]) => <div key={name} className="last:col-span-2">
          <dt className="text-sm muted">{name}</dt><dd>{value || '—'}</dd>
        </div>)}
      </dl>
      <Notes row={row} />
      {actions}
      {open && <Detail row={row} />}
    </article>
  )
}
