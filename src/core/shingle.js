// Text normalization and k-shingle (k-gram) extraction.
//
// Shingling turns a document into a set of overlapping fragments so that two
// documents that share long runs of text share many shingles. This is the
// foundation for estimating Jaccard similarity with MinHash.

const PUNCTUATION = /[!"#$%&'()*+,\-./:;<=>?@[\]^_`{|}~]/g;

/**
 * Normalize text: trim, lowercase, collapse runs of whitespace to a single
 * space. Optionally strip ASCII punctuation.
 *
 * @param {string} text
 * @param {{ stripPunctuation?: boolean }} [opts]
 * @returns {string}
 */
export function normalize(text, opts = {}) {
  let out = String(text ?? '').toLowerCase();
  if (opts.stripPunctuation) {
    out = out.replace(PUNCTUATION, ' ');
  }
  return out.replace(/\s+/g, ' ').trim();
}

/**
 * Build a Set of k-shingles from text.
 *
 * @param {string} text
 * @param {object} [opts]
 * @param {number} [opts.k=3]          - shingle size (words or chars)
 * @param {'word'|'char'} [opts.mode='word']
 * @param {boolean} [opts.stripPunctuation=false]
 * @returns {Set<string>}
 */
export function shingles(text, opts = {}) {
  const k = opts.k ?? 3;
  const mode = opts.mode ?? 'word';
  const normalized = normalize(text, opts);
  const set = new Set();
  if (normalized.length === 0) return set;

  if (mode === 'char') {
    const chars = [...normalized];
    if (chars.length <= k) {
      set.add(normalized);
      return set;
    }
    for (let i = 0; i + k <= chars.length; i++) {
      set.add(chars.slice(i, i + k).join(''));
    }
    return set;
  }

  // word mode
  const words = normalized.split(' ');
  if (words.length <= k) {
    set.add(words.join(' '));
    return set;
  }
  for (let i = 0; i + k <= words.length; i++) {
    set.add(words.slice(i, i + k).join(' '));
  }
  return set;
}
