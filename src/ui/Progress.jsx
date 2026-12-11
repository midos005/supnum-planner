/** Barre et anneau de progression accessibles (role="progressbar"). */
export function ProgressBar({ value, label, tone = 'primary', className = '' }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  const fill = { primary: 'bg-primary', success: 'bg-success', warn: 'bg-warn' }[tone]
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className={`h-2 w-full overflow-hidden rounded-full bg-surface-2 ${className}`}>
      <div className={`h-full rounded-full transition-[width] duration-slow ease-out ${fill}`} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function ProgressRing({ value, size = 96, stroke = 9, label, tone = 'primary', children }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const color = { primary: 'stroke-primary', success: 'stroke-success', warn: 'stroke-warn' }[tone]
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-surface-2" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          className={`${color} transition-[stroke-dashoffset] duration-slow ease-out`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  )
}
