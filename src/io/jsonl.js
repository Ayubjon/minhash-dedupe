// JSONL (newline-delimited JSON) parsing and text extraction helpers.
//
// LLM datasets come in many shapes: {"text": ...}, {"prompt": ..., "completion":
// ...}, or OpenAI-style {"messages": [{role, content}, ...]}. extractText pulls
// a comparable string out of a record so the same dedupe pipeline works across
// formats.

const AUTO_FIELDS = ['text', 'prompt', 'content', 'input', 'instruction', 'body'];

/**
 * Parse JSONL text into an array of objects. Blank lines are ignored.
 * @param {string} text
 * @returns {object[]}
 */
export function parseJsonl(text) {
  const rows = [];
  const lines = String(text).split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line === '') continue;
    try {
      rows.push(JSON.parse(line));
    } catch (err) {
      throw new Error(`Invalid JSON on line ${i + 1}: ${err.message}`);
    }
  }
  return rows;
}

/**
 * Serialize an array of objects to JSONL.
 * @param {object[]} rows
 * @returns {string}
 */
export function stringifyJsonl(rows) {
  return rows.map((r) => JSON.stringify(r)).join('\n');
}

function getPath(obj, path) {
  let cur = obj;
  for (const part of path.split('.')) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = cur[part];
  }
  return cur;
}

/**
 * Flatten an OpenAI/Anthropic-style messages array to a single string.
 * @param {Array} messages
 * @returns {string}
 */
function flattenMessages(messages) {
  return messages
    .map((m) => {
      const role = m.role ?? '';
      let content = m.content;
      if (Array.isArray(content)) {
        // content parts: [{type:'text', text:'...'}, ...]
        content = content
          .map((p) => (typeof p === 'string' ? p : p.text ?? ''))
          .join(' ');
      }
      return `${role}: ${content ?? ''}`.trim();
    })
    .join('\n');
}

/**
 * Extract a comparable text string from a record.
 * @param {object} row
 * @param {string} [field] dotted path; "messages" gets special handling. When
 *   omitted, common fields are auto-detected.
 * @returns {string}
 */
export function extractText(row, field) {
  if (row == null) return '';

  if (field) {
    if (field === 'messages' && Array.isArray(row.messages)) {
      return flattenMessages(row.messages);
    }
    const val = getPath(row, field);
    if (Array.isArray(val)) return flattenMessages(val);
    return val == null ? '' : String(val);
  }

  // auto-detect
  if (Array.isArray(row.messages)) return flattenMessages(row.messages);
  for (const f of AUTO_FIELDS) {
    if (typeof row[f] === 'string') return row[f];
  }
  return '';
}
