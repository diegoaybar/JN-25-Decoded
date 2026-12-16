// Wabun code: the Japanese kana Morse alphabet, listed in traditional iroha order.
// Voiced and semi-voiced kana are sent as the base kana followed by a separate
// dakuten (゛) or handakuten (゜) signal.

export const WABUN = [
  ["イ", "i", ".-"], ["ロ", "ro", ".-.-"], ["ハ", "ha", "-..."], ["ニ", "ni", "-.-."],
  ["ホ", "ho", "-.."], ["ヘ", "he", "."], ["ト", "to", "..-.."], ["チ", "chi", "..-."],
  ["リ", "ri", "--."], ["ヌ", "nu", "...."], ["ル", "ru", "-.--."], ["ヲ", "wo", ".---"],
  ["ワ", "wa", "-.-"], ["カ", "ka", ".-.."], ["ヨ", "yo", "--"], ["タ", "ta", "-."],
  ["レ", "re", "---"], ["ソ", "so", "---."], ["ツ", "tsu", ".--."], ["ネ", "ne", "--.-"],
  ["ナ", "na", ".-."], ["ラ", "ra", "..."], ["ム", "mu", "-"], ["ウ", "u", "..-"],
  ["ヰ", "wi", ".-..-"], ["ノ", "no", "..--"], ["オ", "o", ".-..."], ["ク", "ku", "...-"],
  ["ヤ", "ya", ".--"], ["マ", "ma", "-..-"], ["ケ", "ke", "-.--"], ["フ", "fu", "--.."],
  ["コ", "ko", "----"], ["エ", "e", "-.---"], ["テ", "te", ".-.--"], ["ア", "a", "--.--"],
  ["サ", "sa", "-.-.-"], ["キ", "ki", "-.-.."], ["ユ", "yu", "-..--"], ["メ", "me", "-...-"],
  ["ミ", "mi", "..-.-"], ["シ", "shi", "--.-."], ["ヱ", "we", ".--.."], ["ヒ", "hi", "--..-"],
  ["モ", "mo", "-..-."], ["セ", "se", ".---."], ["ス", "su", "---.-"], ["ン", "n", ".-.-."],
  ["゙", "゛", ".."], ["゚", "゜", "..--."], ["ー", "-", ".--.-"], ["、", ",", ".-.-.-"],
];

const kanaToCode = new Map(WABUN.map(([k, , c]) => [k, c]));
const codeToKana = new Map(WABUN.map(([k, , c]) => [c, k]));
const kanaToRomaji = new Map(WABUN.map(([k, r]) => [k, r]));

const VOICED = {
  ga: "ガ", gi: "ギ", gu: "グ", ge: "ゲ", go: "ゴ", za: "ザ", ji: "ジ", zu: "ズ", ze: "ゼ", zo: "ゾ",
  da: "ダ", de: "デ", do: "ド", ba: "バ", bi: "ビ", bu: "ブ", be: "ベ", bo: "ボ",
  pa: "パ", pi: "ピ", pu: "プ", pe: "ペ", po: "ポ",
};
const ROMAJI = new Map([
  ...WABUN.filter(([k]) => /[゠-ヿ]/.test(k) && k !== "ー").map(([k, r]) => [r, k]),
  ...Object.entries(VOICED),
  ["si", "シ"], ["ti", "チ"], ["tu", "ツ"], ["hu", "フ"], ["nn", "ン"],
]);

function toKatakana(text) {
  // Hiragana → katakana, then split voiced kana into base + combining mark.
  return [...String(text)]
    .map((ch) => {
      const cp = ch.codePointAt(0);
      return cp >= 0x3041 && cp <= 0x3096 ? String.fromCodePoint(cp + 0x60) : ch;
    })
    .join("")
    .normalize("NFD")
    .replace(/゛/g, "゙")
    .replace(/゜/g, "゚");
}

/** Greedy romaji → katakana ("midowee" style is not supported; one kana per syllable). */
export function romajiToKana(text) {
  const s = String(text).toLowerCase();
  let out = "";
  for (let i = 0; i < s.length; ) {
    if (/\s/.test(s[i])) {
      out += " ";
      i++;
      continue;
    }
    let hit = null;
    for (let n = 3; n >= 1 && !hit; n--) {
      const chunk = s.slice(i, i + n);
      // a lone "n" before a vowel or "y" belongs to the next syllable
      if (chunk === "n" && /[aiueoy]/.test(s[i + 1] ?? "")) continue;
      if (ROMAJI.has(chunk)) hit = [chunk, ROMAJI.get(chunk)];
    }
    if (hit) {
      out += hit[1];
      i += hit[0].length;
    } else {
      i++;
    }
  }
  return out;
}

/** Encode kana (katakana or hiragana) as Wabun Morse. Letters are separated by spaces, words by " / ". */
export function encodeWabun(text) {
  const unknown = [];
  const words = toKatakana(text).trim().split(/\s+/).filter(Boolean).map((word) =>
    [...word].map((ch) => {
      const code = kanaToCode.get(ch);
      if (!code) unknown.push(ch);
      return code;
    }).filter(Boolean).join(" "),
  );
  return { morse: words.filter(Boolean).join(" / "), unknown };
}

/** Decode Wabun Morse. Accepts . - or ・ － and word breaks as "/" or three spaces. */
export function decodeWabun(morse) {
  const unknown = [];
  const normalized = String(morse).replace(/[・·•]/g, ".").replace(/[－—–_−ー]/g, "-");
  const words = normalized.trim().split(/\s*\/\s*|\s{3,}/).filter(Boolean).map((word) =>
    word.trim().split(/\s+/).map((code) => {
      const kana = codeToKana.get(code);
      if (!kana) unknown.push(code);
      return kana ?? "�";
    }).join(""),
  );
  const kana = words.join(" ").normalize("NFC");
  return { kana, romaji: kanaToRomajiString(kana), unknown };
}

export function kanaToRomajiString(kana) {
  const reverseVoiced = new Map(Object.entries(VOICED).map(([r, k]) => [k, r]));
  return [...kana.normalize("NFC")]
    .map((ch) => reverseVoiced.get(ch) ?? kanaToRomaji.get(ch) ?? (ch === " " ? " " : ch === "゛" ? "" : ch))
    .join("");
}
