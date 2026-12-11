/**
 * Scène 3 (statistiques) : une tour de blocs par matière, posée en cercle sur
 * un socle arrondi ; hauteur = heures révisées (1 bloc = 30 min, plafonné).
 * On la fait tourner au doigt / à la souris (rotation horizontale seulement).
 * Rendu « à la demande » : aucune image calculée quand rien ne bouge.
 * Les mêmes données existent en 2D (légende + graphique) : rien n'est seulement en 3D.
 */
import { OrbitControls, RoundedBox } from '@react-three/drei'
import Stage from './Stage.jsx'
import { Q05 } from './support.js'
import { usePrefersDark } from '../hooks/usePrefersDark.js'

const MAX_BLOCKS = 12

function Towers({ data }) {
  const dark = usePrefersDark()
  const c = Q05[dark ? 'dark' : 'light']
  const blocksPer = data.map((d) => Math.max(1, Math.min(MAX_BLOCKS, Math.round(d.hours * 2))))
  const tallest = Math.max(...blocksPer, 1)
  const size = 0.42
  const gap = 0.06
  const h = Math.min(size + gap, 3.2 / tallest) // hauteur d'un étage (la tour la plus haute tient dans le cadre)
  const radius = data.length <= 1 ? 0 : Math.max(0.9, data.length * 0.24)

  return (
    <group position={[0, -1.35, 0]}>
      {/* Socle */}
      <mesh position={[0, -0.12, 0]}>
        <cylinderGeometry args={[radius + 0.75, radius + 0.85, 0.22, 64]} />
        <meshStandardMaterial color={c.slate} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius + 0.78, 0.045, 12, 96]} />
        <meshStandardMaterial color={c.indigo} roughness={0.4} />
      </mesh>
      {data.map((d, i) => {
        const a = (i / data.length) * Math.PI * 2
        const x = Math.sin(a) * radius
        const z = Math.cos(a) * radius
        return (
          <group key={d.subject} position={[x, 0, z]}>
            {Array.from({ length: blocksPer[i] }, (_, k) => (
              <RoundedBox key={k} args={[size, h - gap, size]} radius={Math.min(0.08, (h - gap) / 2.5)} smoothness={3} position={[0, (h - gap) / 2 + 0.02 + k * h, 0]}>
                <meshStandardMaterial color={d.color} roughness={0.45} />
              </RoundedBox>
            ))}
          </group>
        )
      })}
    </group>
  )
}

export default function StatsTowers({ active, data }) {
  return (
    <Stage active={active} frameloop="demand" camera={{ position: [0, 2.4, 6.2], fov: 36 }} style={{ touchAction: 'pan-y', cursor: 'grab' }}>
      <Towers data={data} />
      <OrbitControls
        makeDefault
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.12}
        minPolarAngle={1.05}
        maxPolarAngle={1.25}
        target={[0, 0.1, 0]}
      />
    </Stage>
  )
}
