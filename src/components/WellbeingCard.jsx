/**
 * Bien-être : rappel de pause / sommeil si l'étudiant dépasse son maximum
 * d'heures (ou s'il est tard), et astuce du jour.
 */
import { useI18n } from '../i18n/I18nContext.jsx'
import { diffDays, formatHours } from '../lib/dates.js'
import { translations } from '../i18n/translations.js'
import Icon from './Icon.jsx'

export default function WellbeingCard({ studied, maxHours, today }) {
  const { t, lang } = useI18n()
  const over = studied >= maxHours
  const hour = new Date().getHours()
  const late = hour >= 23 || hour < 5
  // Astuce du jour : change chaque jour, identique toute la journée.
  const tips = translations[lang].wellbeing.tips
  const tip = tips[Math.abs(diffDays('2026-01-01', today)) % tips.length]

  return (
    <section aria-labelledby="wellbeing-title" className="space-y-3">
      <h2 id="wellbeing-title" className="section-title">
        {t('wellbeing.title')}
      </h2>

      {(over || late) && (
        <div role="status" className="flex gap-3 rounded-3xl bg-sky-50 p-4 ring-1 ring-sky-200 dark:bg-sky-500/10 dark:ring-sky-400/30">
          <Icon name="moon" className="mt-0.5 h-6 w-6 shrink-0 text-sky-600 dark:text-sky-300" />
          <div>
            <p className="font-bold text-sky-900 dark:text-sky-100">
              {over ? t('wellbeing.overTitle', { hours: formatHours(maxHours, lang) }) : t('wellbeing.lateTitle')}
            </p>
            <p className="mt-1 text-sm text-sky-800 dark:text-sky-200">{over ? t('wellbeing.overBody') : t('wellbeing.lateBody')}</p>
          </div>
        </div>
      )}

      <div className="flex gap-3 rounded-3xl bg-emerald-50 p-4 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:ring-emerald-400/30">
        <Icon name="bulb" className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-300" />
        <div>
          <p className="font-bold text-emerald-900 dark:text-emerald-100">{t('wellbeing.tipTitle')}</p>
          <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-200">{tip}</p>
          <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            {t('wellbeing.studied', { hours: formatHours(studied, lang) })}
          </p>
        </div>
      </div>
    </section>
  )
}
