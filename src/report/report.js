// Human-readable text report for a dedupe result.

function pct(part, total) {
  if (total === 0) return '0.0%';
  return `${((part / total) * 100).toFixed(1)}%`;
}

/**
 * Format a dedupe result as a plain-text report.
 * @param {import('../dedupe/dedupe.js').DedupeResult} result
 * @param {{ threshold?: number, maxList?: number }} [opts]
 * @returns {string}
 */
export function formatReport(result, opts = {}) {
  const threshold = opts.threshold ?? 0.7;
  const maxList = opts.maxList ?? 50;
  const { stats, duplicates, clusters } = result;

  const lines = [];
  lines.push('minhash-dedupe report');
  lines.push('='.repeat(42));
  lines.push(`Documents scanned : ${stats.total}`);
  lines.push(`Similarity threshold: ${threshold}`);
  lines.push(`Candidate pairs   : ${stats.candidatePairs}`);
  lines.push(`Confirmed pairs   : ${stats.confirmedPairs}`);
  lines.push(`Duplicate clusters: ${clusters.length}`);
  lines.push(
    `Kept              : ${stats.kept}  (removed ${stats.removed}, ${pct(stats.removed, stats.total)})`
  );
  lines.push('');

  if (duplicates.length === 0) {
    lines.push('No near-duplicates found at this threshold. Dataset looks clean.');
    return lines.join('\n');
  }

  lines.push('Duplicates (dropped -> kept representative):');
  const shown = duplicates.slice(0, maxList);
  for (const d of shown) {
    lines.push(`  #${d.index}  ~  #${d.representative}   (similarity ${d.similarity.toFixed(2)})`);
  }
  if (duplicates.length > shown.length) {
    lines.push(`  ... and ${duplicates.length - shown.length} more`);
  }
  return lines.join('\n');
}
