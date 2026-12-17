import test from "node:test"
import assert from "node:assert/strict"
import { pondLayout } from "./pondLayout.js"

test("pond uses sorted factors, absolute scaled loading and fractional root size", () => {
  const layout = pondLayout({
    weights: new Map([["a", .2], ["b", .3], ["c", .5]]),
    effective_n: 1.74,
    eigenvalues: [.1, 1.9, 1],
    eigenvectors: [[.2, -.8, .1], [.1, .2, -.9], [.3, .6, .5]],
  })
  assert.deepEqual(layout.roots.map(r => r.factor), [1, 2])
  assert.deepEqual(layout.roots.map(r => r.fraction), [1, .74])
  assert.deepEqual(layout.leaves.map(l => [l.id, l.root, l.weight]), [["a", 0, .2], ["b", 1, .3], ["c", 0, .5]])
})
test("pond handles empty, integer and a whole-universe effective rank", () => {
  assert.deepEqual(pondLayout(null), { roots: [], leaves: [], effective: 0 })
  const n = 45
  const layout = pondLayout({
    weights: new Map(Array.from({length:n}, (_,i)=>[i, 1/n])),
    effective_n: n,
    eigenvalues: Array(n).fill(1),
    eigenvectors: Array.from({length:n}, (_,i)=>Array.from({length:n}, (_,j)=>Number(i===j))),
  })
  assert.equal(layout.roots.length, n)
  assert.equal(layout.leaves.length, n)
  assert.equal(layout.roots.at(-1).fraction, 1)
  assert.equal(layout.leaves.at(-1).root, n-1)
})
