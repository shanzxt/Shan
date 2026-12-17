import { Suspense, lazy, useMemo, useRef } from "react"
import { useParams } from "react-router-dom"
import Footer from "../components/Footer"
import { ArrowLeft, ArrowUpRight } from "lucide-react"
import { issuesByDate } from "../data/newsletter"
import { IssueBody, Lightbox, useLightbox } from "../components/IssueContent"
import { links } from "../data/links"
import GithubMark from "../components/icons/GithubMark"
import { TocInline, TocRail } from "../components/IssueToc"
import { useActiveHeading } from "../lib/useActiveHeading"
import ReadingRecorder from "../components/ReadingRecorder"
import ShareButton from "../components/ShareButton"
import TransitionLink from "../components/chrome/TransitionLink"
import { issueHeadings } from "../lib/headings"
import NotFound from "./NotFound"

// Recharts only ships for issues that actually have a masthead chart.
const IssueChart = lazy(() => import("../components/IssueChart"))

function NavPanel({issue, direction}) {
 return <TransitionLink to={`/newsletters/${issue.id}`} className="border-t border-line py-5 block">
 <span className="interface">{direction === "prev" ? "Previous issue" : "Next issue"}</span>
 <span className="block text-2xl mt-2">{issue.title}</span></TransitionLink>
}
function IssueMasthead({issue}) {
 return <header className="morning-heading issue-masthead">
  <p className="interface">Issue {issue.number} · {issue.date}{issue.readingTime && <> · {issue.readingTime}</>}</p>
  <h1>{issue.title}</h1>
  {issue.hook && <p className="issue-hook">{issue.hook}</p>}
  <p className="interface">Shantanu Somwanshi</p>
 </header>
}

export default function NewsletterIssue() {
  const { slug } = useParams()
  const index = issuesByDate.findIndex((i) => i.id === slug)
  const issue = index === -1 ? null : issuesByDate[index]
  const [lightboxImage, setLightboxImage] = useLightbox(issue?.id)
  const headings = useMemo(() => issueHeadings(issue?.content), [issue])
  const headingIds = useMemo(() => headings.map((h) => h.id), [headings])
  const active = useActiveHeading(headingIds)
  const articleRef = useRef(null)

  if (!issue) return <NotFound />

  // `issuesByDate` is newest-first; "previous" reads chronologically
  // earlier (higher array index), "next" chronologically later.
  const prevIssue = issuesByDate[index + 1] ?? null
  const nextIssue = issuesByDate[index - 1] ?? null

  return (
    <>
      <div className="morning morning-shell issue-page">
        <TransitionLink
          to="/newsletters"
          className="group readout inline-flex items-center gap-1.5 text-paper/60 transition-colors hover:text-accent print:hidden"
        >
          <ArrowLeft size={13} className="transition-transform group-hover:-translate-x-0.5" />
          all issues
        </TransitionLink>

        <IssueMasthead issue={issue} />

        <div className="reading-grid">
          <aside className="reading-rail">
            <TocRail headings={headings} active={active} />
          </aside>

          <article ref={articleRef} className="issue-article">
            <TocInline headings={headings} active={active} />

            {issue.chart && (
              <Suspense fallback={<div className="my-10 h-64 sm:h-80" />}>
                <IssueChart issue={issue} />
              </Suspense>
            )}

            <IssueBody content={issue.content} onOpenImage={setLightboxImage} />

            <div className="mt-16 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-6 font-mono text-[13px] print:hidden">
              <a
                href={issue.substackUrl}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex items-center gap-1.5 text-paper transition-colors hover:text-accent"
              >
                Read on Substack
                <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
              <a
                href={issue.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex items-center gap-1.5 text-paper transition-colors hover:text-accent"
              >
                <GithubMark size={14} />
                View the code
              </a>
              <ShareButton title={issue.title} />
              <a
                href={links.newsletter}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex h-11 items-center gap-1.5 bg-sun px-4 text-ink transition-colors hover:bg-sun/80"
              >
                Subscribe on Substack
                <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            </div>

            {(prevIssue || nextIssue) && (
              <nav aria-label="More issues" className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 print:hidden">
                {prevIssue ? <NavPanel issue={prevIssue} direction="prev" /> : <div className="hidden sm:block" />}
                {nextIssue && <NavPanel issue={nextIssue} direction="next" />}
              </nav>
            )}
          </article>

          <aside className="progress-rail">
            <ReadingRecorder targetRef={articleRef} headingIds={headingIds} />
          </aside>
        </div>
        <Footer inner />
      </div>
      <Lightbox image={lightboxImage} onClose={() => setLightboxImage(null)} />
    </>
  )
}
