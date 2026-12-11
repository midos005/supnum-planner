/** État vide illustré : icône dans un disque, phrase, action. */
import Icon from '../components/Icon.jsx'

export default function EmptyState({ icon = 'inbox', title, text, action, compact = false }) {
  return (
    <div className={`flex flex-col items-center text-center ${compact ? 'py-6' : 'py-10'}`}>
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft text-primary-soft-fg" aria-hidden="true">
        <Icon name={icon} size={28} />
      </span>
      <p className="mt-4 text-heading">{title}</p>
      {text && <p className="mt-1 max-w-xs text-small text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
