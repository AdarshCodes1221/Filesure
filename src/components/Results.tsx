import { usePreferences } from '../i18n/Preferences'
import { Clipboard, Download, ChevronLeft, ChevronRight, SearchX } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { defaults, filterRows, type Filters as Criteria } from '../results/filter'
import { Filters } from './Filters'
import { downloadCsv } from '../results/csv'
import type { Batch, Row } from '../batch/process'
import { ResultRow } from './Rows'

const desktop = window.matchMedia('(min-width: 1120px)')
function subscribe(listener: () => void) {
  desktop.addEventListener('change', listener)
  return () => desktop.removeEventListener('change', listener)
}

export function Results({ batch }: { batch: Batch }) {
  const { t } = usePreferences()
  const table = useSyncExternalStore(subscribe, () => desktop.matches)
  const [filters, setFilters] = useState(defaults)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(25)
  const [notice, setNotice] = useState<{
    kind: 'copied' | 'exported' | 'exportFailed' | 'copyFailed'
    count: number
  } | null>(null)
  const message = notice && t[notice.kind]
  const heading = useRef<HTMLHeadingElement>(null)
  const matches = useMemo(() => filterRows(batch.rows, filters), [batch, filters])
  const filtered = !!(filters.search.trim() || filters.kind || filters.validity || filters.duplicates)
  const start = page * size
  const visible = matches.slice(start, start + size)
  const pages = Math.ceil(matches.length / size)

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 7000)
    return () => clearTimeout(timer)
  }, [notice])

  function filter(next: Criteria) {
    setPage(0)
    setFilters(next)
    setNotice(null)
  }

  function goTo(next: number) {
    setPage(next)
    heading.current?.focus()
  }

  async function copy(rows: Row[]) {
    try {
      await navigator.clipboard.writeText(rows.map(row => row.normalized).join('\n'))
      setNotice({ kind: 'copied', count: rows.length })
    } catch {
      setNotice({ kind: 'copyFailed', count: 0 })
    }
  }

  function exportRows() {
    try {
      downloadCsv(matches, filtered)
      setNotice({ kind: 'exported', count: matches.length })
    } catch {
      setNotice({ kind: 'exportFailed', count: 0 })
    }
  }

  const items = visible.map(row => <ResultRow key={row.line} row={row} table={table} copy={copy} />)
  return (
    <section className="panel mt-6 overflow-hidden" aria-labelledby="results-title">
      <div className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 ref={heading} tabIndex={-1} id="results-title" className="scroll-mt-8">{t.results}</h2>
          <div className="flex flex-wrap gap-2 max-sm:w-full">
            {[true, false].map(valid => (
              <button key={String(valid)} className="secondary grow max-[360px]:gap-1 max-[360px]:px-1" disabled={!matches.some(r => r.valid === valid)}
                onClick={() => copy(matches.filter(r => r.valid === valid))}>
                <Clipboard size={16} aria-hidden /> {valid ? t.copyValid : t.copyInvalid}
              </button>
            ))}
            <button className="secondary grow accent" disabled={!matches.length} onClick={exportRows}>
              <Download size={16} aria-hidden /> {filtered ? t.exportFiltered : t.exportAll}
            </button>
          </div>
        </div>
        <Filters value={filters} change={filter} />
        <p className="text-sm muted" role="status">
          {t.matches(matches.length, batch.summary.total)} · {t.scope}
        </p>
        <p className="text-sm muted">{t.industryScope}</p>
      </div>
      <div role="status" aria-atomic="true">
        {notice && <button className="fixed right-3 bottom-3 z-10 max-w-[min(90vw,26rem)] rounded-xl toast p-4 text-left shadow-lg"
          onClick={() => setNotice(null)}>{typeof message === 'function' ? message(notice.count) : message} <span className="ml-2 underline">{t.dismiss}</span></button>}
      </div>
      {!matches.length ? (
        <div className="border-t px-3 py-10 text-center">
          <SearchX size={24} className="mx-auto mb-2 muted" aria-hidden />
          <h3 className="font-semibold">{t.none}</h3>
          <p className="mt-1 muted">{t.retry}</p>
        </div>
      ) : table ? (
        <table aria-label={t.table} className="w-full table-fixed text-left text-sm">
          <colgroup>{[6, 20, 10, 8.5, 9, 11, 8, 10.5, 17].map((width, i) =>
            <col key={i} style={{ width: width + '%' }} />)}</colgroup>
          <thead><tr>{[t.line, t.identifier, t.status, t.entity, t.listing, t.state, t.year, t.type, t.notes]
            .map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{items}</tbody>
        </table>
      ) : <div className="grid items-start gap-3 p-3 pt-0 min-[740px]:grid-cols-2">{items}</div>}
      {matches.length > 0 && (
        <nav aria-label={t.pages} className="flex flex-wrap items-center justify-between gap-3 border-t p-4 sm:px-5">
          <label className="flex flex-wrap items-center gap-2">{t.size}
            <select value={size} className="control" onChange={e => { setSize(Number(e.target.value)); goTo(0) }}>
              {[10, 25, 50, 100].map(n => <option key={n}>{n}</option>)}
            </select>
          </label>
          <div className="flex items-center gap-3">
            <button className="icon-button border" aria-label={t.previous} disabled={!page} onClick={() => goTo(page - 1)}>
              <ChevronLeft size={18} aria-hidden />
            </button>
            <span role="status">{t.page(page + 1, pages)}</span>
            <button className="icon-button border" aria-label={t.next} disabled={page + 1 >= pages} onClick={() => goTo(page + 1)}>
              <ChevronRight size={18} aria-hidden />
            </button>
          </div>
        </nav>
      )}
    </section>
  )
}
