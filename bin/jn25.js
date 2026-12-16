#!/usr/bin/env node
// JN-25 command line: encipher, decipher, inspect the books, print case files, and
// attack a column of groups in depth.

import {
  addressToPosition, alignDepth, buildAdditiveBook, buildCodebook, buildScenario, decipher, decodeWabun,
  encipher, encodeWabun, parseGroups, positionToAddress, rankAdditives, romajiToKana, SCENARIOS,
} from "../src/core/index.js";

const HELP = `jn25 — a JN-25 cipher workbench (simulated books)

Usage
  jn25 encipher "<plaintext>" [--start PP.R.C] [--book SEED]
  jn25 decipher "<indicator> <groups…>" [--book SEED]
  jn25 codebook [search]
  jn25 page <0-99> [--book SEED]
  jn25 casefile [dungeon|af|vengeance]       print intercepts in depth
  jn25 attack <group> <group> [<group> …]    rank additives for a column in depth
  jn25 wabun "<kana or romaji>"
  jn25 unwabun "<morse>"

Examples
  jn25 encipher "AF is short of water" --start 73.1.0
  jn25 casefile af
  jn25 attack 62322 18357 90417 68613 96432`;

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  if (i === -1) return fallback;
  const [value] = args.splice(i, 2).slice(1);
  return value;
};

const bookSeed = flag("book", "cipher-lab");
const startFlag = flag("start", null);
const [command, ...rest] = args;
const codebook = buildCodebook();
const book = buildAdditiveBook(bookSeed);
const dim = (s) => (process.stdout.isTTY ? `\x1b[2m${s}\x1b[0m` : s);
const bold = (s) => (process.stdout.isTTY ? `\x1b[1m${s}\x1b[0m` : s);

function parseStart(value) {
  if (!value) return Math.floor(Math.random() * book.size);
  const [page, row, col] = value.split(/[.·:]/).map(Number);
  return addressToPosition({ page, row, col });
}

function table(rows) {
  const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
  return rows.map((r, n) => {
    const line = r.map((c, i) => String(c).padEnd(widths[i])).join("  ");
    return n === 0 ? dim(line) : line;
  }).join("\n");
}

const commands = {
  encipher() {
    const enc = encipher(rest.join(" "), { codebook, book, start: parseStart(startFlag) });
    console.log(table([["plaintext", "code", "+ additive", "= cipher"], ...enc.steps.map((s) => [s.phrase.toUpperCase(), s.code, s.additive, s.cipher])]));
    console.log(`\n${bold(enc.text)}`);
  },
  decipher() {
    const dec = decipher(rest.join(" "), { codebook, book });
    console.log(table([["cipher", "- additive", "= code", "meaning"], ...dec.steps.map((s) => [s.cipher, s.additive, s.code, s.garbled ? "GARBLE (not ÷3)" : s.entry?.phrase.toUpperCase() ?? "?"])]));
    console.log(`\n${bold(dec.plaintext)}`);
  },
  codebook() {
    const q = rest.join(" ").toLowerCase();
    const items = codebook.entries.filter((e) => !q || e.phrase.includes(q) || e.group.includes(q));
    for (const e of items) console.log(`${e.group}  ${e.phrase.toUpperCase()}${e.common ? dim("  (common)") : ""}`);
  },
  page() {
    const p = Number(rest[0] ?? 0);
    console.log(dim(`additive book "${bookSeed}", page ${p}`));
    console.log(dim("    " + [...Array(10).keys()].map((c) => String(c).padEnd(6)).join("")));
    book.page(p).forEach((line, r) => console.log(`${dim(`${r}   `)}${line.join(" ")}`));
  },
  casefile() {
    const s = SCENARIOS.find((x) => x.id === (rest[0] ?? "dungeon"));
    if (!s) throw new Error(`Unknown case file. Try: ${SCENARIOS.map((x) => x.id).join(", ")}`);
    const sc = buildScenario(s, codebook);
    const depth = alignDepth(sc.messages);
    console.log(bold(`${s.title} — ${s.place}, ${s.date}`));
    console.log(`${s.briefing}\n`);
    const addr = (pos) => { const a = positionToAddress(pos); return `${String(a.page).padStart(2, "0")}.${a.row}.${a.col}`; };
    const header = ["", ...depth.columns.map((c) => addr(c.position))];
    const rows = sc.messages.map((m, i) => [`#${i + 1} ${m.indicator}`, ...depth.columns.map((c) => c.cells.find((x) => x.message === i)?.cipher ?? "  ·  ")]);
    console.log(table([header, ...rows]));
    console.log(dim(`\nColumns are book positions. Attack one with: jn25 attack ${depth.columns[3].cells.map((c) => c.cipher).join(" ")}`));
  },
  attack() {
    const { groups } = parseGroups(rest.join(" "));
    if (groups.length < 2) throw new Error("Give at least two cipher groups from the same column");
    const r = rankAdditives(groups, codebook.entries, codebook, { limit: 5 });
    console.log(`${r.candidatesTried} candidate additives, ${bold(String(r.survivors))} survive the rule of three.\n`);
    for (const c of r.ranked) {
      console.log(`${bold(c.additive)}  ${c.results.map((x) => (x.entry ? x.entry.phrase.toUpperCase() : dim(x.code))).join(" | ")}`);
    }
  },
  wabun() {
    const text = rest.join(" ");
    const kana = /[a-z]/i.test(text) ? romajiToKana(text) : text;
    const { morse, unknown } = encodeWabun(kana);
    console.log(`${kana}\n${bold(morse)}`);
    if (unknown.length) console.log(dim(`no signal for: ${unknown.join(" ")}`));
  },
  unwabun() {
    const r = decodeWabun(rest.join(" "));
    console.log(`${bold(r.kana)}  ${r.romaji}`);
  },
};

try {
  if (!command || !commands[command]) console.log(HELP);
  else commands[command]();
} catch (err) {
  console.error(`error: ${err.message}`);
  process.exitCode = 1;
}
