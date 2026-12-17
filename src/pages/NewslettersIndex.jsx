import TransitionLink from "../components/chrome/TransitionLink"
import Footer from "../components/Footer"
import { issuesByDate } from "../data/newsletter"
import { stills } from "../pond/stills"
import "../components/cover.css"

export default function NewslettersIndex() {
  return (
    <div className="morning morning-shell">
      <header className="morning-heading">
        <h1>All issues</h1>
      </header>
      <div className="issues">
        {issuesByDate.map((issue) => (
          <article key={issue.id}>
            <TransitionLink to={`/newsletters/${issue.id}`}>
              <div className="frame">
                <img src={stills[issue.id] ? `${stills[issue.id].src}.webp` : issue.coverImage} alt="" width="2200" height="1180" />
              </div>
              <h2>{issue.title}</h2>
              <p>{issue.hook}</p>
              <p>
                {issue.date}
                {issue.readingTime && <>, {issue.readingTime}</>}
              </p>
            </TransitionLink>
          </article>
        ))}
      </div>
      <Footer />
    </div>
  )
}
