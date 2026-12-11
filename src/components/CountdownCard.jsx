/**
 * Carte compte à rebours d'une échéance : « J-3 · Python · Lundi 9:00 ».
 * Ton « attention » (ambre) quand il reste 2 jours ou moins.
 */
import { useI18n } from '../i18n/I18nContext.jsx'
import { capFirst, diffDays, formatTime, formatWeekday } from '../lib/dates.js'
import Icon from './Icon.jsx'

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
  const name = exam.type === 'exam' ? exam.subject : exam.title
  const type = t(`items.types.${exam.type}`)

  return (
    <article
      className={`rounded-card p-4 ring-1 ${compact ? 'w-44 shrink-0 snap-start' : ''} ${urgent ? 'bg-warn-soft text-warn-soft-fg ring-warn/30' : 'bg-surface ring-line shadow-card'}`}
      aria-label={`${label} · ${type} · ${name} · ${when}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={`tabular rounded-full px-2.5 py-0.5 text-small font-extrabold ${urgent ? 'bg-warn text-warn-fg' : 'bg-primary-soft text-primary-soft-fg'}`}>{label}</span>
        <span className={`inline-flex items-center gap-1 text-micro font-semibold ${urgent ? '' : 'text-muted'}`} aria-hidden="true">
          <Icon name={exam.type} size={14} />
          {type}
        </span>
      </div>
      <p className="mt-3 flex items-center gap-2 text-heading">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
        <span className="truncate" dir="auto">{name}</span>
      </p>
      {exam.type !== 'exam' && <p className={`truncate text-caption ${urgent ? 'opacity-85' : 'text-muted'}`}>{exam.subject}</p>}
      <p className={`tabular mt-0.5 text-caption ${urgent ? 'font-semibold' : 'text-muted'}`}>{when}</p>
    </article>
  )
}
