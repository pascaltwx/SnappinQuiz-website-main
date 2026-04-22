import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const scriptPath = path.join(rootDir, "site", "src", "js", "profile-mockup.js");
const scriptSource = fs.readFileSync(scriptPath, "utf8");

const fnStart = scriptSource.indexOf("function createLazyBatchRenderer(options = {})");
let fnEnd = scriptSource.indexOf("\n\n    // --- Detail view system (replaces overlay modals) ---", fnStart);
if (fnEnd < 0) {
  fnEnd = scriptSource.indexOf("\r\n\r\n    // --- Detail view system (replaces overlay modals) ---", fnStart);
}
if (fnEnd < 0) {
  fnEnd = scriptSource.indexOf("    // --- Detail view system (replaces overlay modals) ---", fnStart);
}
assert.ok(fnStart >= 0 && fnEnd > fnStart, "lazy-batch helper should be present in profile mockup script");
const fnSource = scriptSource.slice(fnStart, fnEnd);

function createMockElement() {
  const listeners = new Map();
  const attrs = new Map();
  return {
    hidden: false,
    disabled: false,
    setAttribute(name, value) {
      attrs.set(name, String(value));
    },
    getAttribute(name) {
      return attrs.get(name) || null;
    },
    addEventListener(type, handler) {
      listeners.set(type, handler);
    },
    removeEventListener(type) {
      listeners.delete(type);
    },
    trigger(type) {
      const handler = listeners.get(type);
      if (typeof handler === "function") handler();
    },
  };
}

{
  let observerInstance = null;
  class MockIntersectionObserver {
    constructor(callback) {
      this.callback = callback;
      this.disconnected = false;
      observerInstance = this;
    }
    observe(target) {
      this.target = target;
    }
    disconnect() {
      this.disconnected = true;
    }
  }

  const createLazyBatchRenderer = new Function(
    "IntersectionObserver",
    `${fnSource}; return createLazyBatchRenderer;`
  )(MockIntersectionObserver);

  const sentinel = createMockElement();
  const fallbackButton = createMockElement();
  const renderCalls = [];
  const statusCalls = [];
  const instance = createLazyBatchRenderer({
    totalCount: 5,
    initialCount: 2,
    batchSize: 2,
    sentinel,
    fallbackButton,
    render: (visibleCount) => {
      renderCalls.push({ visibleCount, buttonDisabledDuringRender: fallbackButton.disabled });
    },
    onStatus: (payload) => statusCalls.push(payload),
  });

  assert.deepEqual(renderCalls.map((entry) => entry.visibleCount), [2], "helper should render the initial batch first");
  assert.equal(renderCalls[0].buttonDisabledDuringRender, true, "helper should set load-more button to disabled during render work");
  assert.equal(sentinel.hidden, false, "sentinel should stay visible while more items remain");
  assert.equal(fallbackButton.hidden, true, "fallback load-more button should be hidden when IntersectionObserver is available");
  assert.ok(observerInstance, "helper should create an IntersectionObserver when available");

  observerInstance.callback([{ isIntersecting: true }]);
  observerInstance.callback([{ isIntersecting: true }]);
  assert.deepEqual(renderCalls.map((entry) => entry.visibleCount), [2, 4, 5], "helper should load subsequent batches until all items are visible");
  assert.equal(sentinel.hidden, true, "sentinel should hide when no further items remain");
  assert.equal(statusCalls.at(-1).hasMore, false, "final status should report that all items are visible");

  instance.destroy();
  assert.equal(observerInstance.disconnected, true, "destroy should disconnect intersection observer listeners");
}

{
  let observerInstance = null;
  class MockIntersectionObserver {
    constructor(callback) {
      this.callback = callback;
      observerInstance = this;
    }
    observe() {}
    disconnect() {}
  }

  const createLazyBatchRenderer = new Function(
    "IntersectionObserver",
    `${fnSource}; return createLazyBatchRenderer;`
  )(MockIntersectionObserver);

  const sentinel = createMockElement();
  const fallbackButton = createMockElement();
  const fallbackContainer = createMockElement();
  const renderCalls = [];
  createLazyBatchRenderer({
    totalCount: 2,
    initialCount: 1,
    batchSize: 1,
    sentinel,
    fallbackButton,
    fallbackContainer,
    showFallbackWithObserver: true,
    render: (visibleCount) => renderCalls.push(visibleCount),
  });

  assert.deepEqual(renderCalls, [1], "observer mode with fallback enabled should still render initial batch");
  assert.equal(fallbackButton.hidden, false, "fallback load-more button should remain visible when explicitly enabled in observer mode");
  assert.equal(fallbackContainer.hidden, false, "fallback container should stay visible while more items remain");

  observerInstance.callback([{ isIntersecting: true }]);
  assert.equal(fallbackButton.hidden, true, "fallback load-more button should hide after all items are loaded");
  assert.equal(fallbackContainer.hidden, true, "fallback container should hide after all items are loaded");
}

{
  const createLazyBatchRenderer = new Function(
    "IntersectionObserver",
    `${fnSource}; return createLazyBatchRenderer;`
  )(undefined);

  const sentinel = createMockElement();
  const fallbackButton = createMockElement();
  const renderCalls = [];
  const instance = createLazyBatchRenderer({
    totalCount: 3,
    initialCount: 1,
    batchSize: 1,
    sentinel,
    fallbackButton,
    render: (visibleCount) => {
      renderCalls.push(visibleCount);
    },
  });

  assert.deepEqual(renderCalls, [1], "fallback mode should still render an initial batch");
  assert.equal(fallbackButton.hidden, false, "fallback load-more button should be visible when IntersectionObserver is unavailable");
  fallbackButton.trigger("click");
  fallbackButton.trigger("click");
  assert.deepEqual(renderCalls, [1, 2, 3], "fallback click should load one batch per activation");
  assert.equal(fallbackButton.hidden, true, "fallback load-more button should hide after final batch");

  instance.destroy();
}

console.log("Profile mockup lazy-loading behavior checks passed.");
