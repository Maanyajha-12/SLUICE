import { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './tokens.css'
import { PixelHero } from './components/ui/pixel-perfect-hero'

const isConsole = /^\/console\/?$/.test(window.location.pathname)
const Console = lazy(() => import('./Console'))

if (isConsole) document.title = 'SLUICE • Proof console'

createRoot(document.getElementById('root')!).render(
  isConsole
    ? <Suspense fallback={<p role="status">Loading console…</p>}><Console /></Suspense>
    : <PixelHero />
)
