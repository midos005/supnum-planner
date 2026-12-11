/**
 * Logo Q05 : une horloge dont l'aiguille verte forme la queue du Q.
 * - Version claire ou sombre choisie automatiquement (prefers-color-scheme).
 * - variant="mark"     : le symbole seul (décoratif par défaut)
 * - variant="wordmark" : le symbole remplace la lettre Q, suivi de « 05 » (Space Grotesk gras)
 */
export default function Logo({ variant = 'mark', size = 32, className = '', label }) {
  const mark = (
    <picture className="shrink-0" aria-hidden="true">
      <source srcSet="./logo-dark.svg" media="(prefers-color-scheme: dark)" />
      <img src="./logo.svg" alt="" width={size} height={size} style={{ width: size, height: size }} draggable="false" />
    </picture>
  )
  if (variant === 'mark')
    return label ? (
      <span role="img" aria-label={label} className={`inline-flex ${className}`}>{mark}</span>
    ) : (
      <span className={`inline-flex ${className}`}>{mark}</span>
    )
  return (
    // Toujours de gauche à droite (c'est un nom propre en caractères latins), même en arabe
    <span role="img" aria-label={label || 'Q05'} dir="ltr" className={`inline-flex items-center ${className}`} style={{ gap: size * 0.08 }}>
      {mark}
      <span aria-hidden="true" className="font-display font-bold leading-none tracking-tight text-fg" style={{ fontSize: size * 0.82 }}>
        05
      </span>
    </span>
  )
}
