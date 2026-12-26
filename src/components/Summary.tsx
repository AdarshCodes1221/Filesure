import { CircleCheck, CircleX, Copy, ListChecks } from 'lucide-react'
import type { Summary } from '../batch/process'

const metrics = [
  ['total', 'Total checked', ListChecks, 'bg-violet-50 text-violet-700'],
  ['valid', 'Valid', CircleCheck, 'bg-emerald-50 text-emerald-700'],
  ['invalid', 'Invalid', CircleX, 'bg-red-50 text-red-700'],
  ['duplicates', 'Duplicates', Copy, 'bg-amber-50 text-amber-800'],
] as const

export function SummaryPanel({ summary }: { summary: Summary | undefined }) {
  return (
    <section className="panel flex flex-col p-5 sm:p-6" aria-labelledby="summary-title">
      <h2 id="summary-title">Validation summary</h2>
      <dl className="my-3 grid grow grid-cols-2 gap-x-4 sm:grid-cols-4 lg:grid-cols-1 lg:divide-y lg:divide-slate-100">
        {metrics.map(([key, label, Icon, color]) => (
          <div key={key} className="flex flex-wrap items-center justify-between gap-1 py-2 max-lg:flex-col max-lg:items-start">
            <dt className="flex items-center gap-2 font-medium text-slate-600 max-[360px]:text-xs sm:gap-3">
              <span className={`grid size-7 place-items-center rounded-lg sm:size-9 ${color}`}><Icon size={18} aria-hidden /></span>
              {label}
            </dt>
            <dd className="text-2xl font-semibold tabular-nums">{summary?.[key].toLocaleString('en-IN') ?? '0'}</dd>
          </div>
        ))}
      </dl>
      <p className="text-[13px] leading-5 text-slate-600">Duplicates count repeat entries after the first. Each also counts as valid or invalid.</p>
    </section>
  )
}
