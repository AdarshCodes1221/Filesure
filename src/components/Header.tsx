import { useRef } from 'react'
import { BookOpen, ChevronDown, Languages, Layers, Monitor, Moon, Sun, X } from 'lucide-react'
import { usePreferences } from '../i18n/Preferences'

export function Header() {
  const guide = useRef<HTMLDialogElement>(null)
  const { lang, theme, t, setLang, setTheme } = usePreferences()
  const Icon = { system: Monitor, light: Sun, dark: Moon }[theme]
  return (
    <header className="topbar">
      <div className="shell flex min-h-17 flex-wrap items-center justify-between gap-1 py-2">
        <div className="brand" lang="en">
          <span className="mark"><Layers aria-hidden size={22} /></span>
          <span>File<span className="accent">Sure</span></span>
        </div>
        <div className="flex items-center gap-0.5 sm:gap-3">
          <button className="quiet min-w-11" aria-label={t.guide} title={t.guide}
            aria-haspopup="dialog" onClick={() => guide.current?.showModal()}>
            <BookOpen aria-hidden size={19} /><span className="hidden sm:inline">{t.guide}</span>
          </button>
          <span className="divider hidden sm:block" />
          <label className="preference" title={t.language}>
            <Languages aria-hidden size={17} className="hidden sm:block" />
            <span aria-hidden>{lang === 'hi' ? 'हिन्दी' : <><span className="sm:hidden">EN</span><span className="hidden sm:inline">English</span></>}</span>
            <ChevronDown size={14} aria-hidden />
            <select value={lang} aria-label={t.language} onChange={e => setLang(e.target.value === 'hi' ? 'hi' : 'en')}>
              <option lang="en" value="en">English</option>
              <option lang="hi" value="hi">हिन्दी</option>
            </select>
          </label>
          <label className="preference" title={t.theme}>
            <Icon aria-hidden size={18} /><span className="hidden sm:inline" aria-hidden>{t[theme]}</span>
            <ChevronDown aria-hidden size={14} />
            <select aria-label={t.theme} value={theme} onChange={e => {
              const next = e.target.value
              if (next === 'system' || next === 'light' || next === 'dark') setTheme(next)
            }}>
              {(['system','light','dark'] as const).map(k => <option key={k} value={k}>{t[k]}</option>)}
            </select>
          </label>
        </div>
      </div>
      <dialog ref={guide} aria-labelledby="guide-title" className="panel m-auto w-[min(92vw,34rem)] p-5 backdrop:bg-black/50">
        <div className="flex items-center justify-between">
          <h2 id="guide-title">{t.guide}</h2>
          <button className="icon-button" aria-label={t.close} onClick={() => guide.current?.close()}><X aria-hidden size={20} /></button>
        </div>
        <h3 className="mt-4 font-semibold">CIN · {t.cin}</h3>
        <code className="accent my-2 block break-all">L65993PN2007PLC130076</code>
        <p>{t.cinGuide}</p>
        <p className="mt-2">{t.yearGuide}</p>
        <h3 className="mt-5 font-semibold">LLPIN · {t.llpin}</h3>
        <code className="accent my-2 block">AAC-9147</code>
        <p>{t.llpGuide} {t.llpNote}</p>
        <p className="mt-5 border-t pt-4">{t.rules}</p>
        <p className="mt-3">{t.exportGuide}</p>
        <p className="mt-3">{t.industryScope}</p>
        <p className="mt-3">{t.caveat}</p>
      </dialog>
    </header>
  )
}
