/**
 * Illustration SVG statique (repli de la 3D) : le logo Q05 entouré de blocs
 * aux couleurs des matières. Décorative (aria-hidden).
 * variant : "hero" (blocs en cercle) | "star" (étoile) | "towers" (tours de blocs)
 */
import { usePrefersDark } from '../hooks/usePrefersDark.js'
import { DARK, LIGHT } from '../lib/colors.js'
import { Q05 } from './support.js'

export default function LogoIllustration({ variant = 'hero', towers = [], className = '' }) {
  const dark = usePrefersDark()
  const c = Q05[dark ? 'dark' : 'light']
  const pal = dark ? DARK : LIGHT
  const logo = (cx, cy, r) => (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={c.indigo} strokeWidth={r * 0.28} />
      <line x1={cx} y1={cy} x2={cx} y2={cy - r * 0.6} stroke={c.indigo} strokeWidth={r * 0.2} strokeLinecap="round" />
      <line x1={cx} y1={cy} x2={cx + r * 1.16} y2={cy + r * 1.16} stroke={c.green} strokeWidth={r * 0.28} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={r * 0.16} fill={c.indigo} />
    </g>
  )

  if (variant === 'towers') {
    const list = towers.length ? towers : [{ hours: 2, color: pal[0] }, { hours: 3, color: pal[1] }, { hours: 1.5, color: pal[2] }]
    const max = Math.max(...list.map((x) => x.hours), 1)
    const w = 300
    const step = w / (list.length + 1)
    return (
      <svg viewBox="0 0 300 180" className={className} aria-hidden="true">
        <rect x="10" y="150" width="280" height="14" rx="7" fill={c.slate} />
        {list.map((x, i) => {
          const n = Math.max(1, Math.round((x.hours / max) * 6))
          return Array.from({ length: n }, (_, k) => (
            <rect key={`${i}-${k}`} x={step * (i + 1) - 11} y={136 - k * 20} width="22" height="16" rx="4" fill={x.color} />
          ))
        })}
      </svg>
    )
  }

  const n = variant === 'star' ? 8 : 6
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2
        const r = variant === 'star' ? (i % 2 ? 66 : 100) : 96
        const x = 120 + Math.cos(a) * r
        const y = 120 + Math.sin(a) * r
        return <rect key={i} x={x - 10} y={y - 10} width="20" height="20" rx="5" fill={pal[i % pal.length]} transform={`rotate(${(a * 180) / Math.PI} ${x} ${y})`} />
      })}
      {logo(120, 120, 40)}
    </svg>
  )
}
