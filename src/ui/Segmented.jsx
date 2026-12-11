/** Choix segmenté visuel (groupe de vrais boutons radio). */
import Icon from '../components/Icon.jsx'

export default function Segmented({ name, legend, options, value, onChange, cols = 3, size = 'md' }) {
  const grid = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-2 sm:grid-cols-4' }[cols]
  return (
    <fieldset>
      {legend && <legend className="mb-1.5 block text-small font-semibold">{legend}</legend>}
      <div className={`grid gap-1 rounded-control bg-surface-2 p-1 ${grid}`}>
        {options.map((o) => (
          <label
            key={o.value}
            className={`flex ${size === 'lg' ? 'min-h-[52px] flex-col' : 'min-h-[44px]'} cursor-pointer items-center justify-center gap-1.5 rounded-[0.6rem] px-2 text-small font-semibold transition duration-fast focus-within:ring-2 focus-within:ring-ring ${
              value === o.value ? 'bg-surface text-primary shadow-card ring-1 ring-line' : 'text-muted hover:text-fg'
            }`}
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.icon && <Icon name={o.icon} size={18} />}
            {o.dots && (
              <span aria-hidden="true" className="flex gap-0.5">
                {[1, 2, 3].map((d) => (
                  <span key={d} className={`h-1.5 w-1.5 rounded-full ${d <= o.dots ? 'bg-current' : 'bg-current opacity-25'}`} />
                ))}
              </span>
            )}
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
