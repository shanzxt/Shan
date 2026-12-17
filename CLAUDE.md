# shantests.in — project rules

Personal site for Shantanu Somwanshi, who writes a
personal finance / investing newsletter (shantanusomwanshi.substack.com)
and ships interactive tools built from it. Live at https://www.shantests.in.

Stack: Vite 8 + React 19 + Tailwind CSS v4 + Framer Motion + Recharts +
lucide-react + Lenis. No backend, no CMS. Every route is prerendered to
static HTML at build time and deployed on Vercel. The full design
rationale lives in `DESIGN.md`; session history and gotchas in
`PROGRESS.md`. This file is the rulebook — follow it exactly.

---

## 1. Working with the owner

- **The owner is new to React and JavaScript.** When they build a
  feature themselves, or ask how something works, explain step by step:
  which file to open, what to add and where (show the exact snippet),
  why it works, and how to check it in the browser (`npm run dev` →
  http://localhost:5173). Name the concept being used (prop, state,
  hook, import) in plain words the first time it appears. Don't skip
  steps or assume prior JS knowledge; don't dump a whole file when a
  small snippet will do.
- When doing the work yourself, keep the chat short and put details in
  commits / `PROGRESS.md`.

## 2. Deployment workflow (HARD RULE, every session)

Two deploy targets on Vercel:

- `staging` branch → Vercel preview / testing URL (safe to push)
- `main` branch → LIVE production site (protected)

Trigger phrases, and only these:

1. **"push"** ("push it", "push this", "push changes", "push to staging")
   → commit pending work, merge the current feature branch into
   `staging`, push **only** `staging`. Never push `main` for this
   phrase. Then give the testing link: check
   `gh api repos/shanzxt/Shan/commits/<sha>/status` for the Vercel
   status `target_url`; otherwise tell the owner to open the Vercel
   dashboard's Deployments tab. Wait for them to verify.
2. **"push to main site"** ("push main", "push production", "go live")
   → make sure `staging` is pushed and clean, then
   `git checkout main && git pull && git merge --ff-only staging` and
   push `main` with `ALLOW_MAIN_PUSH=1`. If fast-forward fails, open a
   PR `staging` → `main` with `gh` instead; if `gh` is unavailable,
   stop and say so. If wording is ambiguous ("deploy it", "ship it",
   "push to main", "publish"), **ask which one is meant** before acting.
3. **Never**, without explicit instruction in the current message: push
   `main`, run `vercel --prod` or promote a deployment, force-push
   `main` or `staging`, or change Vercel production branch/domain
   settings.

Local safety hook: `.git/hooks/pre-push` blocks pushes to `main` unless
`ALLOW_MAIN_PUSH=1` is set — only set it in the flow above. If
`git branch --show-current` is unexpected, or the owner is on `main`
when they say "push", stop and tell them first.

New work goes on a `feature/<name>` branch cut from `staging`. Commit
locally in small steps; only push on the trigger phrases.

## 3. Content and tone (non-negotiable)

- **Every number is real**, from the newsletter's Python analysis, the
  live Substack post, or `src/lib/portfolioEngine/funds_aligned.json`.
  Never invent figures, quotes or body copy — ask, or leave a clearly
  marked placeholder.
- **Never reword existing copy or newsletter text.** Re-layout and
  re-typeset freely; words and numbers stay identical. Issue `content`
  is transcribed word-for-word from Substack, never paraphrased.
- **No credential or title labels anywhere new** — no certification
  badges, "Level X" pills, seals or taglines in copy, meta tags,
  structured data or alt text. Existing copy that already mentions them
  stays as it is; nothing new repeats it. No new claims about the owner.
- Fund names are **examples of data, not recommendations**. Keep every
  disclaimer visible where it exists; any tool surface shows
  `<ToolDisclaimer />` ("Educational, not investment advice…").
- The newsletter is **personal finance / investing** broadly —
  compounding is one theme, not the scope.
- Voice: terse, first-person, concrete, no marketing fluff, no
  exclamation marks. Interface labels read like engraved panel text
  (see §5 readouts) and may be added freely — but labels are not claims.

## 4. Design

Read `DESIGN.md`. The home page is the pond (3D, `src/pond/`), where scroll is
time from Day 1 to Day 30. All other pages are calm reading pages with the
tokens in `src/index.css`. The old oscilloscope theme (SIGNAL / NOISE) is gone;
do not bring back its parts.

## 7. Code style

- Components `PascalCase.jsx`, one default export. No semicolons in site code
  (match the file you are in). Double quotes. Comments explain why.
- Anything that uses `window`, `document`, canvas or WebGL runs only in the
  client, so the prerender still works.
- Heavy pieces load late: the 3D engine, route pages (`lib/routeChunks.js`),
  Recharts, tools (`toolRegistry.js`).
- `lib/portfolioEngine/` has the maths and its tests. Do not change it.

## 8. Newsletter data (`src/data/newsletter.js`)

Each entry in `issues`: `id` (URL slug), `number`, `title`, `hook`,
`date` ("Sep 30, 2026"), `readingTime`, `coverImage`, `substackUrl`,
`githubUrl`, optional `tool` (key in `toolRegistry.js`), `stats` (4
`{ label, value }` callouts), optional `chart` (`{ years, series }`),
and `content` blocks:

- `{ type: "p", text }` — supports `**bold**`, `*italic*`, `[text](url)`
- `{ type: "h2", text }` — becomes a numbered § section + TOC entry
- `{ type: "quote", text }`, `{ type: "list", items }`
- `{ type: "image", src, alt, width, height, caption }` — PNG in
  `public/newsletter(s)/`; run `python scripts/make-webp.py` for the WebP
- `{ type: "tool", name }` — embeds a registered tool with disclaimer

**Adding an issue:** transcribe the Substack post exactly into a new
object, add images + WebP, `npm test` (checks images, dimensions, alt,
heading ids), `npm run build` (adds prerender page, sitemap, RSS). No
component changes needed. Issue pages render at `/newsletters/<id>`.

## 9. Commands and checks

```
npm run dev          # vite dev server, http://localhost:5173
npm run build        # client + SSR build, prerender every route to dist/
npm run preview      # serves dist/ (SPA shell only — check dist/ files for prerendered HTML)
npm run lint         # oxlint
npm test             # node:test unit tests (engine maths, newsletter data, headings)
npm run test:routes  # SSR build + render every route; fails on throw or accidental 404
```

Before calling any piece done: `npm run lint`, `npm test`,
`npm run build`, `npm run test:routes` all pass, and screenshots at
390px and 1440px look right
(`node scripts/screenshot.mjs <url> <width> <out.png> [scrollY] [js]`,
`MOUSE="x,y;x,y"` for hover states; it reports horizontal overflow).
Keep Lighthouse mobile accessibility at 100 and performance no lower
than the numbers recorded in `DESIGN.md`. CI
(`.github/workflows/ci.yml`) runs the same checks on PRs.
