import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const coursesPagePath = path.join(rootDir, "site", "courses", "index.html");
const coursesTagBarComponentPath = path.join(rootDir, "site", "components", "tag-bar-courses.html");
const pageHeadingComponentPath = path.join(rootDir, "site", "components", "page-heading-section.html");
const mainJsPath = path.join(rootDir, "site", "src", "js", "main.js");

const coursesHtmlSource = fs.readFileSync(coursesPagePath, "utf8");
const coursesTagBarComponent = fs.readFileSync(coursesTagBarComponentPath, "utf8");
const pageHeadingComponent = fs.readFileSync(pageHeadingComponentPath, "utf8");
assert.match(coursesHtmlSource, /<!--\s*@component:tag-bar-courses\s*-->/, "courses page should render the shared courses tag-bar component token");
let coursesHtml = coursesHtmlSource.replace(/<!--\s*@component:tag-bar-courses\s*-->/g, coursesTagBarComponent);
coursesHtml = coursesHtml.replace(/<!--\s*@component:page-heading-section\s*-->/g, pageHeadingComponent);
const mainJs = fs.readFileSync(mainJsPath, "utf8");

const filterButtons = [...coursesHtml.matchAll(/<button[^>]*data-course-filter="[^"]+"[^>]*>/g)];
assert.equal(filterButtons.length, 7, "courses page should expose 7 filter buttons");
for (const button of filterButtons) {
  const markup = button[0];
  assert.match(markup, /type="button"/, "filter buttons should have explicit type=button");
  assert.match(markup, /\baria-pressed="(true|false)"/, "filter buttons should expose aria-pressed");
  assert.match(markup, /\baria-controls="courses-grid"/, "course filter buttons should point to the controlled result grid");
}
const buttonCategories = filterButtons
  .map((button) => button[0].match(/data-course-filter="([^"]+)"/)?.[1])
  .filter((category) => category && category !== "all");
const cardCategories = new Set([...coursesHtml.matchAll(/data-course-category="([^"]+)"/g)].map((match) => match[1]));
for (const category of buttonCategories) {
  assert.equal(cardCategories.has(category), true, `course filter "${category}" should match at least one course category`);
}

assert.match(
  coursesHtml,
  /role="toolbar"\s+aria-label="Kursbibliothek"/,
  "filter controls should be grouped as a toolbar with an accessible label"
);
assert.match(
  coursesHtml,
  /<div[^>]*class="[^"]*\bjustify-center\b[^"]*\bmd:gap-3\b[^"]*"[^>]*role="toolbar"[^>]*aria-label="Kursbibliothek"/,
  "course toolbar should reuse the centered landing-page tag bar layout"
);
assert.doesNotMatch(coursesHtml, /data-course-results-count/, "courses page should not render a left-side results counter");
assert.match(coursesHtml, /<main[^>]*class="[^"]*\bcontent-library-page\b/, "courses page should use shared content-library page background styling");
assert.match(coursesHtml, /<section class="relative space-section-hero[^"]*"[\s\S]*\btext-center\b/, "courses hero should reuse the shared centered hero section layout");
assert.doesNotMatch(coursesHtml, /lg:text-left/, "courses hero should remain centered and avoid left-aligned hero layout");
assert.match(coursesHtml, /content-library-filter-band/, "courses filter section should use the shared content-library filter band background");
assert.match(coursesHtmlSource, /content-library-filter-band mb-12/, "courses filter bar section should match landing spacing under the tag bar");
assert.match(coursesHtmlSource, /<section class="relative">\s*<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">\s*<div id="courses-grid"/, "courses card section should avoid extra top section padding below the filter bar");
assert.match(coursesHtml, /content-library-surface-section/, "courses page should use a shared content-library surface section for smooth page transitions");
assert.match(coursesHtml, /content-library-surface-section-seamless/, "courses bottom conversion section should use seamless surface styling to avoid split lines");
assert.match(coursesHtml, /content-library-filter-shell/, "courses tag bar should reuse the shared filter shell component");
assert.match(coursesHtml, /content-library-filter-pill/, "courses tag bar should reuse the shared filter pill component");
assert.match(coursesHtml, /id="courses-grid"[^>]*aria-live="polite"/, "courses grid should provide live-region semantics");
const coursesGridMarkup = coursesHtml.match(/<div id="courses-grid"[\s\S]*?<\/div>\s*<p data-course-load-status-sr/);
assert.ok(coursesGridMarkup, "courses grid markup should exist before lazy-load status region");
assert.equal(
  (coursesGridMarkup?.[0].match(/data-course-category="/g) || []).length >= 12,
  true,
  "all course cards should be rendered inside the courses grid container"
);
assert.match(coursesHtml, /data-course-filter-status/, "courses filter area should expose a screen-reader status region");
assert.match(coursesHtml, /data-course-empty-state/, "courses page should expose an empty-state element for zero-result filters");
assert.equal((coursesHtml.match(/content-library-entry-card/g) || []).length >= 12, true, "course cards should use the shared content-library entry-card component");
assert.equal((coursesHtml.match(/content-library-entry-meta/g) || []).length >= 12, true, "course cards should use the shared entry meta row component");
assert.equal((coursesHtml.match(/content-library-entry-footer/g) || []).length >= 12, true, "course cards should use a shared footer slot to keep CTA alignment stable");
assert.equal((coursesHtml.match(/content-library-entry-tag/g) || []).length >= 12, true, "course cards should use the shared entry tag component");
assert.equal((coursesHtml.match(/data-media-image="course-/g) || []).length >= 12, true, "course cards should attach topic-specific media assets");
assert.equal(
  (coursesHtml.match(/<h3 class="[^"]*group-hover:text-[^"]*"/g) || []).length >= 6,
  true,
  "course headlines should expose colored hover states for visual consistency with blog cards"
);
assert.match(coursesHtml, /data-media-image="course-it-security"/, "IT-Sicherheit course card should expose a dedicated media key");
assert.match(coursesHtml, /data-media-image="course-phishing-awareness"/, "Phishing course card should expose a dedicated media key");
assert.match(coursesHtml, /data-media-image="course-dsgvo"/, "DSGVO course card should expose a dedicated media key");
assert.match(coursesHtml, /data-media-image="course-social-engineering"/, "Social Engineering course card should expose a dedicated media key");
assert.match(coursesHtml, /data-media-image="course-home-office"/, "Home-Office course card should expose a dedicated media key");
assert.match(coursesHtml, /data-media-image="course-ai-deepfakes"/, "KI course card should expose a dedicated media key");

assert.equal((coursesHtml.match(/href="#"/g) || []).length, 0, "course cards should not use placeholder href=\"#\"");
assert.equal((coursesHtml.match(/href="courses\/[a-z0-9-]+\/"/g) || []).length >= 12, true, "course cards should link to dedicated course detail screens");
assert.equal(
  (coursesHtml.match(/<h3[^>]*>\s*<a href="courses\/[a-z0-9-]+\/"/g) || []).length >= 12,
  true,
  "course headlines should also link to dedicated course detail screens"
);
assert.doesNotMatch(coursesHtml, /Kurs starten[\s\S]*-&gt;/, "course CTA arrows should render as literal arrow text, not encoded entity markup");
assert.match(coursesHtml, /data-course-load-sentinel/, "courses page should expose a lazy-load sentinel element");
assert.match(coursesHtml, /data-course-load-more/, "courses page should expose a lazy-load fallback button");
assert.match(coursesHtml, /data-course-load-status-sr/, "courses page should expose a lazy-load status region");
assert.match(coursesHtml, /data-course-load-status-sr[^>]*role="status"/, "courses lazy-load status region should expose status role semantics");
assert.match(coursesHtml, /data-course-load-status-sr[^>]*aria-live="polite"/, "courses lazy-load status region should announce updates politely");

assert.match(mainJs, /setAttribute\((?:'|")aria-pressed(?:'|"),\s*String\(/, "filter script should update aria-pressed state");
assert.match(mainJs, /card\.hidden = !isVisible/, "filter script should hide non-matching cards via hidden");
assert.equal(mainJs.includes('"courses.results.empty": "Keine Kurse in dieser Kategorie."'), true, "German locale messages should define the empty-state label");
assert.equal(mainJs.includes('"courses.results.empty": "No courses in this category."'), true, "English locale messages should define the empty-state label");
assert.equal(mainJs.includes('"courses.results.pending": "Weitere passende Kurse verfuegbar. Scrollen Sie weiter oder laden Sie mehr."'), true, "German locale messages should define the courses pending-results label");
assert.equal(mainJs.includes('"courses.results.pending": "More matching courses are available. Keep scrolling or load more."'), true, "English locale messages should define the courses pending-results label");
assert.match(mainJs, /LanguageManager\.t\('courses\.results\.empty'\)/, "filter script should resolve the localized empty-state label");
assert.match(mainJs, /LanguageManager\.t\('courses\.results\.pending'\)/, "filter script should resolve the localized pending-results label");
assert.match(mainJs, /buttonSelector: '\[data-course-filter\]'/, "course filter initializer should target course-specific filter controls");
assert.match(mainJs, /cardSelector: '\[data-course-category\]'/, "course filter initializer should target course-specific card controls");
assert.match(mainJs, /emptyStateSelector: '\[data-course-empty-state\]'/, "course filter initializer should wire a dedicated empty-state target");
assert.match(mainJs, /function initCourseLazyLoading\(\)/, "main script should define a course lazy-loading initializer");
assert.match(mainJs, /data-course-load-sentinel/, "course lazy-loading should target the course sentinel hook");
assert.match(mainJs, /data-course-load-more/, "course lazy-loading should target the course fallback button hook");
assert.match(mainJs, /data-course-load-status-sr/, "course lazy-loading should target the course status hook");
assert.match(mainJs, /courseFilterCollection\?\.refresh\?\.\(\)/, "course lazy-loading should refresh course filter visibility after each batch");
assert.match(mainJs, /const FAVORITES_STORAGE_KEY = "snappinquiz-favorites-v1";/, "main script should define a stable favorites storage key");
assert.match(mainJs, /function initFavorites\(\)/, "main script should define a favorites initializer");
assert.match(mainJs, /data-course-header-image/, "favorites initializer should support course detail hero image placement");

console.log("Courses page regression checks passed.");
