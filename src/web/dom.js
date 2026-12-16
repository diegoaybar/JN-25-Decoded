// Tiny DOM helpers: h("div", {class: "x", onclick}, "text", child, [more]).

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith("on") && typeof value === "function") el.addEventListener(key.slice(2), value);
    else if (key === "class") el.className = value;
    else if (key === "dataset") Object.assign(el.dataset, value);
    else if (key in el && key !== "list" && typeof value !== "string") el[key] = value;
    else el.setAttribute(key, value === true ? "" : value);
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

export function mount(target, ...children) {
  target.replaceChildren();
  append(target, children);
  return target;
}

export const $ = (selector, root = document) => root.querySelector(selector);

export function address(pos) {
  const p = ((pos % 10000) + 10000) % 10000;
  return `${String(Math.floor(p / 100)).padStart(2, "0")}·${Math.floor((p % 100) / 10)}·${p % 10}`;
}

/** A five-digit group, optionally with each digit in its own cell for digit-wise arithmetic. */
export function groupEl(group, { cls = "", digits = false } = {}) {
  if (!digits) return h("span", { class: `grp ${cls}` }, group);
  return h("span", { class: `grp grp-digits ${cls}` }, [...group].map((d) => h("span", {}, d)));
}
