import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { de, en, type StringKey } from './strings'

export type Lang = 'en' | 'de'
export type Localized = { en: string; de: string }

const LANG_KEY = 'tfx-lang'

type I18n = {
  lang: Lang
  setLang: (lang: Lang) => void
  t: (key: StringKey, vars?: Record<string, string | number>) => string
  l: (value: Localized) => string
}

const I18nContext = createContext<I18n | null>(null)

function initialLang(): Lang {
  const param = new URLSearchParams(window.location.search).get('lang')
  if (param === 'de' || param === 'en') {
    localStorage.setItem(LANG_KEY, param)
    return param
  }
  const stored = localStorage.getItem(LANG_KEY)
  return stored === 'de' ? 'de' : 'en'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback((next: Lang) => {
    localStorage.setItem(LANG_KEY, next)
    setLangState(next)
  }, [])

  const value = useMemo<I18n>(() => {
    const dict = lang === 'de' ? de : en
    return {
      lang,
      setLang,
      t: (key, vars) => {
        let text: string = dict[key] ?? en[key] ?? key
        if (vars) for (const [k, v] of Object.entries(vars)) text = text.replaceAll(`{${k}}`, String(v))
        return text
      },
      l: (value) => value[lang],
    }
  }, [lang, setLang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n outside provider')
  return ctx
}
