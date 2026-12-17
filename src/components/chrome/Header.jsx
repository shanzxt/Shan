import "./header.css"
import { useEffect, useRef, useState } from "react"
import { useLocation } from "react-router-dom"
import { lockScroll } from "../../lib/scroll"
import TransitionLink from "./TransitionLink"

const items = [
  { label: "Work", to: "/#work" },
  { label: "Newsletter", to: "/newsletters", match: ["/newsletters"] },
  { label: "Tool", to: "/portfolio", match: ["/portfolio", "/tools"] },
  { label: "Contact", to: "/#contact" },
]
const active = (item, path) => Boolean(item.match?.some((m) => path === m || path.startsWith(`${m}/`)))

// On the home page the menu stands on the water: no bar, light text.
// The same hash can be chosen twice, so the pond listens for an event.
const toPond = (to) => (e) => {
  const id = to.split("#")[1]
  if (!id || location.pathname !== "/") return
  e.preventDefault()
  history.replaceState(history.state, "", to)
  dispatchEvent(new CustomEvent("pond:go", { detail: id, cancelable: true })) && document.getElementById(id)?.scrollIntoView()
}

export default function Header() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const button = useRef(null)
  const home = pathname === "/"

  useEffect(() => {
    if (!open) return
    lockScroll(true)
    const onKey = (e) => {
      if (e.key !== "Escape") return
      setOpen(false)
      button.current?.focus()
    }
    addEventListener("keydown", onKey)
    return () => {
      lockScroll(false)
      removeEventListener("keydown", onKey)
    }
  }, [open])

  return (
    <header className={`site-header ${home ? "is-home" : ""} ${open ? "is-open" : ""}`}>
      <TransitionLink
        to="/"
        className="brand"
        onClick={(e) => {
          setOpen(false)
          if (home) toPond("/#top")(e)
        }}
      >
        Shantanu Somwanshi
      </TransitionLink>
      <button ref={button} type="button" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>
        {open ? "Close" : "Menu"}
      </button>
      <nav id="site-nav" aria-label="Main">
        {items.map((item) => (
          <TransitionLink
            key={item.label}
            to={item.to}
            aria-current={active(item, pathname) ? "page" : undefined}
            onClick={(e) => {
              setOpen(false)
              lockScroll(false)
              toPond(item.to)(e)
            }}
          >
            {item.label}
          </TransitionLink>
        ))}
      </nav>
    </header>
  )
}
