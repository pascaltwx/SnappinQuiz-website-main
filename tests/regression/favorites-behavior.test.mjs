import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const rootDir = process.cwd();
const mainJsPath = path.join(rootDir, "site", "src", "js", "main.js");
const mainJs = fs.readFileSync(mainJsPath, "utf8");

function createStorage() {
  const map = new Map();
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
    _dump() {
      return Object.fromEntries(map.entries());
    },
  };
}

function createDocumentStub({ baseURI = "https://example.test/" } = {}) {
  return {
    baseURI,
    documentElement: { lang: "de" },
    addEventListener() {},
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    getElementById() {
      return null;
    },
  };
}

class CustomEventStub {
  constructor(type, options = {}) {
    this.type = type;
    this.detail = options.detail;
  }
}

const storage = createStorage();
const windowEvents = new Map();

const context = {
  console,
  URL,
  CustomEvent: CustomEventStub,
  localStorage: storage,
  window: null,
  document: createDocumentStub({ baseURI: "https://example.test/blog/phishing-methods-2026/" }),
  location: { href: "https://example.test/blog/phishing-methods-2026/" },
  LanguageManager: { t: () => "" },
  ThemeManager: { init: () => {} },
  ProfileMenu: { init: () => {} },
  showToast: () => {},
  fetch: async () => ({ ok: true, json: async () => ({}) }),
  AbortController,
  setTimeout,
  clearTimeout,
  FormData: class FakeFormData {},
};
context.window = context;
context.window.location = context.location;
context.window.addEventListener = (type, cb) => windowEvents.set(type, cb);
context.window.dispatchEvent = () => {};

vm.createContext(context);
vm.runInContext(mainJs, context, { filename: "main.js" });

const KEY = "snappinquiz-favorites-v1";

// 1) normalizeFavoriteRef must treat "courses/..." as site-root, not relative to the current page path.
assert.equal(
  context.normalizeFavoriteRef("courses/it-sicherheit-grundlagen/"),
  "courses/it-sicherheit-grundlagen/"
);
assert.equal(
  context.normalizeFavoriteRef("blog/deepfake-guide/"),
  "blog/deepfake-guide/"
);
assert.equal(
  context.normalizeFavoriteRef("/en/courses/it-sicherheit-grundlagen/"),
  "courses/it-sicherheit-grundlagen/"
);
assert.equal(
  context.normalizeFavoriteRef("en/courses/it-sicherheit-grundlagen/"),
  "courses/it-sicherheit-grundlagen/"
);
assert.equal(
  context.normalizeFavoriteRef("en/blog/deepfake-guide/"),
  "blog/deepfake-guide/"
);

// 1b) normalizeFavoriteRef must drop base path segments (e.g. /profile-mockup/) for stable storage keys.
assert.equal(
  context.normalizeFavoriteRef("https://example.test/profile-mockup/courses/it-sicherheit-grundlagen/"),
  "courses/it-sicherheit-grundlagen/"
);
assert.equal(
  context.normalizeFavoriteRef("/profile-mockup/blog/deepfake-guide/"),
  "blog/deepfake-guide/"
);

// 2) multiple favorites (courses) should be possible
storage.removeItem(KEY);
context.toggleFavorite("course", "courses/it-sicherheit-grundlagen/");
context.toggleFavorite("course", "courses/phishing-awareness-pro/");
let state = context.safeReadFavorites();
assert.deepEqual(
  [...state.courses].sort(),
  ["courses/it-sicherheit-grundlagen/", "courses/phishing-awareness-pro/"].sort()
);

// 3) toggle-off should remove the item (and keep others)
context.toggleFavorite("course", "courses/it-sicherheit-grundlagen/");
state = context.safeReadFavorites();
assert.deepEqual([...state.courses], ["courses/phishing-awareness-pro/"]);

// 4) legacy storage shape: string instead of array should be migrated
storage.setItem(KEY, JSON.stringify({ courses: "courses/it-sicherheit-grundlagen/", blog: "blog/deepfake-guide/" }));
state = context.safeReadFavorites();
assert.deepEqual([...state.courses], ["courses/it-sicherheit-grundlagen/"]);
assert.deepEqual([...state.blog], ["blog/deepfake-guide/"]);

// 5) legacy buggy values like "courses/courses/..." should be cleaned up
storage.setItem(KEY, JSON.stringify({ courses: ["courses/courses/it-sicherheit-grundlagen/"] }));
state = context.safeReadFavorites();
assert.deepEqual([...state.courses], ["courses/it-sicherheit-grundlagen/"]);
