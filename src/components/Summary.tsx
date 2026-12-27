import { useEffect, useRef } from 'react'
import { TriangleAlert, ArrowDown, Building2, CircleCheck, CircleX, Copy, Handshake, ListChecks } from 'lucide-react'
import type { Summary } from '../batch/process'
import { usePreferences } from '../i18n/Preferences'

const metrics = [
  ['total', ListChecks, 'tint'],
  ['valid', CircleCheck, 'success'],
  ['invalid', CircleX, 'failure'],
  ['review', TriangleAlert, 'warning'],
  ['duplicates', Copy, 'warning'],
] as const

export function SummaryPanel({ summary }: { summary: Summary | undefined }) {
  const { t } = usePreferences()
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    if (summary && panel.current) {
      panel.current.focus({ preventScroll: true })
      panel.current.scrollIntoView({ block: 'nearest' })
    }
  }, [summary])
  if (!summary) return (
    <aside className="panel formats flex flex-col p-5 sm:p-6">
      <h2>{t.formats}</h2>
      <div className="grid grow sm:grid-cols-2 lg:grid-cols-1">
        {([
          ['CIN', t.cin, Building2, 'L65993PN2007PLC130076'],
          ['LLPIN', t.llpin, Handshake, 'AAC-9147'],
        ] as const).map(([name, title, Icon, example]) =>
          <section key={name} className="example">
            <div className="flex flex-wrap items-center gap-2">
              <span className="tile tint"><Icon aria-hidden size={19} /></span>
              <h3 className="text-base font-semibold">{name}</h3>
              <span className="muted ml-auto text-sm">{t.characters(example.length)}</span>
            </div>
            <p className="muted my-2 text-sm">{title}</p>
            <code className="block break-all text-[15px] font-semibold"><span className="sr-only">{t.example} </span>{example}</code>
          </section>
        )}
      </div>
    </aside>
  )
  return (
    <section ref={panel} tabIndex={-1} className="panel flex flex-col p-5 sm:p-6" aria-labelledby="summary-title">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <h2 id="summary-title">{t.summary}</h2>
        <a className="quiet accent" href="#results-title">{t.view} <ArrowDown size={16} aria-hidden /></a>
      </div>
      <dl className="my-2 grid grow grid-cols-2 gap-x-3 sm:grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] lg:grid-cols-1 lg:divide-y">
        {metrics.filter(([key]) => key !== 'review' || summary.review > 0).map(([key, Icon, color]) => (
          <div key={key} className="flex flex-wrap items-center justify-between gap-1 py-2 max-lg:flex-col max-lg:items-start">
            <dt className="muted flex items-center gap-2 font-medium max-[360px]:text-xs">
              <span className={`tile ${color}`}><Icon size={18} aria-hidden /></span>
              {t[key]}
            </dt>
            <dd className="text-2xl font-semibold tabular-nums">{summary[key].toLocaleString('en-IN')}</dd>
          </div>
        ))}
      </dl>
      <p className="mb-1 font-medium">{t.complete(summary.total, summary.invalid + summary.review)}</p>
      <p className="muted text-sm">{t.repeat}</p>
    </section>
  )
}
