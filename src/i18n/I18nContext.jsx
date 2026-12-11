/**
 * Contexte de langue : fournit t() (traduction) et lang à toute l'appli,
 * et met à jour <html lang dir> pour que l'arabe passe en RTL.
 */
import { createContext, useContext, useEffect, useMemo } from 'react'
import { translations } from './translations.js'

const I18nContext = createContext(null)

/** Lit une clé « a.b.c » dans un objet. */
function lookup(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj)
}

/** Remplace {var} par sa valeur. */
function interpolate(str, vars) {
  if (typeof str !== 'string' || !vars) return str
  return str.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`))
}

/** Fonction de traduction pour une langue (utilisable hors du contexte React). */
export function makeT(lang) {
  const dict = translations[lang] || translations.fr
  return (key, vars) => interpolate(lookup(dict, key) ?? lookup(translations.fr, key) ?? key, vars)
}

export function I18nProvider({ lang, children }) {
  // Direction du document : RTL pour l'arabe.
  useEffect(() => {
    const root = document.documentElement
    root.lang = lang
    root.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  const value = useMemo(() => {
    return { lang, t: makeT(lang), isRTL: lang === 'ar' }
  }, [lang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  return useContext(I18nContext)
}
