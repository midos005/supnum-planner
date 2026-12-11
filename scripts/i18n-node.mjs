/**
 * Fonction de traduction utilisable dans les tests Node (sans React).
 */
import { translations } from '../src/i18n/translations.js'

export function makeTPure(lang) {
  const dict = translations[lang]
  const get = (o, path) => path.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o)
  return (key, vars) => String(get(dict, key) ?? key).replace(/\{(\w+)\}/g, (_, k) => vars?.[k] ?? `{${k}}`)
}
