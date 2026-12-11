/**
 * Bien-être : rappel de pause / sommeil si l'étudiant dépasse son maximum
 * d'heures (ou s'il est tard), et astuce du jour.
 */
import { useI18n } from '../i18n/I18nContext.jsx'
import { translations } from '../i18n/translations.js'
import { diffDays, formatHours } from '../lib/dates.js'
import Icon from './Icon.jsx'
import { Card } from '../ui/index.js'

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
      <h2 id="wellbeing-title" className="text-heading">{t('wellbeing.title')}</h2>
      {(over || late) && (
        <Card tone="info" role="status" className="flex gap-3">
          <Icon name={over ? 'bed' : 'moon'} size={24} />
          <div>
            <p className="text-heading">{over ? t('wellbeing.overTitle', { hours: formatHours(maxHours, lang) }) : t('wellbeing.lateTitle')}</p>
            <p className="mt-1 text-small">{over ? t('wellbeing.overBody') : t('wellbeing.lateBody')}</p>
          </div>
        </Card>
      )}
      <Card tone="success" className="flex gap-3">
        <Icon name="leaf" size={24} />
        <div>
          <p className="text-heading">{t('wellbeing.tipTitle')}</p>
          <p className="mt-1 text-small">{tip}</p>
        </div>
      </Card>
    </section>
  )
}
