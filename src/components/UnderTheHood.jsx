const cells = [
  {
    tag: "Pipeline",
    body: "Fund identities and NAV history are resolved offline against mfapi.in and baked into a static JSON file. Nothing is fetched live — the browser only does arithmetic against a trusted, pre-verified blob.",
  },
  {
    tag: "Math engine",
    body: "Correlation, covariance, Jacobi eigen-decomposition, and effective-N all run client-side in plain JS, ported from a Python reference implementation and checked against it — 14/14 tests passing in both languages.",
  },
  {
    tag: "Dataset",
    body: "45 funds across 13 categories, 164 months of month-end NAV history (Jan 2013 – Aug 2026), hand-verified scheme codes rather than guessed ones.",
  },
  {
    tag: "Engineering log",
    body: "25 data-quality and implementation gotchas found and fixed along the way — wrong scheme codes, a 100x face-value consolidation, a Map-vs-object ordering bug — logged in the open.",
    href: "https://github.com/shanzxt/n2-Diversification/blob/main/GOTCHAS.md",
    linkLabel: "read GOTCHAS.md",
  },
]

export default function UnderTheHood() {
 return <section className="mt-24 border-t border-line pt-12"><h2 className="text-4xl">How this tool actually gets its numbers</h2><dl className="mt-8">{cells.map(c=><div className="border-b border-line py-5" key={c.tag}><dt className="interface font-semibold">{c.tag}</dt><dd className="mt-2">{c.body}{c.href && <a className="block underline mt-2" href={c.href} target="_blank" rel="noreferrer">{c.linkLabel}</a>}</dd></div>)}</dl></section>
}
