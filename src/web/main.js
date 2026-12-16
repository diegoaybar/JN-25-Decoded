import { buildCodebook, falseAdd } from "../core/index.js";
import { initBreaker } from "./breaker.js";
import { initExplainer } from "./explainer.js";
import { initLab } from "./lab.js";
import { initWabun } from "./wabun-ui.js";

const codebook = buildCodebook();

initLab(document.getElementById("lab"), codebook);
initExplainer(document.getElementById("three"), codebook);
initBreaker(document.getElementById("breaker"), codebook);
initWabun(document.getElementById("wabun"));

// The little pipeline figure in section 01.
const enemy = codebook.lookupPhrase("enemy").group;
const additive = "58219";
document.getElementById("pipe-code").textContent = enemy;
document.getElementById("pipe-add").textContent = additive;
document.getElementById("pipe-cipher").textContent = falseAdd(enemy, additive);
