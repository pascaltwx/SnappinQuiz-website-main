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
    toggle(token, force) {
      if (force === true) {
        values.add(token);
        return true;
      }
      if (force === false) {
        values.delete(token);
        return false;
      }
      if (values.has(token)) {
        values.delete(token);
        return false;
      }
      values.add(token);
      return true;
    },
  };
}

function createElement({ dataset = {}, textContent = "", hidden = false, attributes = {}, childNodes = [] } = {}) {
  const listeners = new Map();
  const attrs = new Map(Object.entries(attributes));
  return {
    nodeType: 1,
    dataset,
    hidden,
    textContent,
    childNodes: [...childNodes],
    style: {},
    classList: createClassList(),
    setAttribute(name, value) {
      attrs.set(name, String(value));
    },
    getAttribute(name) {
      return attrs.get(name) ?? null;
    },
    removeAttribute(name) {
      attrs.delete(name);
    },
    getAttributeNames() {
      return Array.from(attrs.keys());
    },
    appendChild(node) {
      this.childNodes.push(node);
      return node;
    },
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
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
const lazyCards = Array.from({ length: 8 }, (_, index) => createElement({
  dataset: {
    blogCategory: index % 3 === 0 ? "homeoffice" : (index % 2 === 0 ? "ai" : "phishing"),
  },
}));
const lazySentinel = createElement();
const lazyLoadMoreButton = createElement({ hidden: true });
const lazyStatusRegion = createElement({ textContent: "" });
const lazyCourseCards = Array.from({ length: 12 }, (_, index) => createElement({
  dataset: {
    courseCategory: index % 3 === 0 ? "security" : (index % 2 === 0 ? "ai" : "phishing"),
  },
}));
const lazyCourseSentinel = createElement();
const lazyCourseLoadMoreButton = createElement({ hidden: true });
const lazyCourseStatusRegion = createElement({ textContent: "" });
const blogDetailHeadingDe = createElement({ textContent: "Incident Response: Die ersten 60 Minuten nach einem Phishing-Vorfall" });
const blogDetailHeadingEn = createElement({ textContent: "Incident response: the first 60 minutes after a phishing event" });
const headingKickerNode = createElement({ textContent: "{{HEADING_KICKER}}" });
const headingTitleNode = createElement({ textContent: "{{HEADING_TITLE}}", attributes: { "{{HEADING_TITLE_ATTRS}}": "true" } });
const headingSubtitleNode = createElement({ textContent: "{{HEADING_SUBTITLE_BLOCK}}" });
const headingTokenTextNode = { nodeType: 3, textContent: "{{HEADING_EXTRA_BLOCK}}" };
const headingContainer = createElement({ textContent: "{{HEADING_KICKER}} {{HEADING_TITLE}} {{HEADING_SUBTITLE_BLOCK}} {{HEADING_EXTRA_BLOCK}}", childNodes: [headingTokenTextNode] });
headingContainer.querySelector = (selector) => {
  if (selector === "span.font-pixel") return headingKickerNode;
  if (selector === "h1") return headingTitleNode;
  if (selector === "p") return headingSubtitleNode;
  return null;
};
headingContainer.querySelectorAll = (selector) => {
  if (selector === "*") return [headingKickerNode, headingTitleNode, headingSubtitleNode];
  return [];
};
const tokenHeadingSection = {
  textContent: "{{HEADING_KICKER}} {{HEADING_TITLE}} {{HEADING_SUBTITLE_BLOCK}} {{HEADING_EXTRA_BLOCK}}",
  querySelector(selector) {
    if (selector === ".max-w-7xl") return headingContainer;
    return null;
  },
};
const plainHeadingSection = {
  textContent: "No unresolved tokens",
  querySelector() {
    return null;
  },
};
const blogGrid = {
  querySelectorAll(selector) {
    if (selector === "[data-blog-category]") return lazyCards;
    return [];
  },
};
const coursesGrid = {
  querySelectorAll(selector) {
    if (selector === "[data-course-category]") return lazyCourseCards;
    return [];
  },
};
const revealElements = [createElement(), createElement()];

const emptyState = createElement({ hidden: true });
const statusRegion = createElement({ textContent: "" });

const submitButton = createElement({ textContent: "Abonnieren" });
const emailInput = createElement();
emailInput.value = "team@example.com";
emailInput.focus = () => {
  emailInput.wasFocused = true;
};

const statusElement = createElement({ textContent: "" });
const csrfMeta = {
  getAttribute(name) {
    if (name === "content") return "csrf-token-123";
    return "";
  },
};

const formAttrs = new Map([
  ["action", "/api/newsletter"],
  ["method", "get"],
]);
const formListeners = new Map();
const form = {
  setAttribute(name, value) {
    formAttrs.set(name, String(value));
  },
  getAttribute(name) {
    return formAttrs.get(name) ?? null;
  },
  querySelector(selector) {
    if (selector === "[data-newsletter-submit]") return submitButton;
    if (selector === "input[type=\"email\"]") return emailInput;
    return null;
  },
  addEventListener(type, callback) {
    formListeners.set(type, callback);
  },
  trigger(type, event = {}) {
    const callback = formListeners.get(type);
    if (!callback) return undefined;
    return callback(event);
  },
  reset() {
    emailInput.value = "";
  },
};

let fetchCalls = [];
const assignCalls = [];
let prefersReducedMotion = false;
const context = {
  console,
  URL,
  AbortController,
  setTimeout,
  clearTimeout,
  FormData: class FakeFormData {
    constructor(source) {
      this.source = source;
    }
  },
  fetch: async (...args) => {
    fetchCalls.push(args);
    return { ok: true };
  },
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
  requestAnimationFrame(callback) {
    callback();
  },
  window: {
    location: {
      href: "https://example.com/blog/",
      origin: "https://example.com",
      pathname: "/blog/",
      search: "",
      hash: "",
      assign(href) {
        assignCalls.push(href);
      },
    },
    matchMedia(query) {
      if (query === "(prefers-reduced-motion: reduce)") {
        return {
          matches: prefersReducedMotion,
          addEventListener() {},
        };
      }
      return {
        matches: false,
        addEventListener() {},
      };
    },
    addEventListener() {},
    requestAnimationFrame(callback) {
      callback();
    },
  },
  IntersectionObserver: class MockIntersectionObserver {
    constructor(callback) {
      this.callback = callback;
    }
    observe() {}
    disconnect() {}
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
      if (selector === ".card-hover, .animate-on-scroll") return revealElements;
      if (selector === "main > section") return [plainHeadingSection, tokenHeadingSection];
      return [];
    },
    getElementById(id) {
      if (id === "blog-grid") return blogGrid;
      if (id === "courses-grid") return coursesGrid;
      return null;
    },
    querySelector(selector) {
      if (selector === "[data-blog-filter-status]") return statusRegion;
      if (selector === "[data-blog-empty-state]") return emptyState;
      if (selector === "[data-blog-load-sentinel]") return lazySentinel;
      if (selector === "[data-blog-load-more]") return lazyLoadMoreButton;
      if (selector === "[data-blog-load-status-sr]") return lazyStatusRegion;
      if (selector === "[data-course-load-sentinel]") return lazyCourseSentinel;
      if (selector === "[data-course-load-more]") return lazyCourseLoadMoreButton;
      if (selector === "[data-course-load-status-sr]") return lazyCourseStatusRegion;
      if (selector === "[data-newsletter-form]") return form;
      if (selector === "[data-newsletter-status]") return statusElement;
      if (selector === "meta[name=\"csrf-token\"]") return csrfMeta;
      if (selector === "[data-blog-detail-content] h2[data-locale-only=\"de\"]") return blogDetailHeadingDe;
      if (selector === "[data-blog-detail-content] h2[data-locale-only=\"en\"]") return blogDetailHeadingEn;
      if (selector === "[data-blog-detail-content] h2") return blogDetailHeadingDe;
      return null;
    },
  },
};
context.window.document = context.document;
context.window.localStorage = context.localStorage;
context.window.navigator = context.navigator;
context.window.history = context.history;
context.window.IntersectionObserver = context.IntersectionObserver;

vm.createContext(context);
vm.runInContext(mainJs, context);

assert.equal(typeof context.initCourseAccessControl, "function", "main script should expose course access control initializer");
assert.match(mainJs, /snappinquiz-mock-enrollment-requests/, "course access control should reuse enrollment request storage key");
assert.match(mainJs, /access\.request_button/, "course access control should expose localized enrollment request labels");
assert.match(mainJs, /access\.login_button/, "course access control should expose a dedicated localized login CTA label");
assert.match(mainJs, /COURSE_ACCESS_USER_ID_KEY/, "course access control should bind user context with a dedicated user-id storage key");
assert.match(mainJs, /if \(!accessContext\.loggedIn\)[\s\S]*if \(accessContext\.role === "user"\)[\s\S]*buildCoursesOverviewPath\(\)/, "quiz/chapter routes without course slug should fail closed for logged-in users");
assert.match(mainJs, /if \(!accessContext\.currentUser\) return \{ ok: false, error: "missing_user" \};[\s\S]*if \(!accessContext\.currentUser\.active\) return \{ ok: false, error: "inactive_user" \};/, "enrollment request creation should reject inactive users");

assert.equal(typeof context.initBlogFilters, "function", "blog filters initializer should be available");
assert.equal(typeof context.initBlogLazyLoading, "function", "blog lazy-loading initializer should be available");
assert.equal(typeof context.initBlogHeadingTemplateFallback, "function", "blog heading placeholder fallback initializer should be available");
assert.equal(typeof context.initCourseLazyLoading, "function", "course lazy-loading initializer should be available");
assert.equal(typeof context.initNewsletterForm, "function", "newsletter initializer should be available");
assert.equal(typeof context.initLegacyBlogAnchorRedirect, "function", "legacy blog-anchor redirect initializer should be available");

context.window.location.pathname = "/blog/incident-response-first-hour/";
headingKickerNode.textContent = "{{HEADING_KICKER}}";
headingTitleNode.textContent = "{{HEADING_TITLE}}";
headingSubtitleNode.textContent = "{{HEADING_SUBTITLE_BLOCK}}";
headingTokenTextNode.textContent = "{{HEADING_EXTRA_BLOCK}}";
context.initBlogHeadingTemplateFallback();
assert.equal(headingKickerNode.textContent, "Blog", "blog heading fallback should replace unresolved kicker token");
assert.equal(
  headingTitleNode.textContent,
  "Incident Response: Die ersten 60 Minuten nach einem Phishing-Vorfall",
  "blog heading fallback should use article heading text when template title token is unresolved"
);
assert.equal(
  headingSubtitleNode.textContent,
  "Praxisnahe Leitfaeden fuer Cyber-Abwehr, Awareness und sicheres digitales Arbeiten.",
  "blog heading fallback should provide a localized subtitle when template subtitle token is unresolved"
);
assert.equal(headingTokenTextNode.textContent, "", "blog heading fallback should clear raw unresolved heading text tokens");
assert.equal(
  headingTitleNode.getAttribute("{{HEADING_TITLE_ATTRS}}"),
  null,
  "blog heading fallback should remove unresolved placeholder attributes from heading elements"
);

context.window.location.pathname = "/preview/site/blog/zero-trust-homeoffice-checklist/";
headingTitleNode.textContent = "{{HEADING_TITLE}}";
context.initBlogHeadingTemplateFallback();
assert.notEqual(
  headingTitleNode.textContent,
  "{{HEADING_TITLE}}",
  "blog heading fallback should also run on prefixed blog paths"
);

context.window.location.pathname = "/courses/";
headingTitleNode.textContent = "{{HEADING_TITLE}}";
context.initBlogHeadingTemplateFallback();
assert.equal(
  headingTitleNode.textContent,
  "{{HEADING_TITLE}}",
  "blog heading fallback should not mutate headings outside blog routes"
);

context.window.location.pathname = "/blog/";
context.initBlogLazyLoading();
assert.equal(lazyCards[0].hidden, false, "lazy-loading should keep the initial card batch visible");
assert.equal(lazyCards[6].hidden, true, "lazy-loading should hide cards outside the initial batch");
assert.equal(lazyCards[6].getAttribute("data-lazy-pending"), "true", "lazy-loading should mark hidden cards as lazy pending");
assert.equal(lazySentinel.hidden, false, "lazy-loading sentinel should stay visible while more cards remain");
assert.equal(lazyLoadMoreButton.hidden, true, "fallback load-more should be hidden when IntersectionObserver is available");
assert.equal(lazyStatusRegion.textContent, "Zeige 6 von 8 Artikeln.", "lazy-loading should announce initial batch status");

context.window.location.pathname = "/en/blog/";
lazyCards.forEach((card) => {
  card.removeAttribute("data-lazy-pending");
  card.hidden = false;
});
context.initBlogLazyLoading();
assert.equal(lazyCards[6].hidden, true, "localized blog routes should also initialize lazy-loading");

context.window.location.pathname = "/courses/";
context.initCourseLazyLoading();
assert.equal(lazyCourseCards[0].hidden, false, "course lazy-loading should keep the initial course batch visible");
assert.equal(lazyCourseCards[7].hidden, true, "course lazy-loading should hide courses outside the initial batch");
assert.equal(lazyCourseCards[7].getAttribute("data-lazy-pending"), "true", "course lazy-loading should mark hidden course cards as lazy pending");
assert.equal(lazyCourseSentinel.hidden, false, "course lazy-loading sentinel should stay visible while more courses remain");
assert.equal(lazyCourseLoadMoreButton.hidden, true, "course fallback load-more should be hidden when IntersectionObserver is available");
assert.equal(lazyCourseStatusRegion.textContent, "Zeige 6 von 12 Kursen.", "course lazy-loading should announce initial course batch status");

context.window.location.pathname = "/blog/";
context.window.location.hash = "#blog-article-phishing-2026";
context.initLegacyBlogAnchorRedirect();
assert.deepEqual(assignCalls, ["phishing-methods-2026/"], "legacy blog anchors should redirect to detail routes on blog overview");

context.window.location.pathname = "/courses/";
context.window.location.hash = "#blog-article-deepfake-guide";
context.initLegacyBlogAnchorRedirect();
assert.deepEqual(assignCalls, ["phishing-methods-2026/"], "legacy anchor redirect should not trigger outside blog overview");

context.window.location.pathname = "/blog/";
context.initBlogFilters();
await filterButtons[3].trigger("click");
assert.equal(cards[0].hidden, true, "non-matching cards should be hidden after filtering");
assert.equal(cards[1].hidden, true, "all cards should be hidden for an empty filter result");
assert.equal(emptyState.hidden, false, "empty-state should be shown for zero matching cards");
assert.equal(emptyState.textContent, "Keine Artikel in dieser Kategorie.", "empty-state should render the localized descriptive message");
assert.equal(statusRegion.textContent, "0 Artikel", "status region should announce the localized filtered result count");

cards[0].dataset.blogCategory = "homeoffice";
cards[0].setAttribute("data-lazy-pending", "true");
await filterButtons[3].trigger("click");
assert.equal(
  emptyState.textContent,
  "Weitere passende Artikel verfuegbar. Scrollen Sie weiter oder laden Sie mehr.",
  "empty-state should describe pending lazy-loaded matches instead of final no-result state"
);

assert.equal(typeof context.initIntersectionObserver, "function", "intersection observer initializer should be available");
prefersReducedMotion = true;
context.initIntersectionObserver();
for (const el of revealElements) {
  assert.equal(el.style.opacity, "1", "reduced-motion path should force visible cards");
  assert.equal(el.style.transform, "none", "reduced-motion path should remove transforms");
  assert.equal(el.style.transition, "none", "reduced-motion path should disable reveal transitions");
}

fetchCalls = [];
formAttrs.set("action", "https://evil.example/collect");
context.initNewsletterForm();
await form.trigger("submit", { preventDefault() {} });
assert.equal(fetchCalls.length, 0, "cross-origin newsletter actions must be blocked");
assert.equal(
  statusElement.textContent,
  "Newsletter derzeit nicht verfügbar.",
  "cross-origin newsletter actions should surface unavailable status"
);

fetchCalls = [];
formAttrs.set("action", "/api/newsletter");
formAttrs.set("method", "get");
emailInput.value = "team@example.com";
await form.trigger("submit", { preventDefault() {} });
assert.equal(fetchCalls.length, 1, "same-origin newsletter action should issue exactly one request");
assert.equal(fetchCalls[0][1]?.method, "POST", "newsletter requests should enforce POST regardless of form method");
assert.equal(fetchCalls[0][1]?.credentials, "same-origin", "newsletter requests should enforce same-origin credentials");
assert.equal(fetchCalls[0][1]?.headers?.["x-csrf-token"], "csrf-token-123", "newsletter requests should include csrf token header when available");

console.log("Blog page behavior checks passed.");
