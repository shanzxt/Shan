import { issuesByDate } from "../data/newsletter"
import TransitionLink from "../components/chrome/TransitionLink"
import Footer from "../components/Footer"

export default function NewslettersIndex() {
  return <div className="morning morning-shell">
    <header className="morning-heading"><TransitionLink to="/">← Back home</TransitionLink><h1>All issues</h1></header>
    <div className="issue-index">{issuesByDate.map(issue => <article key={issue.id}>
      <p className="interface">{issue.date}{issue.readingTime && <> · {issue.readingTime}</>}</p>
      <h2><TransitionLink to={`/newsletters/${issue.id}`}>{issue.title}</TransitionLink></h2>
      <p>{issue.hook}</p>
    </article>)}</div><Footer inner />
  </div>
}
