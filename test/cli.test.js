import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CLI = join(__dirname, '..', 'bin', 'cli.js');
const SAMPLE = join(__dirname, '..', 'examples', 'sample.jsonl');

function run(args, input) {
  return execFileSync('node', [CLI, ...args], {
    encoding: 'utf8',
    input,
  });
}

test('CLI prints help with --help', () => {
  const out = run(['--help']);
  assert.match(out, /minhash-dedupe/);
  assert.match(out, /Usage:/);
});

test('CLI reports duplicates on the sample dataset', () => {
  const out = run([SAMPLE, '--field', 'text', '-t', '0.6', '-k', '2']);
  assert.match(out, /Documents scanned : 8/);
  assert.match(out, /removed 2/);
});

test('CLI --json emits valid parseable JSON', () => {
  const out = run([SAMPLE, '--field', 'text', '-t', '0.6', '-k', '2', '--json']);
  const parsed = JSON.parse(out);
  assert.equal(parsed.stats.total, 8);
  assert.ok(Array.isArray(parsed.keptIndices));
});

test('CLI reads plain text from stdin', () => {
  const input = 'hello world foo bar\nhello world foo bar\ntotally unrelated text here\n';
  const out = run(['-', '-k', '2', '-t', '0.7'], input);
  assert.match(out, /Documents scanned : 3/);
  assert.match(out, /removed 1/);
});
