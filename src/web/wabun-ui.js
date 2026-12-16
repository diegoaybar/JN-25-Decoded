// Wabun telegraph: compose kana, see and hear the Morse, decode intercepted Morse.

import { decodeWabun, encodeWabun, romajiToKana, WABUN } from "../core/index.js";
import { $, h, mount } from "./dom.js";

export function initWabun(root) {
  const input = $("#wabun-in", root);
  const out = $("#wabun-out", root);
  const wpm = $("#wabun-wpm", root);
  const wpmLabel = $("#wabun-wpm-label", root);
  const play = $("#wabun-play", root);
  const morseIn = $("#wabun-morse", root);
  const decoded = $("#wabun-decoded", root);
  let current = { morse: "" };
  let player = null;

  const kanaOf = (text) => (/[a-z]/i.test(text) ? romajiToKana(text) : text);

  function renderEncode() {
    const kana = kanaOf(input.value);
    current = encodeWabun(kana);
    const letters = kana.normalize("NFD").replace(/\s+/g, " ").trim();
    mount(out,
      letters
        ? h("div", { class: "morse-strip" }, [...letters].map((ch) => {
            if (ch === " ") return h("span", { class: "morse-gap" });
            const code = encodeWabun(ch).morse;
            return h("span", { class: `morse-letter ${code ? "" : "bad"}` },
              h("span", { class: "kana" }, ch === "゙" ? "゛" : ch === "゚" ? "゜" : ch),
              h("span", { class: "marks" }, [...(code || "?")].map((s) => h("i", { class: s === "." ? "dit" : s === "-" ? "dah" : "" }))),
              h("span", { class: "code" }, code || "?"));
          }))
        : h("p", { class: "muted" }, "Type kana or romaji, or tap the keys below."),
      current.morse ? h("p", { class: "mono small" }, current.morse) : null,
      current.unknown.length ? h("p", { class: "small error" }, `No Wabun signal for: ${[...new Set(current.unknown)].join(" ")}`) : null,
    );
    play.disabled = !current.morse;
  }

  function renderDecode() {
    if (!morseIn.value.trim()) {
      mount(decoded, h("span", { class: "muted" }, "Letters separated by spaces, words by “/”."));
      return;
    }
    const r = decodeWabun(morseIn.value);
    mount(decoded,
      h("span", { class: "kana-big" }, r.kana),
      h("span", { class: "mono" }, r.romaji),
      r.unknown.length ? h("span", { class: "small error" }, `Unrecognised: ${r.unknown.join(" ")}`) : null,
    );
  }

  // Keyboard in iroha order.
  mount($("#wabun-keys", root), WABUN.map(([kana, romaji, code]) =>
    h("button", {
      class: "key",
      title: `${romaji} ${code}`,
      onclick: () => {
        input.value = (/[a-z]/i.test(input.value) ? romajiToKana(input.value) : input.value) + kana;
        input.value = input.value.normalize("NFC");
        renderEncode();
      },
    }, h("span", { class: "kana" }, kana === "゙" ? "゛" : kana === "゚" ? "゜" : kana), h("small", {}, code))));

  input.addEventListener("input", renderEncode);
  morseIn.addEventListener("input", renderDecode);
  wpm.addEventListener("input", () => (wpmLabel.textContent = `${wpm.value} wpm`));
  play.addEventListener("click", () => {
    if (player) {
      player.stop();
      return;
    }
    player = playMorse(current.morse, Number(wpm.value), () => {
      player = null;
      play.textContent = "▶ Play";
    });
    play.textContent = "■ Stop";
  });
  $("#wabun-sample", root).addEventListener("click", () => {
    morseIn.value = "..-.. ... / ..-.. ... / ..-.. ...";
    renderDecode();
  });

  renderEncode();
  renderDecode();
}

/** Play Morse with WebAudio. Returns {stop}. */
function playMorse(morse, wpm, onEnd) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  const unit = 1.2 / wpm;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = 680;
  gain.gain.value = 0;
  osc.connect(gain).connect(ctx.destination);
  let t = ctx.currentTime + 0.05;
  for (const ch of morse) {
    if (ch === "." || ch === "-") {
      const len = ch === "." ? unit : unit * 3;
      gain.gain.setTargetAtTime(0.25, t, 0.004);
      gain.gain.setTargetAtTime(0, t + len, 0.004);
      t += len + unit;
    } else if (ch === " ") t += unit * 2;
    else if (ch === "/") t += unit * 2;
  }
  osc.start();
  osc.stop(t + 0.1);
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    ctx.close();
    onEnd();
  };
  osc.onended = finish;
  return { stop: () => { try { osc.stop(); } catch { /* already stopped */ } finish(); } };
}
