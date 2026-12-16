// The Depth Breaker: recover the additives of messages in depth, column by column.

import { alignDepth, buildScenario, falseSub, isGroup, rankAdditives, SCENARIOS, testAdditive } from "../core/index.js";
import { $, address, groupEl, h, mount } from "./dom.js";

const STORAGE_KEY = "jn25.breaker.v1";

export function initBreaker(root, codebook) {
  const saved = load();
  const scenarios = SCENARIOS.map((s) => {
    const sc = buildScenario(s, codebook);
    const depth = alignDepth(sc.messages);
    const progress = saved[s.id] ?? {};
    return {
      ...sc,
      depth,
      additives: new Map(Object.entries(progress.additives ?? {}).map(([k, v]) => [Number(k), v])),
      hints: progress.hints ?? 0,
    };
  });

  const ui = {
    tabs: $("#breaker-tabs", root),
    brief: $("#breaker-brief", root),
    grid: $("#breaker-grid", root),
    panel: $("#breaker-panel", root),
    readout: $("#breaker-readout", root),
    status: $("#breaker-status", root),
  };
  let current = scenarios[0];
  let selected = current.depth.start;
  let wholeBook = false;

  const truth = (pos) => current.book.at(pos);
  const solved = (sc, pos) => sc.additives.get(pos) === sc.book.at(pos);
  const solvedCount = (sc) => sc.depth.columns.filter((c) => solved(sc, c.position)).length;
  const complete = (sc) => solvedCount(sc) === sc.depth.columns.length;
  const column = (pos) => current.depth.columns.find((c) => c.position === pos);

  function persist() {
    const data = {};
    for (const sc of scenarios) data[sc.id] = { additives: Object.fromEntries(sc.additives), hints: sc.hints };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* private mode: progress simply isn't kept */
    }
  }

  function setAdditive(pos, value) {
    if (isGroup(value)) current.additives.set(pos, value);
    else current.additives.delete(pos);
    persist();
    render();
  }

  // ── rendering ────────────────────────────────────────────────────────────────

  function render() {
    renderTabs();
    renderBrief();
    renderGrid();
    renderPanel();
    renderReadout();
  }

  function renderTabs() {
    mount(ui.tabs, scenarios.map((sc, i) =>
      h("button", {
        class: `tab ${sc === current ? "active" : ""} ${complete(sc) ? "done" : ""}`,
        role: "tab",
        "aria-selected": String(sc === current),
        onclick: () => { current = sc; selected = sc.depth.start; render(); },
      },
      h("span", { class: "tab-num" }, complete(sc) ? "✓" : i + 1),
      h("span", {}, h("strong", {}, sc.title), h("small", {}, sc.date)),
      )));
  }

  function renderBrief() {
    mount(ui.brief,
      h("p", { class: "brief-meta" }, `${current.place} · ${current.date}`),
      h("p", {}, current.briefing),
    );
    const n = solvedCount(current);
    const total = current.depth.columns.length;
    mount(ui.status,
      h("div", { class: "meter", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(total), "aria-valuenow": String(n) },
        h("span", { style: `width:${(100 * n) / total}%` })),
      h("span", {}, `${n} / ${total} additives recovered`),
      current.hints ? h("span", { class: "muted" }, ` · ${current.hints} hint${current.hints > 1 ? "s" : ""}`) : null,
      h("button", { class: "btn btn-small btn-ghost", onclick: reset }, "Reset"),
    );
  }

  function renderGrid() {
    const cols = current.depth.columns;
    const cellFor = (col, m) => col.cells.find((c) => c.message === m);
    mount(ui.grid,
      h("table", { class: "depth" },
        h("thead", {},
          h("tr", {},
            h("th", { class: "corner" }, "Book position"),
            cols.map((c) => h("th", {
              class: `colhead ${c.position === selected ? "sel" : ""} ${columnState(c)}`,
              scope: "col",
              onclick: () => select(c.position),
            }, address(c.position), h("small", {}, `depth ${c.cells.length}`))),
          ),
          h("tr", { class: "additive-row" },
            h("th", { class: "corner" }, "Additive"),
            cols.map((c) => h("td", { class: c.position === selected ? "sel" : "" },
              h("input", {
                class: `add-in ${columnState(c)}`,
                dataset: { pos: String(c.position) },
                value: current.additives.get(c.position) ?? "",
                maxLength: 5,
                inputMode: "numeric",
                placeholder: "·····",
                "aria-label": `Additive for book position ${address(c.position)}`,
                onfocus: () => { if (selected !== c.position) { selected = c.position; renderPanel(); highlight(); } },
                oninput: (e) => {
                  const v = e.target.value.replace(/\D/g, "").slice(0, 5);
                  e.target.value = v;
                  if (v.length === 5 || v.length === 0) {
                    setAdditive(c.position, v);
                    ui.grid.querySelector(`input[data-pos="${c.position}"]`)?.focus();
                  }
                },
              }))),
          ),
        ),
        h("tbody", {}, current.messages.map((msg, m) =>
          h("tr", {},
            h("th", { scope: "row", class: "msg-head" }, h("div", { class: "msg-head-inner" }, h("span", { class: "msg-num" }, `#${m + 1}`), h("span", { class: "msg-from" }, msg.from), groupEl(msg.indicator, { cls: "indicator" }))),
            cols.map((c) => {
              const cell = cellFor(c, m);
              if (!cell) return h("td", { class: `empty ${c.position === selected ? "sel" : ""}` });
              const add = current.additives.get(c.position);
              let below = h("span", { class: "strip muted" }, "·····");
              if (add) {
                const r = testAdditive([cell.cipher], add, codebook).results[0];
                below = h("span", { class: `strip ${r.ok ? (r.entry ? "ok" : "maybe") : "bad"}` },
                  groupEl(r.code), h("span", { class: "meaning" }, r.ok ? (r.entry ? r.entry.phrase.toUpperCase() : "?") : "✗"));
              }
              return h("td", { class: c.position === selected ? "sel" : "", onclick: () => select(c.position) },
                groupEl(cell.cipher, { cls: "cipher" }), below);
            }),
          ))),
      ));
  }

  function columnState(c) {
    const add = current.additives.get(c.position);
    if (!add) return "";
    if (solved(current, c.position)) return "is-solved";
    return testAdditive(c.cells.map((x) => x.cipher), add).plausible ? "is-plausible" : "is-wrong";
  }

  function highlight() {
    ui.grid.querySelectorAll(".sel").forEach((el) => el.classList.remove("sel"));
    const idx = current.depth.columns.findIndex((c) => c.position === selected);
    ui.grid.querySelectorAll("tr").forEach((tr) => {
      const cell = tr.children[idx + 1];
      if (cell) cell.classList.add("sel");
    });
  }

  function select(pos) {
    selected = pos;
    highlight();
    renderPanel();
    if (window.matchMedia("(max-width: 1100px)").matches) ui.panel.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderPanel() {
    const col = column(selected);
    const ciphers = col.cells.map((c) => c.cipher);
    const guesses = wholeBook ? codebook.entries : codebook.common;
    const hunt = rankAdditives(ciphers, guesses, codebook, { limit: 8 });
    const current_add = current.additives.get(selected);

    const candidate = (t) =>
      h("li", { class: `cand ${t.additive === current_add ? "chosen" : ""}` },
        h("div", { class: "cand-head" },
          groupEl(t.additive, { cls: "additive" }),
          h("span", { class: "small muted" }, `assumes ${t.assumed.slice(0, 3).map((p) => p.toUpperCase()).join(" / ")}${t.assumed.length > 3 ? " …" : ""}`),
          h("button", { class: "btn btn-small", onclick: () => setAdditive(selected, t.additive), disabled: t.additive === current_add }, t.additive === current_add ? "In use" : "Use"),
        ),
        h("ol", { class: "cand-rows" }, t.results.map((r, i) =>
          h("li", {}, h("span", { class: "muted" }, `#${col.cells[i].message + 1}`), groupEl(r.code),
            h("span", { class: r.entry ? "ok" : "maybe" }, r.entry ? r.entry.phrase.toUpperCase() : "unknown group")))),
      );

    mount(ui.panel,
      h("div", { class: "panel-head" },
        h("h3", {}, `Column ${address(selected)}`),
        h("p", { class: "small muted" }, `${col.cells.length} group${col.cells.length > 1 ? "s" : ""} in depth. A candidate survives only if every group strips to a multiple of three.`),
      ),

      h("section", { class: "panel-block" },
        h("h4", {}, "Hunt for the additive"),
        h("label", { class: "switch small" },
          h("input", { type: "checkbox", checked: wholeBook, onchange: (e) => { wholeBook = e.target.checked; renderPanel(); } }),
          " Try the whole recovered book, not just common groups"),
        h("p", { class: "small" },
          `Tried ${hunt.candidatesTried} additives (${ciphers.length} group${ciphers.length > 1 ? "s" : ""} × ${guesses.length} guesses): `,
          h("strong", {}, `${hunt.survivors} survive`), " the rule of three."),
        hunt.ranked.length
          ? h("ol", { class: "cands" }, hunt.ranked.map(candidate))
          : h("p", { class: "small muted" }, "Nothing survives. None of these words is hiding in this column — read the messages around it and assume a word yourself."),
      ),

      assumeBlock(col),

      h("section", { class: "panel-block" },
        h("h4", {}, "Stuck?"),
        h("button", {
          class: "btn btn-small btn-ghost",
          disabled: solved(current, selected),
          onclick: () => { current.hints++; setAdditive(selected, truth(selected)); },
        }, "Reveal this additive (counts as a hint)"),
      ),
    );
  }

  function assumeBlock(col) {
    const rowSel = h("select", { "aria-label": "Message" }, col.cells.map((c) => h("option", { value: c.message }, `#${c.message + 1} · ${groupEl(c.cipher).textContent}`)));
    const word = h("input", { list: "breaker-vocab", placeholder: "e.g. stop, fleet, af", "aria-label": "Assumed word" });
    const preview = h("div", { class: "assume-preview" });
    const run = () => {
      const entry = codebook.lookupPhrase(word.value.trim().toLowerCase());
      if (!entry) {
        mount(preview, word.value ? h("p", { class: "small muted" }, "Not in the recovered book.") : null);
        return;
      }
      const cell = col.cells.find((c) => c.message === Number(rowSel.value));
      const add = falseSub(cell.cipher, entry.group);
      const t = testAdditive(col.cells.map((c) => c.cipher), add, codebook);
      mount(preview,
        h("p", { class: "small" }, "Additive ", groupEl(add, { cls: "additive" }), " → ",
          t.plausible ? h("span", { class: "verdict ok" }, "passes the rule of three") : h("span", { class: "verdict bad" }, `${t.results.length - t.passes} group${t.results.length - t.passes > 1 ? "s" : ""} fail`)),
        h("ol", { class: "cand-rows" }, t.results.map((r, i) =>
          h("li", {}, h("span", { class: "muted" }, `#${col.cells[i].message + 1}`), groupEl(r.code),
            h("span", { class: r.ok ? (r.entry ? "ok" : "maybe") : "bad" }, r.ok ? (r.entry ? r.entry.phrase.toUpperCase() : "unknown group") : "✗ not ÷3")))),
        h("button", { class: "btn btn-small", onclick: () => setAdditive(selected, add) }, "Use this additive"),
      );
    };
    word.addEventListener("input", run);
    rowSel.addEventListener("change", run);
    return h("section", { class: "panel-block" },
      h("h4", {}, "Assume a word"),
      h("p", { class: "small muted" }, "Context is your best weapon: what would a message like this say next?"),
      h("div", { class: "assume" }, rowSel, word),
      preview,
    );
  }

  function renderReadout() {
    const done = complete(current);
    mount(ui.readout,
      h("h3", {}, done ? "Translation" : "Working translation"),
      h("ol", { class: "readout" }, current.messages.map((msg, m) => {
        const entries = msg.groups.map((g, i) => {
          const add = current.additives.get(msg.steps[i].position);
          if (!add) return null;
          return testAdditive([g], add, codebook).results[0].entry;
        });
        return h("li", {},
          h("span", { class: "readout-from" }, `#${m + 1} ${msg.from.toUpperCase()}`),
          h("span", { class: "teletype" }, codebook.render(entries)));
      })),
      done ? h("div", { class: "epilogue" },
        h("p", { class: "stamp" }, "DECRYPTED"),
        h("p", {}, current.epilogue),
        nextScenario() ? h("button", { class: "btn", onclick: () => { current = nextScenario(); selected = current.depth.start; render(); ui.tabs.scrollIntoView({ behavior: "smooth" }); } }, `Next: ${nextScenario().title} →`) : h("p", { class: "small muted" }, "That was the last file. Well done, analyst."),
      ) : null,
    );
  }

  function nextScenario() {
    const i = scenarios.indexOf(current);
    return scenarios.slice(i + 1).find((s) => !complete(s)) ?? null;
  }

  function reset() {
    current.additives.clear();
    current.hints = 0;
    persist();
    render();
  }

  mount($("#breaker-vocab-list", root),
    h("datalist", { id: "breaker-vocab" }, codebook.entries.map((e) => h("option", { value: e.phrase }))));

  render();
}

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}
