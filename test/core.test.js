import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  addressToPosition, alignDepth, buildAdditiveBook, buildCodebook, buildScenario, decipher, digitSum, encipher,
  falseAdd, falseSub, groupFrequencies, indicatorFor, isDivisibleBy3, parseGroups, parseIndicator,
  positionToAddress, rankAdditives, SCENARIOS, testAdditive, BOOK_SIZE,
} from "../src/core/index.js";

const codebook = buildCodebook();
const book = buildAdditiveBook("test");

describe("false arithmetic", () => {
  it("adds and subtracts digit by digit without carrying", () => {
    assert.equal(falseAdd("47392", "85618"), "22900");
    assert.equal(falseSub("22900", "85618"), "47392");
  });

  it("subtraction inverts addition for arbitrary groups", () => {
    for (let i = 0; i < 500; i++) {
      const a = book.at(i);
      const b = book.at(i + 5000);
      assert.equal(falseSub(falseAdd(a, b), b), a);
    }
  });

  it("rejects mismatched input", () => {
    assert.throws(() => falseAdd("123", "12345"), TypeError);
    assert.throws(() => falseAdd("12a45", "12345"), TypeError);
  });

  it("checks divisibility by three through the digit sum", () => {
    for (let n = 0; n < 100000; n += 37) {
      const g = String(n).padStart(5, "0");
      assert.equal(isDivisibleBy3(g), n % 3 === 0, g);
    }
    assert.equal(digitSum("48117"), 21);
  });

  it("parses groups and reports rejects", () => {
    assert.deepEqual(parseGroups("12345, 67890\n1234 abc 000000"), { groups: ["12345", "67890"], rejected: ["1234", "000000"] });
  });
});

describe("codebook", () => {
  it("assigns unique five-digit groups that are all multiples of three", () => {
    const seen = new Set();
    for (const e of codebook.entries) {
      assert.match(e.group, /^\d{5}$/);
      assert.equal(Number(e.group) % 3, 0, `${e.phrase} → ${e.group}`);
      assert.ok(!seen.has(e.group), `duplicate ${e.group}`);
      seen.add(e.group);
    }
  });

  it("is deterministic for a seed and differs across seeds", () => {
    assert.deepEqual(buildCodebook().entries, codebook.entries);
    assert.notDeepEqual(buildCodebook("other").entries.map((e) => e.group), codebook.entries.map((e) => e.group));
  });

  it("matches the longest phrase first", () => {
    const phrases = codebook.tokenize("Commander in chief combined fleet").map((t) => t.entry.phrase);
    assert.deepEqual(phrases, ["commander in chief", "combined fleet", "stop"]);
  });

  it("sends numbers digit by digit and spells unknown words", () => {
    const phrases = codebook.tokenize("Course 270 zuikaku").map((t) => t.entry.phrase);
    assert.deepEqual(phrases, [
      "course", "fig 2", "fig 7", "fig 0",
      "spell", "ltr z", "ltr u", "ltr i", "ltr k", "ltr a", "ltr k", "ltr u", "end spell", "stop",
    ]);
  });

  it("renders a telegram back from entries", () => {
    const entries = codebook.tokenize("Arrive Ballale 0800. Zuikaku ready").map((t) => t.entry);
    assert.equal(codebook.render(entries), "ARRIVE BALLALE 0800 STOP ZUIKAKU READY STOP");
    assert.equal(codebook.render([entries[0], null, entries[2]]), "ARRIVE ··· 0");
  });
});

describe("additive book and indicators", () => {
  it("maps addresses and positions both ways", () => {
    const pos = addressToPosition({ page: 41, row: 2, col: 7 });
    assert.equal(pos, 4127);
    assert.deepEqual(positionToAddress(pos), { page: 41, row: 2, col: 7 });
    assert.throws(() => addressToPosition({ page: 100, row: 0, col: 0 }), RangeError);
  });

  it("builds indicators that pass the rule of three and round-trip", () => {
    for (let pos = 0; pos < BOOK_SIZE; pos += 7) {
      const ind = indicatorFor(pos);
      assert.ok(isDivisibleBy3(ind));
      assert.equal(parseIndicator(ind), pos);
    }
  });

  it("detects a garbled indicator", () => {
    assert.throws(() => parseIndicator("41270"), /divisibility/);
  });

  it("wraps around the end of the book", () => {
    assert.equal(book.at(BOOK_SIZE), book.at(0));
    assert.deepEqual(book.slice(BOOK_SIZE - 1, 2), [book.at(BOOK_SIZE - 1), book.at(0)]);
  });
});

describe("encipher / decipher", () => {
  it("round-trips a message", () => {
    const text = "Enemy fleet sighted near Midway. Course 270 speed 20.";
    const enc = encipher(text, { codebook, book, start: 2740 });
    assert.equal(enc.indicator, indicatorFor(2740));
    const dec = decipher(enc.text, { codebook, book });
    assert.equal(dec.plaintext, "ENEMY FLEET SIGHTED NEAR MIDWAY STOP COURSE 270 SPEED 20 STOP");
    assert.ok(dec.steps.every((s) => !s.garbled));
  });

  it("flags a garbled group", () => {
    const enc = encipher("AF is short of water", { codebook, book, start: 10 });
    const g = enc.groups[1];
    const bad = g.slice(0, 4) + ((Number(g[4]) + 1) % 10);
    const dec = decipher([enc.indicator, enc.groups[0], bad, ...enc.groups.slice(2)].join(" "), { codebook, book });
    assert.equal(dec.steps[1].garbled, true);
    assert.equal(dec.plaintext, "AF ··· SHORT OF WATER STOP");
  });
});

describe("cryptanalysis in depth", () => {
  it("a true additive passes the rule of three; a wrong one usually does not", () => {
    const msgs = ["Enemy fleet", "Convoy will arrive", "Weather report", "Air patrol report"]
      .map((t) => encipher(t, { codebook, book, start: 300 }));
    const column = msgs.map((m) => m.groups[0]);
    assert.equal(testAdditive(column, book.at(300), codebook).plausible, true);
    let survivors = 0;
    for (let i = 0; i < 2000; i++) if (testAdditive(column, book.at(5000 + i)).plausible) survivors++;
    // Expect about (1/3)^4 ≈ 1.2% of random additives to survive a column of four.
    assert.ok(survivors < 2000 * 0.04, `${survivors} random additives survived`);
  });

  it("aligns messages by indicator", () => {
    const a = encipher("Enemy fleet", { codebook, book, start: 100 });
    const b = encipher("Weather fine", { codebook, book, start: 101 });
    const depth = alignDepth([a, b]);
    assert.equal(depth.start, 100);
    assert.deepEqual(depth.columns.map((c) => c.cells.length), [1, 2, 2, 1]);
    assert.equal(depth.columns[1].cells[1].cipher, b.groups[0]);
  });

  it("counts repeated groups", () => {
    assert.deepEqual(groupFrequencies(["11111", "22222", "11111"]), [{ group: "11111", count: 2 }, { group: "22222", count: 1 }]);
  });
});

describe("scenarios", () => {
  for (const s of SCENARIOS) {
    describe(s.title, () => {
      const sc = buildScenario(s, codebook);
      const depth = alignDepth(sc.messages);

      it("enciphers every message without spelling", () => {
        for (const m of sc.messages) {
          assert.ok(!m.steps.some((st) => st.kind === "letter"), `"${m.plaintext}" needs spelling`);
          const dec = decipher([m.indicator, ...m.groups].join(" "), { codebook, book: sc.book });
          assert.ok(!dec.plaintext.includes("···"));
        }
      });

      it("has a working depth of at least three for most columns", () => {
        const deep = depth.columns.filter((c) => c.cells.length >= 3).length;
        assert.ok(deep / depth.columns.length >= 0.7, `${deep}/${depth.columns.length}`);
      });

      it("ranks the true additive first in nearly every column of depth two or more", () => {
        let first = 0;
        const deep = depth.columns.filter((c) => c.cells.length >= 2);
        for (const c of deep) {
          const r = rankAdditives(c.cells.map((x) => x.cipher), codebook.entries, codebook);
          if (r.ranked[0]?.additive === sc.book.at(c.position)) first++;
        }
        assert.ok(first / deep.length >= 0.9, `${first}/${deep.length}`);
      });

      it("always keeps the true additive among the survivors", () => {
        for (const c of depth.columns) {
          const r = rankAdditives(c.cells.map((x) => x.cipher), codebook.entries, codebook, { limit: Infinity });
          assert.ok(r.ranked.some((x) => x.additive === sc.book.at(c.position)), `column ${c.position}`);
        }
      });
    });
  }
});
