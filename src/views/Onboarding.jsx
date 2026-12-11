/**
 * Accueil en 2 étapes : prénom, puis examens (ou exemple prêt à l'emploi).
 */
import { useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'
import { LangButton } from '../components/Header.jsx'
import ExamForm from '../components/ExamForm.jsx'
import Icon from '../components/Icon.jsx'
import { formatShortDate, formatTime } from '../lib/dates.js'

export default function Onboarding({ state, today, actions }) {
  const { t, lang } = useI18n()
  const [step, setStep] = useState(state.name ? 2 : 1)
  const [name, setName] = useState(state.name)

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col px-4 pb-10 pt-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="./favicon.svg" alt="" className="h-9 w-9" />
          <span className="text-lg font-extrabold">{t('appName')}</span>
        </div>
        <LangButton onToggleLang={actions.toggleLang} />
      </div>

      <p className="muted mt-8 text-sm font-semibold">{t('onb.step', { n: step })}</p>

      {step === 1 ? (
        <form
          className="mt-2 animate-fade-up space-y-6"
          onSubmit={(e) => {
            e.preventDefault()
            actions.setName(name.trim())
            setStep(2)
          }}
        >
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">{t('onb.welcome')}</h1>
            <p className="muted mt-3 text-lg leading-relaxed">{t('onb.intro')}</p>
          </div>
          <div className="card">
            <label htmlFor="onb-name" className="label">
              {t('onb.nameLabel')}
            </label>
            <input
              id="onb-name"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('onb.namePlaceholder')}
              autoComplete="given-name"
              autoFocus
            />
          </div>
          <button type="submit" className="btn-primary w-full py-3 text-base" disabled={!name.trim()}>
            {t('onb.next')}
          </button>
        </form>
      ) : (
        <div className="mt-2 animate-fade-up space-y-5">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">{t('onb.examsTitle', { name: state.name || '' })}</h1>
            <p className="muted mt-2">{t('onb.examsIntro')}</p>
          </div>

          {/* Examens déjà ajoutés */}
          {state.exams.length > 0 ? (
            <ul className="space-y-2">
              {state.exams.map((e) => (
                <li key={e.id} className="card flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate font-bold">{e.subject}</p>
                    <p className="muted text-sm">
                      {formatShortDate(e.date, lang)} · {formatTime(e.time)} · {t('exams.chapters', { n: e.chapters.length })}
                    </p>
                  </div>
                  <button type="button" className="btn-ghost w-11 px-0" onClick={() => actions.deleteExam(e.id)} aria-label={`${t('exams.delete')} ${e.subject}`}>
                    <Icon name="trash" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted text-sm">{t('onb.noExams')}</p>
          )}

          <ExamForm key={state.exams.length} today={today} onSubmit={actions.addExam} />

          <button type="button" className="btn-primary w-full py-3 text-base" disabled={state.exams.length === 0} onClick={actions.finishOnboarding}>
            <Icon name="sparkles" />
            {t('onb.generate')}
          </button>

          <div className="rounded-3xl border-2 border-dashed border-indigo-200 p-5 text-center dark:border-indigo-500/30">
            <p className="muted text-sm">{t('onb.orSample')}</p>
            <button type="button" className="btn-soft mt-3" onClick={actions.loadSample}>
              {t('onb.loadSample')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
