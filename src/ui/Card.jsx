/** Carte : surface arrondie avec bordure fine (style « flat » calme). */
export default function Card({ as: Tag = 'div', className = '', padded = true, tone, children, ...rest }) {
  const tones = {
    primary: 'bg-primary-soft text-primary-soft-fg ring-primary/20',
    success: 'bg-success-soft text-success-soft-fg ring-success/20',
    warn: 'bg-warn-soft text-warn-soft-fg ring-warn/25',
    danger: 'bg-danger-soft text-danger-soft-fg ring-danger/25',
    info: 'bg-info-soft text-info-soft-fg ring-transparent',
  }
  return (
    <Tag className={`rounded-card ring-1 ${tone ? tones[tone] : 'bg-surface ring-line shadow-card'} ${padded ? 'p-5' : ''} ${className}`} {...rest}>
      {children}
    </Tag>
  )
}
