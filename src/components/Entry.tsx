import { useRef, useState } from 'react'
import { ArrowRight, ListPlus, Undo2, LockKeyhole, Trash2 } from 'lucide-react'
import { removeInvisible } from '../validation/shared'
import { countIdentifiers } from '../batch/process'
import { usePreferences } from '../i18n/Preferences'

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
  hasInvisible: boolean
  error: string
  edit: (value: string) => void
  check: () => void
}

export function Entry({ input, busy, hasInvisible, error, edit, check }: Props) {
  const editor = useRef<HTMLTextAreaElement>(null)
  const numbers = useRef<HTMLDivElement>(null)
  const { t } = usePreferences()
  const count = countIdentifiers(input)
  const [previous, setPrevious] = useState('')
  const [feedback, setFeedback] = useState<'cleared' | 'replaced' | 'restored' | 'cleaned' | null>(null)

  function replace(value: string, action: 'cleared' | 'replaced' | 'restored' | 'cleaned') {
    setPrevious(action === 'restored' ? '' : input)
    setFeedback(action)
    edit(value)
    editor.current?.focus()
    editor.current?.scrollTo(0, 0)
  }

  function submit() {
    if (busy) return
    if (count) {
      setPrevious('')
      setFeedback(null)
    } else editor.current?.focus()
    check()
  }

  return (
    <form className="panel flex min-w-0 flex-col p-4 sm:p-6" aria-busy={busy}
      onSubmit={event => { event.preventDefault(); submit() }}>
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <label htmlFor="input" className="heading">{t.identifiers}</label>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="quiet accent" disabled={busy} onClick={() => replace(sample, 'replaced')}>
            <ListPlus aria-hidden size={18} /> {t.sample}
          </button>
          <div className="divider" />
          <button type="button" className="quiet" disabled={busy || !input} onClick={() => replace('', 'cleared')}>
            <Trash2 aria-hidden size={16} /> {t.clear}
          </button>
        </div>
      </div>
      <p className="muted mb-4" id="instructions">{t.instructions}</p>
      <div className="editor flex grow flex-col overflow-hidden rounded-xl">
        <div className="relative flex min-w-0 grow py-3 font-mono text-[15px] leading-7">
          {!input && <span aria-hidden className="muted pointer-events-none example-preview absolute top-14 left-3 flex flex-col text-sm lg:hidden">
            <span className="text-xs font-semibold" style={{ fontFamily: 'Inter, Noto Sans Devanagari, sans-serif' }}>{t.example}</span>
            <span>L65993PN2007PLC130076</span>
            <span>AAC-9147</span>
          </span>}
          {input && <div ref={numbers} aria-hidden className="gutter">
            {Array.from({ length: input.split(/\r\n?|\n/).length }, (_, i) => i + 1).join('\n')}
          </div>}
          <textarea id="input" ref={editor} className="min-w-0 grow resize-none px-3 focus:outline-none"
            readOnly={busy} aria-describedby={error ? 'instructions error' : 'instructions'} aria-invalid={!!error}
            value={input} spellCheck={false} autoComplete="off" autoCorrect="off" autoCapitalize="off" wrap="off"
            placeholder={t.placeholder}
            onChange={event => { setPrevious(''); setFeedback(null); edit(event.target.value) }}
            onScroll={event => { if (numbers.current) numbers.current.scrollTop = event.currentTarget.scrollTop }}
            onKeyDown={event => {
              if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.nativeEvent.isComposing) {
                event.preventDefault()
                submit()
              }
            }}
          />
        </div>
        <div className="editor-footer muted flex flex-wrap items-center justify-between gap-1 border-t px-3 py-2 text-sm">
          <span>{t.count(count)}</span><kbd className="text-xs" lang="en">Ctrl / ⌘ + Enter</kbd>
        </div>
      </div>
      {hasInvisible && <div className="warning mt-3 flex flex-wrap items-center justify-between gap-x-2 rounded-lg px-3 py-1">
        <span className="text-sm">{t.hiddenFound}</span>
        <button id="clean-input" type="button" className="quiet underline" disabled={busy}
          onClick={() => replace(removeInvisible(input), 'cleaned')}>{t.clean}</button>
      </div>}
      {error && <p id="error" role="alert" className="danger mt-3 font-medium">{error}</p>}
      <div role="status">
        {feedback && <div className="tint mt-3 flex flex-wrap items-center justify-between gap-x-2 rounded-lg px-3 py-1">
          <span>{t[feedback]}</span>
          {previous && <button type="button" className="quiet accent" onClick={() => replace(previous,'restored')}>
            <Undo2 size={17} aria-hidden /> {t.undo}
          </button>}
        </div>}
      </div>
      <div className="mt-5 flex flex-col-reverse justify-between gap-3 sm:flex-row sm:items-center">
        <p className="muted flex items-center gap-2 text-sm"><LockKeyhole size={16} aria-hidden /> {t.privacy}</p>
        <button type="submit" className="primary" disabled={busy} aria-keyshortcuts="Control+Enter Meta+Enter">
          {busy ? t.busy : <>{t.check} <ArrowRight size={18} aria-hidden /></>}
        </button>
      </div>
    </form>
  )
}
