import { Suspense, lazy, useEffect, useState } from "react"
import { isCapableDevice, useFinePointer, useReducedMotionPref } from "../../lib/env"

// Client-only layers: smooth scroll for a mouse or trackpad, and the
// command palette that opens with "/" or Cmd/Ctrl+K.
const CommandPalette = lazy(() => import("./CommandPalette"))

function isTyping(target) {
  const tag = target?.tagName
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable
}

export default function Effects() {
  const fine = useFinePointer()
  const reduced = useReducedMotionPref()
  const [paletteOpen, setPaletteOpen] = useState(false)

  useEffect(() => {
    if (!fine || reduced || !isCapableDevice() || location.search.includes("step")) return
    let lenis
    let cancelled = false
    import("lenis").then(({ default: Lenis }) => {
      if (cancelled) return
      lenis = new Lenis({
        autoRaf: true,
        lerp: 0.1,
        anchors: { offset: -80 },
        prevent: (node) => node.closest?.("[data-lenis-prevent]") != null,
      })
      window.__lenis = lenis
    })
    return () => {
      cancelled = true
      lenis?.destroy()
      delete window.__lenis
    }
  }, [fine, reduced])

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !isTyping(e.target))) {
        e.preventDefault()
        setPaletteOpen((open) => !open)
      }
    }
    const onOpen = () => setPaletteOpen(true)
    window.addEventListener("keydown", onKeyDown)
    window.addEventListener("palette:open", onOpen)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("palette:open", onOpen)
    }
  }, [])

  if (!paletteOpen) return null
  return (
    <Suspense fallback={null}>
      <CommandPalette onClose={() => setPaletteOpen(false)} />
    </Suspense>
  )
}
