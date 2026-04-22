import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const rootDir = process.cwd();
const landingPagePath = path.join(rootDir, "site", "index.html");
const landingTagBarComponentPath = path.join(rootDir, "site", "components", "tag-bar-landing-courses.html");
const blogTagBarComponentPath = path.join(rootDir, "site", "components", "tag-bar-blog.html");
const mainJsPath = path.join(rootDir, "site", "src", "js", "main.js");
const landingHtmlSource = fs.readFileSync(landingPagePath, "utf8");
const landingTagBarComponent = fs.readFileSync(landingTagBarComponentPath, "utf8");
const blogTagBarComponent = fs.readFileSync(blogTagBarComponentPath, "utf8");
assert.match(landingHtmlSource, /<!--\s*@component:tag-bar-landing-courses\s*-->/, "landing page should render the shared landing-courses tag-bar component token");
assert.match(landingHtmlSource, /<!--\s*@component:tag-bar-blog\s*-->/, "landing page should render the shared blog tag-bar component token");
const landingHtml = landingHtmlSource
  .replace(/<!--\s*@component:tag-bar-landing-courses\s*-->/g, landingTagBarComponent)
  .replace(/<!--\s*@component:tag-bar-blog\s*-->/g, blogTagBarComponent);
const mainJs = fs.readFileSync(mainJsPath, "utf8");
const syncScriptPath = path.join(rootDir, "scripts", "sync-static-to-public.mjs");

assert.match(
  landingHtml,
  /<link rel="stylesheet" href="src\/css\/content-library\.css">/,
  "landing page should load shared content-library styles"
);
assert.match(
  landingHtml,
  /--font-size-ui-2xs:\s*var\(--font-size-label-caption,\s*0\.625rem\);/,
  "landing page should define reusable UI font-size tokens"
);
assert.match(landingHtml, /\.fs-ui-2xs\s*\{\s*font-size:\s*var\(--font-size-ui-2xs\);\s*\}/, "landing page should expose reusable font-size utility classes");
assert.match(landingHtml, /\.safe-area-bottom-offset\s*\{\s*bottom:\s*calc\(2rem \+ env\(safe-area-inset-bottom, 0px\)\);\s*\}/, "landing page scroll indicator should account for mobile safe-area insets");
assert.match(
  landingHtml,
  /<span class="[^"]*font-pixel[^"]*fs-ui-2xs[^"]*scroll-indicator-label[^"]*whitespace-nowrap[^"]*">Nach unten scrollen<\/span>/,
  "landing page should show a compact, pixel-font German scroll indicator label"
);
assert.match(landingHtml, /<a href="#features" class="[^"]*safe-area-bottom-offset[^"]*focus-visible:outline[^"]*">/, "landing page scroll indicator should be keyboard-focusable and safe-area aware");
assert.match(landingHtml, /<span class="[^"]*animate-bounce[^"]*motion-reduce:animate-none[^"]*">[\s\S]*Nach unten scrollen[\s\S]*<svg class="[^"]*w-6 h-6[^"]*"/, "landing page scroll label and arrow should share one bounce rhythm and respect reduced-motion preferences");
assert.match(landingHtml, /<section id="features" class="[^"]*scroll-mt-24[^"]*"/, "landing features section should expose scroll margin for anchor navigation under fixed nav");
assert.match(landingHtml, /<span class="text-xs text-primary-400">Alle anzeigen<\/span>/, "landing admin-dashboard mockup should render non-interactive 'Alle anzeigen' text");
assert.doesNotMatch(landingHtml, /<a href="#" class="text-xs text-primary-400">Alle anzeigen<\/a>/, "landing admin-dashboard mockup should not expose a clickable 'Alle anzeigen' link");

const { syncStaticToPublic } = await import(pathToFileURL(syncScriptPath).href);
syncStaticToPublic();
const localizedEnLandingPath = path.join(rootDir, "public", "en", "index.html");
assert.equal(fs.existsSync(localizedEnLandingPath), true, "public/en/index.html should exist after static sync");
const localizedEnLandingHtml = fs.readFileSync(localizedEnLandingPath, "utf8");
assert.match(localizedEnLandingHtml, /<span class="[^"]*scroll-indicator-label[^"]*">Scroll down<\/span>/, "english landing page should localize the scroll indicator label");
assert.doesNotMatch(localizedEnLandingHtml, /Nach unten scrollen/u, "english landing page should not keep the German scroll indicator label");

const coursesSectionMatch = landingHtml.match(/<section id="courses"[\s\S]*?<\/section>/);
assert.ok(coursesSectionMatch, "landing page should expose a courses section");
const coursesSection = coursesSectionMatch[0];

assert.match(coursesSection, /content-library-filter-band/, "landing courses section should use shared transparent filter band");
assert.match(coursesSection, /content-library-filter-shell/, "landing courses section should use shared gradient filter shell");
assert.match(coursesSection, /content-library-filter-pill/, "landing courses section should use shared filter pill component");
assert.match(coursesSection, /role="toolbar"\s+aria-label="Kursbibliothek"/, "landing courses tag bar should expose toolbar semantics");
const landingFilterButtons = [...coursesSection.matchAll(/<button[^>]*data-landing-course-filter="[^"]+"[^>]*>/g)];
assert.equal(landingFilterButtons.length, 7, "landing courses section should expose 7 category filter buttons");
for (const button of landingFilterButtons) {
  const markup = button[0];
  assert.match(markup, /type="button"/, "landing filter buttons should have explicit type=button");
  assert.match(markup, /\baria-pressed="(true|false)"/, "landing filter buttons should expose aria-pressed");
  assert.match(markup, /\baria-controls="landing-courses-grid"/, "landing filter buttons should point to the controlled result grid");
}
assert.match(coursesSection, /id="landing-courses-grid"[^>]*aria-live="polite"/, "landing courses grid should provide live-region semantics");
assert.match(coursesSection, /data-landing-course-filter-status/, "landing courses filter area should expose a screen-reader status region");
assert.equal(
  (coursesSection.match(/data-landing-course-category="/g) || []).length,
  3,
  "landing courses preview cards should expose filterable category metadata"
);
assert.match(coursesSection, /data-landing-course-empty-state/, "landing courses section should expose an empty-state element for zero-result filters");
assert.match(coursesSection, /data-landing-course-empty-state[^>]*\bhidden\b/, "landing courses empty-state should be hidden by default");
assert.match(coursesSection, /data-filter-empty-message/, "landing empty-state should expose a dedicated message target");
assert.match(coursesSection, /data-landing-course-empty-state[\s\S]*?href="courses\/"/, "landing empty-state should provide a direct link to all courses");
assert.equal(
  (coursesSection.match(/content-library-card card-hover rounded-2xl overflow-hidden group/g) || []).length,
  3,
  "landing courses section should use shared content-library card styling for all preview cards"
);
assert.equal(
  (coursesSection.match(/content-library-entry-card/g) || []).length,
  3,
  "landing courses section should use the shared entry-card component for all preview cards"
);
assert.equal(
  (coursesSection.match(/content-library-entry-footer/g) || []).length,
  3,
  "landing course preview cards should keep CTA footers aligned with the shared footer slot"
);
assert.equal(
  (coursesSection.match(/content-library-entry-tag/g) || []).length,
  3,
  "landing course preview cards should use the shared entry tag component"
);
assert.equal(
  (coursesSection.match(/data-media-image="course-/g) || []).length,
  3,
  "landing course preview cards should expose topic-specific media keys"
);
assert.equal(
  (coursesSection.match(/group-focus-within:text-(?:primary-400|accent-400|cyber-blue)/g) || []).length,
  3,
  "landing course preview card titles should expose keyboard focus-within color states"
);
assert.doesNotMatch(coursesSection, /Teilnehmer/, "landing courses preview cards should not show Teilnehmer metadata");
assert.match(coursesSection, /<a href="courses\/"[^>]*>\s*Alle Kurse anzeigen/, "landing courses section CTA should link to courses page");
assert.match(coursesSection, /href="courses\/it-sicherheit-grundlagen\/"/, "landing courses section should deep-link to IT-Sicherheit detail");
assert.match(coursesSection, /href="courses\/phishing-awareness-pro\/"/, "landing courses section should deep-link to Phishing detail");
assert.match(coursesSection, /href="courses\/dsgvo-compliance\/"/, "landing courses section should deep-link to DSGVO detail");
assert.equal(
  (coursesSection.match(/<h3[^>]*>\s*<a href="courses\/[a-z0-9-]+\/"/g) || []).length,
  3,
  "landing course headlines should be clickable links to course detail pages"
);
assert.match(mainJs, /function initLandingCoursePreviewFilters\(\)/, "main script should define a landing courses filter initializer");
assert.match(mainJs, /buttonSelector: '\[data-landing-course-filter\]'/, "landing filter initializer should target landing filter controls");
assert.match(mainJs, /cardSelector: '\[data-landing-course-category\]'/, "landing filter initializer should target landing preview cards");
assert.match(mainJs, /statusSelector: '\[data-landing-course-filter-status\]'/, "landing filter initializer should wire a status-region selector");
assert.match(mainJs, /emptyStateSelector: '\[data-landing-course-empty-state\]'/, "landing filter initializer should wire a landing empty-state selector");
assert.match(mainJs, /initLandingCoursePreviewFilters\(\);/, "main init should activate landing courses filtering");

const blogSectionMatch = landingHtml.match(/<section id="blog"[\s\S]*?<\/section>/);
assert.ok(blogSectionMatch, "landing page should expose a blog section");
const blogSection = blogSectionMatch[0];
assert.match(blogSection, /text-center mb-16 space-header-lg/, "landing blog section header should be centered like courses header");
assert.match(blogSection, /max-w-2xl mx-auto/, "landing blog section should include a short centered subheader");
assert.match(blogSection, /role="toolbar"\s+aria-label="Blog"/, "landing blog section should expose blog tag-bar toolbar semantics");
assert.match(blogSection, /id="blog-grid"[^>]*aria-live="polite"/, "landing blog grid should provide live-region semantics");
assert.equal(
  (blogSection.match(/data-blog-category="/g) || []).length,
  3,
  "landing blog preview cards should expose filterable category metadata"
);
const landingBlogFilterButtons = [...blogSection.matchAll(/<button[^>]*data-blog-filter="[^"]+"[^>]*>/g)];
const landingBlogFilterCategories = landingBlogFilterButtons
  .map((button) => button[0].match(/data-blog-filter="([^"]+)"/)?.[1])
  .filter((category) => category && category !== "all");
const landingBlogCardCategories = new Set([...blogSection.matchAll(/data-blog-category="([^"]+)"/g)].map((match) => match[1]));
for (const category of landingBlogFilterCategories) {
  assert.equal(
    landingBlogCardCategories.has(category),
    true,
    `landing blog filter "${category}" should match at least one landing blog card category`
  );
}
assert.equal(
  (blogSection.match(/<h3[^>]*>\s*<a href="blog\/[a-z0-9-]+\/"/g) || []).length,
  3,
  "landing blog headlines should be clickable links to blog detail pages"
);
assert.match(blogSection, /data-blog-empty-state/, "landing blog section should expose an empty-state element for zero-result filters");
const landingBlogEmptyStateMatch = blogSection.match(/<div[^>]*data-blog-empty-state[^>]*>[\s\S]*?<\/div>/);
assert.ok(landingBlogEmptyStateMatch, "landing blog section should define a dedicated empty-state block");
const landingBlogEmptyState = landingBlogEmptyStateMatch[0];
assert.doesNotMatch(landingBlogEmptyState, /href="blog\/"/, "landing blog empty-state should avoid duplicating the primary blog CTA link");
assert.doesNotMatch(landingBlogEmptyState, /\brole="status"\b[^>]*aria-live="polite"/, "landing blog empty-state should avoid duplicate live-region announcements");
assert.match(blogSection, /<div class="text-center mt-12">[\s\S]*Alle Artikel anzeigen/, "landing blog CTA should be below the blog cards");
assert.match(blogSection, /<div class="text-center mt-12">[\s\S]*focus-visible:outline/, "landing blog bottom CTA should expose an explicit focus-visible style");
assert.doesNotMatch(blogSection, /sm:flex-row sm:items-end sm:justify-between/, "landing blog header should no longer use side-by-side title/CTA layout");

assert.equal(
  (blogSection.match(/content-library-entry-card/g) || []).length,
  3,
  "landing blog section should use the shared entry-card component for all preview cards"
);
assert.equal(
  (blogSection.match(/content-library-entry-footer/g) || []).length,
  3,
  "landing blog preview cards should include aligned footer CTAs"
);
assert.equal(
  (blogSection.match(/content-library-entry-tag/g) || []).length,
  3,
  "landing blog preview cards should use the shared entry tag component"
);
assert.equal(
  (blogSection.match(/data-media-image="blog-/g) || []).length,
  3,
  "landing blog preview cards should expose topic-specific media keys"
);
assert.equal(
  (blogSection.match(/group-focus-within:text-(?:primary-400|accent-400|cyber-blue)/g) || []).length,
  3,
  "landing blog preview card titles should expose keyboard focus-within color states"
);
assert.equal((blogSection.match(/Artikel lesen/g) || []).length, 3, "landing blog preview cards should provide explicit read CTAs");

console.log("Landing courses section regression checks passed.");

