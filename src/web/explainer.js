// "The rule of three": a digit-sum checker and a worked example computed live from
// the first column of the training scenario.

import { alignDepth, buildScenario, digitSum, falseSub, isGroup, SCENARIOS, testAdditive } from "../core/index.js";
import { $, groupEl, h, mount } from "./dom.js";

export function initExplainer(root, codebook) {
  const input = $("#three-input", root);
  const out = $("#three-out", root);
  const check = () => {
    const v = input.value.replace(/\D/g, "").slice(0, 5);
    input.value = v;
    if (!isGroup(v)) {
      mount(out, h("span", { class: "muted" }, "Enter five digits."));
      return;
    }
    const sum = digitSum(v);
    const ok = sum % 3 === 0;
    mount(out,
      h("span", { class: "mono" }, `${[...v].join(" + ")} = ${sum}`),
      h("span", { class: ok ? "verdict ok" : "verdict bad" }, ok ? "divisible by 3 — could be a code group" : "not divisible by 3 — cannot be a code group"),
    );
  };
  input.addEventListener("input", check);
  check();

  renderWorkedExample($("#worked-example", root), codebook);
}

function renderWorkedExample(target, codebook) {
  const sc = buildScenario(SCENARIOS[0], codebook);
  const column = alignDepth(sc.messages).columns[0];
  const ciphers = column.cells.map((c) => c.cipher);
  const truth = sc.messages[0].steps[0].code;
  const truthEntry = codebook.lookupGroup(truth);

  // Find a plausible-sounding wrong guess that the rule of three rejects.
  const wrong = codebook.common.find((e) => e.group !== truth && !testAdditive(ciphers, falseSub(ciphers[0], e.group)).plausible);

  const attempt = (entry, title) => {
    const additive = falseSub(ciphers[0], entry.group);
    const t = testAdditive(ciphers, additive, codebook);
    return h("figure", { class: `attempt ${t.plausible ? "attempt-ok" : "attempt-bad"}` },
      h("figcaption", {}, title),
      h("p", { class: "small" },
        "Assume message 1 begins with ", h("strong", {}, entry.phrase.toUpperCase()), " (", groupEl(entry.group), "). Then the additive is ",
        groupEl(ciphers[0], { cls: "cipher" }), " ⊖ ", groupEl(entry.group), " = ", groupEl(additive, { cls: "additive" }), ".",
      ),
      h("table", { class: "steps compact" },
        h("thead", {}, h("tr", {}, h("th", {}, "Msg"), h("th", {}, "Cipher"), h("th", {}, "⊖ Additive"), h("th", {}, "= Code"), h("th", {}, "Digit sum"), h("th", {}, ""))),
        h("tbody", {}, t.results.map((r, i) =>
          h("tr", { class: r.ok ? "" : "garbled" },
            h("td", { class: "num" }, i + 1),
            h("td", {}, groupEl(r.cipher, { cls: "cipher" })),
            h("td", {}, groupEl(additive, { cls: "additive" })),
            h("td", {}, groupEl(r.code)),
            h("td", { class: "num" }, digitSum(r.code)),
            h("td", {}, r.ok ? (r.entry ? h("span", { class: "verdict ok" }, `✓ ${r.entry.phrase.toUpperCase()}`) : h("span", { class: "verdict ok" }, "✓")) : h("span", { class: "verdict bad" }, "✗ impossible")),
          ))),
      ),
      h("p", { class: "small" }, t.plausible
        ? `Every group strips to a multiple of three, and every one lands on a real book entry. That is the additive.`
        : `${t.results.filter((r) => !r.ok).length} of ${t.results.length} groups strip to numbers that no code group can be. The guess is wrong, and the analyst knows it without ever seeing the codebook page.`),
    );
  };

  mount(target,
    wrong ? attempt(wrong, "First guess") : null,
    attempt(truthEntry, wrong ? "Second guess" : "Guess"),
  );
}
