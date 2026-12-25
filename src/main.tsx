import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { Engine } from './engine/Engine'
import { CursorTrail } from './engine/CursorTrail'
import Home from './pages/Home'
const Lab = import.meta.env.DEV ? lazy(() => import('./pages/Lab')) : null
import '@fontsource/cinzel/latin-500.css'
import '@fontsource/dm-sans/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import './theme/tokens.css'
import './theme/themes.css'
import './base.css'
import './status.css'

function PortfolioCursor() {
  return useLocation().pathname === '/' ? <CursorTrail /> : null
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <PortfolioCursor />
      <Engine>
        <Routes>
          <Route path="/" element={<Home />} />
          {Lab && (
            <Route
              path="/lab"
              element={
                <Suspense
                  fallback={
                    <div className="boot" role="status">
                      Loading FX Lab…
                    </div>
                  }
                >
                  <Lab />
                </Suspense>
              }
            />
          )}
          <Route
            path="*"
            element={
              <main className="missing">
                <span>404</span>
                <h1>Page not found</h1>
                <a href="/">Return to portfolio</a>
              </main>
            }
          />
        </Routes>
      </Engine>
    </BrowserRouter>
  </StrictMode>,
)
