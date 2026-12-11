/**
 * Scène 1 (onboarding) : le logo Q05 en 3D.
 * Un anneau (tore) indigo, une aiguille courte indigo et l'aiguille verte qui
 * tourne lentement comme une horloge ; 6 blocs aux couleurs des matières
 * arrivent de loin et se rangent autour. La scène s'incline légèrement avec
 * la souris, le doigt ou l'inclinaison du téléphone (sur iPhone : après un
 * toucher, qui demande l'autorisation du gyroscope).
 */
import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import Stage from './Stage.jsx'
import { Q05 } from './support.js'
import { DARK, LIGHT } from '../lib/colors.js'
import { usePrefersDark } from '../hooks/usePrefersDark.js'

const R = 1.25 // rayon de l'anneau
const BLOCKS = 6
const easeOut = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3)

/** Inclinaison visée (souris, doigt, gyroscope), partagée par référence. */
function useTilt() {
  const tilt = useRef({ x: 0, y: 0 })
  useEffect(() => {
    const onPointer = (e) => {
      tilt.current.x = (e.clientY / window.innerHeight - 0.5) * 0.3
      tilt.current.y = (e.clientX / window.innerWidth - 0.5) * 0.4
    }
    const onOrient = (e) => {
      if (e.beta == null || e.gamma == null) return
      tilt.current.x = Math.max(-0.3, Math.min(0.3, ((e.beta - 45) / 45) * 0.15))
      tilt.current.y = Math.max(-0.4, Math.min(0.4, (e.gamma / 45) * 0.2))
    }
    window.addEventListener('pointermove', onPointer)
    window.addEventListener('deviceorientation', onOrient)
    return () => {
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('deviceorientation', onOrient)
    }
  }, [])
  return tilt
}

/** Aiguille : barre arrondie partant du centre, orientée par son groupe parent. */
function Hand({ length, thickness, color }) {
  return (
    <RoundedBox args={[thickness, length, thickness]} radius={thickness / 2.2} smoothness={4} position={[0, length / 2, 0]}>
      <meshStandardMaterial color={color} roughness={0.35} metalness={0.05} />
    </RoundedBox>
  )
}

function Clock({ tilt }) {
  const dark = usePrefersDark()
  const c = Q05[dark ? 'dark' : 'light']
  const pal = dark ? DARK : LIGHT
  const root = useRef()
  const green = useRef()
  const blocks = useRef([])
  const start = useRef(null)

  // Positions de départ (loin, derrière) et d'arrivée (autour de l'anneau)
  const targets = Array.from({ length: BLOCKS }, (_, i) => {
    const a = (i / BLOCKS) * Math.PI * 2 + Math.PI / 6
    return { a, x: Math.cos(a) * 2.15, y: Math.sin(a) * 2.15 }
  })

  useFrame((state, delta) => {
    if (start.current === null) start.current = state.clock.elapsedTime
    const t = state.clock.elapsedTime - start.current
    // Inclinaison douce vers la cible
    root.current.rotation.x += (tilt.current.x - root.current.rotation.x) * Math.min(1, delta * 3)
    root.current.rotation.y += (tilt.current.y - root.current.rotation.y) * Math.min(1, delta * 3)
    // Aiguille verte : un tour en 12 s, dans le sens des aiguilles d'une montre
    green.current.rotation.z = -Math.PI * 0.75 - (t / 12) * Math.PI * 2
    // Blocs : arrivée échelonnée (1,2 s chacun), puis léger flottement
    blocks.current.forEach((m, i) => {
      if (!m) return
      const k = easeOut((t - i * 0.12) / 1.2)
      const tg = targets[i]
      m.position.set(tg.x * (0.4 + 0.6 * k) + (1 - k) * Math.cos(tg.a) * 4, tg.y * (0.4 + 0.6 * k) + (1 - k) * Math.sin(tg.a) * 4, -3 * (1 - k) + Math.sin(t * 1.4 + i) * 0.06 * k)
      m.rotation.set(0.4 * (1 - k) + 0.3, 0.6 * (1 - k) + 0.5 + Math.sin(t * 0.8 + i) * 0.1, tg.a)
      m.scale.setScalar(0.3 + 0.7 * k)
    })
  })

  return (
    <group ref={root}>
      {/* Anneau du Q */}
      <mesh>
        <torusGeometry args={[R, 0.19, 24, 96]} />
        <meshStandardMaterial color={c.indigo} roughness={0.32} metalness={0.08} />
      </mesh>
      {/* Aiguille courte (vers le haut) */}
      <group position={[0, 0, 0.2]}>
        <Hand length={R * 0.6} thickness={0.17} color={c.indigo} />
      </group>
      {/* Aiguille verte : la queue du Q, plus longue que le rayon */}
      <group ref={green} position={[0, 0, 0.26]}>
        <Hand length={R * 1.62} thickness={0.24} color={c.green} />
      </group>
      {/* Centre */}
      <mesh position={[0, 0, 0.3]}>
        <sphereGeometry args={[0.17, 24, 24]} />
        <meshStandardMaterial color={c.indigo} roughness={0.3} />
      </mesh>
      {/* Blocs des matières */}
      {targets.map((_, i) => (
        <RoundedBox key={i} ref={(m) => (blocks.current[i] = m)} args={[0.42, 0.42, 0.42]} radius={0.09} smoothness={3}>
          <meshStandardMaterial color={pal[i % pal.length]} roughness={0.4} />
        </RoundedBox>
      ))}
    </group>
  )
}

export default function HeroScene({ active }) {
  const tilt = useTilt()
  // iPhone : le gyroscope n'est accessible qu'après une autorisation demandée sur un geste.
  const askMotion = () => {
    const D = window.DeviceOrientationEvent
    if (D && typeof D.requestPermission === 'function') D.requestPermission().catch(() => {})
  }
  return (
    <Stage active={active} camera={{ position: [0, 0, 7.4] }} onPointerDown={askMotion}>
      <Clock tilt={tilt} />
    </Stage>
  )
}
