/**
 * Barre du bas : 4 onglets + bouton d'action central « Ajouter ».
 * « Plus » regroupe Échéances, Statistiques et Réglages.
 * Onglet actif : pastille colorée + texte primaire + aria-current.
 */
import { useI18n } from '../i18n/I18nContext.jsx'
import Icon from './Icon.jsx'

const MORE_VIEWS = new Set(['more', 'exams', 'stats', 'settings'])

export default function BottomNav({ current, onChange, onAdd, focusRunning }) {
  const { t } = useI18n()
  const tab = (id, icon) => {
    const active = id === 'more' ? MORE_VIEWS.has(current) : current === id
    return (
      <li key={id}>
        <button
          type="button"
          onClick={() => onChange(id)}
          aria-current={active ? 'page' : undefined}
          className={`relative flex h-16 w-full flex-col items-center justify-center gap-1 text-micro font-semibold transition duration-fast ${active ? 'text-primary' : 'text-muted hover:text-fg'}`}
        >
          <span className={`flex h-8 w-14 items-center justify-center rounded-full transition duration-base ease-out ${active ? 'bg-primary-soft' : ''}`}>
            <Icon name={icon} size={22} strokeWidth={active ? 2.1 : 1.75} />
          </span>
          {t(`nav.${id}`)}
          {id === 'focus' && focusRunning && <span className="absolute top-2.5 h-2 w-2 translate-x-4 rounded-full bg-success ring-2 ring-surface rtl:-translate-x-4" aria-hidden="true" />}
        </button>
      </li>
    )
  }
  return (
    <nav aria-label={t('nav.label')} className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
      <ul className="mx-auto grid max-w-2xl grid-cols-5 items-end">
        {tab('today', 'today')}
        {tab('planning', 'planning')}
        <li className="flex justify-center">
          <button
            type="button"
            onClick={onAdd}
            className="flex h-16 flex-col items-center justify-end gap-1 pb-1.5 text-micro font-semibold text-fg"
          >
            <span className="-mt-5 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-fg shadow-fab ring-4 ring-bg transition duration-fast active:scale-95">
              <Icon name="plus" size={26} strokeWidth={2.2} />
            </span>
            {t('nav.add')}
          </button>
        </li>
        {tab('focus', 'focus')}
        {tab('more', 'more')}
      </ul>
    </nav>
  )
}
