# JN-25 Decoded

**Break the code that won Midway.** An interactive workbench for JN-25, the Imperial Japanese Navy's main operational code in WWII. You can encipher messages the way a Japanese signals clerk did, test guesses with the "rule of three" the US analysts used, and break intercepts in depth yourself.

![The Depth Breaker, partway through the "AF is short of water" case file](assets/depth-breaker.png)

No frameworks, no build step, no dependencies: plain ES modules, a CLI, and a test suite on `node:test`.

## What's inside

| | |
|---|---|
| **Cipher lab** | Type plaintext, pick a start in the additive book, and see every step: phrase → code group → ⊕ additive → cipher group. Paste an intercept to decipher it; garbled groups are flagged. Browse the simulated codebook and additive pages. |
| **Rule of three** | Every JN-25 code group was a multiple of three. A live worked example shows a wrong guess failing the test across a column, and a right one passing. |
| **Depth breaker** | Three case files: a training night, **"AF is short of water"** (May 1942) and **Vengeance** (April 1943). Line up intercepts by indicator, hunt each column's additive, assume words from context, and read the traffic. Progress is saved in the browser. |
| **Wabun telegraph** | Japanese kana Morse in iroha order: type kana or romaji, see and hear the signal, decode Morse back to kana. |
| **History** | A timeline from the introduction of JN-25 in 1939 to Midway and the Yamamoto shoot-down, with [sources](docs/HISTORY.md). |

![The rule of three, worked live](assets/rule-of-three.png)

## Run it

ES modules don't load from `file://`, so serve the folder:

```bash
npm start
```

Then open <http://localhost:8025>. Any static server works (`python3 -m http.server`, GitHub Pages…). A Pages workflow is included: enable **Settings → Pages → Source: GitHub Actions** and every push to `master` deploys.

## The CLI

```bash
node bin/jn25.js encipher "AF is short of water" --start 73.1.0
```

```
plaintext       code   + additive  = cipher
AF              30183  76954       06037
IS              48438  50476       98804
SHORT OF WATER  30438  20903       50331
STOP            86301  04797       80098

73101 06037 98804 50331 80098
```

Print a case file in depth, then attack one of its columns:

```bash
node bin/jn25.js casefile af
```

```bash
node bin/jn25.js attack 62322 18357 90417 68613 96432
```

```
886 candidate additives, 41 survive the rule of three.

32994  SHORT OF WATER | WILL | SORYU | MAIN BODY | SEAPLANE TENDER
00070  62352 | 18387 | LTR N | 68643 | 96462
…
```

Also available: `decipher`, `codebook [search]`, `page <n>`, `wabun "<kana or romaji>"` and `unwabun "<morse>"`. Run `node bin/jn25.js` for help.

## How the cryptanalysis works

1. **Superencipherment.** Each plaintext word becomes a five-digit code group (always divisible by 3). A run of random additives is added digit by digit without carrying: `00231 ⊕ 58219 = 58440`.
2. **Depth.** The indicator gives each message's start in the additive book. Messages that overlap share additives position by position, so they can be written one under another in columns.
3. **The rule of three.** Guess the code group behind one cipher group and you get a candidate additive (`cipher ⊖ guess`). Strip it from every other group in the column. Each result must be divisible by 3; a wrong additive passes that test only about one time in three per group, so in a column of five, wrong guesses almost never survive.
4. **Book breaking.** Surviving additives that also turn other groups into known code groups are almost certainly right. Each recovered additive reveals more of the plaintext, which suggests the next guess.

`src/core/analysis.js` implements this: `alignDepth`, `testAdditive` and `rankAdditives`.

## Project layout

```
index.html            the site (one page, six sections)
src/core/             pure, tested logic, usable from Node and the browser
  arith.js            false addition/subtraction, rule of three
  codebook.js         simulated codebook + tokenizer (phrases, figures, spelling)
  vocabulary.js       the plaintext vocabulary
  additive.js         additive book, addresses, indicators
  cipher.js           encipher / decipher
  analysis.js         depth alignment and additive ranking
  scenarios.js        the three case files
  wabun.js            Japanese Morse
src/web/              UI modules and styles (light "worksheet" and dark "night shift" themes)
bin/jn25.js           command-line tool
scripts/serve.js      zero-dependency static server
test/                 node:test suites
docs/HISTORY.md       historical notes and sources
```

```bash
npm test
```

## Accuracy

The **structure** is faithful to JN-25: five-digit code groups divisible by three, a separate additive book, false addition, indicators, depth, and stripping additives with the divisibility test. The **values** are invented and generated from a fixed seed. The vocabulary is a small English stand-in, the indicator is sent in the clear for clarity, and the case-file messages are reconstructions inspired by historical decrypts, not transcriptions. See [docs/HISTORY.md](docs/HISTORY.md).

---

Built by [Diego Aybar](https://github.com/diegoaybar).
