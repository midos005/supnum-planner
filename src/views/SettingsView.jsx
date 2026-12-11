/**
 * Réglages : prénom, heures max par jour, langue, exemple, réinitialisation.
 */
import { useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import Icon from '../components/Icon.jsx'
import { formatHours } from '../lib/dates.js'

export default function SettingsView({ state, actions }) {
  const { t, lang } = useI18n()
  const [dialog, setDialog] = useState(null) // 'reset' | 'sample' | null
  const [name, setName] = useState(state.name)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight">{t('set.title')}</h1>

      <section className="card space-y-5">
        <div>
          <label htmlFor="set-name" className="label">
            {t('set.name')}
          </label>
          <input
            id="set-name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => actions.setName(name.trim())}
            autoComplete="given-name"
          />
        </div>

        <div>
          <label htmlFor="set-hours" className="label">
            {t('set.maxHours')}
          </label>
          <div className="flex items-center gap-4">
            <input
              id="set-hours"
              type="range"
              min={1}
              max={10}
              step={0.5}
              value={state.settings.maxHours}
              onChange={(e) => actions.setMaxHours(Number(e.target.value))}
              className="h-11 flex-1 accent-indigo-600"
              aria-valuetext={t('set.maxHoursValue', { hours: formatHours(state.settings.maxHours, lang) })}
            />
            <span className="w-24 text-end font-bold tabular-nums text-indigo-700 dark:text-indigo-300">{formatHours(state.settings.maxHours, lang)}</span>
          </div>
        </div>

        <div>
          <p className="label">{t('set.language')}</p>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label={t('set.language')}>
            {[
              ['fr', 'Français'],
              ['ar', 'العربية'],
            ].map(([code, label]) => (
              <button
                key={code}
                type="button"
                lang={code}
                aria-pressed={lang === code}
                onClick={() => actions.setLang(code)}
                className={`btn ${lang === code ? 'bg-indigo-600 text-white dark:bg-indigo-500' : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="section-title">{t('set.data')}</h2>
        <p className="muted text-sm">{t('set.dataHint')}</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" className="btn-soft" onClick={() => setDialog('sample')}>
            <Icon name="sparkles" />
            {t('set.loadSample')}
          </button>
          <button type="button" className="btn bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-200 dark:hover:bg-rose-500/25" onClick={() => setDialog('reset')}>
            <Icon name="trash" />
            {t('set.reset')}
          </button>
        </div>
      </section>

      <p className="muted text-center text-xs">{t('set.about')}</p>

      <ConfirmDialog
        open={dialog === 'reset'}
        title={t('set.resetTitle')}
        body={t('set.resetBody')}
        confirmLabel={t('set.confirmReset')}
        cancelLabel={t('set.cancel')}
        danger
        onCancel={() => setDialog(null)}
        onConfirm={() => {
          setDialog(null)
          actions.reset()
        }}
      />
      <ConfirmDialog
        open={dialog === 'sample'}
        title={t('set.sampleTitle')}
        body={t('set.sampleBody')}
        confirmLabel={t('set.confirm')}
        cancelLabel={t('set.cancel')}
        onCancel={() => setDialog(null)}
        onConfirm={() => {
          setDialog(null)
          actions.loadSample()
        }}
      />
    </div>
  )
}
