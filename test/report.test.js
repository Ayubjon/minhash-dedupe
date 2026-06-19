import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatReport } from '../src/report/report.js';

const RESULT = {
  keptIndices: [0, 2, 3],
  duplicateIndices: [1, 4],
  duplicates: [
    { index: 1, representative: 0, similarity: 0.82 },
    { index: 4, representative: 0, similarity: 1.0 },
  ],
  clusters: [[0, 1, 4]],
  stats: { total: 5, kept: 3, removed: 2, candidatePairs: 3, confirmedPairs: 2 },
};

test('report includes headline counts', () => {
  const out = formatReport(RESULT, { threshold: 0.7 });
  assert.match(out, /5/); // total
  assert.match(out, /2/); // removed
  assert.match(out, /threshold/i);
});

test('report lists duplicate -> representative mappings', () => {
  const out = formatReport(RESULT, { threshold: 0.7 });
  assert.match(out, /#1/);
  assert.match(out, /#0/);
  assert.match(out, /0\.82|82/);
});

test('report shows percentage removed', () => {
  const out = formatReport(RESULT, { threshold: 0.7 });
  assert.match(out, /40(\.0)?%/); // 2/5
});

test('report handles a clean dataset with no duplicates', () => {
  const clean = {
    keptIndices: [0, 1],
    duplicateIndices: [],
    duplicates: [],
    clusters: [],
    stats: { total: 2, kept: 2, removed: 0, candidatePairs: 0, confirmedPairs: 0 },
  };
  const out = formatReport(clean, { threshold: 0.7 });
  assert.match(out, /No near-duplicates/i);
});
