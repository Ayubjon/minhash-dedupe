import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chooseBands, candidatePairs, thresholdForBands } from '../src/lsh/banding.js';
import { minhashSignature } from '../src/core/minhash.js';

test('chooseBands divides numHashes evenly and approximates target threshold', () => {
  const { bands, rows } = chooseBands(128, 0.8);
  assert.equal(bands * rows, 128);
  const t = thresholdForBands(bands, rows);
  assert.ok(Math.abs(t - 0.8) < 0.15, `threshold ${t}`);
});

test('thresholdForBands matches the (1/b)^(1/r) formula', () => {
  // b=32, r=4 -> (1/32)^(1/4) ~= 0.420
  assert.ok(Math.abs(thresholdForBands(32, 4) - Math.pow(1 / 32, 1 / 4)) < 1e-12);
});

test('candidatePairs finds identical signatures as candidates', () => {
  const sigs = [
    minhashSignature(new Set(['a', 'b', 'c']), { numHashes: 32 }),
    minhashSignature(new Set(['a', 'b', 'c']), { numHashes: 32 }),
    minhashSignature(new Set(['x', 'y', 'z']), { numHashes: 32 }),
  ];
  const pairs = candidatePairs(sigs, { bands: 16, rows: 2 });
  assert.ok(pairs.some(([i, j]) => i === 0 && j === 1));
  assert.ok(!pairs.some(([i, j]) => i === 0 && j === 2));
});

test('candidatePairs returns unique unordered pairs (i < j)', () => {
  const s = minhashSignature(new Set(['same']), { numHashes: 16 });
  const sigs = [s, s, s];
  const pairs = candidatePairs(sigs, { bands: 8, rows: 2 });
  for (const [i, j] of pairs) assert.ok(i < j);
  const keys = pairs.map(([i, j]) => `${i}-${j}`);
  assert.equal(new Set(keys).size, keys.length);
  assert.equal(pairs.length, 3); // (0,1),(0,2),(1,2)
});

test('candidatePairs throws when bands*rows != signature length', () => {
  const s = minhashSignature(new Set(['x']), { numHashes: 16 });
  assert.throws(() => candidatePairs([s], { bands: 5, rows: 4 }));
});
