/** Pastille interactive (filtre, choix) : bouton avec état aria-pressed. */
import Icon from '../components/Icon.jsx'

export default function Chip({ selected = false, icon, className = '', children, ...rest }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-4 text-small font-semibold transition duration-fast ${
        selected ? 'bg-fg text-bg' : 'bg-surface text-fg ring-1 ring-inset ring-line hover:bg-surface-2'
      } ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} size={16} />}
      {children}
    </button>
  )
}
