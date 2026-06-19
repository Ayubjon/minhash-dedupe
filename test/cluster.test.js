import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clusterPairs } from '../src/dedupe/cluster.js';

test('transitive pairs merge into one cluster', () => {
  // 0-1, 1-2 -> {0,1,2}; 4-5 -> {4,5}; 3 alone
  const clusters = clusterPairs(6, [[0, 1], [1, 2], [4, 5]]);
  const sorted = clusters.map((c) => [...c].sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]);
  assert.deepEqual(sorted, [[0, 1, 2], [3], [4, 5]]);
});

test('no pairs yields all singletons', () => {
  const clusters = clusterPairs(3, []);
  assert.equal(clusters.length, 3);
  for (const c of clusters) assert.equal(c.length, 1);
});

test('every item appears in exactly one cluster', () => {
  const n = 10;
  const clusters = clusterPairs(n, [[0, 9], [9, 5], [2, 3]]);
  const all = clusters.flat().sort((a, b) => a - b);
  assert.deepEqual(all, [...Array(n).keys()]);
});

test('cluster members are returned sorted ascending', () => {
  const clusters = clusterPairs(4, [[3, 0], [0, 2]]);
  const big = clusters.find((c) => c.length === 3);
  assert.deepEqual(big, [0, 2, 3]);
});
