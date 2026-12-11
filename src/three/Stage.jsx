/**
 * Canvas commun : résolution limitée à 1,5×, fond transparent, éclairage
 * simple (ambiant + directionnel, sans ombres temps réel), rendu en pause
 * quand `active` est faux.
 */
import { Canvas } from '@react-three/fiber'

export default function Stage({ active, frameloop = 'always', camera, children, onPointerDown, style }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      frameloop={active ? frameloop : 'never'}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      camera={{ fov: 38, position: [0, 0, 7], ...camera }}
      onPointerDown={onPointerDown}
      style={{ touchAction: 'pan-y', ...style }}
    >
      <ambientLight intensity={0.75} />
      <directionalLight position={[3, 4, 6]} intensity={1.4} />
      <directionalLight position={[-4, -2, 3]} intensity={0.35} />
      {children}
    </Canvas>
  )
}
