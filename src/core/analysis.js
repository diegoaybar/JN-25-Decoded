// Cryptanalysis of messages in depth.
//
// When several messages are enciphered from overlapping stretches of the additive
// book, the groups at the same book position share one additive. Writing them one
// under another gives a "column". If an analyst guesses the code group behind any
// one cipher group, the additive follows (cipher ⊖ guess), and that additive can be
// tested against every other group in the column: each must strip down to a multiple
// of three. Wrong guesses fail that test roughly two times in three per group, so a
// deep column betrays the true additive very quickly.

import { falseSub, isDivisibleBy3 } from "./arith.js";
import { parseIndicator } from "./additive.js";

/**
 * Align intercepted messages by their indicators.
 * @param {{id: string, indicator: string, groups: string[]}[]} messages
 * @returns {{start: number, end: number, columns: {position: number, cells: {message: number, index: number, cipher: string}[]}[]}}
 */
export function alignDepth(messages) {
  const placed = messages.map((m, message) => ({ message, start: parseIndicator(m.indicator), groups: m.groups }));
  const start = Math.min(...placed.map((p) => p.start));
  const end = Math.max(...placed.map((p) => p.start + p.groups.length));
  const columns = [];
  for (let position = start; position < end; position++) {
    const cells = [];
    for (const p of placed) {
      const index = position - p.start;
      if (index >= 0 && index < p.groups.length) cells.push({ message: p.message, index, cipher: p.groups[index] });
    }
    columns.push({ position, cells });
  }
  return { start, end, columns };
}

/** Strip a candidate additive from every group in a column. */
export function testAdditive(ciphers, additive, codebook) {
  const results = ciphers.map((cipher) => {
    const code = falseSub(cipher, additive);
    const ok = isDivisibleBy3(code);
    return { cipher, code, ok, entry: ok && codebook ? codebook.lookupGroup(code) : null };
  });
  return {
    additive,
    results,
    plausible: results.every((r) => r.ok),
    passes: results.filter((r) => r.ok).length,
    known: results.filter((r) => r.entry).length,
  };
}

/**
 * Generate candidate additives for a column by assuming, in turn, that each cipher
 * group hides each of the given code groups; then rank the candidates.
 * Candidates that fail the rule of three anywhere in the column are discarded.
 */
export function rankAdditives(ciphers, guesses, codebook, { limit = 12 } = {}) {
  const support = new Map();
  ciphers.forEach((cipher) => {
    for (const g of guesses) {
      const additive = falseSub(cipher, g.group);
      if (!support.has(additive)) support.set(additive, new Set());
      support.get(additive).add(g.phrase);
    }
  });

  const ranked = [];
  for (const [additive, phrases] of support) {
    const t = testAdditive(ciphers, additive, codebook);
    if (!t.plausible) continue;
    ranked.push({ ...t, assumed: [...phrases] });
  }
  ranked.sort((a, b) => b.known - a.known || b.assumed.length - a.assumed.length || a.additive.localeCompare(b.additive));
  return { candidatesTried: support.size, survivors: ranked.length, ranked: ranked.slice(0, limit) };
}

/** Count how often each group occurs — repeated cipher groups hint at depth. */
export function groupFrequencies(groups) {
  const counts = new Map();
  for (const g of groups) counts.set(g, (counts.get(g) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([group, count]) => ({ group, count }));
}
