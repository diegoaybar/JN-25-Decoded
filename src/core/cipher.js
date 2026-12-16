// Encipherment and decipherment of complete messages.
//
//   plaintext ──codebook──▶ code groups ──⊕ additives──▶ cipher groups
//
// A message is sent as: [indicator] [cipher group] [cipher group] …

import { falseAdd, falseSub, isDivisibleBy3, parseGroups } from "./arith.js";
import { indicatorFor, parseIndicator } from "./additive.js";

export function encipher(plaintext, { codebook, book, start }) {
  const steps = codebook.tokenize(plaintext).map(({ entry, source }, i) => {
    const additive = book.at(start + i);
    return {
      position: start + i,
      phrase: entry.phrase,
      kind: entry.kind,
      source,
      code: entry.group,
      additive,
      cipher: falseAdd(entry.group, additive),
    };
  });
  const indicator = indicatorFor(start);
  const groups = steps.map((s) => s.cipher);
  return { indicator, start, steps, groups, text: formatMessage([indicator, ...groups]) };
}

/** Decipher "indicator g1 g2 …" (any separators). */
export function decipher(input, { codebook, book }) {
  const { groups, rejected } = parseGroups(input);
  if (groups.length === 0) throw new Error("No five-digit groups found");
  const [indicator, ...body] = groups;
  const start = parseIndicator(indicator);
  const steps = body.map((cipher, i) => {
    const additive = book.at(start + i);
    const code = falseSub(cipher, additive);
    const garbled = !isDivisibleBy3(code);
    const entry = garbled ? null : codebook.lookupGroup(code);
    return { position: start + i, cipher, additive, code, garbled, entry };
  });
  return { indicator, start, steps, rejected, plaintext: codebook.render(steps.map((s) => s.entry)) };
}

/** Lay groups out like a message blank: five groups per line. */
export function formatMessage(groups, perLine = 5) {
  const lines = [];
  for (let i = 0; i < groups.length; i += perLine) lines.push(groups.slice(i, i + perLine).join(" "));
  return lines.join("\n");
}
