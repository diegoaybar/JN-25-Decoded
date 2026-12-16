// Cipher Lab: encipher plaintext step by step, decipher intercepts, browse the book.

import {
  addressToPosition, buildAdditiveBook, decipher, encipher, isDivisibleBy3, positionToAddress, digitSum,
} from "../core/index.js";
import { $, address, groupEl, h, mount } from "./dom.js";

const LAB_BOOK_SEED = "cipher-lab";

export function initLab(root, codebook) {
  const book = buildAdditiveBook(LAB_BOOK_SEED);
  const state = { start: addressToPosition({ page: 27, row: 4, col: 0 }) };

  const plain = $("#lab-plain", root);
  const page = $("#lab-page", root);
  const row = $("#lab-row", root);
  const col = $("#lab-col", root);
  const cipherIn = $("#lab-cipher", root);

  const syncAddressInputs = () => {
    const a = positionToAddress(state.start);
    page.value = a.page;
    row.value = a.row;
    col.value = a.col;
  };

  const readAddress = () => {
    const clamp = (el, max) => Math.min(max, Math.max(0, Math.trunc(Number(el.value) || 0)));
    state.start = addressToPosition({ page: clamp(page, 99), row: clamp(row, 9), col: clamp(col, 9) });
  };

  function renderEncipher() {
    const out = $("#lab-enc-out", root);
    if (!plain.value.trim()) {
      mount(out, h("p", { class: "muted" }, "Type a message to see it go through the book."));
      renderBookPage([]);
      return;
    }
    const enc = encipher(plain.value, { codebook, book, start: state.start });
    mount(
      out,
      h("div", { class: "blank" },
        h("div", { class: "blank-head" }, h("span", {}, "MESSAGE BLANK"), h("span", {}, `start ${address(state.start)}`)),
        h("div", { class: "blank-body" },
          groupEl(enc.indicator, { cls: "indicator", }),
          enc.groups.map((g) => groupEl(g)),
        ),
        h("div", { class: "blank-foot" },
          h("button", { class: "btn btn-small", onclick: () => { cipherIn.value = enc.text; renderDecipher(); cipherIn.scrollIntoView({ behavior: "smooth", block: "center" }); } }, "Send to decipher ↓"),
          h("button", { class: "btn btn-small btn-ghost", onclick: (e) => copy(e.currentTarget, enc.text) }, "Copy groups"),
        ),
      ),
      h("div", { class: "table-wrap" },
        h("table", { class: "steps" },
          h("thead", {}, h("tr", {}, h("th", {}, "#"), h("th", {}, "Plaintext"), h("th", {}, "Code group"), h("th", {}, "⊕ Additive"), h("th", {}, "= Cipher"))),
          h("tbody", {}, enc.steps.map((s, i) =>
            h("tr", { class: `kind-${s.kind}` },
              h("td", { class: "num" }, i + 1),
              h("td", {}, label(s)),
              h("td", {}, groupEl(s.code), h("span", { class: "check", title: `digit sum ${digitSum(s.code)}` }, "÷3")),
              h("td", { title: `book ${address(s.position)}` }, groupEl(s.additive, { cls: "additive" })),
              h("td", {}, groupEl(s.cipher, { cls: "cipher" })),
            ))),
        ),
      ),
    );
    renderBookPage(enc.steps.map((s) => s.position));
  }

  function label(step) {
    if (step.kind === "figure") return h("span", {}, h("span", { class: "tag" }, "fig"), " ", step.phrase.slice(4), step.source.length > 1 ? h("span", { class: "muted small" }, `  of ${step.source}`) : null);
    if (step.kind === "letter") return h("span", {}, h("span", { class: "tag" }, "ltr"), " ", step.phrase.slice(4).toUpperCase());
    if (step.kind === "control") return h("span", { class: "tag" }, step.phrase.toUpperCase());
    return step.phrase.toUpperCase();
  }

  function renderBookPage(used) {
    const { page: p } = positionToAddress(state.start);
    const usedSet = new Set(used.map((u) => ((u % book.size) + book.size) % book.size));
    const grid = book.page(p);
    mount(
      $("#lab-book", root),
      h("div", { class: "book-head" }, h("strong", {}, `Additive book · page ${String(p).padStart(2, "0")}`), h("span", { class: "muted" }, "click a cell to start there")),
      h("div", { class: "book-grid" },
        h("span", {}),
        Array.from({ length: 10 }, (_, c) => h("span", { class: "book-label" }, c)),
        grid.map((line, r) => [
          h("span", { class: "book-label" }, r),
          line.map((g, c) => {
            const pos = p * 100 + r * 10 + c;
            return h("button", {
              class: `book-cell ${usedSet.has(pos) ? "used" : ""} ${pos === state.start ? "start" : ""}`,
              title: `page ${p}, row ${r}, column ${c}`,
              onclick: () => { state.start = pos; syncAddressInputs(); renderEncipher(); },
            }, g);
          }),
        ]),
      ),
      used.some((u) => positionToAddress(u).page !== p) ? h("p", { class: "muted small" }, "The message runs on to the next page.") : null,
    );
  }

  function renderDecipher() {
    const out = $("#lab-dec-out", root);
    if (!cipherIn.value.trim()) {
      mount(out, h("p", { class: "muted" }, "Paste groups here: the first group is the indicator."));
      return;
    }
    let dec;
    try {
      dec = decipher(cipherIn.value, { codebook, book });
    } catch (err) {
      mount(out, h("p", { class: "error" }, err.message));
      return;
    }
    mount(
      out,
      h("div", { class: "teletype" }, dec.plaintext || "—"),
      dec.rejected.length ? h("p", { class: "error small" }, `Ignored (not five digits): ${dec.rejected.join(", ")}`) : null,
      h("div", { class: "table-wrap" },
        h("table", { class: "steps" },
          h("thead", {}, h("tr", {}, h("th", {}, "Cipher"), h("th", {}, "⊖ Additive"), h("th", {}, "= Code group"), h("th", {}, "Meaning"))),
          h("tbody", {}, dec.steps.map((s) =>
            h("tr", { class: s.garbled ? "garbled" : "" },
              h("td", {}, groupEl(s.cipher, { cls: "cipher" })),
              h("td", {}, groupEl(s.additive, { cls: "additive" })),
              h("td", {}, groupEl(s.code), isDivisibleBy3(s.code) ? h("span", { class: "check" }, "÷3") : h("span", { class: "check bad" }, "✗3")),
              h("td", {}, s.garbled ? h("em", { class: "error" }, "garble: fails the rule of three") : s.entry ? s.entry.phrase.toUpperCase() : h("em", { class: "muted" }, "not in book")),
            ))),
        ),
      ),
    );
  }

  plain.addEventListener("input", renderEncipher);
  for (const el of [page, row, col]) el.addEventListener("input", () => { readAddress(); renderEncipher(); });
  $("#lab-random", root).addEventListener("click", () => {
    state.start = Math.floor(Math.random() * book.size);
    syncAddressInputs();
    renderEncipher();
  });
  cipherIn.addEventListener("input", renderDecipher);

  initCodebookBrowser(root, codebook);
  syncAddressInputs();
  renderEncipher();
  renderDecipher();
}

function initCodebookBrowser(root, codebook) {
  const search = $("#book-search", root);
  const list = $("#book-list", root);
  const render = () => {
    const q = search.value.trim().toLowerCase();
    const items = codebook.entries.filter((e) => !q || e.phrase.includes(q) || e.group.includes(q));
    mount(list,
      items.length ? items.map((e) =>
        h("li", { class: `book-entry kind-${e.kind}` }, groupEl(e.group), h("span", {}, e.phrase.toUpperCase()), e.common ? h("span", { class: "tag" }, "common") : null),
      ) : h("li", { class: "muted" }, "No entry."),
    );
  };
  search.addEventListener("input", render);
  render();
}

async function copy(button, text) {
  try {
    await navigator.clipboard.writeText(text);
    const old = button.textContent;
    button.textContent = "Copied";
    setTimeout(() => (button.textContent = old), 1200);
  } catch {
    button.textContent = "Copy failed";
  }
}
