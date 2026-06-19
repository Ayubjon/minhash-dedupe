// High-level near-duplicate detection pipeline.
//
//   documents -> shingles -> MinHash signatures -> LSH candidate pairs
//             -> verify each candidate's estimated Jaccard against threshold
//             -> cluster confirmed pairs -> pick a representative per cluster
//
// The first occurrence (lowest index) in each cluster is kept; the rest are
// reported as duplicates of that representative.

import { shingles } from '../core/shingle.js';
import { minhashSignature, estimateJaccard } from '../core/minhash.js';
import { makeHashSeeds } from '../core/hash.js';
import { chooseBands, candidatePairs } from '../lsh/banding.js';
import { clusterPairs } from './cluster.js';

/**
 * @typedef {object} DedupeResult
 * @property {number[]} keptIndices
 * @property {number[]} duplicateIndices
 * @property {Array<{index:number, representative:number, similarity:number}>} duplicates
 * @property {number[][]} clusters         clusters with >1 member (sorted indices)
 * @property {object} stats
 */

/**
 * Detect near-duplicates among an array of text documents.
 *
 * @param {string[]} documents
 * @param {object} [opts]
 * @param {number} [opts.threshold=0.7]   Jaccard similarity to treat as duplicate
 * @param {number} [opts.numHashes=128]   MinHash permutations
 * @param {number} [opts.k=3]             shingle size
 * @param {'word'|'char'} [opts.mode='word']
 * @param {boolean} [opts.stripPunctuation=true]
 * @param {number} [opts.seed=1]
 * @returns {DedupeResult}
 */
export function dedupe(documents, opts = {}) {
  const threshold = opts.threshold ?? 0.7;
  const numHashes = opts.numHashes ?? 128;
  const k = opts.k ?? 3;
  const mode = opts.mode ?? 'word';
  const stripPunctuation = opts.stripPunctuation ?? true;
  const seed = opts.seed ?? 1;

  const n = documents.length;
  const empty = {
    keptIndices: [],
    duplicateIndices: [],
    duplicates: [],
    clusters: [],
    stats: { total: n, kept: 0, removed: 0, candidatePairs: 0, confirmedPairs: 0 },
  };
  if (n === 0) return empty;

  const seeds = makeHashSeeds(numHashes, seed);
  const shingleSets = documents.map((d) => shingles(d, { k, mode, stripPunctuation }));
  const signatures = shingleSets.map((s) => minhashSignature(s, { seeds }));

  if (n === 1) {
    return {
      keptIndices: [0],
      duplicateIndices: [],
      duplicates: [],
      clusters: [],
      stats: { total: 1, kept: 1, removed: 0, candidatePairs: 0, confirmedPairs: 0 },
    };
  }

  // LSH is used only as a recall-oriented prefilter: target a threshold below
  // the verification threshold so boundary pairs are over-generated as
  // candidates, then confirm each pair's exact estimated Jaccard below.
  const lshTarget = opts.lshThreshold ?? Math.max(0.1, threshold - 0.2);
  const { bands, rows } = chooseBands(numHashes, lshTarget);
  const candidates = candidatePairs(signatures, { bands, rows });

  // Verify each candidate pair with the estimated Jaccard from full signatures.
  const confirmed = [];
  const pairSim = new Map();
  for (const [i, j] of candidates) {
    const sim = estimateJaccard(signatures[i], signatures[j]);
    if (sim >= threshold) {
      confirmed.push([i, j]);
      pairSim.set(`${i}-${j}`, sim);
    }
  }

  const clusters = clusterPairs(n, confirmed);
  const multiClusters = clusters.filter((c) => c.length > 1);

  const keptIndices = [];
  const duplicateIndices = [];
  const duplicates = [];

  for (const cluster of clusters) {
    const representative = cluster[0]; // lowest index kept
    keptIndices.push(representative);
    for (let m = 1; m < cluster.length; m++) {
      const idx = cluster[m];
      duplicateIndices.push(idx);
      // similarity to the representative (estimate directly for clarity)
      const sim = estimateJaccard(signatures[representative], signatures[idx]);
      duplicates.push({ index: idx, representative, similarity: sim });
    }
  }

  keptIndices.sort((a, b) => a - b);
  duplicateIndices.sort((a, b) => a - b);
  duplicates.sort((a, b) => a.index - b.index);

  return {
    keptIndices,
    duplicateIndices,
    duplicates,
    clusters: multiClusters,
    stats: {
      total: n,
      kept: keptIndices.length,
      removed: duplicateIndices.length,
      candidatePairs: candidates.length,
      confirmedPairs: confirmed.length,
      bands,
      rows,
    },
  };
}
