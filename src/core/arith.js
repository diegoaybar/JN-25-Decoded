// Digit arithmetic used by JN-25: "false" (non-carrying) addition and subtraction,
// performed digit by digit modulo 10, plus the divisibility-by-three garble check.

export const GROUP_LENGTH = 5;
const GROUP_RE = /^\d{5}$/;

/** True for a five-digit string such as "04815". */
export function isGroup(value) {
  return typeof value === "string" && GROUP_RE.test(value);
}

function assertDigits(a, b) {
  if (!/^\d+$/.test(a) || !/^\d+$/.test(b) || a.length !== b.length) {
    throw new TypeError(`Expected two digit strings of equal length, got "${a}" and "${b}"`);
  }
}

/** Non-carrying addition: 47392 ⊕ 85618 = 22900. */
export function falseAdd(a, b) {
  assertDigits(a, b);
  let out = "";
  for (let i = 0; i < a.length; i++) out += (Number(a[i]) + Number(b[i])) % 10;
  return out;
}

/** Non-carrying subtraction: 22900 ⊖ 85618 = 47392. */
export function falseSub(a, b) {
  assertDigits(a, b);
  let out = "";
  for (let i = 0; i < a.length; i++) out += (Number(a[i]) - Number(b[i]) + 10) % 10;
  return out;
}

export function digitSum(value) {
  let sum = 0;
  for (const ch of value) sum += Number(ch);
  return sum;
}

/**
 * Every genuine JN-25 code group was a multiple of three, which is the same as
 * its digit sum being a multiple of three. A group that fails this test after the
 * additive is stripped is either a garble — or proof that the guessed additive is wrong.
 */
export function isDivisibleBy3(value) {
  return digitSum(value) % 3 === 0;
}

export function pad(n, width = GROUP_LENGTH) {
  return String(n).padStart(width, "0");
}

/**
 * Pull five-digit groups out of free text. Anything that is not exactly five
 * digits is reported in `rejected` instead of being silently dropped.
 */
export function parseGroups(text) {
  const groups = [];
  const rejected = [];
  for (const raw of String(text).split(/[^0-9]+/).filter(Boolean)) {
    if (isGroup(raw)) groups.push(raw);
    else rejected.push(raw);
  }
  return { groups, rejected };
}
