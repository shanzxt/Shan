// Scroll is time. `KEYS` maps the scroll position (in screens) to a day and
// to the depth of the dive (0 = above the water, 1 = at the roots).
export const FULL = 2816 // leaves on Day 30, so that Day 24 has exactly 44
export const KEYS = [
  // screens, day, dive
  [0, 1, 0],
  [0.35, 1, 0],
  [1.5, 3, 0],
  [2.2, 4, 0],
  [3.4, 8, 0],
  [4.1, 8.6, 0],
  [5.2, 11, 0],
  [5.9, 11.6, 0],
  [7.1, 14, 0],
  [8.0, 14, 0],
  [9.2, 17, 0],
  [9.9, 17.6, 0],
  [11.0, 20, 0],
  [11.8, 20.6, 0],
  [13.2, 24, 0],
  [13.7, 24, 0],
  [14.9, 24, 1],
  [16.3, 24, 1],
  [17.4, 26, 0],
  [18.9, 29, 0],
  [20.0, 29, 0],
  [21.4, 30, 0],
  [22.2, 30, 0],
]
export const LAST = KEYS[KEYS.length - 1][0]
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export function at(s) {
  let i = 0
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= s) i++
  const a = KEYS[i]
  const b = KEYS[i + 1]
  const f = clamp((s - a[0]) / (b[0] - a[0]))
  const e = f * f * (3 - 2 * f)
  return { day: a[1] + (b[1] - a[1]) * f, dive: a[2] + (b[2] - a[2]) * e }
}
export const covered = (day) => Math.pow(2, day - 30)
// 0.0015%, 3.1%, 50%: two figures that mean something, the rest is zeros
export function percent(day) {
  const p = covered(day) * 100
  if (p >= 10) return `${Math.round(p)}%`
  const digits = Math.max(1, 1 - Math.floor(Math.log10(p)))
  return `${p.toFixed(digits)}%`
}
// Where the menu goes to, in screens
export const STOPS = { top: 0, riddle: 1.85, work: 3.75, quote: 7.55, run: 11.4, newsletter: 15.6, "day-29": 19.45, contact: 22.2 }

// The first place on the page where a day is reached (for a click on the line)
export function screenOf(day) {
  for (let i = 0; i < KEYS.length - 1; i++) {
    const [s0, d0] = KEYS[i]
    const [s1, d1] = KEYS[i + 1]
    if (d1 > d0 && day <= d1) return s0 + ((s1 - s0) * Math.max(0, day - d0)) / (d1 - d0)
  }
  return LAST
}
