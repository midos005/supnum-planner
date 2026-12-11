/**
 * Barre de progression accessible (role="progressbar").
 */
export default function ProgressBar({ value, label, color = 'bg-indigo-600 dark:bg-indigo-400', size = 'h-2.5' }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={`w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 ${size}`}
    >
      <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${pct}%` }} />
    </div>
  )
}
