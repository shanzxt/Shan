import { useEffect, useRef } from "react"
import { stills } from "../pond/stills"
import "./cover.css"

// The opening of an issue: its picture from the pond, with the title on it.
export default function IssueCover({ issue }) {
  const still = stills[issue.id]
  const ref = useRef(null)

  // The menu is light while it stands on the picture.
  useEffect(() => {
    const html = document.documentElement
    if (!still) return
    const onScroll = () => html.classList.toggle("on-cover", ref.current.getBoundingClientRect().bottom > 60)
    onScroll()
    addEventListener("scroll", onScroll, { passive: true })
    return () => {
      removeEventListener("scroll", onScroll)
      html.classList.remove("on-cover")
    }
  }, [still])

  return (
    <header ref={ref} className={still ? "cover" : "cover is-plain"}>
      {still && (
        <picture>
          <source media="(max-aspect-ratio: 82/100)" srcSet={`${still.src}-phone.webp`} width="860" height="1180" />
          <img src={`${still.src}.webp`} alt={still.alt} width="2200" height="1180" fetchPriority="high" />
        </picture>
      )}
      <div>
        <h1>{issue.title}</h1>
        {issue.hook && <p className="hook">{issue.hook}</p>}
        <p>
          Issue {issue.number}, {issue.date}
          {issue.readingTime && <>, {issue.readingTime}</>}
        </p>
      </div>
    </header>
  )
}
