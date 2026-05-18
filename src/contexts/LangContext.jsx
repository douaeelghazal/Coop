import { createContext, useContext, useState, useMemo } from 'react'
import { createT } from '../i18n'

const LangContext = createContext({
  lang: 'fr',
  setLang: () => {},
  cycleLang: () => {},
  t: (k) => k,
})

const CYCLE = { fr: 'ar', ar: 'en', en: 'fr' }

export function LangProvider({ children }) {
  const [lang, setLang] = useState('fr')
  const t = useMemo(() => createT(lang), [lang])
  const cycleLang = () => setLang(l => CYCLE[l])

  return (
    <LangContext.Provider value={{ lang, setLang, cycleLang, t }}>
      {children}
    </LangContext.Provider>
  )
}

export const useLang = () => useContext(LangContext)
