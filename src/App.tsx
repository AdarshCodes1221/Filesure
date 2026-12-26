import { useState } from 'react'
import { Info } from 'lucide-react'
import { processBatch, type Batch } from './batch/process'
import { currentIndiaYear } from './validation/shared'
import { Header } from './components/Header'
import { Entry } from './components/Entry'
import { SummaryPanel } from './components/Summary'
import { Results } from './components/Results'

export function App() {
  const [input, setInput] = useState('')
  const [batch, setBatch] = useState<Batch | null>(null)
  const [busy, setBusy] = useState(false)
  const [stale, setStale] = useState(false)
  const [error, setError] = useState('')

  function edit(value: string) {
    setInput(value)
    setError('')
    setStale(Boolean(value && (batch || stale)))
    setBatch(null)
  }

  async function check() {
    if (!input.trim()) {
      setError('Enter at least one CIN or LLPIN, or choose Try sample.')
      return
    }
    setBusy(true)
    setBatch(null)
    setError('')
    setStale(false)
    try {
      // Give the browser a paint before a large synchronous batch.
      if (input.length > 30000) await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)))
      setBatch(processBatch(input, currentIndiaYear()))
    } catch {
      setError('Unable to check this list. Your input is still here. Try again or check a smaller batch.')
    } finally {
      setBusy(false)
    }
  }

  const summary = batch?.summary
  return (
    <>
      <Header />
      <main className="shell pt-7 pb-12 sm:pt-10">
        <h1 className="text-[27px] leading-tight font-bold tracking-tight sm:text-4xl">CIN &amp; LLPIN Checker</h1>
        <p className="mt-2 text-base text-slate-600" id="instructions">Paste one identifier per line to check formats, decode details and find duplicates.</p>
        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(310px,1fr)]">
          <Entry input={input} busy={busy} error={error} edit={edit} check={check} />
          <SummaryPanel summary={summary} />
        </div>
        <div role="status" aria-atomic="true">
          {stale && <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">Input changed. Check identifiers again to see updated results.</p>}
          <span className="sr-only">{busy ? 'Checking identifiers' : summary &&
            `Checked ${summary.total}. ${summary.valid} valid, ${summary.invalid} invalid, ${summary.duplicates} duplicates. Results below.`}</span>
        </div>
        <p className="mt-4 flex items-start gap-2 text-[13px] leading-5 text-slate-600">
          <Info aria-hidden size={16} className="mt-0.5 shrink-0" />
          Format checks only. This tool does not verify MCA registration, active status, compliance or current listing.
        </p>
        {batch && <Results batch={batch} />}
      </main>
    </>
  )
}
