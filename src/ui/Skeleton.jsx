/** Bloc de chargement (au lieu d'un écran blanc). */
export default function Skeleton({ className = '' }) {
  return <div className={`animate-shimmer rounded-control bg-surface-2 ${className}`} aria-hidden="true" />
}

/** Squelette d'une page : titre + cartes. */
export function PageSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="…">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-28 w-full rounded-card" />
      <Skeleton className="h-48 w-full rounded-card" />
      <Skeleton className="h-28 w-full rounded-card" />
    </div>
  )
}
