/**
 * Bibliothèque des méthodes d'apprentissage : explication courte,
 * quand l'utiliser et étapes. Accordéons natifs (<details>) : accessibles au clavier.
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
      <p className="muted text-sm">{t('methods.intro')}</p>
      {METHOD_IDS.map((id) => {
        const m = list[id]
        return (
          <details
            key={id}
            open={highlight === id}
            className={`card group p-0 ${highlight === id ? 'ring-2 ring-indigo-400' : ''}`}
          >
            <summary className="flex min-h-[56px] cursor-pointer list-none items-center gap-3 rounded-3xl px-5 py-3 [&::-webkit-details-marker]:hidden">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-soft-fg"><Icon name={METHOD_ICON[id]} /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{m.name}</span>
                <span className="muted block text-sm">{m.short}</span>
              </span>
              <span className="text-slate-400 transition group-open:rotate-180" aria-hidden="true">▾</span>
            </summary>
            <div className="space-y-3 px-5 pb-5">
              <div>
                <p className="text-sm font-semibold">{t('methods.when')}</p>
                <p className="muted text-sm">{m.when}</p>
              </div>
              <div>
                <p className="text-sm font-semibold">{t('methods.steps')}</p>
                <ol className="mt-1 list-decimal space-y-1 ps-5 text-sm text-slate-700 dark:text-slate-300">
                  {m.steps.map((s) => <li key={s}>{s}</li>)}
                </ol>
              </div>
            </div>
          </details>
        )
      })}
    </div>
  )
}
