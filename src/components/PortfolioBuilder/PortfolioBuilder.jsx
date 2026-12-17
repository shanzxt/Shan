import TransitionLink from "../chrome/TransitionLink"
import ToolDisclaimer from "../ToolDisclaimer"
import UnderTheHood from "../UnderTheHood"
import IntroAnimation from "./IntroAnimation"
import FundPickerTool from "./FundPickerTool"
import Footer from "../Footer"

export default function PortfolioBuilder() {
 return <div className="morning morning-shell portfolio-page"><header className="morning-heading">
 <TransitionLink to="/">← Back home</TransitionLink><h1>Portfolio tool</h1><ToolDisclaimer />
 <a href="#fund-picker" className="interface mt-5 inline-block underline">Go to fund picker ↓</a>
 </header><details className="intro-lesson"><summary>The idea</summary><div className="py-8"><IntroAnimation /></div></details>
 <section id="fund-picker" className="scroll-mt-24 mt-16"><FundPickerTool /><ToolDisclaimer className="mt-8" /></section>
 <UnderTheHood /><Footer inner /></div>
}
