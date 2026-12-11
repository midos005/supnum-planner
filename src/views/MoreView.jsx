/**
 * Vue « Plus » : accès aux Échéances, Statistiques, Réglages et à la langue.
 */
import { useI18n } from '../i18n/I18nContext.jsx'
import Icon from '../components/Icon.jsx'
import { Card, Segmented } from '../ui/index.js'

export default function MoreView({ state, actions }) {
  const { t } = useI18n()
  const rows = [
    ['exams', 'exams', t('more.exams'), t('more.examsHint'), state.items.length],
    ['stats', 'stats', t('more.stats'), t('more.statsHint')],
    ['settings', 'settings', t('more.settings'), t('more.settingsHint')],
  ]
  return (
    <div className="space-y-6">
      <h1 className="text-display">{t('more.title')}</h1>
      <Card padded={false} as="ul" className="divide-y divide-line overflow-hidden">
        {rows.map(([view, icon, title, hint, count]) => (
          <li key={view}>
            <button type="button" onClick={() => actions.goTo(view)} className="flex w-full items-center gap-4 px-4 py-4 text-start transition duration-fast hover:bg-surface-2">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-soft-fg">
                <Icon name={icon} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-heading">{title}</span>
                <span className="block text-caption text-muted">{hint}</span>
              </span>
              {count > 0 && <span className="tabular rounded-full bg-surface-2 px-2.5 py-0.5 text-caption font-semibold text-muted">{count}</span>}
              <Icon name="chevron-right" className="text-muted" />
            </button>
          </li>
        ))}
      </Card>
      <Card>
        <Segmented
          name="more-lang"
          legend={t('more.language')}
          cols={3}
          value={state.lang}
          onChange={actions.setLang}
          options={[
            { value: 'fr', label: 'Français' },
            { value: 'en', label: 'English' },
            { value: 'ar', label: 'العربية' },
          ]}
        />
      </Card>
    </div>
  )
}
