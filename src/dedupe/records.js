// Record-oriented convenience wrapper around `dedupe`.
//
// Takes an array of objects (e.g. parsed JSONL rows), extracts a comparable
// text string from each, runs near-duplicate detection, and returns the kept
// records (original objects, untouched) plus removed records annotated with the
// index they duplicate and the similarity.

import { dedupe } from './dedupe.js';
import { extractText } from '../io/jsonl.js';

/**
 * @param {object[]} records
 * @param {object} [opts] - same options as `dedupe`, plus:
 * @param {string} [opts.field] - which field to compare (dotted path / "messages")
 * @returns {{ kept: object[], removed: Array<{record:object, index:number, duplicateOf:number, similarity:number}>, result: import('./dedupe.js').DedupeResult }}
 */
export function dedupeRecords(records, opts = {}) {
  const texts = records.map((r) => extractText(r, opts.field));
  const result = dedupe(texts, opts);

  const kept = result.keptIndices.map((i) => records[i]);
  const removed = result.duplicates.map((d) => ({
    record: records[d.index],
    index: d.index,
    duplicateOf: d.representative,
    similarity: d.similarity,
  }));

  return { kept, removed, result };
}
