import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

function createClassList(initial = []) {
  const values = new Set(initial);
  return {
    add(...tokens) {
      tokens.forEach((token) => values.add(token));
    },
    remove(...tokens) {
      tokens.forEach((token) => values.delete(token));
    },
    contains(token) {
      return values.has(token);
    },
  };
}

function createElement({ dataset = {}, hidden = false, textContent = "" } = {}) {
  const listeners = new Map();
  const attrs = new Map();
  return {
    dataset,
    hidden,
    textContent,
    style: {},
    classList: createClassList(),
    setAttribute(name, value) {
      attrs.set(name, String(value));
    },
    getAttribute(name) {
      return attrs.get(name) ?? null;
    },
    addEventListener(type, callback) {
      listeners.set(type, callback);
    },
    trigger(type, event = {}) {
      const callback = listeners.get(type);
      if (!callback) return undefined;
      return callback(event);
    },
  };
}

const rootDir = process.cwd();
const mainJsPath = path.join(rootDir, "site", "src", "js", "main.js");
const mainJs = fs.readFileSync(mainJsPath, "utf8");

const filterButtons = [
  createElement({ dataset: { blogFilter: "all" } }),
  createElement({ dataset: { blogFilter: "phishing" } }),
  createElement({ dataset: { blogFilter: "ai" } }),
  createElement({ dataset: { blogFilter: "homeoffice" } }),
];
filterButtons[0].classList.add("is-active");
filterButtons[0].setAttribute("aria-pressed", "true");
for (const button of filterButtons.slice(1)) {
  button.setAttribute("aria-pressed", "false");
}

const cards = [
  createElement({ dataset: { blogCategory: "phishing" } }),
  createElement({ dataset: { blogCategory: "ai" } }),
];
const statusRegion = createElement({ textContent: "" });
const emptyStateMessage = createElement({ textContent: "" });
const emptyState = createElement({ hidden: true });
emptyState.querySelector = (selector) => (selector === "[data-filter-empty-message]" ? emptyStateMessage : null);

const context = {
  console,
  navigator: { language: "de-DE" },
  localStorage: {
    getItem() {
      return null;
    },
    setItem() {},
  },
  history: {
    pushState() {},
  },
  window: {
    location: {
      href: "https://example.com/",
      origin: "https://example.com",
      pathname: "/",
      search: "",
      hash: "",
      assign() {},
    },
    matchMedia() {
      return {
        matches: false,
        addEventListener() {},
      };
    },
    addEventListener() {},
  },
  document: {
    documentElement: {
      setAttribute() {},
      getAttribute() {
        return "dark";
      },
      classList: createClassList(["dark"]),
    },
    body: {
      appendChild() {},
      dataset: {},
    },
    createElement() {
      return {
        className: "",
        textContent: "",
        style: {},
        remove() {},
      };
    },
    addEventListener() {},
    querySelectorAll(selector) {
      if (selector === "[data-blog-filter]") return filterButtons;
      if (selector === "[data-blog-category]") return cards;
      return [];
    },
    querySelector(selector) {
      if (selector === "[data-blog-filter-status]") return statusRegion;
      if (selector === "[data-blog-empty-state]") return emptyState;
      return null;
    },
  },
};
context.window.document = context.document;
context.window.localStorage = context.localStorage;
context.window.navigator = context.navigator;
context.window.history = context.history;

vm.createContext(context);
vm.runInContext(mainJs, context);

assert.equal(typeof context.initBlogFilters, "function", "landing blog should reuse the shared blog filter initializer");

context.initBlogFilters();
await filterButtons[3].trigger("click");

for (const card of cards) {
  assert.equal(card.hidden, true, "landing blog cards should be hidden for an unmatched filter");
  assert.equal(card.getAttribute("aria-hidden"), "true", "hidden landing blog cards should expose aria-hidden=true");
}
assert.equal(emptyState.hidden, false, "landing blog empty-state should be visible for zero matching cards");
assert.equal(emptyStateMessage.textContent, "Keine Artikel in dieser Kategorie.", "landing blog empty-state should render localized message text");
assert.equal(statusRegion.textContent, "0 Artikel", "landing blog status region should announce filtered result count");
assert.equal(filterButtons[3].getAttribute("aria-pressed"), "true", "selected landing blog filter should expose aria-pressed=true");
assert.equal(filterButtons[0].getAttribute("aria-pressed"), "false", "previously selected landing blog filter should expose aria-pressed=false");

await filterButtons[0].trigger("click");
for (const card of cards) {
  assert.equal(card.hidden, false, "landing blog cards should be restored on all-filter");
  assert.equal(card.getAttribute("aria-hidden"), "false", "visible landing blog cards should expose aria-hidden=false");
}
assert.equal(emptyState.hidden, true, "landing blog empty-state should be hidden when results are available");
assert.equal(emptyStateMessage.textContent, "", "landing blog empty-state message should clear when results are available");
assert.equal(statusRegion.textContent, "Aktuelle Artikel", "landing blog status region should announce all-articles label on reset");

console.log("Landing blog section behavior checks passed.");
