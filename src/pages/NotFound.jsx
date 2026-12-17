import TransitionLink from "../components/chrome/TransitionLink"
import Footer from "../components/Footer"

export default function NotFound() {
 return <div className="morning morning-shell"><header className="morning-heading"><p className="interface">404</p><h1>Page not found.</h1><p>The page you asked for doesn't exist, or it moved.</p><div className="mt-8 flex flex-wrap gap-6 interface"><TransitionLink to="/" className="morning-button">Back home</TransitionLink><TransitionLink to="/newsletters">All issues</TransitionLink></div></header><Footer inner /></div>
}
