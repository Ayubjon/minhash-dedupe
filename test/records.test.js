import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dedupeRecords } from '../src/dedupe/records.js';

const ROWS = [
  { id: 'a', text: 'The quick brown fox jumps over the lazy dog near the river.' },
  { id: 'b', text: 'The quick brown fox jumps over the lazy dog beside the river.' },
  { id: 'c', text: 'Neural networks learn representations from raw data automatically.' },
  { id: 'd', text: 'The quick brown fox jumps over the lazy dog near the river.' },
];

test('dedupeRecords returns kept records and removed records', () => {
  const res = dedupeRecords(ROWS, { field: 'text', threshold: 0.6, k: 2 });
  const keptIds = res.kept.map((r) => r.id);
  assert.ok(keptIds.includes('a'));
  assert.ok(keptIds.includes('c'));
  assert.ok(!keptIds.includes('d')); // exact dup removed
  assert.equal(res.kept.length + res.removed.length, ROWS.length);
});

test('dedupeRecords preserves the original record objects', () => {
  const res = dedupeRecords(ROWS, { field: 'text', threshold: 0.6, k: 2 });
  assert.equal(res.kept[0], ROWS[0]); // same reference
});

test('dedupeRecords attaches dedupe metadata to removed records', () => {
  const res = dedupeRecords(ROWS, { field: 'text', threshold: 0.6, k: 2 });
  for (const r of res.removed) {
    assert.equal(typeof r.duplicateOf, 'number');
    assert.equal(typeof r.similarity, 'number');
    assert.ok(r.record);
  }
});

test('dedupeRecords on unique records keeps all', () => {
  const unique = [
    { text: 'alpha beta gamma delta epsilon' },
    { text: 'one two three four five six seven' },
  ];
  const res = dedupeRecords(unique, { field: 'text', threshold: 0.7 });
  assert.equal(res.kept.length, 2);
  assert.equal(res.removed.length, 0);
});
