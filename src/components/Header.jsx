/**
 * En-tête : logo (ou bouton retour sur les sous-pages de « Plus ») et
 * bascule de langue FR / ع. Respecte la zone sûre du haut (encoche).
 */
import { useI18n } from '../i18n/I18nContext.jsx'
import Icon from './Icon.jsx'

export function LangButton({ onToggleLang }) {
  const { t, lang } = useI18n()
  return (
    <button
      type="button"
      onClick={onToggleLang}
      className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-full bg-surface px-3 text-small font-bold ring-1 ring-inset ring-line transition duration-fast hover:bg-surface-2"
      aria-label={t('switchLangLabel')}
    >
      <Icon name="globe" size={16} className="text-muted" />
      <span lang={lang === 'fr' ? 'ar' : 'fr'}>{lang === 'fr' ? 'ع' : 'FR'}</span>
    </button>
  )
}

export default function Header({ onToggleLang, title, onBack }) {
  const { t } = useI18n()
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-2 px-4">
        {onBack ? (
          <button type="button" onClick={onBack} className="-ms-2 inline-flex min-h-[44px] items-center gap-1 rounded-control pe-3 ps-1 hover:bg-surface-2" aria-label={`${t('common.back')} · ${t('more.title')}`} title={title}>
            <Icon name="chevron-left" />
            <span className="text-heading">{t('more.title')}</span>
          </button>
        ) : (
          <div className="flex items-center gap-2.5">
            <img src="./favicon.svg" alt="" className="h-8 w-8" />
            <span className="text-heading tracking-tight">{t('appName')}</span>
          </div>
        )}
        <LangButton onToggleLang={onToggleLang} />
      </div>
    </header>
  )
}
