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
  createElement({ dataset: { landingCourseFilter: "all" } }),
  createElement({ dataset: { landingCourseFilter: "security" } }),
  createElement({ dataset: { landingCourseFilter: "phishing" } }),
  createElement({ dataset: { landingCourseFilter: "gdpr" } }),
  createElement({ dataset: { landingCourseFilter: "social" } }),
  createElement({ dataset: { landingCourseFilter: "homeoffice" } }),
  createElement({ dataset: { landingCourseFilter: "ai" } }),
];
filterButtons[0].classList.add("is-active");
filterButtons[0].setAttribute("aria-pressed", "true");
for (const button of filterButtons.slice(1)) {
  button.setAttribute("aria-pressed", "false");
}

const cards = [
  createElement({ dataset: { landingCourseCategory: "security" } }),
  createElement({ dataset: { landingCourseCategory: "phishing" } }),
  createElement({ dataset: { landingCourseCategory: "gdpr" } }),
];
const statusRegion = createElement({ textContent: "" });
const emptyState = createElement({ hidden: true, textContent: "" });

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
      if (selector === "[data-landing-course-filter]") return filterButtons;
      if (selector === "[data-landing-course-category]") return cards;
      return [];
    },
    querySelector(selector) {
      if (selector === "[data-landing-course-filter-status]") return statusRegion;
      if (selector === "[data-landing-course-empty-state]") return emptyState;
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

assert.equal(typeof context.initLandingCoursePreviewFilters, "function", "landing preview filter initializer should be available");

context.initLandingCoursePreviewFilters();
await filterButtons[4].trigger("click");

for (const card of cards) {
  assert.equal(card.hidden, true, "all landing preview cards should be hidden for an unmatched filter");
  assert.equal(card.getAttribute("aria-hidden"), "true", "hidden landing preview cards should expose aria-hidden=true");
}
assert.equal(emptyState.hidden, false, "landing empty-state should be visible for unmatched filter");
assert.equal(
  emptyState.textContent,
  "Keine Kurse in dieser Vorschau. Alle Kurse anzeigen.",
  "landing empty-state should provide preview-specific show-more guidance"
);
assert.equal(statusRegion.textContent, "0 Kurse", "landing status region should announce filtered result count");
assert.equal(filterButtons[4].getAttribute("aria-pressed"), "true", "selected filter button should expose aria-pressed=true");
assert.equal(filterButtons[0].getAttribute("aria-pressed"), "false", "previously selected filter should expose aria-pressed=false");

await filterButtons[0].trigger("click");
for (const card of cards) {
  assert.equal(card.hidden, false, "all landing preview cards should be restored on all-filter");
  assert.equal(card.getAttribute("aria-hidden"), "false", "visible landing preview cards should expose aria-hidden=false");
}
assert.equal(emptyState.hidden, true, "landing empty-state should be hidden when results are available");
assert.equal(statusRegion.textContent, "Alle Kurse", "landing status region should announce all-courses label on reset");

console.log("Landing courses section behavior checks passed.");
