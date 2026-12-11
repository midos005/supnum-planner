/**
 * Barre d'onglets en bas (mobile d'abord). Boutons de 56 px de haut.
 */
import { useI18n } from '../i18n/I18nContext.jsx'
import Icon from './Icon.jsx'

export const TABS = ['today', 'planning', 'exams', 'focus', 'stats']

export default function BottomNav({ current, onChange, focusRunning }) {
  const { t } = useI18n()
  return (
    <nav
      aria-label="Navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-slate-800 dark:bg-slate-950/90"
    >
      <ul className="mx-auto grid max-w-2xl grid-cols-5">
        {TABS.map((tab) => {
          const active = current === tab
          return (
            <li key={tab}>
              <button
                type="button"
                onClick={() => onChange(tab)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex h-16 w-full flex-col items-center justify-center gap-0.5 text-xs font-semibold transition ${
                  active ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <span className={`rounded-full px-4 py-1 transition ${active ? 'bg-indigo-100 dark:bg-indigo-500/20' : ''}`}>
                  <Icon name={tab} className="h-5 w-5" />
                </span>
                {t(`nav.${tab}`)}
                {tab === 'focus' && focusRunning && (
                  <span className="absolute top-2 h-2 w-2 translate-x-4 rounded-full bg-emerald-500 rtl:-translate-x-4" aria-hidden="true" />
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
