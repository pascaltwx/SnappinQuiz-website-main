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

function createLink(href) {
  const resolvedHref = new URL(href, "https://example.com/").toString();
  return {
    href: resolvedHref,
    getAttribute(name) {
      if (name === "href") return href;
      return null;
    },
  };
}

function createCard(primaryLink = null) {
  const listeners = new Map();
  const attrs = new Map();
  return {
    tabIndex: -1,
    style: {},
    classList: createClassList(),
    setAttribute(name, value) {
      attrs.set(name, String(value));
      if (name === "tabindex") {
        this.tabIndex = Number(value);
      }
    },
    getAttribute(name) {
      return attrs.get(name) ?? null;
    },
    querySelector(selector) {
      if (!primaryLink) return null;
      if (selector.includes("a[href]")) return primaryLink;
      return null;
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

const courseCard = createCard(createLink("courses/it-sicherheit-grundlagen/"));
const blogCard = createCard(createLink("blog/phishing-methods-2026/"));
const cardWithoutLink = createCard();
const cards = [courseCard, blogCard, cardWithoutLink];
const assignCalls = [];
const newTabCalls = [];
let selectedText = "";

const context = {
  console,
  window: {
    location: {
      assign(href) {
        assignCalls.push(href);
      },
      pathname: "/",
      search: "",
      hash: "",
      href: "https://example.com/",
      origin: "https://example.com",
    },
    open(href, target, features) {
      newTabCalls.push({ href, target, features });
    },
    getSelection() {
      return {
        toString() {
          return selectedText;
        },
      };
    },
  },
  document: {
    addEventListener() {},
    querySelectorAll(selector) {
      if (selector === "[data-course-category], [data-landing-course-category], [data-blog-category]") {
        return cards;
      }
      return [];
    },
  },
};
context.window.document = context.document;

vm.createContext(context);
vm.runInContext(mainJs, context);

assert.equal(typeof context.initCardClickNavigation, "function", "card-click initializer should be available");
context.initCardClickNavigation();

assert.equal(courseCard.classList.contains("cursor-pointer"), true, "course cards with links should show pointer cursor");
assert.equal(blogCard.classList.contains("cursor-pointer"), true, "blog cards with links should show pointer cursor");
assert.equal(cardWithoutLink.classList.contains("cursor-pointer"), false, "cards without links should not be marked clickable");
assert.equal(courseCard.getAttribute("data-card-click-bound"), "true", "clickable cards should be bound exactly once");
assert.equal(cardWithoutLink.getAttribute("data-card-click-bound"), null, "non-clickable cards should not be bound");
assert.equal(courseCard.getAttribute("tabindex"), null, "cards should keep keyboard focus on native links only");
assert.equal(blogCard.getAttribute("tabindex"), null, "blog cards should keep keyboard focus on native links only");

await courseCard.trigger("click", { target: { closest: () => null }, button: 0 });
await blogCard.trigger("click", { target: { closest: () => null }, button: 0 });
assert.deepEqual(
  assignCalls,
  ["https://example.com/courses/it-sicherheit-grundlagen/", "https://example.com/blog/phishing-methods-2026/"],
  "clicking non-interactive card areas should navigate using each card's resolved link target"
);

await courseCard.trigger("click", { target: { closest: () => null }, button: 1 });
await courseCard.trigger("click", { target: { closest: () => null }, button: 0, ctrlKey: true });
assert.equal(newTabCalls.length, 2, "middle and ctrl-click should open card target in a new tab");
assert.deepEqual(newTabCalls[0], {
  href: "https://example.com/courses/it-sicherheit-grundlagen/",
  target: "_blank",
  features: "noopener",
});

await courseCard.trigger("click", {
  target: {},
  button: 0,
  composedPath: () => [{ closest: () => ({}) }],
});
await courseCard.trigger("click", { target: { closest: () => ({}) }, button: 0 });
await courseCard.trigger("click", { target: { closest: () => null }, button: 0, shiftKey: true });
selectedText = "Cybersecurity";
await courseCard.trigger("click", { target: { closest: () => null }, button: 0 });
selectedText = "";
assert.equal(assignCalls.length, 2, "interactive targets, text selection, and unsupported modified clicks should not be hijacked");

console.log("Card click navigation behavior checks passed.");

