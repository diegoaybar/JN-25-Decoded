// The additive book: pages of random five-digit groups. An operator picked a starting
// point, announced it in the message indicator, and false-added consecutive additives
// to the code groups. Two messages that start at the same place are "in depth".

import { digitSum, isGroup, pad } from "./arith.js";
import { createRng } from "./rng.js";

export const ROWS = 10;
export const COLS = 10;
export const PAGE_SIZE = ROWS * COLS;
export const PAGES = 100;
export const BOOK_SIZE = PAGES * PAGE_SIZE;

export function buildAdditiveBook(seed) {
  const rng = createRng(`additives:${seed}`);
  const groups = Array.from({ length: BOOK_SIZE }, () => pad(rng.int(100000)));
  const at = (pos) => groups[((pos % BOOK_SIZE) + BOOK_SIZE) % BOOK_SIZE];
  return {
    seed,
    size: BOOK_SIZE,
    at,
    slice: (start, count) => Array.from({ length: count }, (_, i) => at(start + i)),
    page: (p) => Array.from({ length: ROWS }, (_, r) => groups.slice(p * PAGE_SIZE + r * COLS, p * PAGE_SIZE + (r + 1) * COLS)),
  };
}

export function positionToAddress(pos) {
  const p = ((pos % BOOK_SIZE) + BOOK_SIZE) % BOOK_SIZE;
  return { page: Math.floor(p / PAGE_SIZE), row: Math.floor((p % PAGE_SIZE) / COLS), col: p % COLS };
}

export function addressToPosition({ page, row, col }) {
  for (const [v, max, name] of [[page, PAGES, "page"], [row, ROWS, "row"], [col, COLS, "column"]]) {
    if (!Number.isInteger(v) || v < 0 || v >= max) throw new RangeError(`${name} must be 0–${max - 1}`);
  }
  return page * PAGE_SIZE + row * COLS + col;
}

/**
 * Indicator group: page (2 digits), row, column, and a check digit that makes the
 * whole group divisible by three — the same garble check the code groups used.
 * (Real indicators were themselves disguised; ours is sent in the clear for clarity.)
 */
export function indicatorFor(pos) {
  const { page, row, col } = positionToAddress(pos);
  const base = `${pad(page, 2)}${row}${col}`;
  return base + ((3 - (digitSum(base) % 3)) % 3);
}

export function parseIndicator(group) {
  if (!isGroup(group)) throw new Error(`Indicator must be five digits, got "${group}"`);
  if (digitSum(group) % 3 !== 0) throw new Error(`Indicator ${group} fails the divisibility-by-three check (garbled?)`);
  if (Number(group[4]) > 2) throw new Error(`Indicator ${group} has an impossible check digit`);
  return addressToPosition({ page: Number(group.slice(0, 2)), row: Number(group[2]), col: Number(group[3]) });
}
