import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fnv1a32, hash32WithSeed, makeHashSeeds } from '../src/core/hash.js';

test('fnv1a32 is deterministic and unsigned', () => {
  const a = fnv1a32('hello');
  const b = fnv1a32('hello');
  assert.equal(a, b);
  assert.ok(a >= 0 && a <= 0xffffffff);
});

test('fnv1a32 differs for different inputs', () => {
  assert.notEqual(fnv1a32('hello'), fnv1a32('world'));
});

test('fnv1a32 matches the known reference value', () => {
  // FNV-1a 32-bit of the empty string is the offset basis 2166136261.
  assert.equal(fnv1a32(''), 2166136261);
});

test('hash32WithSeed is deterministic per seed and varies by seed', () => {
  assert.equal(hash32WithSeed('x', 1), hash32WithSeed('x', 1));
  assert.notEqual(hash32WithSeed('x', 1), hash32WithSeed('x', 2));
});

test('makeHashSeeds returns n distinct seeds deterministically', () => {
  const a = makeHashSeeds(64, 42);
  const b = makeHashSeeds(64, 42);
  assert.equal(a.length, 64);
  assert.deepEqual(a, b);
  assert.equal(new Set(a).size, 64);
});
