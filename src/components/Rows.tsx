import { useState } from 'react'
import { Clipboard, ChevronDown, CircleCheck, CircleX, Copy } from 'lucide-react'
import type { Row } from '../batch/process'
import { fields } from '../results/fields'
import type { ValidationError } from '../validation/shared'

const errorLabels: Record<ValidationError['field'], string> = {
  identifier: 'length', listing: 'listing', industry: 'industry', registry: 'registry',
  year: 'year', companyType: 'company type', registration: 'registration number',
  prefix: 'prefix', hyphen: 'hyphen', suffix: 'suffix',
}

function Status({ row }: { row: Row }) {
  return row.valid
    ? <span className="badge bg-emerald-50 text-emerald-800"><CircleCheck size={14} aria-hidden /> Valid</span>
    : <span className="badge bg-red-50 text-red-800"><CircleX size={14} aria-hidden /> Invalid</span>
}

function Notes({ row }: { row: Row }) {
  return (
    <div className="space-y-1 text-[13px]">
      {row.duplicate && <span className="badge bg-amber-50 text-amber-900"><Copy size={13} aria-hidden /> Duplicate · line {row.firstLine}</span>}
      {row.errors.length > 0 && (
        <p className="text-red-800">
          {row.errors.length === 1 ? row.errors[0]?.message :
            `Check ${row.errors.map(error => errorLabels[error.field]).join(', ')}.`}
        </p>
      )}
      {row.valid && !row.duplicate && <span className="text-slate-600">Valid format</span>}
    </div>
  )
}

function Detail({ row }: { row: Row }) {
  const chars = row.normalized.length <= 42 ? Array.from(row.normalized) : []
  const segments = row.kind === 'CIN' && chars.length === 21
    ? [['Listing', 0, 1], ['Industry code', 1, 6], ['Registry', 6, 8], ['Year', 8, 12],
      ['Company type', 12, 15], ['Registration number', 15, 21]] as const
    : row.kind === 'LLPIN' && chars.length === 8
      ? [['Prefix', 0, 3], ['Separator', 3, 4], ['Suffix', 4, 8]] as const : []
  return (
    <div id={`detail-${row.line}`} className="space-y-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
      <p className="font-semibold">{row.kind} · Line {row.line}</p>
      <dl className="grid gap-3 sm:grid-cols-2">
        <div><dt>Original input</dt><dd className="break-all whitespace-pre-wrap"><code>{row.original}</code></dd></div>
        <div><dt>Normalized</dt><dd className="break-all"><code>{row.normalized}</code></dd></div>
      </dl>
      {!!segments.length && <dl className="flex flex-wrap gap-x-7 gap-y-2">
        {segments.map(([label, start, end]) => <div key={label}><dt>{label}</dt>
          <dd className="font-mono font-semibold whitespace-pre">{chars.slice(start, end).join('')}</dd></div>)}
      </dl>}
      {row.errors.length > 0 && <ul className="list-disc pl-5 text-red-800">
        {row.errors.map(error => <li key={error.field}>{error.message}</li>)}
      </ul>}
      {row.kind === 'LLPIN' && row.valid && <p>LLPINs do not encode state or incorporation year. Listing does not apply to LLPs.</p>}
    </div>
  )
}

export function ResultRow({ row, table, copy }: { row: Row; table: boolean; copy: (rows: Row[]) => void }) {
  const [open, setOpen] = useState(false)
  const data = fields(row)
  const actions = (
    <div className="flex items-center justify-between gap-1">
      <button type="button" className="quiet text-violet-800" aria-expanded={open}
        aria-controls={open ? `detail-${row.line}` : undefined}
        aria-label={`Details for line ${row.line}`} onClick={() => setOpen(!open)}>
        Details <ChevronDown aria-hidden size={16} className={open ? 'rotate-180' : ''} />
      </button>
      <button className="icon-button" title="Copy identifier" aria-label={`Copy line ${row.line}`} onClick={() => copy([row])}>
        <Clipboard size={16} aria-hidden />
      </button>
    </div>
  )
  const identifier = <code className="block min-w-0 text-sm font-medium break-all">{row.normalized.length > 256 ? row.normalized.slice(0, 256) + '…' : row.normalized}</code>
  const values = [['Entity', data.entity], ['Listing', data.listing], ['State', data.state],
    ['Year', data.year], ['Company type', data.type]] as const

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
    <article className="min-w-0 space-y-3 rounded-xl border border-slate-200 p-4">
      <div className="flex items-center justify-between text-sm text-slate-600">Line {row.line} <Status row={row} /></div>
      {identifier}
      <dl className="grid grid-cols-2 gap-2 text-sm">
        {values.map(([name, value]) => <div key={name} className="last:col-span-2">
          <dt className="text-xs text-slate-600">{name}</dt><dd>{value || '—'}</dd>
        </div>)}
      </dl>
      <Notes row={row} />
      {actions}
      {open && <Detail row={row} />}
    </article>
  )
}
