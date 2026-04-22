import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const rootDir = process.cwd();
const mainJsPath = path.join(rootDir, "site", "src", "js", "main.js");
const mainJs = fs.readFileSync(mainJsPath, "utf8");

const context = {
  console,
  URL,
  navigator: { language: "de-DE" },
  localStorage: {
    getItem() { return null; },
    setItem() {},
  },
  window: {
    location: {
      href: "https://example.com/blog/phishing-methods-2026/",
      origin: "https://example.com",
      pathname: "/blog/phishing-methods-2026/",
      search: "",
      hash: "",
      assign() {},
    },
    history: {
      length: 2,
      back() {},
      pushState() {},
    },
    matchMedia() {
      return {
        matches: false,
        addEventListener() {},
      };
    },
    addEventListener() {},
    requestAnimationFrame(callback) { callback(); },
  },
  history: {
    pushState() {},
  },
  document: {
    referrer: "https://example.com/blog/",
    documentElement: {
      setAttribute() {},
      getAttribute() { return "dark"; },
      classList: { add() {}, remove() {}, contains() { return true; } },
    },
    body: {
      appendChild() {},
      dataset: {},
    },
    addEventListener() {},
    querySelectorAll() {
      return [];
    },
    querySelector() {
      return null;
    },
    createElement() {
      return {
        className: "",
        textContent: "",
        style: {},
        remove() {},
      };
    },
  },
};
context.window.document = context.document;
context.window.localStorage = context.localStorage;
context.window.navigator = context.navigator;

vm.createContext(context);
vm.runInContext(mainJs, context);

assert.equal(typeof context.initBlogDetailCloseNavigation, "function", "blog detail close navigation initializer should be available");
assert.doesNotThrow(() => context.initBlogDetailCloseNavigation(), "blog detail close navigation should no-op when close links are absent");

console.log("Blog detail close navigation no-op checks passed.");
