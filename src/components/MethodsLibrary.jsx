/**
 * Bibliothèque des méthodes d'apprentissage : explication courte,
 * quand l'utiliser et étapes. Accordéons natifs (<details>), accessibles au clavier.
 */
import { useI18n } from '../i18n/I18nContext.jsx'
import { translations } from '../i18n/translations.js'
import { METHOD_ICON, METHOD_IDS } from '../lib/methods.js'
import Icon from './Icon.jsx'

export default function MethodsLibrary({ highlight }) {
  const { t, lang } = useI18n()
  const list = translations[lang].methods.list
  return (
    <div className="space-y-3">
      <p className="text-small text-muted">{t('methods.intro')}</p>
      {METHOD_IDS.map((id) => {
        const m = list[id]
        return (
          <details key={id} open={highlight === id} className={`group rounded-card bg-surface shadow-card ring-1 ${highlight === id ? 'ring-2 ring-primary' : 'ring-line'}`}>
            <summary className="flex min-h-[64px] cursor-pointer list-none items-center gap-3 rounded-card px-4 py-3 [&::-webkit-details-marker]:hidden">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-soft-fg">
                <Icon name={METHOD_ICON[id]} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-heading">{m.name}</span>
                <span className="block text-caption text-muted">{m.short}</span>
              </span>
              <Icon name="chevron-down" className="text-muted transition duration-base group-open:rotate-180" />
            </summary>
            <div className="space-y-4 px-4 pb-5 ps-[4.5rem]">
              <div>
                <p className="text-small font-semibold">{t('methods.when')}</p>
                <p className="text-small text-muted">{m.when}</p>
              </div>
              <div>
                <p className="text-small font-semibold">{t('methods.steps')}</p>
                <ol className="mt-2 space-y-2">
                  {m.steps.map((s, i) => (
                    <li key={s} className="flex gap-3 text-small">
                      <span className="tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-caption font-bold">{i + 1}</span>
                      <span className="pt-0.5">{s}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </details>
        )
      })}
    </div>
  )
}
