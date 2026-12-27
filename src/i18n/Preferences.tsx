import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react'
import { en, hi } from './messages'

type Language = 'en' | 'hi'
type Theme = 'system' | 'light' | 'dark'
type Preferences = {
  lang: Language
  theme: Theme
  setLang: (value: Language) => void
  setTheme: (value: Theme) => void
  t: typeof en
}

const Context = createContext<Preferences | null>(null)

function read(key: string) {
  try { return localStorage.getItem(key) } catch { return null }
}

function save(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch { /* Session-only preferences if storage is blocked. */ }
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [lang, language] = useState<Language>(() => read('filesure.language') === 'hi' ? 'hi' : 'en')
  const [theme, appearance] = useState<Theme>(() => {
    const saved = read('filesure.theme')
    return saved === 'light' || saved === 'dark' ? saved : 'system'
  })
  const t = lang === 'hi' ? hi : en

  useLayoutEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dataset.theme = theme
    document.title = t.title + ' | FileSure'
  }, [lang, theme, t])

  return <Context.Provider value={{
    lang, theme, t,
    setLang(value) { language(value); save('filesure.language', value) },
    setTheme(value) { appearance(value); save('filesure.theme', value) },
  }}>{children}</Context.Provider>
}

export function usePreferences() {
  const value = useContext(Context)
  if (!value) throw new Error('PreferencesProvider missing')
  return value
}
