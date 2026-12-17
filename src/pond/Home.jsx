import { useEffect, useRef } from "react"
import { useLocation } from "react-router-dom"
import TransitionLink from "../components/chrome/TransitionLink"
import { links } from "../data/links"
import { prefersReducedMotion } from "../lib/env"
import { getLenis } from "../lib/scroll"
import { KEYS, LAST, STOPS, at, covered, percent, screenOf } from "./days"
import "./pond.css"

// Every scene: where it shows (in screens of scroll) and its words.
// Quotes are from the issues, word for word.
const email = links.email.replace("mailto:", "")

function Scene({ from, to, at: stop, className = "", children, ...rest }) {
  return (
    <section data-from={from} data-to={to} data-at={stop} className={`scene ${className}`} {...rest}>
      {children}
    </section>
  )
}

export default function Home() {
  const root = useRef(null)
  const { hash } = useLocation()

  useEffect(() => {
    const el = root.current
    const html = document.documentElement
    const calm = prefersReducedMotion()
    const step = new URLSearchParams(location.search).has("step")
    let pond
    let dead = false
    html.classList.add("on-pond")

    const scenes = [...el.querySelectorAll(".scene")].map((e) => ({ e, a: +e.dataset.from, b: +e.dataset.to, at: +e.dataset.at }))
    const dayEl = el.querySelector(".day b")
    const pctEl = el.querySelector(".day span")
    const fill = el.querySelector(".thread i")
    const dot = el.querySelector(".thread em")
    const screens = () => Math.min(LAST, scrollY / innerHeight)
    const go = (s) => {
      const y = s * innerHeight
      const lenis = getLenis()
      const far = Math.abs(y - scrollY) / innerHeight
      if (lenis) lenis.scrollTo(y, { duration: Math.min(4.2, Math.max(1.2, far * 0.42)), easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) })
      else scrollTo({ top: y, behavior: calm ? "auto" : "smooth" })
    }

    let shown = ""
    const onFrame = ({ s, day }) => {
      for (const p of scenes) {
        const on = s >= p.a && s <= p.b
        if (on !== p.on) {
          p.on = on
          p.e.classList.toggle("on", on)
        }
      }
      const d = Math.min(30, Math.floor(day + 0.02))
      const cover = percent(day > 25 ? day : d)
      const text = `${d}|${cover}`
      if (text !== shown) {
        shown = text
        dayEl.textContent = `Day ${d} of 30`
        pctEl.textContent = `${cover} covered`
      }
      fill.style.transform = `scaleX(${covered(day)})`
      dot.style.transform = `translateX(${((day - 1) / 29) * 100}%)`
      html.classList.toggle("pond-top", s < 0.6)
      html.classList.toggle("pond-sun", s > 21)
    }

    // A link or a key press can reach a scene that is not on screen yet.
    const onFocus = (e) => {
      const p = scenes.find((x) => x.e.contains(e.target))
      if (p && !p.on && !html.classList.contains("pond-flat")) go(p.at)
    }
    const onGo = (e) => {
      const stop = STOPS[e.detail]
      if (stop !== undefined && !html.classList.contains("pond-flat")) {
        e.preventDefault()
        go(stop)
      }
    }
    const line = el.querySelector(".day")
    const onLine = (e) => {
      const r = line.getBoundingClientRect()
      go(screenOf(1 + 29 * Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))))
    }
    line.addEventListener("click", onLine)
    el.addEventListener("focusin", onFocus)
    addEventListener("pond:go", onGo)

    // Most people leave before Day 30. The tab says so.
    const title = document.title
    const onHide = () => {
      const { day } = at(screens())
      document.title = document.hidden && day < 29.5 && day > 1.5 ? `You quit on Day ${Math.floor(day)}` : title
    }
    document.addEventListener("visibilitychange", onHide)

    const flat = () => html.classList.add("pond-flat")
    onFrame({ s: screens(), day: at(screens()).day })
    import("./engine")
      .then(({ startPond }) => {
        if (dead) return
        pond = startPond({ canvas: el.querySelector("canvas"), calm, screens, onFrame })
        const stop = STOPS[location.hash.slice(1)]
        if (stop) {
          const y = stop * innerHeight
          getLenis()?.scrollTo(y, { immediate: true, force: true })
          scrollTo(0, y)
        }
        html.classList.add("pond-ready")
        if (step) window.__pond = { ...pond, go, at, KEYS, set: (s, dt = 1 / 30) => (scrollTo(0, s * innerHeight), pond.frame(dt, s)) }
        else pond.run()
      })
      .catch((err) => {
        console.warn(err)
        flat()
      })

    return () => {
      dead = true
      pond?.stop()
      el.removeEventListener("focusin", onFocus)
      removeEventListener("pond:go", onGo)
      document.removeEventListener("visibilitychange", onHide)
      document.title = title
      html.classList.remove("on-pond", "pond-ready", "pond-top", "pond-sun", "pond-flat")
    }
  }, [])

  // Menu links on this page change only the hash.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false // the scene itself opens at the right place
      return
    }
    if (hash) dispatchEvent(new CustomEvent("pond:go", { detail: hash.slice(1), cancelable: true }))
  }, [hash])

  const start = (e) => {
    if (dispatchEvent(new CustomEvent("pond:go", { detail: "riddle", cancelable: true }))) return
    e.preventDefault()
  }

  return (
    <div ref={root} className="pond" style={{ "--screens": LAST + 1 }}>
      <div className="stage" aria-hidden="true">
        <canvas />
      </div>

      <Scene from={-1} to={0.62} at={0} className="hero on">
        <h1>
          Shantanu <br />
          Somwanshi
        </h1>
        <p>I write a newsletter on personal finance and build the software behind it.</p>
        <div className="row">
          <a className="go" href="#riddle" onClick={start}>
            Start Day 1
          </a>
          <TransitionLink className="go" to="/newsletters">
            Read the newsletter
          </TransitionLink>
        </div>
      </Scene>

      <Scene from={1.15} to={2.5} at={1.85} className="say" id="riddle">
        <p>
          A lotus grows in a pond. It doubles in size every single day. <span>On Day 30, it covers the pond completely.</span>
        </p>
      </Scene>

      <Scene from={3.2} to={4.45} at={3.75} id="work">
        <h2>PoP</h2>
        <p>
          A safer way to buy from sellers on WhatsApp and Instagram. The payment waits until delivery, and only real buyers can write
          reviews.
        </p>
        <p className="fact">
          Built with a team at ETHGlobal Mumbai 2026. First place in Whitechain’s stablecoin payments prize.
        </p>
        <a className="go" href={links.popPrize} target="_blank" rel="noreferrer">
          See the result
        </a>
      </Scene>

      <Scene from={5.0} to={6.15} at={5.55}>
        <h2>SecondThought</h2>
        <p>An agent that stops an impulse purchase and saves the money instead.</p>
        <p className="fact">Built with a team for ETHGlobal Agentic Markets, December 2026.</p>
        <a className="go" href={links.secondThought} target="_blank" rel="noreferrer">
          Open the app
        </a>
      </Scene>

      <Scene from={7.0} to={8.3} at={7.55} className="quote">
        <blockquote>
          Nobody quits on Day 29. They quit on Day 14, when the pond is 0.0015% covered and they’ve been staring at it for a fortnight.
        </blockquote>
      </Scene>

      <Scene from={9.0} to={10.25} at={9.55}>
        <h2>QueLessly</h2>
        <p>Order from the college canteen with a QR code and pay with UPI. No app to download.</p>
        <a className="go" href={links.quelessly} target="_blank" rel="noreferrer">
          quelessly.com
        </a>
      </Scene>

      <Scene from={10.8} to={12.1} at={11.4} id="run">
        <h2>I also run.</h2>
        <p>
          Half marathon, Goa, 13 December 2026: 1:57:46. Kilometre 1 took 6:20. Kilometre 21 took 4:34, the fastest of all.
        </p>
      </Scene>

      <Scene from={12.95} to={13.95} at={13.4} className="say">
        <p>Forty-four leaves. They look like forty-four plants.</p>
      </Scene>

      <Scene from={15.15} to={16.5} at={15.6} id="newsletter">
        <h2>44 funds, 2 bets</h2>
        <p>Why you might be putting all your eggs in one basket (unknowingly)</p>
        <div className="row">
          <TransitionLink className="go" to="/newsletters/44-funds-2-bets">
            Read the issue
          </TransitionLink>
          <TransitionLink className="go" to="/portfolio">
            Count your own bets
          </TransitionLink>
        </div>
      </Scene>

      <Scene from={18.7} to={20.25} at={19.45} id="day-29">
        <h2>Day 29: Why You’ll Quit Before the Maths Starts Working</h2>
        <p>Everyone quits on Day 28. This is a newsletter for Day 29 people.</p>
        <div className="row">
          <TransitionLink className="go" to="/newsletters/day-29">
            Read the issue
          </TransitionLink>
          <TransitionLink className="go" to="/newsletters">
            All issues
          </TransitionLink>
        </div>
      </Scene>

      <Scene from={21.35} to={99} at={LAST} className="end" id="contact">
        <h2>You stayed.</h2>
        <p>
          Write to me at <a href={links.email}>{email}</a>
        </p>
        <div className="row">
          <a className="go" href={links.newsletter} target="_blank" rel="noreferrer">
            Substack
          </a>
          <a className="go" href={links.linkedin} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
          <a className="go" href={links.github} target="_blank" rel="noreferrer">
            GitHub
          </a>
        </div>
      </Scene>

      <div className="day" aria-hidden="true">
        <div className="thread">
          <i />
          <em />
        </div>
        <b>Day 1 of 30</b>
        <span>{percent(1)} covered</span>
      </div>
    </div>
  )
}
