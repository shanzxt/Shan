import { tools } from "../data/tools"
import { issues } from "../data/newsletter"
import TransitionLink from "../components/chrome/TransitionLink"
import ToolDisclaimer from "../components/ToolDisclaimer"
import Footer from "../components/Footer"

export default function Tools() {
 return <div className="morning morning-shell">
  <header className="morning-heading"><TransitionLink to="/">← Back home</TransitionLink><h1>Try the analysis yourself</h1><p>Interactive versions of the newsletter's own analysis, on the same data.</p><ToolDisclaimer /></header>
  <div className="issue-index">{tools.map(tool => {const issue=issues.find(x=>x.id===tool.issue);return <article key={tool.name}>
   <h2><TransitionLink to={tool.path}>{tool.title}</TransitionLink></h2><p>{tool.description}</p>
   <div className="mt-6 flex flex-wrap gap-6 interface"><TransitionLink to={tool.path} className="morning-button">Open the tool →</TransitionLink>{issue && <TransitionLink to={`/newsletters/${issue.id}`}>Explained in Issue {issue.number}: {issue.title}</TransitionLink>}</div>
  </article>})}</div><Footer inner />
 </div>
}
