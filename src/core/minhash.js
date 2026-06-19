// MinHash signatures and Jaccard similarity estimation.
//
// A MinHash signature is a vector of `numHashes` values; entry i is the minimum
// hash (under hash function i) over all shingles in the set. The probability
// that two sets agree on a given entry equals their Jaccard similarity, so the
// fraction of equal entries estimates Jaccard.

import { hash32WithSeed, makeHashSeeds } from './hash.js';

const MAX_U32 = 0xffffffff;

/**
 * Compute a MinHash signature for a set of shingles.
 *
 * @param {Set<string>|string[]} shingleSet
 * @param {object} [opts]
 * @param {number} [opts.numHashes=128]
 * @param {number} [opts.seed=1]
 * @param {number[]} [opts.seeds] - precomputed hash seeds (overrides numHashes/seed)
 * @returns {Uint32Array}
 */
export function minhashSignature(shingleSet, opts = {}) {
  const seeds = opts.seeds ?? makeHashSeeds(opts.numHashes ?? 128, opts.seed ?? 1);
  const sig = new Uint32Array(seeds.length).fill(MAX_U32);
  for (const shingle of shingleSet) {
    for (let i = 0; i < seeds.length; i++) {
      const h = hash32WithSeed(shingle, seeds[i]);
      if (h < sig[i]) sig[i] = h;
    }
  }
  return sig;
}

/**
 * Estimate Jaccard similarity from two equal-length signatures.
 * @param {ArrayLike<number>} sigA
 * @param {ArrayLike<number>} sigB
 * @returns {number} in [0, 1]
 */
export function estimateJaccard(sigA, sigB) {
  if (sigA.length !== sigB.length) {
    throw new Error('signatures must have equal length');
  }
  if (sigA.length === 0) return 0;
  let equal = 0;
  for (let i = 0; i < sigA.length; i++) {
    if (sigA[i] === sigB[i]) equal++;
  }
  return equal / sigA.length;
}

/**
 * Exact Jaccard similarity between two sets. Returns 0 when both are empty.
 * @param {Set<string>} a
 * @param {Set<string>} b
 * @returns {number}
 */
export function exactJaccard(a, b) {
  if (a.size === 0 && b.size === 0) return 0;
  let intersection = 0;
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  for (const x of small) if (large.has(x)) intersection++;
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}
