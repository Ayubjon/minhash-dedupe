// Fast, deterministic 32-bit string hashing with no dependencies.
//
// MinHash needs many independent hash functions. We use FNV-1a as a base hash
// and derive a family of seeded hashes by mixing the base value with a seed
// through an integer finalizer (xmxmx, à la MurmurHash3). All arithmetic is
// kept in unsigned 32-bit space via `>>> 0`.

const FNV_OFFSET = 2166136261;
const FNV_PRIME = 16777619;

/**
 * FNV-1a 32-bit hash of a string (unsigned).
 * @param {string} str
 * @returns {number} integer in [0, 2^32)
 */
export function fnv1a32(str) {
  let h = FNV_OFFSET;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    // h *= FNV_PRIME using Math.imul to stay in 32-bit
    h = Math.imul(h, FNV_PRIME);
  }
  return h >>> 0;
}

/**
 * MurmurHash3-style 32-bit integer finalizer. Bijective avalanche mixer.
 * @param {number} x
 * @returns {number}
 */
export function mix32(x) {
  x = (x ^ (x >>> 16)) >>> 0;
  x = Math.imul(x, 0x85ebca6b) >>> 0;
  x = (x ^ (x >>> 13)) >>> 0;
  x = Math.imul(x, 0xc2b2ae35) >>> 0;
  x = (x ^ (x >>> 16)) >>> 0;
  return x >>> 0;
}

/**
 * Seeded 32-bit hash of a string. Combines the base FNV hash with a seed and
 * runs it through the avalanche mixer to decorrelate seeds.
 * @param {string} str
 * @param {number} seed
 * @returns {number}
 */
export function hash32WithSeed(str, seed) {
  const base = fnv1a32(str);
  return mix32((base ^ Math.imul(seed, 0x9e3779b1)) >>> 0);
}

/**
 * Produce `n` distinct 32-bit seeds deterministically from a base seed.
 * @param {number} n
 * @param {number} [base=1]
 * @returns {number[]}
 */
export function makeHashSeeds(n, base = 1) {
  const seeds = [];
  const seen = new Set();
  let state = (base >>> 0) || 1;
  while (seeds.length < n) {
    state = mix32((state + 0x9e3779b1) >>> 0);
    if (!seen.has(state)) {
      seen.add(state);
      seeds.push(state);
    }
  }
  return seeds;
}
