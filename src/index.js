// Public API for minhash-dedupe.

export { normalize, shingles } from './core/shingle.js';
export { fnv1a32, hash32WithSeed, makeHashSeeds, mix32 } from './core/hash.js';
export { minhashSignature, estimateJaccard, exactJaccard } from './core/minhash.js';
export { simhash, hammingDistance, simhashSimilarity } from './core/simhash.js';
export { chooseBands, candidatePairs, thresholdForBands } from './lsh/banding.js';
export { clusterPairs } from './dedupe/cluster.js';
export { dedupe } from './dedupe/dedupe.js';
export { dedupeRecords } from './dedupe/records.js';
export { parseJsonl, stringifyJsonl, extractText } from './io/jsonl.js';
export { formatReport } from './report/report.js';
