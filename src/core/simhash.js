// SimHash: a 32-bit locality-sensitive fingerprint.
//
// Each shingle is hashed to 32 bits. For every bit position we add +1 when the
// bit is set and -1 when it is clear, summed across all shingles. The final
// fingerprint has bit i set when the column sum is positive. Similar documents
// flip few bits, so a small Hamming distance means high similarity. SimHash is
// cheaper than MinHash and works well for short texts.

import { fnv1a32 } from './hash.js';

/**
 * Compute a 32-bit SimHash fingerprint for a set of shingles.
 * @param {Set<string>|string[]} shingleSet
 * @returns {number} unsigned 32-bit fingerprint
 */
export function simhash(shingleSet) {
  const counts = new Int32Array(32);
  let any = false;
  for (const shingle of shingleSet) {
    any = true;
    const h = fnv1a32(shingle);
    for (let b = 0; b < 32; b++) {
      if ((h >>> b) & 1) counts[b]++;
      else counts[b]--;
    }
  }
  if (!any) return 0;
  let fingerprint = 0;
  for (let b = 0; b < 32; b++) {
    if (counts[b] > 0) fingerprint |= (1 << b);
  }
  return fingerprint >>> 0;
}

/**
 * Hamming distance between two 32-bit integers (number of differing bits).
 * @param {number} a
 * @param {number} b
 * @returns {number} 0..32
 */
export function hammingDistance(a, b) {
  let x = (a ^ b) >>> 0;
  let count = 0;
  while (x) {
    x &= x - 1; // clear lowest set bit
    count++;
  }
  return count;
}

/**
 * Similarity in [0,1] derived from Hamming distance over 32 bits.
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
export function simhashSimilarity(a, b) {
  return 1 - hammingDistance(a, b) / 32;
}
