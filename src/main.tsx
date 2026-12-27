import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { PreferencesProvider } from './i18n/Preferences'
import './styles.css'

// Make the locally bundled typeface available before an offline language switch.
void document.fonts.load('1em "Noto Sans Devanagari"', 'हिन्दी').catch(() => {
  // If the font is blocked, the CSS system fallback remains usable.
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PreferencesProvider><App /></PreferencesProvider>
  </StrictMode>,
)
