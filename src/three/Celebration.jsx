/**
 * Surcouche de fin de journée (≈ 2,5 s) : scène 3D « étoile » ou, sans
 * WebGL / avec « réduire les animations », illustration statique. Se retire
 * d'elle-même, ou au toucher. Décorative : le message passe par le toast.
 * (Ce fichier n'importe pas Three.js : la scène est chargée à la demande.)
 */
import { useEffect } from 'react'
import Lazy3D from './Lazy3D.jsx'
import LogoIllustration from './LogoIllustration.jsx'

const DURATION = 2500

export default function Celebration({ onDone }) {
  useEffect(() => {
    const id = setTimeout(onDone, DURATION)
    return () => clearTimeout(id)
  }, [onDone])
  return (
    <div className="fixed inset-0 z-[55] flex animate-fade-in items-center justify-center bg-bg/70 backdrop-blur-sm" onClick={onDone} aria-hidden="true">
      <Lazy3D scene="celebration" className="h-[22rem] w-[22rem] max-w-full" fallback={<LogoIllustration variant="star" className="h-full w-full p-10" />} />
    </div>
  )
}
