// The simulated codebook: every plaintext entry gets a unique five-digit code group
// that is a multiple of three, exactly the property the real JN-25 groups had.

import { pad } from "./arith.js";
import { createRng } from "./rng.js";
import { VOCABULARY } from "./vocabulary.js";

export const DEFAULT_CODEBOOK_SEED = "JN-25 / simulated book / 1942";

const DROPPED = new Set(["a", "an", "the"]);
const MAX_PHRASE_WORDS = 4;

export function buildCodebook(seed = DEFAULT_CODEBOOK_SEED, vocabulary = VOCABULARY) {
  const rng = createRng(seed);
  const used = new Set();
  const entries = vocabulary.map((item) => {
    let group;
    do {
      // 1..33333 × 3 → a five-digit multiple of three (never 00000)
      group = pad((1 + rng.int(33333)) * 3);
    } while (used.has(group));
    used.add(group);
    return { ...item, group };
  });

  const byPhrase = new Map(entries.map((e) => [e.phrase, e]));
  const byGroup = new Map(entries.map((e) => [e.group, e]));
  const common = entries.filter((e) => e.common);

  return {
    seed,
    entries,
    common,
    lookupPhrase: (phrase) => byPhrase.get(phrase) ?? null,
    lookupGroup: (group) => byGroup.get(group) ?? null,
    tokenize: (text) => tokenize(text, byPhrase),
    render: (tokenEntries) => renderPlaintext(tokenEntries),
  };
}

function splitWords(text) {
  return String(text)
    .toLowerCase()
    .replace(/[.!?;]+/g, " stop ")
    .replace(/(\d)([a-z])/g, "$1 $2")
    .replace(/([a-z])(\d)/g, "$1 $2")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !DROPPED.has(w));
}

/**
 * Turn plaintext into codebook entries: longest phrase match first, numbers digit by
 * digit, and anything unknown spelled out between SPELL / END SPELL markers.
 * Consecutive duplicate STOPs are collapsed.
 */
function tokenize(text, byPhrase) {
  const ws = splitWords(text);
  const out = [];
  const push = (phrase, source) => {
    if (phrase === "stop" && out.at(-1)?.entry.phrase === "stop") return;
    out.push({ entry: byPhrase.get(phrase), source });
  };

  for (let i = 0; i < ws.length; ) {
    let matched = 0;
    for (let n = Math.min(MAX_PHRASE_WORDS, ws.length - i); n >= 1; n--) {
      const phrase = ws.slice(i, i + n).join(" ");
      const entry = byPhrase.get(phrase);
      if (entry && (entry.kind === "word" || entry.kind === "name")) {
        push(phrase, phrase);
        matched = n;
        break;
      }
    }
    if (matched) {
      i += matched;
      continue;
    }
    const w = ws[i++];
    if (/^\d+$/.test(w)) {
      for (const d of w) push(`fig ${d}`, w);
    } else {
      push("spell", w);
      for (const ch of w) push(`ltr ${ch}`, w);
      push("end spell", w);
    }
  }
  if (out.length && out.at(-1).entry.phrase !== "stop") push("stop", ".");
  return out;
}

/**
 * Render a sequence of entries (or nulls for unrecovered groups) as a telegram.
 * Digits run together, spelled words are reassembled, unknown groups become "···".
 */
function renderPlaintext(entries) {
  const parts = [];
  let spelling = null;
  let lastWasFigure = false;
  for (const e of entries) {
    if (!e) {
      if (spelling !== null) spelling += "?";
      else parts.push("···");
      lastWasFigure = false;
      continue;
    }
    if (e.kind === "control") {
      if (e.phrase === "spell") spelling = "";
      else if (spelling !== null) {
        parts.push(spelling.toUpperCase());
        spelling = null;
      }
      lastWasFigure = false;
      continue;
    }
    if (e.kind === "letter") {
      if (spelling !== null) spelling += e.value;
      else parts.push(e.value.toUpperCase());
      continue;
    }
    if (e.kind === "figure") {
      if (lastWasFigure) parts[parts.length - 1] += e.value;
      else parts.push(e.value);
      lastWasFigure = true;
      continue;
    }
    lastWasFigure = false;
    parts.push(e.phrase.toUpperCase());
  }
  if (spelling !== null) parts.push(spelling.toUpperCase());
  return parts.join(" ");
}
