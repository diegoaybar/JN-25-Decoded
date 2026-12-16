import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { decodeWabun, encodeWabun, romajiToKana, WABUN } from "../src/core/index.js";

describe("wabun", () => {
  it("has no duplicate kana or codes", () => {
    assert.equal(new Set(WABUN.map((w) => w[0])).size, WABUN.length);
    assert.equal(new Set(WABUN.map((w) => w[2])).size, WABUN.length);
  });

  it("encodes the famous signals", () => {
    assert.equal(encodeWabun("トラ トラ トラ").morse, "..-.. ... / ..-.. ... / ..-.. ...");
    assert.equal(encodeWabun("ホレ").morse, "-.. ---");
  });

  it("splits voiced kana into base + dakuten and recombines them", () => {
    assert.equal(encodeWabun("ボ").morse, "-.. ..");
    assert.equal(encodeWabun("パ").morse, "-... ..--.");
    assert.equal(decodeWabun("-.. .. ---").kana, "ボレ");
  });

  it("accepts hiragana", () => {
    assert.equal(encodeWabun("とら").morse, encodeWabun("トラ").morse);
  });

  it("round-trips every kana", () => {
    const text = WABUN.map((w) => w[0]).filter((k) => /[ァ-ヺ]/.test(k)).join("");
    assert.equal(decodeWabun(encodeWabun(text).morse).kana, text);
  });

  it("reads romaji", () => {
    assert.equal(romajiToKana("niitakayama nobore"), "ニイタカヤマ ノボレ");
    assert.equal(romajiToKana("tora tora tora"), "トラ トラ トラ");
    assert.equal(romajiToKana("kinen"), "キネン");
  });

  it("decodes with romaji and normalises dot/dash characters", () => {
    const r = decodeWabun("・・－・・ ・・・ / ..-.. ...");
    assert.equal(r.kana, "トラ トラ");
    assert.equal(r.romaji, "tora tora");
  });

  it("reports unknown signals", () => {
    assert.deepEqual(decodeWabun("........").unknown, ["........"]);
  });
});
