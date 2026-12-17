import { links } from "../data/links"
import TransitionLink from "./chrome/TransitionLink"

export default function Footer() {
  return (
    <footer className="morning-footer interface">
      <TransitionLink to="/">Shantanu Somwanshi</TransitionLink>
      <nav aria-label="Footer">
        <a href={links.newsletter} target="_blank" rel="noreferrer">
          Substack
        </a>
        <a href={links.linkedin} target="_blank" rel="noreferrer">
          LinkedIn
        </a>
        <a href={links.github} target="_blank" rel="noreferrer">
          GitHub
        </a>
        <a href={links.email}>Email</a>
      </nav>
    </footer>
  )
}
