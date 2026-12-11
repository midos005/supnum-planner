/**
 * Utilitaires de dates.
 * Toutes les dates du planning sont des chaînes « AAAA-MM-JJ » (date locale).
 * Les calculs passent par Date.UTC pour éviter les pièges des changements d'heure.
 */

/** Date locale d'un objet Date au format AAAA-MM-JJ. */
export function toISODate(d = new Date()) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Aujourd'hui (date locale). */
export function todayISO() {
  return toISODate(new Date())
}

/** Convertit AAAA-MM-JJ en nombre de jours depuis l'époque (UTC). */
function toDayNumber(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return Math.round(Date.UTC(y, m - 1, d) / 86400000)
}

/** Ajoute n jours (n peut être négatif). */
export function addDays(iso, n) {
  const date = new Date((toDayNumber(iso) + n) * 86400000)
  return date.toISOString().slice(0, 10)
}

/** Nombre de jours entre a et b (b - a). */
export function diffDays(a, b) {
  return toDayNumber(b) - toDayNumber(a)
}

/** Liste des dates de start à end inclus. */
export function dateRange(start, end) {
  const out = []
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d)
  return out
}

/** Jour de la semaine (0 = dimanche … 6 = samedi). */
export function weekday(iso) {
  return new Date(toDayNumber(iso) * 86400000).getUTCDay()
}

/** Prochain jour de semaine donné, strictement après `from` et au moins `minGap` jours plus tard. */
export function nextWeekday(from, targetDay, minGap = 1) {
  let d = addDays(from, minGap)
  while (weekday(d) !== targetDay) d = addDays(d, 1)
  return d
}

/** Locale Intl selon la langue (chiffres latins en arabe, comme en Mauritanie). */
export function intlLocale(lang) {
  if (lang === 'ar') return 'ar-u-nu-latn'
  return lang === 'en' ? 'en-GB' : 'fr-FR'
}

/** Objet Date à midi UTC (pour formater sans décalage de fuseau). */
function asDate(iso) {
  return new Date(`${iso}T12:00:00Z`)
}

/** Majuscule sur la première lettre seulement (« vendredi 11 décembre » → « Vendredi 11 décembre »). */
export function capFirst(str) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : str
}

/** « lundi » / « الاثنين ». */
export function formatWeekday(iso, lang) {
  return new Intl.DateTimeFormat(intlLocale(lang), { weekday: 'long', timeZone: 'UTC' }).format(asDate(iso))
}

/** « ven. 11 déc. » */
export function formatShortDate(iso, lang) {
  return capFirst(new Intl.DateTimeFormat(intlLocale(lang), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(asDate(iso)))
}

/** « vendredi 11 décembre » */
export function formatLongDate(iso, lang) {
  return capFirst(new Intl.DateTimeFormat(intlLocale(lang), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(asDate(iso)))
}

/** « 09:00 » → « 9:00 » */
export function formatTime(hhmm) {
  if (!hhmm) return ''
  return hhmm.replace(/^0(\d)/, '$1')
}

/** Durée en heures → « 1 h 30 » (fr), « 1h 30m » (en) ou « 1:30 س » (ar). */
export function formatHours(hours, lang) {
  const totalMin = Math.round(hours * 60)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  if (lang === 'ar') {
    if (h === 0) return `${m} د`
    return m ? `${h}:${String(m).padStart(2, '0')} س` : `${h} س`
  }
  if (h === 0) return `${m} min`
  if (lang === 'en') return m ? `${h}h ${String(m).padStart(2, '0')}m` : `${h}h`
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`
}

/** Nom du jour de semaine n (0 = dimanche … 6 = samedi). */
export function weekdayName(n, lang, style = 'long') {
  // 2026-01-04 est un dimanche
  return capFirst(
    new Intl.DateTimeFormat(intlLocale(lang), { weekday: style, timeZone: 'UTC' }).format(asDate(addDays('2026-01-04', n))),
  )
}
