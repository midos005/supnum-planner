/**
 * Point d'entrée de la 3D, chargée paresseusement (Three.js est dans un
 * morceau séparé, jamais dans le premier affichage).
 * - Sans WebGL ou avec « réduire les animations » : illustration SVG statique.
 * - Le rendu est en pause quand la scène est hors écran ou l'onglet caché.
 * - Toujours décoratif : aria-hidden.
 * - Hors ligne avant la première mise en cache (morceau non pré-caché) ou si
 *   WebGL échoue : la limite d'erreur affiche l'illustration SVG.
 */
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { can3D } from './support.js'
import ChunkBoundary from '../components/ChunkBoundary.jsx'

const SCENES = {
  hero: lazy(() => import('./HeroScene.jsx')),
  celebration: lazy(() => import('./CelebrationScene.jsx')),
  stats: lazy(() => import('./StatsTowers.jsx')),
}

export default function Lazy3D({ scene, fallback, className = '', ...props }) {
  const ref = useRef(null)
  const ok = useMemo(can3D, [])
  const [inView, setInView] = useState(false)
  const [seen, setSeen] = useState(false)
  const [pageVisible, setPageVisible] = useState(() => typeof document === 'undefined' || document.visibilityState === 'visible')

  useEffect(() => {
    if (!ok || !ref.current) return
    const io = new IntersectionObserver(([e]) => {
      setInView(e.isIntersecting)
      if (e.isIntersecting) setSeen(true)
    })
    io.observe(ref.current)
    const onVis = () => setPageVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVis)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [ok])

  const Scene = SCENES[scene]
  return (
    <div ref={ref} className={className} aria-hidden="true">
      {ok && seen ? (
        <ChunkBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <Scene active={inView && pageVisible} {...props} />
          </Suspense>
        </ChunkBoundary>
      ) : (
        fallback
      )}
    </div>
  )
}
