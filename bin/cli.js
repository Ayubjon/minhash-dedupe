#!/usr/bin/env node
// minhash-dedupe CLI
//
// Reads a JSONL (or plain-text, one document per line) file, detects
// near-duplicates with MinHash + LSH, and either prints a report or writes a
// deduplicated file.

import { readFileSync, writeFileSync } from 'node:fs';
import { parseJsonl, stringifyJsonl, extractText } from '../src/io/jsonl.js';
import { dedupe } from '../src/dedupe/dedupe.js';
import { formatReport } from '../src/report/report.js';

const HELP = `minhash-dedupe — find near-duplicate documents in LLM datasets

Usage:
  minhash-dedupe <input> [options]

Input:
  A .jsonl file (one JSON object per line) or a .txt file (one document per line).
  Use "-" to read from stdin.

Options:
  -f, --field <path>     Field to compare (dotted path; "messages" for chat data).
                         Auto-detected (text/prompt/content/...) when omitted.
  -t, --threshold <num>  Jaccard similarity to treat as duplicate (default 0.7).
  -k, --shingle <num>    Shingle size (default 3).
      --mode <word|char> Shingle mode (default word).
  -n, --hashes <num>     Number of MinHash permutations (default 128).
  -o, --out <file>       Write deduplicated JSONL/TXT here (drops duplicates).
      --keep-dupes <f>   Also write the removed records to this file.
      --json             Print the raw result as JSON instead of a report.
      --no-strip         Do not strip punctuation before shingling.
  -h, --help             Show this help.

Examples:
  minhash-dedupe data.jsonl --field text --threshold 0.8
  minhash-dedupe chat.jsonl --field messages -o clean.jsonl
  cat docs.txt | minhash-dedupe - --mode char -k 5
`;

function parseArgs(argv) {
  const opts = {
    threshold: 0.7,
    k: 3,
    mode: 'word',
    numHashes: 128,
    stripPunctuation: true,
    json: false,
  };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    switch (a) {
      case '-h':
      case '--help':
        opts.help = true;
        break;
      case '-f':
      case '--field':
        opts.field = argv[++i];
        break;
      case '-t':
      case '--threshold':
        opts.threshold = Number(argv[++i]);
        break;
      case '-k':
      case '--shingle':
        opts.k = Number(argv[++i]);
        break;
      case '--mode':
        opts.mode = argv[++i];
        break;
      case '-n':
      case '--hashes':
        opts.numHashes = Number(argv[++i]);
        break;
      case '-o':
      case '--out':
        opts.out = argv[++i];
        break;
      case '--keep-dupes':
        opts.keepDupes = argv[++i];
        break;
      case '--json':
        opts.json = true;
        break;
      case '--no-strip':
        opts.stripPunctuation = false;
        break;
      default:
        positional.push(a);
    }
  }
  opts.input = positional[0];
  return opts;
}

function readInput(path) {
  if (path === '-') return readFileSync(0, 'utf8');
  return readFileSync(path, 'utf8');
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || !opts.input) {
    process.stdout.write(HELP);
    process.exit(opts.input ? 0 : opts.help ? 0 : 1);
  }

  let raw;
  try {
    raw = readInput(opts.input);
  } catch (err) {
    process.stderr.write(`Error reading input: ${err.message}\n`);
    process.exit(1);
  }

  const isJsonl = opts.input.endsWith('.jsonl') || opts.input.endsWith('.json');
  let records;
  let texts;
  if (isJsonl) {
    try {
      records = parseJsonl(raw);
    } catch (err) {
      process.stderr.write(`${err.message}\n`);
      process.exit(1);
    }
    texts = records.map((r) => extractText(r, opts.field));
  } else {
    texts = raw.split('\n').filter((l) => l.trim() !== '');
    records = texts.map((t) => ({ text: t }));
  }

  const result = dedupe(texts, opts);

  if (opts.json) {
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  } else {
    process.stdout.write(formatReport(result, opts) + '\n');
  }

  if (opts.out) {
    const keptRecords = result.keptIndices.map((i) => records[i]);
    const out = isJsonl
      ? stringifyJsonl(keptRecords)
      : keptRecords.map((r) => r.text).join('\n');
    writeFileSync(opts.out, out + '\n');
    process.stderr.write(`\nWrote ${keptRecords.length} records to ${opts.out}\n`);
  }

  if (opts.keepDupes) {
    const dupRecords = result.duplicateIndices.map((i) => records[i]);
    const out = isJsonl
      ? stringifyJsonl(dupRecords)
      : dupRecords.map((r) => r.text).join('\n');
    writeFileSync(opts.keepDupes, out + '\n');
    process.stderr.write(`Wrote ${dupRecords.length} duplicates to ${opts.keepDupes}\n`);
  }
}

main();
