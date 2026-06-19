import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, shingles } from '../src/core/shingle.js';

test('normalize lowercases and collapses whitespace', () => {
  assert.equal(normalize('  Hello   WORLD\n\tfoo '), 'hello world foo');
});

test('normalize strips punctuation when requested', () => {
  assert.equal(normalize('Hello, world!!!', { stripPunctuation: true }), 'hello world');
});

test('word shingles produce overlapping k-grams', () => {
  const out = shingles('the quick brown fox', { k: 2, mode: 'word' });
  assert.deepEqual([...out], ['the quick', 'quick brown', 'brown fox']);
});

test('char shingles produce overlapping character k-grams', () => {
  const out = shingles('abcd', { k: 3, mode: 'char' });
  assert.deepEqual([...out], ['abc', 'bcd']);
});

test('shingles returns a Set with no duplicates', () => {
  const out = shingles('a a a a', { k: 1, mode: 'word' });
  assert.ok(out instanceof Set);
  assert.deepEqual([...out], ['a']);
});

test('text shorter than k yields a single shingle of the whole text', () => {
  const out = shingles('hi', { k: 5, mode: 'word' });
  assert.deepEqual([...out], ['hi']);
});

test('empty text yields an empty shingle set', () => {
  assert.equal(shingles('   ', { k: 2, mode: 'word' }).size, 0);
});
