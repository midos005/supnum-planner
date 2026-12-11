/**
 * En-tête : logo (ou bouton retour sur les sous-pages de « Plus ») et
 * menu de langue (FR / EN / ع). Respecte la zone sûre du haut (encoche).
 */
import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../i18n/I18nContext.jsx'
import Icon from './Icon.jsx'
import Logo from './Logo.jsx'

/** Langues proposées : code, nom dans sa propre langue, abréviation du bouton. */
export const LANGS = [
  { code: 'fr', name: 'Français', short: 'FR' },
  { code: 'en', name: 'English', short: 'EN' },
  { code: 'ar', name: 'العربية', short: 'ع' },
]

/**
 * Bouton de langue : ouvre un petit menu (FR / EN / ع). Se ferme au choix,
 * avec Échap ou en touchant ailleurs ; le focus revient sur le bouton.
 */
export function LangButton({ onSetLang }) {
  const { t, lang } = useI18n()
  const [open, setOpen] = useState(false)
  const root = useRef(null)
  const btn = useRef(null)
  const current = LANGS.find((l) => l.code === lang) || LANGS[0]

  useEffect(() => {
    if (!open) return
    const onDown = (e) => { if (!root.current?.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus() } }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    root.current?.querySelector('[aria-current="true"]')?.focus()
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const choose = (code) => {
    setOpen(false)
    if (code !== lang) onSetLang(code)
    btn.current?.focus()
  }

  return (
    <div ref={root} className="relative">
      <button
        ref={btn}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-full bg-surface px-3 text-small font-bold ring-1 ring-inset ring-line transition duration-fast hover:bg-surface-2"
        aria-label={`${t('switchLangLabel')} (${current.name})`}
        aria-expanded={open}
        aria-haspopup="true"
      >
        <Icon name="globe" size={16} className="text-muted" />
        <span lang={current.code}>{current.short}</span>
      </button>
      {open && (
        <ul className="absolute end-0 top-full z-40 mt-2 w-44 animate-fade-in overflow-hidden rounded-control bg-surface py-1 shadow-float ring-1 ring-line" aria-label={t('switchLang')}>
          {LANGS.map((l) => (
            <li key={l.code}>
              <button
                type="button"
                lang={l.code}
                aria-current={l.code === lang ? 'true' : undefined}
                onClick={() => choose(l.code)}
                className={`flex min-h-[44px] w-full items-center justify-between gap-2 px-4 text-start text-body hover:bg-surface-2 ${l.code === lang ? 'font-bold text-primary' : ''}`}
              >
                {l.name}
                {l.code === lang && <Icon name="check" size={16} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default function Header({ onSetLang, title, onBack }) {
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
          <Logo variant="wordmark" size={30} label={t('appName')} />
        )}
        <LangButton onSetLang={onSetLang} />
      </div>
    </header>
  )
}
