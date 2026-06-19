// Locality-Sensitive Hashing (LSH) via the banding technique.
//
// A MinHash signature of length numHashes is split into `bands` bands of `rows`
// rows each (bands * rows === numHashes). Two items become a candidate pair if
// they are identical in at least one band. The probability that two items with
// Jaccard s collide in some band is 1 - (1 - s^rows)^bands — an S-curve whose
// inflection ("threshold") is approximately (1/bands)^(1/rows). This lets us
// avoid the O(n^2) all-pairs comparison and only verify promising pairs.

import { fnv1a32 } from '../core/hash.js';

/**
 * Approximate similarity threshold for a banding configuration.
 * @param {number} bands
 * @param {number} rows
 * @returns {number}
 */
export function thresholdForBands(bands, rows) {
  return Math.pow(1 / bands, 1 / rows);
}

/**
 * Choose a (bands, rows) split of numHashes whose LSH threshold is closest to
 * the target similarity. Only divisor pairs of numHashes are considered.
 * @param {number} numHashes
 * @param {number} targetThreshold
 * @returns {{ bands: number, rows: number }}
 */
export function chooseBands(numHashes, targetThreshold) {
  let best = null;
  for (let rows = 1; rows <= numHashes; rows++) {
    if (numHashes % rows !== 0) continue;
    const bands = numHashes / rows;
    const t = thresholdForBands(bands, rows);
    const err = Math.abs(t - targetThreshold);
    if (!best || err < best.err) best = { bands, rows, err };
  }
  return { bands: best.bands, rows: best.rows };
}

/**
 * Hash one band (a slice of a signature) to a bucket key.
 * @param {ArrayLike<number>} sig
 * @param {number} start inclusive
 * @param {number} end exclusive
 * @returns {string}
 */
function bandKey(sig, start, end) {
  let h = 2166136261 >>> 0;
  for (let i = start; i < end; i++) {
    // fold each 32-bit value into the running FNV-style hash
    h = fnv1a32(`${h}:${sig[i]}`);
  }
  return String(h);
}

/**
 * Compute candidate duplicate pairs using LSH banding.
 * @param {Array<ArrayLike<number>>} signatures
 * @param {{ bands: number, rows: number }} cfg
 * @returns {Array<[number, number]>} unordered pairs with i < j, de-duplicated
 */
export function candidatePairs(signatures, cfg) {
  const { bands, rows } = cfg;
  if (signatures.length > 0 && bands * rows !== signatures[0].length) {
    throw new Error(
      `bands*rows (${bands * rows}) must equal signature length (${signatures[0].length})`
    );
  }
  const pairSet = new Set();
  const pairs = [];

  for (let b = 0; b < bands; b++) {
    const start = b * rows;
    const end = start + rows;
    const buckets = new Map();
    for (let idx = 0; idx < signatures.length; idx++) {
      const key = `${b}|${bandKey(signatures[idx], start, end)}`;
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = [];
        buckets.set(key, bucket);
      }
      bucket.push(idx);
    }
    for (const bucket of buckets.values()) {
      if (bucket.length < 2) continue;
      for (let a = 0; a < bucket.length; a++) {
        for (let c = a + 1; c < bucket.length; c++) {
          const i = bucket[a];
          const j = bucket[c];
          const lo = i < j ? i : j;
          const hi = i < j ? j : i;
          const pk = lo * signatures.length + hi;
          if (!pairSet.has(pk)) {
            pairSet.add(pk);
            pairs.push([lo, hi]);
          }
        }
      }
    }
  }
  return pairs;
}
