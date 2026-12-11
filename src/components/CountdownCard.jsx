/**
 * Carte compte à rebours d'une échéance (examen, devoir, TP) : « J-3 · Python · lundi 9:00 ».
 * Orange quand il reste 2 jours ou moins.
 */
import { useI18n } from '../i18n/I18nContext.jsx'
import { translations } from '../i18n/translations.js'
import { capFirst, diffDays, formatTime, formatWeekday } from '../lib/dates.js'

/** Texte du compte à rebours selon la langue (pluriel arabe simplifié). */
export function countdownText(n, lang, t) {
  if (n < 0) return t('countdown.past')
  if (n === 0) return t('countdown.today')
  if (lang === 'ar') {
    if (n === 1) return t('countdown.tomorrow')
    if (n === 2) return 'بعد يومين'
    if (n <= 10) return `بعد ${n} أيام`
    return `بعد ${n} يومًا`
  }
  return t('countdown.label', { n })
}

export default function CountdownCard({ exam, today, color, compact = false }) {
  const { t, lang } = useI18n()
  const n = diffDays(today, exam.date)
  const urgent = n >= 0 && n <= 2
  const label = countdownText(n, lang, t)
  const when = `${capFirst(formatWeekday(exam.date, lang))} ${formatTime(exam.time)}`
  // Examen : la matière ; devoir / TP : le titre (la matière en dessous)
  const name = exam.type === 'exam' ? exam.subject : exam.title
  const typeLabel = `${translations[lang].items.icons[exam.type]} ${t(`items.types.${exam.type}`)}`

  return (
    <article
      className={`rounded-3xl p-4 ring-1 transition ${compact ? 'min-w-[11rem] shrink-0 snap-start' : ''} ${
        urgent
          ? 'bg-orange-50 ring-orange-300 dark:bg-orange-500/15 dark:ring-orange-400/50'
          : 'bg-white ring-slate-200/70 dark:bg-slate-900 dark:ring-slate-800'
      }`}
      aria-label={`${label} · ${t(`items.types.${exam.type}`)} · ${name} · ${when}`}
    >
      <div className="flex items-center gap-2">
        <span
          className={`rounded-full px-2.5 py-0.5 text-sm font-extrabold tabular-nums ${
            urgent ? 'bg-orange-500 text-white dark:bg-orange-400 dark:text-orange-950' : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
          }`}
        >
          {label}
        </span>
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
        <span className="muted ms-auto text-xs font-medium" aria-hidden="true">{typeLabel}</span>
      </div>
      <p className="mt-2 truncate text-base font-bold">{name}</p>
      {exam.type !== 'exam' && <p className="muted truncate text-xs">{exam.subject}</p>}
      <p className={`text-sm ${urgent ? 'text-orange-800 dark:text-orange-200' : 'muted'}`}>{when}</p>
    </article>
  )
}
