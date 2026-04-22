import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const rootDir = process.cwd();
const contentLibraryCssPath = path.join(rootDir, "site", "src", "css", "content-library.css");
const contentLibraryCss = fs.readFileSync(contentLibraryCssPath, "utf8");
const quizOptionImagePaths = [
  path.join(rootDir, "site", "assets", "images", "quiz-options", "option-a-secure-check.jpg"),
  path.join(rootDir, "site", "assets", "images", "quiz-options", "option-b-phish-link.jpg"),
  path.join(rootDir, "site", "assets", "images", "quiz-options", "option-c-data-leak.jpg"),
  path.join(rootDir, "site", "assets", "images", "quiz-options", "option-d-urgent-pressure.jpg"),
];
assert.match(
  contentLibraryCss,
  /@media \(max-width: 375px\)[\s\S]*data-course-quiz-option-layout="image-grid"[\s\S]*grid-template-columns:\s*minmax\(0,\s*1fr\)/,
  "image-grid quiz answers should collapse to one column on very small screens"
);
assert.match(
  contentLibraryCss,
  /@media \(max-width: 375px\)[\s\S]*data-course-quiz-option-layout="image-grid"[\s\S]*data-course-quiz-option-text[\s\S]*-webkit-line-clamp:\s*3;/,
  "image-grid quiz answers should allow an extra text line on very small screens for readability"
);
assert.match(
  contentLibraryCss,
  /@media \(max-width: 375px\)[\s\S]*data-course-quiz-option-layout="image-grid"[\s\S]*data-course-quiz-option-text[\s\S]*height:\s*4\.05em;/,
  "image-grid quiz answers should keep consistent text-region height on very small screens"
);
assert.match(
  contentLibraryCss,
  /@media \(hover: none\) and \(pointer: coarse\)[\s\S]*data-course-quiz-option-layout="image-grid"[\s\S]*data-course-quiz-option-text[\s\S]*-webkit-line-clamp:\s*3;/,
  "image-grid quiz answers should allow a third text line on coarse-pointer devices for readability"
);
assert.match(
  contentLibraryCss,
  /@media \(hover: hover\) and \(pointer: fine\)[\s\S]*data-course-quiz-answer-option\]:hover[\s\S]*data-course-quiz-option-card/,
  "quiz option hover lift should be limited to fine-pointer hover devices"
);
assert.match(
  contentLibraryCss,
  /@media \(hover: hover\) and \(pointer: fine\)[\s\S]*\.light \[data-course-quiz-play-page\] \[data-course-quiz-answer-options\] \[data-course-quiz-answer-option\]:hover \[data-course-quiz-option-card\]/,
  "light-theme quiz option hover lift should also be limited to fine-pointer hover devices"
);
assert.match(
  contentLibraryCss,
  /@media \(prefers-reduced-motion: reduce\)[\s\S]*data-course-quiz-option-card[\s\S]*transition:\s*none !important;/,
  "reduced-motion mode should disable non-essential quiz option transitions"
);
assert.match(
  contentLibraryCss,
  /@media \(max-width: 640px\)[\s\S]*data-course-quiz-question-window-label[\s\S]*display:\s*none;/,
  "question window label should hide on smaller screens to reduce top-area clutter"
);
assert.match(
  contentLibraryCss,
  /@media \(max-width: 768px\)[\s\S]*data-course-quiz-remaining[\s\S]*display:\s*none;/,
  "remaining-question helper should collapse on smaller screens to reduce redundant progress messaging"
);
assert.match(
  contentLibraryCss,
  /data-course-quiz-play-progress-bar-fill\][\s\S]*linear-gradient\(90deg,\s*#7e22ce 0%,\s*#9333ea 28%,\s*#a855f7 56%,\s*#c084fc 78%,\s*#d8b4fe 100%\)/,
  "quiz play progress fill should use a smoother multi-stop gradient without hard color cutoffs"
);
assert.match(
  contentLibraryCss,
  /data-course-quiz-play-progress-bar-fill\]\[data-progress-hydrated="false"\][\s\S]*transition:\s*none;/,
  "quiz play progress fill should disable transition before first hydration to avoid replaying from zero"
);
assert.match(
  contentLibraryCss,
  /data-course-quiz-review-level-progress-fill\][\s\S]*linear-gradient\(90deg,\s*#7e22ce 0%,\s*#9333ea 28%,\s*#a855f7 56%,\s*#c084fc 78%,\s*#d8b4fe 100%\)/,
  "quiz review level-progress fill should mirror the smoother multi-stop gradient treatment"
);
assert.match(
  contentLibraryCss,
  /data-course-quiz-option-layout="image-grid"[\s\S]*data-course-quiz-option-card[\s\S]*min-height:\s*clamp\(14rem,\s*24vw,\s*16\.5rem\);/,
  "image-grid answer cards should enforce a stable equal-height strategy"
);
assert.match(
  contentLibraryCss,
  /data-course-quiz-option-layout="image-grid"\][\s\S]*gap:\s*1\.1rem;/,
  "image-grid answer options should keep a roomier card gap for cleaner spacing"
);
assert.match(
  contentLibraryCss,
  /data-course-quiz-option-layout="image-grid"[\s\S]*data-course-quiz-option-card[\s\S]*padding:\s*1rem;/,
  "image-grid answer cards should use balanced internal padding"
);
assert.match(
  contentLibraryCss,
  /data-course-quiz-option-layout="image-grid"[\s\S]*data-course-quiz-option-text[\s\S]*height:\s*2\.7em;[\s\S]*max-height:\s*2\.7em;/,
  "image-grid answer text should use a fixed-height region to keep card heights aligned"
);
const courseChaptersScriptPath = path.join(rootDir, "site", "src", "js", "course-chapters.js");
const courseChaptersScript = fs.readFileSync(courseChaptersScriptPath, "utf8");
assert.match(
  courseChaptersScript,
  /data-course-quiz-option-image-fallback="true"/,
  "image-grid quiz answers should render a stable fallback media wrapper when an option image is unavailable"
);
assert.match(
  contentLibraryCss,
  /data-course-quiz-play-page\] \[data-course-quiz-gamification-panel\]::after[\s\S]*content:\s*none;/,
  "quiz progress container overlay should be removed to avoid hard pink cutoff artifacts"
);
assert.match(
  contentLibraryCss,
  /data-course-quiz-review-page\] \[data-course-quiz-review-gamification-panel\]::after[\s\S]*content:\s*none;/,
  "quiz review panel overlay should be removed to avoid hard cutoff artifacts"
);
assert.doesNotMatch(
  contentLibraryCss,
  /data-course-quiz-milestone-chip\]\[data-course-quiz-milestone-state="default"\]/,
  "default milestone chip should no longer force a special muted badge style"
);
assert.match(
  contentLibraryCss,
  /data-course-quiz-play-timer\][\s\S]*min-width:\s*5ch;[\s\S]*font-variant-numeric:\s*tabular-nums;/,
  "quiz timer should keep a stable width with tabular numbers to prevent layout jumping"
);
assert.match(
  contentLibraryCss,
  /data-course-quiz-has-selection="true"[\s\S]*opacity:\s*0\.86;/,
  "non-selected answer options should recede without becoming hard to read"
);
assert.doesNotMatch(
  contentLibraryCss,
  /\[data-course-quiz-play-page\] \[data-course-quiz-answer-divider\] \+ div[\s\S]*border:/,
  "bottom quiz navigation area should not reintroduce an extra container box"
);
for (const quizOptionImagePath of quizOptionImagePaths) {
  assert.equal(fs.existsSync(quizOptionImagePath), true, `quiz image option asset should exist: ${quizOptionImagePath}`);
}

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
      if (typeof force === "boolean") {
        if (force) {
          values.add(token);
        } else {
          values.delete(token);
        }
        return values.has(token);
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

function createElement() {
  const attributes = new Map();
  const listeners = new Map();
  return {
    textContent: "",
    innerHTML: "",
    href: "",
    id: "",
    style: {},
    classList: createClassList(),
    setAttribute(name, value) {
      attributes.set(name, String(value));
      if (name === "id") {
        this.id = String(value);
      }
    },
    getAttribute(name) {
      return attributes.get(name) ?? null;
    },
    hasAttribute(name) {
      return attributes.has(name);
    },
    removeAttribute(name) {
      attributes.delete(name);
    },
    addEventListener(type, callback) {
      const existing = listeners.get(type) || [];
      existing.push(callback);
      listeners.set(type, existing);
    },
    removeEventListener(type, callback) {
      const existing = listeners.get(type) || [];
      listeners.set(
        type,
        existing.filter((registered) => registered !== callback)
      );
    },
    trigger(type, event = {}) {
      const existing = listeners.get(type) || [];
      for (const callback of existing) {
        callback(event);
      }
    },
    matches() {
      return false;
    },
    closest() {
      return null;
    },
  };
}

function createListenerRegistry() {
  const listeners = new Map();
  return {
    add(type, callback) {
      const existing = listeners.get(type) || [];
      existing.push(callback);
      listeners.set(type, existing);
    },
    remove(type, callback) {
      const existing = listeners.get(type) || [];
      listeners.set(
        type,
        existing.filter((registered) => registered !== callback)
      );
    },
    dispatch(type, event = {}) {
      const existing = listeners.get(type) || [];
      for (const callback of existing) {
        callback(event);
      }
    },
  };
}

function createDocument(selectorMap, bodyDataset = {}) {
  const registry = createListenerRegistry();
  return {
    body: { dataset: { ...bodyDataset } },
    documentElement: {
      setAttribute() {},
      getAttribute() {
        return "de";
      },
      classList: createClassList(["dark"]),
    },
    addEventListener(type, callback) {
      registry.add(type, callback);
    },
    removeEventListener(type, callback) {
      registry.remove(type, callback);
    },
    querySelector(selector) {
      return selectorMap.get(selector) ?? null;
    },
    querySelectorAll() {
      return [];
    },
    dispatchEvent(type, event = {}) {
      registry.dispatch(type, event);
    },
    dispatchDOMContentLoaded() {
      registry.dispatch("DOMContentLoaded");
    },
  };
}

function createStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
  };
}

function executeCourseScript({
  pathname,
  search,
  selectorMap,
  bodyDataset = {},
  sessionItems = {},
  localItems = {},
  localStorageOverride = null,
  confirmResponse = true,
}) {
  const rootDir = process.cwd();
  const scriptPath = path.join(rootDir, "site", "src", "js", "course-chapters.js");
  const scriptSource = fs.readFileSync(scriptPath, "utf8");

  const document = createDocument(selectorMap, bodyDataset);
  const sessionStorage = createStorage(sessionItems);
  const localStorage = localStorageOverride || createStorage(localItems);
  const assignedLocations = [];
  const windowRegistry = createListenerRegistry();
  const historyCalls = {
    pushState: 0,
    replaceState: 0,
    back: 0,
    forward: 0,
  };

  const windowObject = {
    location: {
      origin: "https://example.com",
      pathname,
      search,
      hash: "",
      href: `https://example.com${pathname}${search}`,
      assign(value) {
        assignedLocations.push(String(value));
      },
    },
    history: {
      length: 2,
      pushState() {
        historyCalls.pushState += 1;
      },
      replaceState() {
        historyCalls.replaceState += 1;
      },
      back() {
        historyCalls.back += 1;
      },
      forward() {
        historyCalls.forward += 1;
      },
    },
    sessionStorage,
    localStorage,
    addEventListener(type, callback) {
      windowRegistry.add(type, callback);
    },
    removeEventListener(type, callback) {
      windowRegistry.remove(type, callback);
    },
    dispatchEvent(type, event = {}) {
      windowRegistry.dispatch(type, event);
    },
    setInterval() {
      return 1;
    },
    clearInterval() {},
    confirm() {
      return typeof confirmResponse === "function" ? confirmResponse() : Boolean(confirmResponse);
    },
    alert() {},
  };

  const context = {
    console,
    URL,
    URLSearchParams,
    Date,
    setTimeout,
    clearTimeout,
    window: windowObject,
    document,
  };
  context.window.document = document;
  context.window.sessionStorage = sessionStorage;
  context.window.localStorage = localStorage;

  vm.createContext(context);
  vm.runInContext(scriptSource, context);
  document.dispatchDOMContentLoaded();

  return { assignedLocations, selectorMap, document, windowObject, historyCalls };
}

const completedSessionKey = "snappinquiz:quiz-session:it-sicherheit-grundlagen";
const now = Date.now();
const completedSession = {
  startedAt: now - 60_000,
  expiresAt: now + 60_000,
  answers: {},
  completedAt: now - 1_000,
  completionReason: "submitted",
};

const activeSession = {
  startedAt: now - 30_000,
  expiresAt: now + 120_000,
  answers: {},
  completedAt: null,
  completionReason: null,
};

const activeSessionWithFirstAnswer = {
  ...activeSession,
  answers: {
    "question-1": ["q1-a"],
  },
};

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-page]", createElement());
  const titleNode = createElement();
  const eyebrowNode = createElement();
  const highlightsTitleNode = createElement();
  const introNode = createElement();
  const metaNode = createElement();
  const statusNode = createElement();
  const backLink = createElement();
  const startButton = createElement();
  selectorMap.set("[data-course-quiz-title]", titleNode);
  selectorMap.set("[data-course-quiz-eyebrow]", eyebrowNode);
  selectorMap.set("[data-course-quiz-highlights-title]", highlightsTitleNode);
  selectorMap.set("[data-course-quiz-intro]", introNode);
  selectorMap.set("[data-course-quiz-meta]", metaNode);
  selectorMap.set("[data-course-quiz-status]", statusNode);
  selectorMap.set("[data-course-quiz-back-link]", backLink);
  selectorMap.set("[data-course-quiz-start-button]", startButton);

  executeCourseScript({
    pathname: "/de/courses/quiz",
    search: "?course=it-sicherheit-grundlagen",
    selectorMap,
    sessionItems: {},
  });

  assert.match(metaNode.innerHTML, /class="sq-feature-box"/, "quiz intro meta should render reusable feature-box card wrappers");
  assert.match(metaNode.innerHTML, /data-course-quiz-meta-icon/, "quiz intro meta should render a dedicated icon per meta item");
  assert.match(metaNode.innerHTML, /data-course-quiz-meta-icon/, "quiz intro meta icons should render dedicated icon hooks");
  assert.match(metaNode.innerHTML, /aria-hidden="true"[^>]*focusable="false"|focusable="false"[^>]*aria-hidden="true"/, "quiz intro meta icons should be decorative and not keyboard focusable");
  assert.match(metaNode.innerHTML, /class="sq-feature-title"/, "quiz intro meta labels should use the reusable pixel heading style class");
  assert.match(metaNode.innerHTML, /class="sq-feature-value text-primary-300"/, "quiz intro key values should preserve violet emphasis");
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-section]", createElement());
  const quizStartButton = createElement();
  const certificateButton = createElement();
  selectorMap.set("[data-course-quiz-start]", quizStartButton);
  selectorMap.set("[data-course-certificate-download]", certificateButton);

  const { windowObject } = executeCourseScript({
    pathname: "/de/courses/it-sicherheit-grundlagen",
    search: "",
    selectorMap,
    bodyDataset: { courseSlug: "it-sicherheit-grundlagen" },
    sessionItems: {},
  });

  assert.equal(quizStartButton.textContent, "Quiz starten", "course detail quiz button should keep default copy when no completed session exists");
  assert.equal(quizStartButton.getAttribute("data-course-quiz-state"), "default", "course detail quiz button should expose default state before completion");
  assert.equal(certificateButton.classList.contains("hidden"), true, "certificate button should stay hidden until quiz is passed");
  windowObject.dispatchEvent("pageshow");
  assert.equal(quizStartButton.getAttribute("data-course-quiz-state"), "default", "course detail quiz state should be recomputed on pageshow restores");
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-section]", createElement());
  const quizStartButton = createElement();
  const certificateButton = createElement();
  selectorMap.set("[data-course-quiz-start]", quizStartButton);
  selectorMap.set("[data-course-certificate-download]", certificateButton);

  const failedSession = {
    startedAt: now - 90_000,
    expiresAt: now + 30_000,
    answers: {},
    completedAt: now - 20_000,
    completionReason: "submitted",
  };

  executeCourseScript({
    pathname: "/de/courses/it-sicherheit-grundlagen",
    search: "",
    selectorMap,
    bodyDataset: { courseSlug: "it-sicherheit-grundlagen" },
    sessionItems: {
      [completedSessionKey]: JSON.stringify(failedSession),
    },
  });

  assert.equal(quizStartButton.textContent, "Quiz erneut starten", "course detail quiz button should switch to retake copy when the latest completed run failed");
  assert.equal(quizStartButton.getAttribute("data-course-quiz-state"), "retry", "course detail quiz button should expose retry state when the latest completed run failed");
  assert.equal(certificateButton.classList.contains("hidden"), true, "certificate button should stay hidden when quiz was not passed");
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-section]", createElement());
  const quizStartButton = createElement();
  const certificateButton = createElement();
  selectorMap.set("[data-course-quiz-start]", quizStartButton);
  selectorMap.set("[data-course-certificate-download]", certificateButton);

  const passedAnswers = {};
  for (let questionNumber = 1; questionNumber <= 12; questionNumber += 1) {
    const key = `question-${questionNumber}`;
    passedAnswers[key] = questionNumber % 3 === 0 ? [`q${questionNumber}-a`, `q${questionNumber}-c`] : [`q${questionNumber}-a`];
  }
  const passedSession = {
    startedAt: now - 90_000,
    expiresAt: now + 30_000,
    answers: passedAnswers,
    completedAt: now - 20_000,
    completionReason: "submitted",
  };

  executeCourseScript({
    pathname: "/de/courses/it-sicherheit-grundlagen",
    search: "",
    selectorMap,
    bodyDataset: { courseSlug: "it-sicherheit-grundlagen" },
    sessionItems: {
      [completedSessionKey]: JSON.stringify(passedSession),
    },
  });

  assert.equal(quizStartButton.textContent, "Quiz bestanden", "course detail quiz button should signal passed-state completion copy after a successful run");
  assert.equal(quizStartButton.getAttribute("data-course-quiz-state"), "passed", "course detail quiz button should expose passed state after a successful run");
  assert.equal(certificateButton.classList.contains("hidden"), false, "certificate button should be visible once the quiz is passed");
  assert.equal(certificateButton.getAttribute("aria-hidden"), "false", "certificate button should expose visible aria state when quiz is passed");
  assert.equal(certificateButton.disabled, true, "certificate button should remain disabled until download behavior is implemented");
  assert.equal(certificateButton.getAttribute("aria-disabled"), "true", "certificate button should expose disabled semantics until functionality is implemented");
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-section]", createElement());
  const quizStartButton = createElement();
  const certificateButton = createElement();
  selectorMap.set("[data-course-quiz-start]", quizStartButton);
  selectorMap.set("[data-course-certificate-download]", certificateButton);

  const failedSession = {
    startedAt: now - 90_000,
    expiresAt: now + 30_000,
    answers: {},
    completedAt: now - 20_000,
    completionReason: "submitted",
  };

  executeCourseScript({
    pathname: "/de/courses/it-sicherheit-grundlagen",
    search: "",
    selectorMap,
    bodyDataset: { courseSlug: "it-sicherheit-grundlagen" },
    localItems: {
      "snappinquiz:quiz-passed:it-sicherheit-grundlagen": "true",
    },
    sessionItems: {
      [completedSessionKey]: JSON.stringify(failedSession),
    },
  });

  assert.equal(quizStartButton.getAttribute("data-course-quiz-state"), "passed", "course detail quiz state should preserve a previously passed status after a later failed retry");
  assert.equal(certificateButton.classList.contains("hidden"), false, "certificate button should stay visible when course pass status was previously achieved");
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-play-page]", createElement());
  selectorMap.set("[data-course-quiz-play-back-link]", createElement());
  const tabsNav = createElement();
  const tabsNode = createElement();
  const tabsWindowLabelNode = createElement();
  const prevLink = createElement();
  const nextLink = createElement();
  const resultButton = createElement();
  selectorMap.set("[data-course-quiz-question-tabs-nav]", tabsNav);
  selectorMap.set("[data-course-quiz-question-tabs]", tabsNode);
  selectorMap.set("[data-course-quiz-question-window-label]", tabsWindowLabelNode);
  selectorMap.set("[data-course-quiz-prev-question-link]", prevLink);
  selectorMap.set("[data-course-quiz-next-question-link]", nextLink);
  selectorMap.set("[data-course-quiz-result-button]", resultButton);

  executeCourseScript({
    pathname: "/de/courses/quiz/play",
    search: "?course=phishing-awareness-pro&question=25",
    selectorMap,
    sessionItems: {},
  });

  assert.equal(tabsWindowLabelNode.textContent, "Fragen 21–30 von 50", "long quiz should expose a visible tab-window range label");
  assert.match(tabsNode.innerHTML, /data-course-quiz-question-tab-arrow="prev"/, "long quiz should render a previous-window arrow in question tabs");
  assert.match(tabsNode.innerHTML, /data-course-quiz-question-tab-arrow="next"/, "long quiz should render a next-window arrow in question tabs");
  assert.match(tabsNode.innerHTML, /href="[^"]*question=11"/, "previous-window arrow should navigate to the first question of the previous window");
  assert.match(tabsNode.innerHTML, /href="[^"]*question=31"/, "next-window arrow should navigate to the first question of the next window");
  assert.match(tabsNode.innerHTML, />21<\/a>/, "question tabs should render the beginning of the active question window");
  assert.match(tabsNode.innerHTML, />30<\/a>/, "question tabs should render the end of the active question window");
  assert.doesNotMatch(tabsNode.innerHTML, />20<\/a>/, "question tabs should not render numbers outside the active window");
  assert.doesNotMatch(tabsNode.innerHTML, />31<\/a>/, "question tabs should not render numbers outside the active window");
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-play-page]", createElement());
  selectorMap.set("[data-course-quiz-play-back-link]", createElement());
  const tabsNode = createElement();
  selectorMap.set("[data-course-quiz-question-tabs]", tabsNode);

  executeCourseScript({
    pathname: "/de/courses/quiz/play",
    search: "?course=phishing-awareness-pro&question=1",
    selectorMap,
    sessionItems: {},
  });

  assert.doesNotMatch(tabsNode.innerHTML, /data-course-quiz-question-tab-arrow="prev"/, "first tab window should not render a previous-window arrow");
  assert.match(tabsNode.innerHTML, /data-course-quiz-question-tab-arrow="next"/, "first tab window should render a next-window arrow");
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-play-page]", createElement());
  selectorMap.set("[data-course-quiz-play-back-link]", createElement());
  const tabsNode = createElement();
  selectorMap.set("[data-course-quiz-question-tabs]", tabsNode);

  executeCourseScript({
    pathname: "/de/courses/quiz/play",
    search: "?course=phishing-awareness-pro&question=50",
    selectorMap,
    sessionItems: {},
  });

  assert.match(tabsNode.innerHTML, /data-course-quiz-question-tab-arrow="prev"/, "last tab window should render a previous-window arrow");
  assert.doesNotMatch(tabsNode.innerHTML, /data-course-quiz-question-tab-arrow="next"/, "last tab window should not render a next-window arrow");
  assert.match(tabsNode.innerHTML, /href="[^"]*question=31"/, "last-window previous arrow should navigate to the first question of the previous window");
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-play-page]", createElement());
  selectorMap.set("[data-course-quiz-play-back-link]", createElement());

  const { assignedLocations } = executeCourseScript({
    pathname: "/de/courses/quiz/play",
    search: "?course=it-sicherheit-grundlagen&question=2",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify(completedSession),
    },
  });

  assert.equal(assignedLocations.length, 1, "completed sessions should redirect out of quiz play");
  assert.match(
    assignedLocations[0],
    /\/de\/courses\/quiz\/review\/\?course=it-sicherheit-grundlagen$/,
    "completed sessions should redirect to the localized review route"
  );
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-review-page]", createElement());
  const titleNode = createElement();
  const hintNode = createElement();
  const timeLabelNode = createElement();
  const timeValueNode = createElement();
  const scoreLabelNode = createElement();
  const scoreValueNode = createElement();
  const gamificationPanelNode = createElement();
  const wrongValueNode = createElement();
  const statusLabelNode = createElement();
  const statusValueNode = createElement();
  const backLink = createElement();

  selectorMap.set("[data-course-quiz-review-title]", titleNode);
  selectorMap.set("[data-course-quiz-review-hint]", hintNode);
  selectorMap.set("[data-course-quiz-review-time-label]", timeLabelNode);
  selectorMap.set("[data-course-quiz-review-time-value]", timeValueNode);
  selectorMap.set("[data-course-quiz-review-score-label]", scoreLabelNode);
  selectorMap.set("[data-course-quiz-review-score-value]", scoreValueNode);
  selectorMap.set("[data-course-quiz-review-gamification-panel]", gamificationPanelNode);
  selectorMap.set("[data-course-quiz-review-wrong-value]", wrongValueNode);
  selectorMap.set("[data-course-quiz-review-status-label]", statusLabelNode);
  selectorMap.set("[data-course-quiz-review-status-value]", statusValueNode);
  selectorMap.set("[data-course-quiz-review-back-link]", backLink);

  const { assignedLocations } = executeCourseScript({
    pathname: "/de/courses/quiz/review",
    search: "?course=it-sicherheit-grundlagen",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify({
        startedAt: now - 60_000,
        expiresAt: now + 60_000,
        answers: {},
        completedAt: null,
        completionReason: null,
      }),
    },
  });

  assert.equal(assignedLocations.length, 0, "incomplete review sessions should not auto-navigate");
  assert.equal(titleNode.textContent, "Auswertung nicht verfügbar", "review should show error heading for incomplete session");
  assert.equal(
    hintNode.textContent,
    "Das Ergebnis konnte nicht geladen werden. Bitte starten Sie das Quiz erneut.",
    "review should show error helper copy for incomplete session"
  );
  assert.equal(timeValueNode.textContent, "--:--", "review should keep neutral time placeholder for incomplete session");
  assert.equal(scoreValueNode.textContent, "-- / --", "review should keep neutral score placeholder for incomplete session");
  assert.equal(statusValueNode.textContent, "--", "review should keep neutral status placeholder for incomplete session");
  assert.equal(wrongValueNode.classList.contains("text-gray-300"), true, "review neutral wrong-answer placeholder should keep neutral tone");
  assert.equal(gamificationPanelNode.getAttribute("aria-label"), "Spielerprofil und Fortschritt", "review panel should expose a localized gamification region label");
  assert.equal(hintNode.classList.contains("text-red-300"), true, "review error hint should use error tone");
  assert.equal(statusValueNode.classList.contains("text-gray-300"), true, "review neutral status should use neutral tone");
}

{
  const selectorMap = new Map();
  const reviewRoot = createElement();
  const titleNode = createElement();
  const hintNode = createElement();
  const timeLabelNode = createElement();
  const timeValueNode = createElement();
  const scoreLabelNode = createElement();
  const scoreValueNode = createElement();
  const gamificationPanelNode = createElement();
  const wrongLabelNode = createElement();
  const wrongValueNode = createElement();
  const ratioLabelNode = createElement();
  const ratioValueNode = createElement();
  const xpGainLabelNode = createElement();
  const xpGainValueNode = createElement();
  const xpBreakdownTitleNode = createElement();
  const xpBreakdownListNode = createElement();
  const statusLabelNode = createElement();
  const statusValueNode = createElement();
  const statusChipNode = createElement();
  const gradeNode = createElement();
  const bestScoreNode = createElement();
  const replayHintNode = createElement();
  const profileLabelNode = createElement();
  const playerNameNode = createElement();
  const levelLabelNode = createElement();
  const levelValueNode = createElement();
  const xpTotalValueNode = createElement();
  const levelProgressLabelNode = createElement();
  const levelProgressPercentNode = createElement();
  const levelProgressBarNode = createElement();
  const levelProgressFillNode = createElement();
  const levelProgressHintNode = createElement();
  const answerBreakdownListNode = createElement();
  const retryLink = createElement();
  const backLink = createElement();

  selectorMap.set("[data-course-quiz-review-page]", reviewRoot);
  selectorMap.set("[data-course-quiz-review-title]", titleNode);
  selectorMap.set("[data-course-quiz-review-hint]", hintNode);
  selectorMap.set("[data-course-quiz-review-time-label]", timeLabelNode);
  selectorMap.set("[data-course-quiz-review-time-value]", timeValueNode);
  selectorMap.set("[data-course-quiz-review-score-label]", scoreLabelNode);
  selectorMap.set("[data-course-quiz-review-score-value]", scoreValueNode);
  selectorMap.set("[data-course-quiz-review-gamification-panel]", gamificationPanelNode);
  selectorMap.set("[data-course-quiz-review-wrong-label]", wrongLabelNode);
  selectorMap.set("[data-course-quiz-review-wrong-value]", wrongValueNode);
  selectorMap.set("[data-course-quiz-review-ratio-label]", ratioLabelNode);
  selectorMap.set("[data-course-quiz-review-ratio-value]", ratioValueNode);
  selectorMap.set("[data-course-quiz-review-xp-gain-label]", xpGainLabelNode);
  selectorMap.set("[data-course-quiz-review-xp-gain-value]", xpGainValueNode);
  selectorMap.set("[data-course-quiz-review-xp-breakdown-title]", xpBreakdownTitleNode);
  selectorMap.set("[data-course-quiz-review-xp-breakdown-list]", xpBreakdownListNode);
  selectorMap.set("[data-course-quiz-review-status-label]", statusLabelNode);
  selectorMap.set("[data-course-quiz-review-status-value]", statusValueNode);
  selectorMap.set("[data-course-quiz-review-status-chip]", statusChipNode);
  selectorMap.set("[data-course-quiz-review-grade]", gradeNode);
  selectorMap.set("[data-course-quiz-review-best-score]", bestScoreNode);
  selectorMap.set("[data-course-quiz-review-replay-hint]", replayHintNode);
  selectorMap.set("[data-course-quiz-review-profile-label]", profileLabelNode);
  selectorMap.set("[data-course-quiz-review-player-name]", playerNameNode);
  selectorMap.set("[data-course-quiz-review-level-label]", levelLabelNode);
  selectorMap.set("[data-course-quiz-review-level-value]", levelValueNode);
  selectorMap.set("[data-course-quiz-review-xp-total-value]", xpTotalValueNode);
  selectorMap.set("[data-course-quiz-review-level-progress-label]", levelProgressLabelNode);
  selectorMap.set("[data-course-quiz-review-level-progress-percent]", levelProgressPercentNode);
  selectorMap.set("[data-course-quiz-review-level-progress-bar]", levelProgressBarNode);
  selectorMap.set("[data-course-quiz-review-level-progress-fill]", levelProgressFillNode);
  selectorMap.set("[data-course-quiz-review-level-progress-hint]", levelProgressHintNode);
  selectorMap.set("[data-course-quiz-review-answer-breakdown-list]", answerBreakdownListNode);
  selectorMap.set("[data-course-quiz-review-retry-link]", retryLink);
  selectorMap.set("[data-course-quiz-review-back-link]", backLink);

  executeCourseScript({
    pathname: "/de/courses/quiz/review",
    search: "?course=it-sicherheit-grundlagen",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify({
        startedAt: now - 312_000,
        expiresAt: now + 60_000,
        completedAt: now,
        completionReason: "submitted",
        answers: {
          "question-1": ["q1-a"],
        },
      }),
    },
  });

  assert.equal(timeLabelNode.textContent, "Bearbeitungszeit", "review should keep localized time label");
  assert.equal(scoreLabelNode.textContent, "Richtig beantwortet", "review should keep localized correct-answer label");
  assert.equal(wrongLabelNode.textContent, "Falsche Antworten", "review should expose localized wrong-answer label");
  assert.equal(ratioLabelNode.textContent, "Genauigkeit", "review should expose localized ratio label");
  assert.equal(xpGainLabelNode.textContent, "Verdiente XP", "review should expose localized xp-gain label");
  assert.equal(xpBreakdownTitleNode.textContent, "Dein XP-Breakdown", "review should expose localized xp breakdown heading");
  assert.equal(gamificationPanelNode.getAttribute("aria-label"), "Spielerprofil und Fortschritt", "review should localize the gamification panel label");
  assert.equal(profileLabelNode.textContent, "Spielerprofil", "review should expose localized profile label");
  assert.equal(levelLabelNode.textContent, "Level", "review should expose localized level label");
  assert.equal(levelProgressLabelNode.textContent, "Fortschritt bis Level 2", "review should expose localized level-progress label");
  assert.equal(timeValueNode.textContent, "05:12", "review should expose elapsed duration for completed sessions");
  assert.equal(scoreValueNode.textContent, "1 von 12", "review should expose localized score pattern");
  assert.equal(wrongValueNode.textContent, "11", "review should expose wrong-answer count");
  assert.equal(wrongValueNode.classList.contains("text-red-300"), true, "review should use negative tone for resolved wrong-answer count");
  assert.equal(ratioValueNode.textContent, "8%", "review should expose rounded accuracy ratio");
  assert.equal(xpGainValueNode.textContent, "+50 XP", "review should expose gained xp value");
  assert.match(xpBreakdownListNode.innerHTML, /Richtige Antworten/, "review should render xp breakdown rows");
  assert.match(xpBreakdownListNode.innerHTML, /Quiz abgeschlossen/, "review should include completion reward in xp breakdown");
  assert.equal(xpTotalValueNode.textContent, "50", "review should expose total xp summary");
  assert.equal(levelValueNode.textContent, "01", "review should expose the derived level");
  assert.equal(levelProgressPercentNode.textContent, "50%", "review should expose level progress percent");
  assert.equal(levelProgressBarNode.getAttribute("aria-valuenow"), "50", "review progress bar should expose percent to assistive tech");
  assert.equal(levelProgressBarNode.getAttribute("aria-labelledby"), "course-quiz-review-level-progress-label", "review progress bar should reference a localized label");
  assert.equal(levelProgressFillNode.getAttribute("style"), "width: 50%;", "review progress fill should reflect level progress percent");
  assert.equal(levelProgressHintNode.textContent, "50 / 100 XP bis Level 2", "review should expose updated level progress hint");
  assert.equal(gradeNode.textContent, "Bewertung: E", "review should expose grade summary");
  assert.equal(bestScoreNode.textContent, "Erster Lauf: 8%", "review should expose first-run comparison copy");
  assert.match(answerBreakdownListNode.innerHTML, /Deine Antwort/, "review should render per-question answer breakdown");
  assert.match(answerBreakdownListNode.innerHTML, /Richtige Antwort/, "review should render per-question correct-answer guidance");
  assert.equal(retryLink.textContent, "Quiz wiederholen", "review should expose replay CTA text");
  assert.match(retryLink.href, /fresh=1/, "review replay CTA should restart the run with a fresh session");
  assert.equal(statusValueNode.textContent, "Nicht bestanden", "review should expose failed status for low score");
  assert.equal(statusValueNode.classList.contains("text-red-300"), true, "review should use negative status tone for failed result");
  assert.equal(statusChipNode.classList.contains("border-red-400/40"), true, "review should tint the status chip when the quiz failed");
  assert.equal(reviewRoot.getAttribute("data-course-quiz-review-outcome"), "failed", "review should expose the outcome state hook");
}

{
  const selectorMap = new Map();
  const avatarNode = createElement();
  const playerNameNode = createElement();
  const avatarInitialsNode = createElement();
  const levelValueNode = createElement();

  selectorMap.set("[data-course-quiz-review-page]", createElement());
  selectorMap.set("[data-course-quiz-review-avatar]", avatarNode);
  selectorMap.set("[data-course-quiz-review-player-name]", playerNameNode);
  selectorMap.set("[data-course-quiz-review-avatar-initials]", avatarInitialsNode);
  selectorMap.set("[data-course-quiz-review-level-value]", levelValueNode);

  executeCourseScript({
    pathname: "/de/courses/quiz/review",
    search: "?course=it-sicherheit-grundlagen",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify({
        startedAt: now - 120_000,
        expiresAt: now + 60_000,
        completedAt: now,
        completionReason: "submitted",
        answers: {
          "question-1": ["q1-a"],
        },
      }),
    },
    localItems: {
      "snappinquiz-mock-session": "1",
      "snappinquiz-mock-role": "user",
      "snappinquiz-mock-account": JSON.stringify({
        name: "Pascal Haeberle",
        email: "pascal@example.com",
        avatarUrl: "",
        avatarPreset: "pixel-owl",
      }),
    },
  });

  assert.equal(playerNameNode.textContent, "Pascal Haeberle", "review should display the persisted logged-in account name");
  assert.equal(avatarInitialsNode.textContent, "PH", "review should derive avatar initials from the logged-in account name");
  assert.match(String(avatarNode.style.backgroundImage || ""), /data:image\/svg\+xml/i, "review should render the persisted preset profile picture");
  assert.equal(levelValueNode.textContent, "05", "review should use the same derived profile level as the profile dashboard");
}

{
  const selectorMap = new Map();
  const avatarNode = createElement();
  const playerNameNode = createElement();
  const avatarInitialsNode = createElement();
  const levelValueNode = createElement();

  selectorMap.set("[data-course-quiz-review-page]", createElement());
  selectorMap.set("[data-course-quiz-review-avatar]", avatarNode);
  selectorMap.set("[data-course-quiz-review-player-name]", playerNameNode);
  selectorMap.set("[data-course-quiz-review-avatar-initials]", avatarInitialsNode);
  selectorMap.set("[data-course-quiz-review-level-value]", levelValueNode);

  executeCourseScript({
    pathname: "/de/courses/quiz/review",
    search: "?course=it-sicherheit-grundlagen",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify({
        startedAt: now - 120_000,
        expiresAt: now + 60_000,
        completedAt: now,
        completionReason: "submitted",
        answers: {
          "question-1": ["q1-a"],
        },
      }),
    },
    localItems: {
      "snappinquiz-mock-session": "1",
      "snappinquiz-mock-role": "admin",
      "snappinquiz-mock-account": JSON.stringify({
        name: "Alice Admin",
        email: "admin@example.com",
        avatarUrl: "",
        avatarPreset: "",
      }),
    },
  });

  assert.equal(playerNameNode.textContent, "Admin User", "review should align admin identity with the profile screen source of truth");
  assert.equal(avatarInitialsNode.textContent, "AU", "review should use admin initials when admin identity is active");
  assert.equal(levelValueNode.textContent, "07", "review should keep the profile-derived admin level in sync");
  assert.equal(String(avatarNode.style.backgroundImage || ""), "", "review should avoid rendering stale account avatar for admin identity");
}

{
  const selectorMap = new Map();
  const avatarNode = createElement();
  const avatarInitialsNode = createElement();

  selectorMap.set("[data-course-quiz-review-page]", createElement());
  selectorMap.set("[data-course-quiz-review-avatar]", avatarNode);
  selectorMap.set("[data-course-quiz-review-avatar-initials]", avatarInitialsNode);

  executeCourseScript({
    pathname: "/de/courses/quiz/review",
    search: "?course=it-sicherheit-grundlagen",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify({
        startedAt: now - 120_000,
        expiresAt: now + 60_000,
        completedAt: now,
        completionReason: "submitted",
        answers: {
          "question-1": ["q1-a"],
        },
      }),
    },
    localItems: {
      "snappinquiz-mock-session": "1",
      "snappinquiz-mock-role": "user",
      "snappinquiz-mock-account": JSON.stringify({
        name: "Remote Avatar",
        email: "remote@example.com",
        avatarUrl: "https://cdn.example.com/avatar.png",
        avatarPreset: "",
      }),
    },
  });

  assert.equal(avatarInitialsNode.textContent, "RA", "review should keep initials as fallback while remote avatar loading is unresolved");
  assert.equal(String(avatarInitialsNode.style.color || ""), "", "review should keep initials visible when no image load confirmation exists");
}

{
  const selectorMap = new Map();
  const levelValueNode = createElement();
  const xpGainValueNode = createElement();
  const xpTotalValueNode = createElement();
  const levelProgressPercentNode = createElement();
  const levelProgressBarNode = createElement();
  const levelProgressFillNode = createElement();
  const levelProgressHintNode = createElement();

  selectorMap.set("[data-course-quiz-review-page]", createElement());
  selectorMap.set("[data-course-quiz-review-level-value]", levelValueNode);
  selectorMap.set("[data-course-quiz-review-xp-gain-value]", xpGainValueNode);
  selectorMap.set("[data-course-quiz-review-xp-total-value]", xpTotalValueNode);
  selectorMap.set("[data-course-quiz-review-level-progress-percent]", levelProgressPercentNode);
  selectorMap.set("[data-course-quiz-review-level-progress-bar]", levelProgressBarNode);
  selectorMap.set("[data-course-quiz-review-level-progress-fill]", levelProgressFillNode);
  selectorMap.set("[data-course-quiz-review-level-progress-hint]", levelProgressHintNode);

  executeCourseScript({
    pathname: "/de/courses/quiz/review",
    search: "?course=it-sicherheit-grundlagen",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify({
        startedAt: now - 200_000,
        expiresAt: now + 60_000,
        completedAt: now,
        completionReason: "submitted",
        answers: {
          "question-1": ["q1-a"],
          "question-2": ["q2-a"],
          "question-3": ["q3-a", "q3-c"],
          "question-4": ["q4-a"],
        },
      }),
    },
  });

  assert.equal(xpGainValueNode.textContent, "+95 XP", "review should award outcome-based xp only for evaluated results and completion bonuses");
  assert.equal(xpTotalValueNode.textContent, "95", "review should expose total outcome-based xp");
  assert.equal(levelValueNode.textContent, "01", "review should keep level 1 below first progression threshold");
  assert.equal(levelProgressPercentNode.textContent, "95%", "review should expose level progress from outcome-based xp");
  assert.equal(levelProgressBarNode.getAttribute("aria-valuenow"), "95", "review progress bar should expose updated outcome-based progress");
  assert.equal(levelProgressFillNode.getAttribute("style"), "width: 95%;", "review progress fill should mirror outcome-based level progress");
  assert.equal(levelProgressHintNode.textContent, "95 / 100 XP bis Level 2", "review should show updated progress hint with current and required xp");
}

{
  const selectorMap = new Map();
  const xpGainValueNode = createElement();
  const xpTotalValueNode = createElement();

  selectorMap.set("[data-course-quiz-review-page]", createElement());
  selectorMap.set("[data-course-quiz-review-xp-gain-value]", xpGainValueNode);
  selectorMap.set("[data-course-quiz-review-xp-total-value]", xpTotalValueNode);

  executeCourseScript({
    pathname: "/de/courses/quiz/review",
    search: "?course=it-sicherheit-grundlagen",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify({
        startedAt: now - 180_000,
        expiresAt: now + 60_000,
        completedAt: now,
        completionReason: "submitted",
        answers: {
          "question-1": ["q1-a"],
          "question-5": ["q5-a"],
        },
        awardedQuestionXp: {
          "question-1": 15,
        },
        awardedCompletionBonuses: {
          quizCompleted: 25,
        },
      }),
    },
  });

  assert.equal(
    xpGainValueNode.textContent,
    "+75 XP",
    "review should merge committed and fallback rewards so partially committed sessions cannot undercount XP"
  );
  assert.equal(xpTotalValueNode.textContent, "75", "review total XP should match merged committed and fallback rewards");
}

{
  const selectorMap = new Map();
  const xpBreakdownListNode = createElement();

  selectorMap.set("[data-course-quiz-review-page]", createElement());
  selectorMap.set("[data-course-quiz-review-xp-breakdown-list]", xpBreakdownListNode);

  executeCourseScript({
    pathname: "/de/courses/quiz/review",
    search: "?course=it-sicherheit-grundlagen",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify({
        startedAt: now - 180_000,
        expiresAt: now + 60_000,
        completedAt: now,
        completionReason: "submitted",
        answers: {
          "question-1": ["q1-b"],
        },
        awardedQuestionXp: {
          "question-1": 999999,
        },
      }),
    },
  });

  assert.doesNotMatch(
    xpBreakdownListNode.innerHTML,
    /Richtige Antworten/,
    "review xp category breakdown should be derived from actual answer correctness, not inflated committed xp fields"
  );
}

{
  const selectorMap = new Map();
  const bestScoreNode = createElement();
  const reviewRoot = createElement();
  const brokenStorage = {
    getItem() {
      throw new Error("storage blocked");
    },
    setItem() {
      throw new Error("storage blocked");
    },
  };

  selectorMap.set("[data-course-quiz-review-page]", reviewRoot);
  selectorMap.set("[data-course-quiz-review-best-score]", bestScoreNode);

  executeCourseScript({
    pathname: "/de/courses/quiz/review",
    search: "?course=it-sicherheit-grundlagen",
    selectorMap,
    localStorageOverride: brokenStorage,
    sessionItems: {
      [completedSessionKey]: JSON.stringify({
        startedAt: now - 120_000,
        expiresAt: now + 60_000,
        completedAt: now,
        completionReason: "submitted",
        answers: {
          "question-1": ["q1-a"],
        },
      }),
    },
  });

  assert.equal(
    bestScoreNode.textContent,
    "Erster Lauf: 8%",
    "review should degrade gracefully when localStorage is unavailable for best-score tracking"
  );
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-play-page]", createElement());
  selectorMap.set("[data-course-quiz-play-back-link]", createElement());

  const { assignedLocations, windowObject, historyCalls } = executeCourseScript({
    pathname: "/de/courses/quiz/play",
    search: "?course=it-sicherheit-grundlagen&question=2",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify(activeSession),
    },
    confirmResponse: false,
  });

  assert.equal(historyCalls.pushState, 1, "play page should register one history guard entry");
  windowObject.dispatchEvent("popstate");
  assert.equal(historyCalls.forward, 1, "cancelled browser-back should restore current quiz history entry");
  assert.equal(historyCalls.back, 0, "cancelled browser-back should not navigate away");
  assert.equal(assignedLocations.length, 0, "cancelled browser-back should not trigger location navigation");
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-play-page]", createElement());
  selectorMap.set("[data-course-quiz-play-back-link]", createElement());

  const { assignedLocations, document } = executeCourseScript({
    pathname: "/de/courses/quiz/play",
    search: "?course=it-sicherheit-grundlagen&question=2",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify(activeSession),
    },
    confirmResponse: false,
  });

  let preventDefaultCalls = 0;
  const anchor = {
    href: "https://example.com/de/courses",
    matches() {
      return false;
    },
    hasAttribute() {
      return false;
    },
    getAttribute(name) {
      if (name === "href") {
        return "/de/courses";
      }
      if (name === "target") {
        return null;
      }
      return null;
    },
  };
  const clickTarget = {
    closest(selector) {
      if (selector === "a[href]") {
        return anchor;
      }
      return null;
    },
  };

  document.dispatchEvent("click", {
    target: clickTarget,
    preventDefault() {
      preventDefaultCalls += 1;
    },
  });

  assert.equal(preventDefaultCalls, 1, "same-origin anchor guards should intercept navigation while quiz is active");
  assert.equal(assignedLocations.length, 0, "cancelled guarded anchor navigation should not navigate away");
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-play-page]", createElement());
  selectorMap.set("[data-course-quiz-play-back-link]", createElement());

  const { assignedLocations, document } = executeCourseScript({
    pathname: "/de/courses/quiz/play",
    search: "?course=it-sicherheit-grundlagen&question=2",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify(activeSession),
    },
    confirmResponse: false,
  });

  let preventDefaultCalls = 0;
  const anchor = {
    href: "https://example.com/de/courses",
    matches() {
      return false;
    },
    hasAttribute() {
      return false;
    },
    getAttribute(name) {
      if (name === "href") {
        return "/de/courses";
      }
      if (name === "target") {
        return null;
      }
      return null;
    },
  };
  const clickTarget = {
    closest(selector) {
      if (selector === "a[href]") {
        return anchor;
      }
      return null;
    },
  };

  document.dispatchEvent("click", {
    target: clickTarget,
    ctrlKey: true,
    preventDefault() {
      preventDefaultCalls += 1;
    },
  });

  assert.equal(preventDefaultCalls, 0, "modified click should not be intercepted by quiz navigation guard");
  assert.equal(assignedLocations.length, 0, "modified click should not trigger current-tab navigation");
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-play-page]", createElement());
  selectorMap.set("[data-course-quiz-play-back-link]", createElement());

  let confirmCalls = 0;
  const { assignedLocations, document } = executeCourseScript({
    pathname: "/de/courses/quiz/play",
    search: "?course=it-sicherheit-grundlagen&question=2",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify(activeSession),
    },
    confirmResponse: () => {
      confirmCalls += 1;
      return false;
    },
  });

  let preventDefaultCalls = 0;
  const anchor = {
    href: "https://example.com/de/courses/quiz/play/?course=it-sicherheit-grundlagen&question=11",
    getAttribute(name) {
      if (name === "href") return "/de/courses/quiz/play/?course=it-sicherheit-grundlagen&question=11";
      if (name === "target") return "";
      return null;
    },
    hasAttribute() {
      return false;
    },
    matches(selector) {
      return selector.includes("[data-course-quiz-question-tab-arrow]");
    },
  };
  const clickTarget = {
    closest(selector) {
      if (selector === "a[href]") {
        return anchor;
      }
      return null;
    },
  };

  document.dispatchEvent("click", {
    target: clickTarget,
    preventDefault() {
      preventDefaultCalls += 1;
    },
  });

  assert.equal(preventDefaultCalls, 0, "question-tab arrow clicks should not be intercepted by leave-quiz guard");
  assert.equal(confirmCalls, 0, "question-tab arrow clicks should not trigger leave-quiz confirmation");
  assert.equal(assignedLocations.length, 0, "guard bypass should not force manual location assignment");
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-play-page]", createElement());
  selectorMap.set("[data-course-quiz-play-back-link]", createElement());
  const prevLink = createElement();
  const nextLink = createElement();
  const resultButton = createElement();
  const timerNode = createElement();
  const timerPanelNode = createElement();
  const statusNode = createElement();
  const optionsNode = createElement();
  const progressPercentNode = createElement();
  const progressNode = createElement();
  const progressBarNode = createElement();
  const progressBarFillNode = createElement();
  const remainingNode = createElement();
  const milestoneChipNode = createElement();
  const milestoneNode = createElement();
  selectorMap.set("[data-course-quiz-prev-question-link]", prevLink);
  selectorMap.set("[data-course-quiz-next-question-link]", nextLink);
  selectorMap.set("[data-course-quiz-result-button]", resultButton);
  selectorMap.set("[data-course-quiz-play-timer]", timerNode);
  selectorMap.set("[data-course-quiz-status-panel]", timerPanelNode);
  selectorMap.set("[data-course-quiz-play-status]", statusNode);
  selectorMap.set("[data-course-quiz-answer-options]", optionsNode);
  selectorMap.set("[data-course-quiz-play-progress-percent]", progressPercentNode);
  selectorMap.set("[data-course-quiz-play-progress]", progressNode);
  selectorMap.set("[data-course-quiz-play-progress-bar]", progressBarNode);
  selectorMap.set("[data-course-quiz-play-progress-bar-fill]", progressBarFillNode);
  selectorMap.set("[data-course-quiz-remaining]", remainingNode);
  selectorMap.set("[data-course-quiz-milestone-chip]", milestoneChipNode);
  selectorMap.set("[data-course-quiz-milestone-text]", milestoneNode);

  executeCourseScript({
    pathname: "/de/courses/quiz/play",
    search: "?course=it-sicherheit-grundlagen&question=1",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify(activeSession),
    },
  });

  assert.equal(nextLink.classList.contains("hidden"), false, "next question button should remain visible before last question");
  assert.equal(nextLink.getAttribute("aria-disabled"), null, "next question button should remain enabled even when no answer is selected");
  assert.equal(nextLink.getAttribute("tabindex"), null, "enabled next question button should not expose disabled tabindex handling");
  assert.equal(resultButton.classList.contains("hidden"), true, "review button should stay hidden before last question");
  assert.equal(statusNode.textContent, "Antworten werden am Ende ausgewertet", "status helper should avoid correctness feedback during the run");
  assert.match(optionsNode.innerHTML, /type="radio"/, "single-choice questions should render radio inputs");
  assert.match(optionsNode.innerHTML, /data-course-quiz-control-indicator/, "quiz options should render a dedicated control indicator hook");
  assert.match(optionsNode.innerHTML, /data-course-quiz-option-card/, "quiz options should expose a dedicated card hook for selection styling");
  assert.match(optionsNode.innerHTML, /data-course-quiz-option-content/, "quiz options should expose a dedicated content wrapper for long answers");
  assert.equal(optionsNode.getAttribute("data-course-quiz-option-layout"), "image-grid", "quiz image questions should switch to a 2x2 image-grid option layout");
  assert.equal(optionsNode.getAttribute("data-course-quiz-has-selection"), "false", "quiz options should expose a false has-selection hook before any answer is selected");
  assert.match(optionsNode.innerHTML, /data-course-quiz-option-image/, "quiz options should support rendering image thumbnails when configured");
  assert.match(optionsNode.innerHTML, /data-course-quiz-option-text[^>]*title="/, "quiz options should expose full answer text via title attribute for clamped layouts");
  assert.match(optionsNode.innerHTML, /\/assets\/images\/quiz-options\/option-a-secure-check\.jpg/, "quiz image options should use local generated jpg assets");
  assert.match(optionsNode.innerHTML, /break-words/, "quiz options should allow long-answer wrapping without layout breaks");
  assert.equal(progressNode.textContent, "Frage 1 von 12", "progress module should include localized question-position text");
  assert.equal(progressPercentNode.textContent, "0%", "progress percentage should start at answered-question ratio, not current question position");
  assert.equal(progressBarNode.getAttribute("aria-valuenow"), "0", "progress bar should start empty before any answer is selected");
  assert.equal(progressBarNode.getAttribute("aria-valuetext"), "Beantwortet: 0%", "progress bar should expose localized value text for screen readers");
  assert.equal(progressBarFillNode.getAttribute("style"), "width: 0%;", "progress bar fill should start at zero percent");
  assert.equal(timerNode.getAttribute("data-quiz-timer-state"), "normal", "timer should start in normal state when sufficient time remains");
  assert.equal(timerPanelNode.getAttribute("data-course-quiz-timer-state"), "normal", "timer panel should expose normal urgency state by default");
  assert.equal(remainingNode.textContent, "Noch 12 Fragen bis zum Ergebnis", "run HUD should expose neutral remaining-question tension copy");
  assert.equal(milestoneNode.textContent, "Dranbleiben", "run HUD should expose neutral milestone text before checkpoints");
  assert.equal(milestoneChipNode.getAttribute("data-course-quiz-milestone-state"), "default", "neutral milestones should expose a quiet/default milestone state");
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-play-page]", createElement());
  selectorMap.set("[data-course-quiz-play-back-link]", createElement());
  const progressPercentNode = createElement();
  const progressBarNode = createElement();
  const progressBarFillNode = createElement();
  const remainingNode = createElement();
  const milestoneChipNode = createElement();
  const milestoneNode = createElement();
  selectorMap.set("[data-course-quiz-play-progress-percent]", progressPercentNode);
  selectorMap.set("[data-course-quiz-play-progress-bar]", progressBarNode);
  selectorMap.set("[data-course-quiz-play-progress-bar-fill]", progressBarFillNode);
  selectorMap.set("[data-course-quiz-remaining]", remainingNode);
  selectorMap.set("[data-course-quiz-milestone-chip]", milestoneChipNode);
  selectorMap.set("[data-course-quiz-milestone-text]", milestoneNode);

  executeCourseScript({
    pathname: "/de/courses/quiz/play",
    search: "?course=it-sicherheit-grundlagen&question=9",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify({
        ...activeSession,
        answers: {
          "question-1": ["q1-a"],
          "question-2": ["q2-a"],
          "question-3": ["q3-a", "q3-c"],
          "question-4": ["q4-a"],
          "question-5": ["q5-a"],
          "question-6": ["q6-b"],
          "question-7": ["q7-a"],
          "question-8": ["q8-b"],
          "question-9": ["q9-a"],
        },
      }),
    },
  });

  assert.equal(progressPercentNode.textContent, "75%", "progress percentage should reflect higher answered counts");
  assert.equal(remainingNode.textContent, "Noch 3 Fragen bis zum Ergebnis", "remaining helper should stay localized for active milestones");
  assert.equal(milestoneNode.textContent, "Finale 3 Fragen", "milestone text should switch to a late-run active milestone cue");
  assert.equal(milestoneChipNode.getAttribute("data-course-quiz-milestone-state"), "active", "late-run milestones should expose active milestone state");
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-play-page]", createElement());
  selectorMap.set("[data-course-quiz-play-back-link]", createElement());
  const progressPercentNode = createElement();
  const progressBarNode = createElement();
  const progressBarFillNode = createElement();
  const remainingNode = createElement();
  const milestoneNode = createElement();
  selectorMap.set("[data-course-quiz-play-progress-percent]", progressPercentNode);
  selectorMap.set("[data-course-quiz-play-progress-bar]", progressBarNode);
  selectorMap.set("[data-course-quiz-play-progress-bar-fill]", progressBarFillNode);
  selectorMap.set("[data-course-quiz-remaining]", remainingNode);
  selectorMap.set("[data-course-quiz-milestone-text]", milestoneNode);

  executeCourseScript({
    pathname: "/de/courses/quiz/play",
    search: "?course=it-sicherheit-grundlagen&question=9",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify({
        ...activeSession,
        answers: {
          "question-1": ["q1-a"],
          "question-2": ["q2-a"],
          "question-3": ["q3-a", "q3-c"],
          "question-4": ["q4-a"],
          "question-5": ["q5-a"],
          "question-6": ["q6-b"],
          "question-7": ["q7-a"],
          "question-8": ["q8-b"],
          "question-9": ["q9-a"],
        },
      }),
    },
  });

  assert.equal(progressPercentNode.textContent, "75%", "progress should still update when milestone chip node is absent");
  assert.equal(milestoneNode.textContent, "Finale 3 Fragen", "milestone text should still update when milestone chip node is absent");
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-play-page]", createElement());
  selectorMap.set("[data-course-quiz-play-back-link]", createElement());
  const timerNode = createElement();
  const timerPanelNode = createElement();
  selectorMap.set("[data-course-quiz-play-timer]", timerNode);
  selectorMap.set("[data-course-quiz-status-panel]", timerPanelNode);

  executeCourseScript({
    pathname: "/de/courses/quiz/play",
    search: "?course=it-sicherheit-grundlagen&question=1",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify({
        ...activeSession,
        expiresAt: now + 20_000,
      }),
    },
  });

  assert.equal(timerNode.getAttribute("data-quiz-timer-state"), "urgent", "timer should switch to urgent state in the last 30 seconds");
  assert.equal(timerPanelNode.getAttribute("data-course-quiz-timer-state"), "urgent", "timer panel should mirror urgent timer state");
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-play-page]", createElement());
  selectorMap.set("[data-course-quiz-play-back-link]", createElement());
  const prevLink = createElement();
  const nextLink = createElement();
  const resultButton = createElement();
  const timerNode = createElement();
  const statusNode = createElement();
  const optionsNode = createElement();
  const progressPercentNode = createElement();
  const progressBarNode = createElement();
  const progressBarFillNode = createElement();
  selectorMap.set("[data-course-quiz-prev-question-link]", prevLink);
  selectorMap.set("[data-course-quiz-next-question-link]", nextLink);
  selectorMap.set("[data-course-quiz-result-button]", resultButton);
  selectorMap.set("[data-course-quiz-play-timer]", timerNode);
  selectorMap.set("[data-course-quiz-play-status]", statusNode);
  selectorMap.set("[data-course-quiz-answer-options]", optionsNode);
  selectorMap.set("[data-course-quiz-play-progress-percent]", progressPercentNode);
  selectorMap.set("[data-course-quiz-play-progress-bar]", progressBarNode);
  selectorMap.set("[data-course-quiz-play-progress-bar-fill]", progressBarFillNode);

  executeCourseScript({
    pathname: "/de/courses/quiz/play",
    search: "?course=it-sicherheit-grundlagen&question=1",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify(activeSessionWithFirstAnswer),
    },
  });

  assert.equal(nextLink.getAttribute("aria-disabled"), null, "next question button should remain enabled when the current question already has a selection");
  assert.equal(nextLink.classList.contains("pointer-events-none"), false, "enabled next question button should be interactive");
  assert.equal(statusNode.textContent, "Antworten werden am Ende ausgewertet", "status helper should stay neutral when user can continue");
  assert.match(optionsNode.innerHTML, /data-course-quiz-selected="true"/, "selected answers should expose a selected-state hook");
  assert.equal(optionsNode.getAttribute("data-course-quiz-has-selection"), "true", "answer options should expose a has-selection hook when an answer already exists");
  assert.match(optionsNode.innerHTML, /data-course-quiz-control-fill[^>]*opacity-100/, "selected answers should expose a filled control indicator state");
  assert.match(optionsNode.innerHTML, /class="sr-only"/, "quiz options should keep native form controls visually hidden");
  assert.equal(progressPercentNode.textContent, "8%", "progress percentage should reflect answered questions out of total");
  assert.equal(progressBarNode.getAttribute("aria-valuenow"), "8", "progress bar should mirror the answered-percentage value");
  assert.equal(progressBarNode.getAttribute("aria-valuetext"), "Beantwortet: 8%", "progress bar should expose localized progress text when answers exist");
  assert.equal(progressBarFillNode.getAttribute("style"), "width: 8%;", "progress bar fill should mirror the answered-percentage value");
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-play-page]", createElement());
  selectorMap.set("[data-course-quiz-play-back-link]", createElement());
  const prevLink = createElement();
  const nextLink = createElement();
  const resultButton = createElement();
  const optionsNode = createElement();
  const progressPercentNode = createElement();
  const progressBarNode = createElement();
  const progressBarFillNode = createElement();
  const statusNode = createElement();
  const firstInput = { value: "q1-a", checked: false };
  const secondInput = { value: "q1-b", checked: false };
  const firstLabel = createElement();
  const secondLabel = createElement();
  const firstCard = createElement();
  const secondCard = createElement();
  const firstText = createElement();
  const secondText = createElement();
  const firstIndicator = createElement();
  const secondIndicator = createElement();
  const firstFill = createElement();
  const secondFill = createElement();

  firstCard.classList.add("border-white/15", "bg-white/5", "hover:bg-white/10");
  secondCard.classList.add("border-white/15", "bg-white/5", "hover:bg-white/10");
  firstText.classList.add("text-gray-200");
  secondText.classList.add("text-gray-200");
  firstIndicator.classList.add("border-white/35", "bg-transparent", "text-transparent");
  secondIndicator.classList.add("border-white/35", "bg-transparent", "text-transparent");
  firstFill.classList.add("opacity-0");
  secondFill.classList.add("opacity-0");

  firstLabel.querySelector = (selector) => {
    if (selector === "input") {
      return firstInput;
    }
    if (selector === "[data-course-quiz-option-card]") {
      return firstCard;
    }
    if (selector === "[data-course-quiz-option-text]") {
      return firstText;
    }
    if (selector === "[data-course-quiz-control-indicator]") {
      return firstIndicator;
    }
    if (selector === "[data-course-quiz-control-fill]") {
      return firstFill;
    }
    return null;
  };
  secondLabel.querySelector = (selector) => {
    if (selector === "input") {
      return secondInput;
    }
    if (selector === "[data-course-quiz-option-card]") {
      return secondCard;
    }
    if (selector === "[data-course-quiz-option-text]") {
      return secondText;
    }
    if (selector === "[data-course-quiz-control-indicator]") {
      return secondIndicator;
    }
    if (selector === "[data-course-quiz-control-fill]") {
      return secondFill;
    }
    return null;
  };
  optionsNode.querySelectorAll = (selector) => {
    if (selector === "[data-course-quiz-answer-option]") {
      return [firstLabel, secondLabel];
    }
    if (selector === "input:checked") {
      return [firstInput, secondInput].filter((input) => input.checked);
    }
    return [];
  };
  selectorMap.set("[data-course-quiz-prev-question-link]", prevLink);
  selectorMap.set("[data-course-quiz-next-question-link]", nextLink);
  selectorMap.set("[data-course-quiz-result-button]", resultButton);
  selectorMap.set("[data-course-quiz-answer-options]", optionsNode);
  selectorMap.set("[data-course-quiz-play-progress-percent]", progressPercentNode);
  selectorMap.set("[data-course-quiz-play-progress-bar]", progressBarNode);
  selectorMap.set("[data-course-quiz-play-progress-bar-fill]", progressBarFillNode);
  selectorMap.set("[data-course-quiz-play-status]", statusNode);

  executeCourseScript({
    pathname: "/de/courses/quiz/play",
    search: "?course=it-sicherheit-grundlagen&question=1",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify(activeSession),
    },
  });

  secondInput.checked = true;
  optionsNode.trigger("change");
  assert.equal(firstLabel.getAttribute("data-course-quiz-selected"), "false", "unchosen answer option should be marked as not selected");
  assert.equal(secondLabel.getAttribute("data-course-quiz-selected"), "true", "chosen answer option should be marked as selected");
  assert.equal(optionsNode.getAttribute("data-course-quiz-has-selection"), "true", "changing an answer should set the has-selection hook on the options container");
  assert.equal(secondCard.classList.contains("border-primary-300/75"), true, "chosen answer option should apply highlighted border styling");
  assert.equal(secondFill.classList.contains("opacity-100"), true, "chosen answer option should fill the custom control indicator");
  assert.equal(progressPercentNode.textContent, "8%", "progress percentage should update after answer selection changes");
  assert.equal(progressBarNode.getAttribute("aria-valuenow"), "8", "progress bar aria value should update after answer selection changes");
  assert.equal(progressBarNode.getAttribute("aria-valuetext"), "Beantwortet: 8%", "progress bar aria text should update after answer selection changes");
  assert.equal(progressBarFillNode.getAttribute("style"), "width: 8%;", "progress bar fill should update after answer selection changes");
  assert.equal(statusNode.textContent, "Antwort gespeichert", "selection feedback should stay non-evaluative and concise for live announcements");
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-play-page]", createElement());
  selectorMap.set("[data-course-quiz-play-back-link]", createElement());
  const xpNode = createElement();
  selectorMap.set("[data-course-quiz-xp]", xpNode);

  executeCourseScript({
    pathname: "/de/courses/quiz/play",
    search: "?course=it-sicherheit-grundlagen&question=6",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify({
        ...activeSession,
        answers: {
          "question-1": ["q1-a"],
          "question-4": ["q4-a"],
          "question-5": ["q5-a"],
        },
        awardedQuestionXp: { "question-1": 15, "question-4": 15 },
      }),
    },
  });

  assert.equal(
    xpNode.textContent,
    "",
    "active quiz flow should never render per-question or intermediate XP feedback even if internal rewards are already committed"
  );
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-play-page]", createElement());
  selectorMap.set("[data-course-quiz-play-back-link]", createElement());
  const prevLink = createElement();
  const nextLink = createElement();
  const resultButton = createElement();
  const optionsNode = createElement();
  const progressPercentNode = createElement();
  selectorMap.set("[data-course-quiz-prev-question-link]", prevLink);
  selectorMap.set("[data-course-quiz-next-question-link]", nextLink);
  selectorMap.set("[data-course-quiz-result-button]", resultButton);
  selectorMap.set("[data-course-quiz-answer-options]", optionsNode);
  selectorMap.set("[data-course-quiz-play-progress-percent]", progressPercentNode);

  executeCourseScript({
    pathname: "/de/courses/quiz/play",
    search: "?course=it-sicherheit-grundlagen&question=3",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify(activeSession),
    },
  });

  assert.match(optionsNode.innerHTML, /type="checkbox"/, "multiple-choice questions should render checkbox inputs");
  assert.equal(progressPercentNode.textContent, "0%", "progress percentage should stay tied to answered questions even on later question positions");
}

{
  const selectorMap = new Map();
  selectorMap.set("[data-course-quiz-play-page]", createElement());
  selectorMap.set("[data-course-quiz-play-back-link]", createElement());
  const prevLink = createElement();
  const nextLink = createElement();
  const resultButton = createElement();
  const statusNode = createElement();
  selectorMap.set("[data-course-quiz-prev-question-link]", prevLink);
  selectorMap.set("[data-course-quiz-next-question-link]", nextLink);
  selectorMap.set("[data-course-quiz-result-button]", resultButton);
  selectorMap.set("[data-course-quiz-play-status]", statusNode);

  executeCourseScript({
    pathname: "/de/courses/quiz/play",
    search: "?course=it-sicherheit-grundlagen&question=999",
    selectorMap,
    sessionItems: {
      [completedSessionKey]: JSON.stringify(activeSession),
    },
  });

  assert.equal(nextLink.classList.contains("hidden"), true, "next question button should be hidden on last question");
  assert.equal(resultButton.classList.contains("hidden"), false, "review button should be visible on last question");
  assert.equal(resultButton.getAttribute("aria-disabled"), null, "review button should remain enabled on final question without requiring an answer");
  assert.equal(statusNode.textContent, "Weiter zur Auswertung", "quiz status should show a neutral final-step review hint on last question");
}

console.log("Quiz flow behavior checks passed.");
