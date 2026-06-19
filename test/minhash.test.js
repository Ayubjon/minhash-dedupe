import { test } from 'node:test';
import assert from 'node:assert/strict';
import { minhashSignature, estimateJaccard, exactJaccard } from '../src/core/minhash.js';

test('signature has the requested number of permutations', () => {
  const sig = minhashSignature(new Set(['a', 'b', 'c']), { numHashes: 32 });
  assert.equal(sig.length, 32);
});

test('identical sets produce identical signatures', () => {
  const a = minhashSignature(new Set(['x', 'y', 'z']), { numHashes: 64 });
  const b = minhashSignature(new Set(['z', 'y', 'x']), { numHashes: 64 });
  assert.deepEqual([...a], [...b]);
});

test('empty set produces all-maximum signature', () => {
  const sig = minhashSignature(new Set(), { numHashes: 8 });
  assert.deepEqual([...sig], new Array(8).fill(0xffffffff));
});

test('estimateJaccard returns 1 for identical signatures', () => {
  const a = minhashSignature(new Set(['a', 'b', 'c', 'd']), { numHashes: 128 });
  assert.equal(estimateJaccard(a, a), 1);
});

test('estimateJaccard approximates exact Jaccard within tolerance', () => {
  const setA = new Set();
  const setB = new Set();
  for (let i = 0; i < 200; i++) setA.add('a' + i);
  // B shares 100 items with A, plus 100 unique -> Jaccard = 100/300 = 0.333
  for (let i = 0; i < 100; i++) setB.add('a' + i);
  for (let i = 0; i < 100; i++) setB.add('b' + i);

  const exact = exactJaccard(setA, setB);
  assert.ok(Math.abs(exact - 1 / 3) < 1e-9);

  const sigA = minhashSignature(setA, { numHashes: 256 });
  const sigB = minhashSignature(setB, { numHashes: 256 });
  const est = estimateJaccard(sigA, sigB);
  assert.ok(Math.abs(est - exact) < 0.1, `estimate ${est} vs exact ${exact}`);
});

test('exactJaccard handles two empty sets as 0', () => {
  assert.equal(exactJaccard(new Set(), new Set()), 0);
});

test('estimateJaccard throws on length mismatch', () => {
  assert.throws(() => estimateJaccard([1, 2], [1, 2, 3]));
});
