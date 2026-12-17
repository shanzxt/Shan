/** Map existing PCA results to the visible roots. Factor loadings are
 * eigenvector components multiplied by the square root of eigenvalue.
 * We assign on absolute loading (the sign of an eigenvector is arbitrary).
 * Only the displayed leading factors are candidates; the fractional root
 * denotes effective rank, not a fractional eigenvalue or risk contribution.
 */
export function pondLayout(stats) {
  if (!stats) return { roots: [], leaves: [], effective: 0 };
  const ids = [...stats.weights.keys()];
  const effective = Math.min(ids.length, Math.max(1, Number(stats.effective_n.toFixed(2))));
  const count = Math.ceil(effective);
  const order = stats.eigenvalues.map((_, i) => i)
    .sort((a, b) => stats.eigenvalues[b] - stats.eigenvalues[a] || a - b)
    .slice(0, count);
  const roots = order.map((factor, i) => ({
    factor,
    fraction: Math.min(1, effective - i),
  }));
  const leaves = ids.map((id, i) => {
    const loading = (k) => Math.abs(stats.eigenvectors[i][k]) * Math.sqrt(Math.max(0, stats.eigenvalues[k]));
    const factor = order.reduce((best, k) => loading(k) > loading(best) ? k : best, order[0]);
    return { id, weight: stats.weights.get(id), root: order.indexOf(factor) };
  });
  return { effective, roots, leaves };
}
