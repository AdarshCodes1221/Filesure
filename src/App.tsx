import { useState } from 'react'
import { Info } from 'lucide-react'
import { processBatch, type Batch } from './batch/process'
import { currentIndiaYear, trimOuterSpaces } from './validation/shared'
import { Header } from './components/Header'
import { Entry } from './components/Entry'
import { usePreferences } from './i18n/Preferences'
import { SummaryPanel } from './components/Summary'
import { Results } from './components/Results'

export function App() {
  const [input, setInput] = useState('')
  const [batch, setBatch] = useState<Batch | null>(null)
  const [busy, setBusy] = useState(false)
  const [stale, setStale] = useState(false)
  const { t } = usePreferences()
  const [error, setError] = useState<'empty' | 'failure' | null>(null)

  function edit(value: string) {
    setInput(value)
    setError(null)
    setStale(Boolean(value && (batch || stale)))
    setBatch(null)
  }

  async function check() {
    if (!trimOuterSpaces(input)) {
      setError('empty')
      return
    }
    setBusy(true)
    setBatch(null)
    setError(null)
    setStale(false)
    try {
      // Give the browser a paint before a large synchronous batch.
      if (input.length > 30000) await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)))
      setBatch(processBatch(input, currentIndiaYear()))
    } catch {
      setError('failure')
    } finally {
      setBusy(false)
    }
  }

  const summary = batch?.summary
  return (
    <>
      <Header />
      <main className="shell pt-7 pb-12 sm:pt-11">
        <h1>{t.title}</h1>
        <p className="muted mt-2 text-base sm:text-[17px]">{t.intro}</p>
        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.85fr)_minmax(338px,1fr)]">
          <Entry hasInvisible={Boolean(batch?.rows.some(row => row.errors.some(error => error.code === 'invisible')))}
            input={input} busy={busy} error={error ? t[error] : ''} edit={edit} check={check} />
          <SummaryPanel summary={summary} />
        </div>
        <div role="status" aria-atomic="true">
          {stale && <p className="warning mt-4 rounded-xl p-4">{t.stale}</p>}
          <span className="sr-only">{busy ? t.busy : summary &&
            `${t.complete(summary.total, summary.invalid + summary.review)} ${t.valid} ${summary.valid}. ${t.duplicates} ${summary.duplicates}.`}</span>
        </div>
        <p className="muted mt-5 flex items-start gap-2 text-sm">
          <Info aria-hidden size={17} className="mt-0.5 shrink-0" /> {t.limitation}
        </p>
        {batch && <Results batch={batch} />}
      </main>
    </>
  )
}
