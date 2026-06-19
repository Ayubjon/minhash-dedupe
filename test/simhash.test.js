import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simhash, hammingDistance, simhashSimilarity } from '../src/core/simhash.js';

test('simhash is deterministic and 32-bit', () => {
  const a = simhash(new Set(['the quick', 'quick brown']));
  const b = simhash(new Set(['quick brown', 'the quick']));
  assert.equal(a, b);
  assert.ok(a >= 0 && a <= 0xffffffff);
});

test('identical sets have hamming distance 0', () => {
  const s = new Set(['a', 'b', 'c']);
  assert.equal(hammingDistance(simhash(s), simhash(s)), 0);
});

test('hammingDistance counts differing bits', () => {
  assert.equal(hammingDistance(0b1010, 0b0011), 2);
  assert.equal(hammingDistance(0, 0xffffffff), 32);
});

test('similar texts have small hamming distance', () => {
  const a = simhash(new Set('the quick brown fox jumps over the lazy dog'.split(' ')));
  const b = simhash(new Set('the quick brown fox jumps over the lazy cat'.split(' ')));
  assert.ok(hammingDistance(a, b) < 12, 'near-duplicates should be close');
});

test('simhashSimilarity returns 1 for identical and is in [0,1]', () => {
  const s = new Set(['x', 'y', 'z']);
  assert.equal(simhashSimilarity(simhash(s), simhash(s)), 1);
  const sim = simhashSimilarity(0, 0xffffffff);
  assert.ok(sim >= 0 && sim <= 1);
  assert.equal(sim, 0);
});

test('empty set produces a stable simhash of 0', () => {
  assert.equal(simhash(new Set()), 0);
});
