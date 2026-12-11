/**
 * Accueil en 3 étapes visibles : 1. prénom, 2. rythme (heures par jour,
 * coucher), 3. échéances. « Voir un exemple » est proposé dès la première
 * étape, juste sous le texte d'accueil (visible sans défiler), et à la dernière.
 */
import { useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'
import { LangButton } from '../components/Header.jsx'
import ItemForm from '../components/ItemForm.jsx'
import Icon from '../components/Icon.jsx'
import Logo from '../components/Logo.jsx'
import Lazy3D from '../three/Lazy3D.jsx'
import LogoIllustration from '../three/LogoIllustration.jsx'
import { Button, Card, Input } from '../ui/index.js'
import { isDeadline } from '../lib/scheduler.js'
import { formatHours, formatShortDate, formatTime, weekdayName } from '../lib/dates.js'

const STEPS = 3

export default function Onboarding({ state, today, actions }) {
  const { t, lang } = useI18n()
  const [step, setStep] = useState(state.name ? 3 : 1)
  const [name, setName] = useState(state.name)
  const st = state.settings

  const sample = (
    <div className="rounded-card border-2 border-dashed border-primary/30 p-5 text-center">
      <Button variant="soft" size="lg" icon="sparkles" onClick={actions.loadSample} full>
        {t('onb.seeSample')}
      </Button>
      <p className="mt-2 text-caption text-muted">{t('onb.sampleHint')}</p>
    </div>
  )

  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-lg flex-col px-4 pb-[calc(2.5rem+env(safe-area-inset-bottom))] pt-[calc(1.25rem+env(safe-area-inset-top))]">
      <div className="flex items-center justify-between">
        {step > 1 ? (
          <button type="button" onClick={() => setStep(step - 1)} className="-ms-2 inline-flex min-h-[44px] items-center gap-1 rounded-control pe-3 ps-1 text-small font-semibold hover:bg-surface-2">
            <Icon name="chevron-left" />
            {t('onb.back')}
          </button>
        ) : (
          <Logo variant="wordmark" size={30} label={t('appName')} />
        )}
        <LangButton onSetLang={actions.setLang} />
      </div>

      {/* Indicateur d'étapes */}
      <div className="mt-8" aria-live="polite">
        <div className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: STEPS }, (_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full transition duration-slow ${i < step ? 'bg-primary' : 'bg-line'}`} />
          ))}
        </div>
        <p className="mt-2 text-caption font-semibold text-muted">{t('onb.step', { n: step })}</p>
      </div>

      <div key={step} className="mt-4 flex-1 animate-fade-up space-y-6">
        {step === 1 && (
          <form
            className="space-y-6"
            onSubmit={(e) => {
              e.preventDefault()
              if (!name.trim()) return
              actions.setName(name.trim())
              setStep(2)
            }}
          >
            <div>
              {/* Héros : le logo en 3D (repli SVG sans WebGL ou avec « réduire les animations ») */}
              <Lazy3D
                scene="hero"
                className="h-48 overflow-hidden rounded-sheet bg-primary-soft/50"
                fallback={<LogoIllustration variant="hero" className="h-full w-full p-6" />}
              />
              <h1 className="mt-5 text-display">{t('onb.welcome')}</h1>
              <p className="mt-3 text-body text-muted">{t('onb.intro')}</p>
              {/* Démo : visible sans défiler, juste sous le texte d'accueil (bouton secondaire) */}
              <Button variant="soft" size="lg" icon="sparkles" onClick={actions.loadSample} full className="mt-5" aria-describedby="onb-sample-hint">
                {t('onb.seeSample')}
              </Button>
              <p id="onb-sample-hint" className="mt-2 text-center text-caption text-muted">{t('onb.sampleHint')}</p>
            </div>
            <Card>
              <Input id="onb-name" label={t('onb.nameLabel')} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('onb.namePlaceholder')} autoComplete="given-name" enterKeyHint="next" autoFocus />
            </Card>
            <Button type="submit" size="lg" full iconEnd="chevron-right" disabled={!name.trim()}>{t('onb.next')}</Button>
          </form>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h1 className="text-display">{t('onb.rhythmTitle')}</h1>
              <p className="mt-2 text-body text-muted">{t('onb.rhythmIntro')}</p>
            </div>
            <Card className="space-y-5">
              <div>
                <div className="mb-1.5 flex items-baseline justify-between">
                  <label htmlFor="onb-hours" className="text-small font-semibold">{t('set.maxHours')}</label>
                  <span className="tabular text-heading text-primary">{formatHours(st.maxHours, lang)}</span>
                </div>
                <input
                  id="onb-hours"
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={st.maxHours}
                  onChange={(e) => actions.setMaxHours(Number(e.target.value))}
                  className="h-11 w-full accent-[rgb(var(--primary))]"
                  aria-valuetext={formatHours(st.maxHours, lang)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input id="onb-start" type="time" dir="ltr" label={t('set.dayStart')} value={st.dayStart} onChange={(e) => e.target.value && actions.setSettings({ dayStart: e.target.value })} />
                <Input id="onb-bed" type="time" dir="ltr" label={t('set.bedtime')} value={st.bedtime} onChange={(e) => e.target.value && actions.setSettings({ bedtime: e.target.value })} />
              </div>
            </Card>
            <Button size="lg" full iconEnd="chevron-right" onClick={() => setStep(3)}>{t('onb.next')}</Button>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h1 className="text-display">{t('onb.examsTitle', { name: state.name || '' })}</h1>
              <p className="mt-2 text-body text-muted">{t('onb.examsIntro')}</p>
            </div>

            {state.items.length > 0 ? (
              <Card padded={false} as="ul" className="divide-y divide-line">
                {state.items.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 py-2 pe-2 ps-4">
                    <Icon name={e.type} className="text-primary" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-small font-semibold">{e.type === 'assignment' || e.type === 'lab' ? e.title : e.subject}</p>
                      <p className="tabular text-caption text-muted">
                        {t(`items.types.${e.type}`)} ·{' '}
                        {e.type === 'class' ? `${weekdayName(e.weekday, lang)} ${formatTime(e.start)}–${formatTime(e.end)}` : `${formatShortDate(e.date, lang)} · ${formatTime(e.time)}`}
                      </p>
                    </div>
                    <button type="button" className="flex h-11 w-11 items-center justify-center rounded-full text-danger hover:bg-danger-soft" onClick={() => actions.deleteItem(e.id)} aria-label={`${t('exams.delete')} ${e.subject}`}>
                      <Icon name="trash" size={18} />
                    </button>
                  </li>
                ))}
              </Card>
            ) : (
              <p className="text-small text-muted">{t('onb.noExams')}</p>
            )}

            <ItemForm key={state.items.length} today={today} onSubmit={actions.addItem} />

            <Button size="lg" full icon="sparkles" disabled={!state.items.some(isDeadline)} onClick={actions.finishOnboarding}>
              {t('onb.generate')}
            </Button>
            {sample}
          </div>
        )}
      </div>
    </div>
  )
}
