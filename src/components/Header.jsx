/**
 * En-tête : logo, bouton de langue FR/AR et accès aux réglages.
 */
import { useI18n } from '../i18n/I18nContext.jsx'
import Icon from './Icon.jsx'

export function LangButton({ onToggleLang }) {
  const { t, lang } = useI18n()
  return (
    <button
      type="button"
      onClick={onToggleLang}
      className="btn-ghost px-3"
      aria-label={t('switchLangLabel')}
      lang={lang === 'fr' ? 'ar' : 'fr'}
    >
      <Icon name="globe" className="h-5 w-5" />
      <span>{t('switchLang')}</span>
    </button>
  )
}

export default function Header({ onToggleLang, onOpenSettings, settingsOpen }) {
  const { t } = useI18n()
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-slate-50/85 backdrop-blur dark:border-slate-800/70 dark:bg-slate-950/85">
      <div className="mx-auto flex h-16 max-w-2xl items-center justify-between gap-2 px-4">
        <div className="flex items-center gap-2">
          <img src="./favicon.svg" alt="" className="h-8 w-8" />
          <span className="text-lg font-extrabold tracking-tight">{t('appName')}</span>
        </div>
        <div className="flex items-center gap-1">
          <LangButton onToggleLang={onToggleLang} />
          <button
            type="button"
            onClick={onOpenSettings}
            className={`btn-ghost w-11 px-0 ${settingsOpen ? 'bg-slate-200 dark:bg-slate-800' : ''}`}
            aria-label={t('settings')}
            aria-pressed={settingsOpen}
          >
            <Icon name="settings" />
          </button>
        </div>
      </div>
    </header>
  )
}
