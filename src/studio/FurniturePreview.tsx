import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode, type RefObject } from 'react'
import type { Dimensions } from './model'

export const FurnitureScene = lazy(() => import('./FurnitureScene'))

class SceneBoundary extends Component<{ children: ReactNode; onUnavailable: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onUnavailable() }
  render() { return this.state.failed ? null : this.props.children }
}

export function CanvasLayer({ ready, onUnavailable, children }: { ready: boolean; onUnavailable: () => void; children: ReactNode }) {
  return <SceneBoundary onUnavailable={onUnavailable}><Suspense fallback={null}>
    <div className={`canvas-layer ${ready ? 'canvas-ready' : ''}`} aria-hidden="true">{children}</div>
  </Suspense></SceneBoundary>
}

export function useFurniturePreview(target: RefObject<HTMLElement | null>) {
  const [onScreen, setOnScreen] = useState(false)
  const [tabVisible, setTabVisible] = useState(() => !document.hidden)
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [availability, setAvailability] = useState<'pending' | 'available' | 'fallback'>('pending')
  const [ready, setReady] = useState(false)
  const [phase, setPhase] = useState('Assembled')

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting))
    if (target.current) observer.observe(target.current)
    const visibility = () => setTabVisible(!document.hidden)
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const motion = () => setReduced(query.matches)
    document.addEventListener('visibilitychange', visibility)
    query.addEventListener('change', motion)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', visibility)
      query.removeEventListener('change', motion)
    }
  }, [target])

  useEffect(() => {
    if (!onScreen || !tabVisible || availability !== 'pending') return
    let context: WebGL2RenderingContext | null = null
    try { context = document.createElement('canvas').getContext('webgl2') } catch { /* Keep the static blueprint. */ }
    setAvailability(context ? 'available' : 'fallback')
    context?.getExtension('WEBGL_lose_context')?.loseContext()
  }, [availability, onScreen, tabVisible])

  const onUnavailable = useCallback(() => { setReady(false); setAvailability('fallback') }, [])
  const onPhase = useCallback((value: string) => { setPhase(value); setReady(true) }, [])
  const enabled = availability === 'available'
  return {
    active: onScreen && tabVisible, enabled, ready: enabled && ready, reduced,
    phase, onPhase, onUnavailable, unavailable: availability === 'fallback',
  }
}

export function DimensionOverlay({ dimensions }: { dimensions: Dimensions }) {
  return <div className="dimension-overlay" role="img" aria-label={`Approximate dimensions: ${dimensions.width} millimetres wide, ${dimensions.height} millimetres high and ${dimensions.depth} millimetres deep`}>
    <div className="dimension-height" aria-hidden="true"><span>H / {dimensions.height} mm</span></div>
    <div className="dimension-width" aria-hidden="true"><span>W / {dimensions.width} mm</span></div>
    <span className="dimension-depth" aria-hidden="true">D / {dimensions.depth} mm</span>
  </div>
}
