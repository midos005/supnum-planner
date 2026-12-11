/**
 * Motif de fond très discret reprenant le cercle du logo Q05 (anneau + aiguille
 * verte). Décoratif (aria-hidden), derrière le contenu ; la lente rotation du
 * cercle pointillé est coupée avec prefers-reduced-motion (règle globale CSS).
 */
export default function BackgroundMotif() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <svg viewBox="0 0 400 400" className="absolute -end-40 -top-40 h-[30rem] w-[30rem] text-primary opacity-[0.07] dark:opacity-[0.1]">
        <circle cx="200" cy="200" r="150" fill="none" stroke="currentColor" strokeWidth="26" />
        <line x1="200" y1="200" x2="320" y2="320" stroke="rgb(var(--brand-green))" strokeWidth="26" strokeLinecap="round" />
      </svg>
      <svg viewBox="0 0 400 400" className="absolute -bottom-48 -start-48 h-[28rem] w-[28rem] animate-spin-slow text-primary opacity-[0.06]">
        <circle cx="200" cy="200" r="170" fill="none" stroke="currentColor" strokeWidth="6" strokeDasharray="4 22" strokeLinecap="round" />
      </svg>
    </div>
  )
}
