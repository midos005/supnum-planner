/**
 * Scène 2 (fin de journée) : l'anneau du logo fait un tour complet pendant
 * que 8 blocs jaillissent du centre et s'assemblent en étoile ; tout s'efface
 * en fondu. Durée totale ≈ 2,5 s ; le composant parent retire la scène ensuite.
 */
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import Stage from './Stage.jsx'
import { Q05 } from './support.js'
import { DARK, LIGHT } from '../lib/colors.js'
import { usePrefersDark } from '../hooks/usePrefersDark.js'

export const CELEBRATION_MS = 2500
const N = 8
const ease = (x) => {
  const v = Math.min(1, Math.max(0, x))
  return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2
}

function Star() {
  const dark = usePrefersDark()
  const c = Q05[dark ? 'dark' : 'light']
  const pal = dark ? DARK : LIGHT
  const ring = useRef()
  const group = useRef()
  const blocks = useRef([])
  const mats = useRef([])
  const start = useRef(null)

  useFrame((state) => {
    if (start.current === null) start.current = state.clock.elapsedTime
    const t = state.clock.elapsedTime - start.current
    const k = ease(t / 1.6) // 0 → 1 pendant 1,6 s
    const fade = 1 - Math.min(1, Math.max(0, (t - 2.0) / 0.5)) // fondu sur la fin
    ring.current.rotation.y = k * Math.PI * 2 // un tour complet
    group.current.rotation.z = -k * Math.PI * 0.25
    group.current.scale.setScalar(0.6 + 0.4 * ease(t / 0.6))
    blocks.current.forEach((m, i) => {
      if (!m) return
      const a = (i / N) * Math.PI * 2 + Math.PI / 2
      const r = (i % 2 ? 1.35 : 2.25) * ease((t - 0.15 - i * 0.05) / 1.1) // branches longues / courtes = étoile
      m.position.set(Math.cos(a) * r, Math.sin(a) * r, 0)
      m.rotation.set(t * 2 * (1 - k), t * 1.5 * (1 - k), a)
    })
    mats.current.forEach((mat) => mat && (mat.opacity = fade))
  })

  const mat = (color, i) => (
    <meshStandardMaterial ref={(m) => (mats.current[i] = m)} color={color} roughness={0.35} transparent opacity={1} />
  )
  return (
    <group ref={group}>
      <mesh ref={ring}>
        <torusGeometry args={[1.0, 0.17, 24, 96]} />
        {mat(c.indigo, N)}
      </mesh>
      <mesh rotation={[0, 0, Math.PI * 0.25]} position={[0.62, -0.62, 0.05]}>
        <capsuleGeometry args={[0.13, 1.0, 8, 16]} />
        {mat(c.green, N + 1)}
      </mesh>
      {Array.from({ length: N }, (_, i) => (
        <RoundedBox key={i} ref={(m) => (blocks.current[i] = m)} args={[0.4, 0.4, 0.4]} radius={0.09} smoothness={3}>
          {mat(i % 2 ? c.green : pal[i % pal.length], i)}
        </RoundedBox>
      ))}
    </group>
  )
}

export default function CelebrationScene({ active }) {
  return (
    <Stage active={active} camera={{ position: [0, 0, 8] }}>
      <Star />
    </Stage>
  )
}
