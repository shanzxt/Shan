import { Suspense, lazy, useEffect, useRef } from "react"
import { Routes, Route, useLocation } from "react-router-dom"
import { Analytics } from "@vercel/analytics/react"
import Effects from "./components/chrome/Effects"
import ErrorBoundary from "./components/chrome/ErrorBoundary"
import Header from "./components/chrome/Header"
import RouteFallback from "./components/chrome/RouteFallback"
import NotFound from "./pages/NotFound"
import Home from "./pond/Home"
import { isInitialLoad, trackLocation } from "./lib/firstLoad"
import { routeChunks } from "./lib/routeChunks"
import { scrollToTop } from "./lib/scroll"
import { supportsViewTransitions } from "./lib/transition"

// Framer Motion-heavy interactive demo, only needed on its own route.
const PortfolioBuilder = lazy(routeChunks.portfolio)

const NewslettersIndex = lazy(routeChunks.newslettersIndex)
const NewsletterIssue = lazy(routeChunks.newsletterIssue)
const Tools = lazy(routeChunks.tools)

// Keeps <head> in sync on client-side navigation and resets scroll for
// plain route changes. The first render is skipped: the prerendered HTML
// already carries that route's head tags.
function RouteEffects() {
  const { pathname, hash } = useLocation()
  const firstRender = useRef(true)

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    if (!hash) scrollToTop()
    import("./lib/seo").then(({ applyRouteMeta }) => applyRouteMeta(pathname))
  }, [pathname, hash])

  return null
}

function Lazy({ children }) {
  return <Suspense fallback={<RouteFallback />}>{children}</Suspense>
}

export default function App() {
  const { pathname, key } = useLocation()
  trackLocation(key)
  // Browsers without View Transitions get a CSS entrance on client-side
  // route changes instead; the first (prerendered) route never animates.
  const enterClass = !isInitialLoad() && !supportsViewTransitions() ? "route-enter" : ""

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-accent focus:px-3 focus:py-2 focus:font-mono focus:text-sm focus:text-ink"
      >
        Skip to content
      </a>
      <Header />
      <RouteEffects />
      <main id="main" tabIndex={-1} className="outline-none">
        <ErrorBoundary key={pathname}>
          <div className={enterClass}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/portfolio" element={<Lazy><PortfolioBuilder /></Lazy>} />
              <Route path="/newsletters" element={<Lazy><NewslettersIndex /></Lazy>} />
              <Route path="/newsletters/:slug" element={<Lazy><NewsletterIssue /></Lazy>} />
              <Route path="/tools" element={<Lazy><Tools /></Lazy>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </div>
        </ErrorBoundary>
      </main>
      <Effects />
      {/* Cookieless page views; only reports on Vercel once enabled in the dashboard. */}
      <Analytics />
    </>
  )
}
