import { createContext, useContext, useState, useMemo } from 'react'
import { createT } from '../i18n'

const LangContext = createContext({
  lang: 'fr',
  setLang: () => {},
  t: (k) => k,
})

export function LangProvider({ children }) {
  const [lang, setLang] = useState('fr')
  const t = useMemo(() => createT(lang), [lang])

  return (
    <LangContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LangContext.Provider>
  )
}

export const useLang = () => useContext(LangContext)
