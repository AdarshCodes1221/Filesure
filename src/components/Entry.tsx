import { useRef } from 'react'
import { ArrowRight, FlaskConical, LoaderCircle, LockKeyhole, Trash2 } from 'lucide-react'
import { countIdentifiers } from '../batch/process'

const sample = `L65993PN2007PLC130076
AAC-9147
U00000DL2000PTC108492
AAA-12X4
X65993ZZ9999PLC130076
aac-9147
U40108CT2003SGC015821
AAA1234`

type Props = {
  input: string
  busy: boolean
  error: string
  edit: (value: string) => void
  check: () => void
}

export function Entry({ input, busy, error, edit, check }: Props) {
  const editor = useRef<HTMLTextAreaElement>(null)
  const numbers = useRef<HTMLDivElement>(null)
  const count = countIdentifiers(input)
  function replace(value: string) {
    edit(value)
    editor.current?.focus()
    editor.current?.scrollTo(0, 0)
  }

  return (
    <form className="panel min-w-0 p-4 sm:p-6" onSubmit={event => { event.preventDefault(); check() }}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-2">
        <label htmlFor="input" className="flex items-center gap-2 text-lg font-semibold">
          Identifiers
          <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-sm font-semibold text-violet-800">{count.toLocaleString('en-IN')}</span>
        </label>
        <div className="flex items-center gap-3">
          <button type="button" className="quiet text-violet-700" disabled={busy} onClick={() => replace(sample)}>
            <FlaskConical aria-hidden size={16} /> Try sample
          </button>
          <div className="h-4 border-l border-slate-200" />
          <button type="button" className="quiet" disabled={busy || !input} onClick={() => replace('')}>
            <Trash2 aria-hidden size={16} /> Clear
          </button>
        </div>
      </div>
      <div className="flex overflow-hidden rounded-xl border border-slate-300 font-mono text-sm leading-7 focus-within:border-violet-600 focus-within:ring-3 focus-within:ring-violet-100">
        <div ref={numbers} aria-hidden className="h-48 shrink-0 overflow-hidden border-r border-slate-200 bg-slate-50 px-2 py-3 text-right whitespace-pre text-slate-500 sm:h-52 sm:px-3">
          {Array.from({ length: input ? input.split(/\r\n?|\n/).length : 3 }, (_, i) => i + 1).join('\n')}
        </div>
        <textarea id="input" ref={editor} className="h-48 min-w-0 grow resize-none p-3 placeholder:text-slate-500 focus:outline-none sm:h-52"
          readOnly={busy} aria-describedby="instructions" aria-invalid={!!error} aria-errormessage={error ? 'error' : undefined}
          value={input} spellCheck={false} autoComplete="off" autoCorrect="off" autoCapitalize="off" wrap="off"
          placeholder={sample.split('\n').slice(0, 3).join('\n')}
          onChange={event => edit(event.target.value)}
          onScroll={event => { if (numbers.current) numbers.current.scrollTop = event.currentTarget.scrollTop }}
          onKeyDown={event => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
              event.preventDefault()
              if (!busy) check()
            }
          }}
        />
      </div>
      {error && <p id="error" role="alert" className="mt-3 font-medium text-red-800">{error}</p>}
      <div className="mt-5 flex flex-col-reverse justify-between gap-3 sm:flex-row sm:items-center">
        <p className="flex items-center gap-2 text-[13px] text-slate-600"><LockKeyhole size={15} aria-hidden /> Processed locally in your browser</p>
        <button type="submit" className="primary" disabled={busy} aria-keyshortcuts="Control+Enter Meta+Enter">
          {busy ? <>Checking… <LoaderCircle size={17} aria-hidden /></> : <>Check identifiers <ArrowRight size={17} aria-hidden /></>}
        </button>
      </div>
    </form>
  )
}
