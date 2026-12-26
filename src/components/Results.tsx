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
  const table = useSyncExternalStore(subscribe, () => desktop.matches)
  const [filters, setFilters] = useState(defaults)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(25)
  const [notice, setNotice] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const matches = useMemo(() => filterRows(batch.rows, filters), [batch, filters])
  const filtered = !!(filters.search.trim() || filters.kind || filters.validity || filters.duplicates)
  const start = page * size
  const visible = matches.slice(start, start + size)
  const pages = Math.ceil(matches.length / size)

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 7000)
    return () => clearTimeout(timer)
  }, [notice])

  function filter(next: Criteria) {
    setPage(0)
    setFilters(next)
    setNotice('')
  }

  function goTo(next: number) {
    setPage(next)
    heading.current?.focus()
  }

  async function copy(rows: Row[]) {
    try {
      await navigator.clipboard.writeText(rows.map(row => row.normalized).join('\n'))
      setNotice(`Copied ${rows.length} identifier${rows.length === 1 ? '' : 's'}.`)
    } catch {
      setNotice('Copy failed. Allow clipboard access or select the text manually.')
    }
  }

  function exportRows() {
    try {
      downloadCsv(matches, filtered)
      setNotice(`CSV prepared for ${matches.length} rows. Import columns as text to keep leading zeroes.`)
    } catch {
      setNotice('Export failed. Try a smaller selection.')
    }
  }

  const items = visible.map(row => <ResultRow key={row.line} row={row} table={table} copy={copy} />)
  return (
    <section className="panel mt-6 overflow-hidden" aria-labelledby="results-title">
      <div className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 ref={heading} tabIndex={-1} id="results-title" className="scroll-mt-8">Results</h2>
          <div className="flex flex-wrap gap-2 max-sm:w-full">
            {[true, false].map(valid => (
              <button key={String(valid)} className="secondary grow" disabled={!matches.some(r => r.valid === valid)}
                onClick={() => copy(matches.filter(r => r.valid === valid))}>
                <Clipboard size={16} aria-hidden /> Copy {valid ? 'valid' : 'invalid'}
              </button>
            ))}
            <button className="secondary grow text-violet-800" disabled={!matches.length} onClick={exportRows}>
              <Download size={16} aria-hidden /> Export {filtered ? 'filtered' : 'all'} CSV
            </button>
          </div>
        </div>
        <Filters value={filters} change={filter} />
        <p className="text-[13px] text-slate-600" role="status">
          {matches.length} of {batch.summary.total} rows · Copy and export include matching rows across all pages.
        </p>
      </div>
      <div role="status" aria-atomic="true">
        {notice && <button className="fixed right-3 bottom-3 z-10 max-w-[min(90vw,26rem)] rounded-xl bg-slate-900 p-4 text-left text-white shadow-lg"
          onClick={() => setNotice('')}>{notice} <span className="ml-2 underline">Dismiss</span></button>}
      </div>
      {!matches.length ? (
        <div className="border-t border-slate-200 px-3 py-10 text-center">
          <SearchX size={24} className="mx-auto mb-2 text-slate-500" aria-hidden />
          <h3 className="font-semibold">No matching identifiers</h3>
          <p className="mt-1 text-slate-600">Change the search or reset your filters.</p>
        </div>
      ) : table ? (
        <table aria-label="Identifier results" className="w-full table-fixed text-left text-[13px]">
          <colgroup>{[6, 21, 10, 8, 10, 10, 8, 12, 15].map((width, i) =>
            <col key={i} style={{ width: width + '%' }} />)}</colgroup>
          <thead><tr>{['Line', 'Identifier', 'Status', 'Entity', 'Listing', 'State', 'Year', 'Company type', 'Notes']
            .map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{items}</tbody>
        </table>
      ) : <div className="grid gap-3 p-3 pt-0 min-[740px]:grid-cols-2">{items}</div>}
      {matches.length > 0 && (
        <nav aria-label="Result pages" className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 p-4 sm:px-5">
          <label className="flex items-center gap-2">Rows per page
            <select value={size} className="control" onChange={e => { setSize(Number(e.target.value)); goTo(0) }}>
              {[10, 25, 50, 100].map(n => <option key={n}>{n}</option>)}
            </select>
          </label>
          <div className="flex items-center gap-3">
            <button className="icon-button border border-slate-200" aria-label="Previous page" disabled={!page} onClick={() => goTo(page - 1)}>
              <ChevronLeft size={18} aria-hidden />
            </button>
            <span role="status">Page {page + 1} of {pages}</span>
            <button className="icon-button border border-slate-200" aria-label="Next page" disabled={page + 1 >= pages} onClick={() => goTo(page + 1)}>
              <ChevronRight size={18} aria-hidden />
            </button>
          </div>
        </nav>
      )}
    </section>
  )
}
