import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseJsonl, extractText, stringifyJsonl } from '../src/io/jsonl.js';

test('parseJsonl parses non-empty lines and skips blanks', () => {
  const text = '{"a":1}\n\n{"a":2}\n';
  assert.deepEqual(parseJsonl(text), [{ a: 1 }, { a: 2 }]);
});

test('parseJsonl reports line numbers on malformed JSON', () => {
  assert.throws(() => parseJsonl('{"ok":1}\nnot json\n'), /line 2/);
});

test('extractText reads a top-level field', () => {
  assert.equal(extractText({ text: 'hello' }, 'text'), 'hello');
});

test('extractText supports dotted paths', () => {
  assert.equal(extractText({ data: { body: 'hi' } }, 'data.body'), 'hi');
});

test('extractText joins chat messages when field is "messages"', () => {
  const row = {
    messages: [
      { role: 'system', content: 'You are helpful.' },
      { role: 'user', content: 'Hello' },
      { role: 'assistant', content: 'Hi there' },
    ],
  };
  const out = extractText(row, 'messages');
  assert.ok(out.includes('You are helpful.'));
  assert.ok(out.includes('Hello'));
  assert.ok(out.includes('Hi there'));
});

test('extractText returns empty string for missing field', () => {
  assert.equal(extractText({ a: 1 }, 'missing'), '');
});

test('extractText auto-detects common fields when no field given', () => {
  assert.equal(extractText({ text: 'a' }), 'a');
  assert.equal(extractText({ prompt: 'b' }), 'b');
  assert.equal(extractText({ content: 'c' }), 'c');
});

test('stringifyJsonl round-trips objects', () => {
  const rows = [{ a: 1 }, { b: 2 }];
  assert.equal(stringifyJsonl(rows), '{"a":1}\n{"b":2}');
  assert.deepEqual(parseJsonl(stringifyJsonl(rows)), rows);
});
