import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dedupe } from '../src/dedupe/dedupe.js';

const DOCS = [
  'The quick brown fox jumps over the lazy dog near the river bank.',
  'The quick brown fox jumps over the lazy dog by the river bank.', // near-dup of 0
  'Machine learning models require large amounts of clean training data.',
  'A completely unrelated sentence about gardening and tomatoes in summer.',
  'The quick brown fox jumps over the lazy dog near the river bank.', // exact dup of 0
];

test('dedupe flags near-duplicates and exact duplicates', () => {
  const res = dedupe(DOCS, { threshold: 0.6, numHashes: 128, k: 2 });
  // docs 1 and 4 are duplicates of doc 0
  assert.ok(res.duplicateIndices.includes(1));
  assert.ok(res.duplicateIndices.includes(4));
  // doc 2 and 3 are unique
  assert.ok(res.keptIndices.includes(2));
  assert.ok(res.keptIndices.includes(3));
});

test('keptIndices and duplicateIndices partition the input', () => {
  const res = dedupe(DOCS, { threshold: 0.6 });
  const all = [...res.keptIndices, ...res.duplicateIndices].sort((a, b) => a - b);
  assert.deepEqual(all, [...Array(DOCS.length).keys()]);
});

test('each duplicate references a representative kept index', () => {
  const res = dedupe(DOCS, { threshold: 0.6 });
  for (const d of res.duplicates) {
    assert.ok(res.keptIndices.includes(d.representative));
    assert.ok(d.similarity >= 0.6);
  }
});

test('high threshold keeps near-duplicates separate', () => {
  const res = dedupe(DOCS, { threshold: 0.99 });
  // only the exact duplicate (4) should be removed at 0.99
  assert.ok(res.duplicateIndices.includes(4));
  assert.ok(!res.duplicateIndices.includes(1));
});

test('empty input returns empty result', () => {
  const res = dedupe([], { threshold: 0.7 });
  assert.deepEqual(res.keptIndices, []);
  assert.deepEqual(res.duplicateIndices, []);
  assert.deepEqual(res.clusters, []);
});

test('single document is always kept', () => {
  const res = dedupe(['hello world'], { threshold: 0.7 });
  assert.deepEqual(res.keptIndices, [0]);
  assert.deepEqual(res.duplicateIndices, []);
});

test('reports stats about the run', () => {
  const res = dedupe(DOCS, { threshold: 0.6 });
  assert.equal(res.stats.total, 5);
  assert.equal(res.stats.kept + res.stats.removed, 5);
  assert.ok(res.stats.candidatePairs >= res.stats.confirmedPairs);
});
