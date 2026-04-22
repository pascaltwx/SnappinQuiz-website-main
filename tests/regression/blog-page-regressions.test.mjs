import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const blogPagePath = path.join(rootDir, "site", "blog", "index.html");
const blogTagBarComponentPath = path.join(rootDir, "site", "components", "tag-bar-blog.html");
const pageHeadingComponentPath = path.join(rootDir, "site", "components", "page-heading-section.html");
const mainJsPath = path.join(rootDir, "site", "src", "js", "main.js");
const contentLibraryCssPath = path.join(rootDir, "site", "src", "css", "content-library.css");

const blogHtmlSource = fs.readFileSync(blogPagePath, "utf8");
const blogTagBarComponent = fs.readFileSync(blogTagBarComponentPath, "utf8");
const pageHeadingComponent = fs.readFileSync(pageHeadingComponentPath, "utf8");
assert.match(blogHtmlSource, /<!--\s*@component:tag-bar-blog\s*-->/, "blog page should render the shared blog tag-bar component token");
let blogHtml = blogHtmlSource.replace(/<!--\s*@component:tag-bar-blog\s*-->/g, blogTagBarComponent);
blogHtml = blogHtml.replace(/<!--\s*@component:page-heading-section\s*-->/g, pageHeadingComponent);
const mainJs = fs.readFileSync(mainJsPath, "utf8");
const contentLibraryCss = fs.readFileSync(contentLibraryCssPath, "utf8");
const blogImageAssets = [
  "blog-evolution-phishing-ai.png",
  "blog-phishing-methods-2026.png",
  "blog-detect-deepfakes.png",
  "blog-secure-home-office.png",
];

const filterButtons = [...blogHtml.matchAll(/<button[^>]*data-blog-filter="[^"]+"[^>]*>/g)];
assert.equal(filterButtons.length, 4, "blog page should expose 4 filter buttons");
for (const button of filterButtons) {
  const markup = button[0];
  assert.match(markup, /type="button"/, "blog filter buttons should have explicit type=button");
  assert.match(markup, /\baria-pressed="(true|false)"/, "blog filter buttons should expose aria-pressed");
  assert.match(markup, /\baria-controls="blog-grid"/, "blog filter buttons should point to the controlled result grid");
}
const buttonCategories = filterButtons
  .map((button) => button[0].match(/data-blog-filter="([^"]+)"/)?.[1])
  .filter((category) => category && category !== "all");
const cardCategories = new Set([...blogHtml.matchAll(/data-blog-category="([^"]+)"/g)].map((match) => match[1]));
for (const category of buttonCategories) {
  assert.equal(cardCategories.has(category), true, `blog filter "${category}" should match at least one article category`);
}

assert.match(
  blogHtml,
  /role="toolbar"\s+aria-label="Blog"/,
  "blog filter controls should be grouped as a toolbar with an accessible label"
);
assert.match(
  blogHtml,
  /<div[^>]*class="[^"]*\bjustify-center\b[^"]*\bmd:gap-3\b[^"]*"[^>]*role="toolbar"[^>]*aria-label="Blog"/,
  "blog toolbar should reuse the centered landing-page tag bar layout"
);
assert.doesNotMatch(blogHtml, /data-blog-results-count/, "blog page should not render a left-side results counter");
assert.match(blogHtml, /<main[^>]*class="[^"]*\bcontent-library-page\b/, "blog page should use shared content-library page background styling");
assert.match(blogHtml, /<section class="relative space-section-hero[^"]*"[\s\S]*\btext-center\b/, "blog hero should reuse the shared centered hero section layout");
assert.doesNotMatch(blogHtml, /lg:text-left/, "blog hero should remain centered and avoid left-aligned hero layout");
assert.match(blogHtml, /id="blog-grid"[^>]*aria-live="polite"/, "blog grid should provide live-region semantics");
assert.match(blogHtml, /data-blog-filter-status/, "blog filter area should expose a screen-reader status region");
assert.match(blogHtml, /data-blog-empty-state/, "blog page should expose an empty-state element for zero-result filters");
assert.match(blogHtml, /data-blog-empty-state[^>]*\bhidden\b/, "blog empty-state element should be hidden by default");
assert.match(blogHtml, /content-library-filter-band/, "blog filter section should use the shared content-library filter band background");
assert.match(blogHtmlSource, /content-library-filter-band mb-12/, "blog filter bar section should match landing spacing under the tag bar");
assert.match(blogHtmlSource, /<section class="relative">\s*<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">\s*<div id="blog-grid"/, "blog grid section should avoid extra top section padding below the filter bar");
assert.match(blogHtml, /content-library-surface-section/, "blog page should use a shared content-library surface section for smooth page transitions");
assert.match(blogHtml, /content-library-surface-section-seamless/, "blog newsletter section should use seamless surface styling to avoid split lines");
assert.match(blogHtml, /content-library-filter-shell/, "blog tag bar should reuse the shared filter shell component");
assert.match(blogHtml, /content-library-filter-pill/, "blog tag bar should reuse the shared filter pill component");
assert.match(blogHtml, /id="blog-article-featured"[\s\S]*content-library-entry-media/, "featured blog card should reuse the shared media wrapper");
assert.match(blogHtml, /id="blog-article-featured"[\s\S]*absolute top-4 left-4 flex items-center gap-2[\s\S]*Phishing[\s\S]*Featured/, "featured blog card should show tag and featured bubble side-by-side in the image corner");
assert.match(blogHtml, /id="blog-article-featured"[\s\S]*content-library-entry-meta[\s\S]*01\/02\/2026[\s\S]*8 min Lesezeit/, "featured blog card should show release and reading-time metadata in shared meta row style");
assert.match(blogHtml, /id="blog-article-featured"[\s\S]*content-library-entry-title text-xl font-semibold/, "featured blog card headline should match shared card title sizing");
assert.match(blogHtmlSource, /id="blog-article-featured"[\s\S]*\bcontent-library-entry-card\b/, "featured blog card should opt into shared entry-card behavior (favorites, click navigation)");
assert.match(blogHtml, /id="blog-article-featured"[\s\S]*content-library-entry-footer[\s\S]*Artikel lesen/, "featured blog card should reuse shared footer CTA slot");
assert.doesNotMatch(blogHtml, /id="blog-article-featured"[\s\S]*Weiterlesen/, "featured blog card CTA should use the unified 'Artikel lesen' wording");
assert.doesNotMatch(blogHtml, /id="blog-article-featured"[\s\S]*font-pixel text-6xl text-white\/20[\s\S]*>SQ</, "featured blog card should not render mockup placeholder watermark over real media");
assert.equal((blogHtml.match(/content-library-entry-card/g) || []).length >= 3, true, "non-feature blog cards should use the shared content-library entry-card component");
assert.equal((blogHtml.match(/content-library-entry-footer/g) || []).length >= 3, true, "non-feature blog cards should include the shared footer slot for aligned CTAs");
assert.equal((blogHtml.match(/content-library-entry-tag/g) || []).length >= 3, true, "non-feature blog cards should use the shared entry tag component");
assert.equal((blogHtml.match(/Artikel lesen/g) || []).length >= 3, true, "non-feature blog cards should expose an explicit read-article CTA");
assert.equal((blogHtml.match(/data-media-image="blog-/g) || []).length >= 18, true, "blog cards should attach topic-specific media assets for all preview entries");
assert.match(blogHtml, /data-media-image="blog-phishing-ai-evolution"/, "featured blog card should expose dedicated media key");
assert.match(blogHtml, /data-media-image="blog-phishing-methods"/, "phishing blog card should expose dedicated media key");
assert.match(blogHtml, /data-media-image="blog-deepfake-guide"/, "deepfake blog card should expose dedicated media key");
assert.match(blogHtml, /data-media-image="blog-home-office-security"/, "home-office blog card should expose dedicated media key");
for (const assetName of blogImageAssets) {
  assert.equal(
    fs.existsSync(path.join(rootDir, "site", "assets", "images", "content", assetName)),
    true,
    `blog media asset ${assetName} should exist`
  );
  assert.match(contentLibraryCss, new RegExp(assetName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `content-library css should reference ${assetName}`);
}

const filterBandBlockMatch = contentLibraryCss.match(/\.content-library-filter-band\s*\{[\s\S]*?\n\}/);
assert.ok(filterBandBlockMatch, "shared content-library CSS should define a filter-band block");
const filterBandBlock = filterBandBlockMatch[0];
assert.match(filterBandBlock, /background:\s*transparent/, "filter band should stay transparent so only the tag bar component is visually emphasized");
assert.match(filterBandBlock, /box-shadow:\s*none/, "filter band should avoid section-level highlights");
assert.match(filterBandBlock, /border:\s*0/, "filter band should not render any section border");
const seamlessSurfaceBlockMatch = contentLibraryCss.match(/\.content-library-page\s+\.content-library-surface-section-seamless\s*\{[\s\S]*?\n\}/);
assert.ok(seamlessSurfaceBlockMatch, "shared content-library CSS should scope the seamless surface modifier to content-library pages");
const seamlessSurfaceBlock = seamlessSurfaceBlockMatch[0];
assert.match(seamlessSurfaceBlock, /background:\s*transparent/, "seamless surface modifier should remove section background separation");
assert.match(seamlessSurfaceBlock, /box-shadow:\s*none/, "seamless surface modifier should remove section seam shadows");
const plainHeroBlockMatch = contentLibraryCss.match(/\.content-library-hero-plain\s*\{[\s\S]*?\n\}/);
assert.ok(plainHeroBlockMatch, "shared content-library CSS should define a plain hero modifier");
const plainHeroBlock = plainHeroBlockMatch[0];
assert.match(plainHeroBlock, /background:\s*transparent/, "plain hero modifier should remove boxed hero background");
assert.match(plainHeroBlock, /border:\s*0/, "plain hero modifier should remove boxed hero border");
assert.match(plainHeroBlock, /box-shadow:\s*none/, "plain hero modifier should remove boxed hero shadow");
const filterShellBlockMatch = contentLibraryCss.match(/\.content-library-filter-shell,\s*\n\.library-filter-shell\s*\{[\s\S]*?\n\}/);
assert.ok(filterShellBlockMatch, "shared content-library CSS should define a filter-shell block");
const filterShellBlock = filterShellBlockMatch[0];
assert.match(filterShellBlock, /linear-gradient\(145deg,/, "filter shell should use the same diagonal gradient language as hero components");
const libraryPageBlockMatch = contentLibraryCss.match(/\.content-library-page\s*\{[\s\S]*?\n\}/);
assert.ok(libraryPageBlockMatch, "shared content-library CSS should define a content-library page block");
const libraryPageBlock = libraryPageBlockMatch[0];
assert.match(libraryPageBlock, /background:\s*transparent/, "content-library pages should inherit the shared body gradient to avoid top cutoff seams");
assert.doesNotMatch(libraryPageBlock, /radial-gradient|linear-gradient/, "content-library page wrapper should not apply a second page-level gradient layer");
const lightLibraryPageBlockMatch = contentLibraryCss.match(/\.light\s+\.content-library-page,[\s\S]*?\[data-theme="light"\]\s+\.content-library-page\s*\{[\s\S]*?\n\}/);
assert.ok(lightLibraryPageBlockMatch, "shared content-library CSS should define a light-mode content-library page block");
const lightLibraryPageBlock = lightLibraryPageBlockMatch[0];
assert.match(lightLibraryPageBlock, /background:\s*transparent/, "light-mode content-library pages should inherit the shared body gradient to avoid top cutoff seams");
assert.equal(contentLibraryCss.includes('.light .content-library-entry-tag.text-primary-300,'), true, "light mode should provide darker primary tag text for entry tags");
assert.equal(contentLibraryCss.includes('.light .content-library-entry-tag.text-accent-300,'), true, "light mode should provide darker accent tag text for entry tags");
assert.equal(contentLibraryCss.includes('.light .content-library-entry-tag.text-cyber-blue,'), true, "light mode should provide darker cyber-blue tag text for entry tags");
assert.equal(contentLibraryCss.includes('.light .content-library-entry-tag.text-yellow-300,'), true, "light mode should provide darker yellow tag text for entry tags");
assert.equal(contentLibraryCss.includes('.light .content-library-entry-tag.text-green-300,'), true, "light mode should provide darker green tag text for entry tags");
assert.equal(contentLibraryCss.includes('.light .content-library-entry-tag.text-purple-300,'), true, "light mode should provide darker purple tag text for entry tags");
assert.equal(contentLibraryCss.includes('.content-library-entry-footer a {'), true, "shared entry footer should define link tap-target padding");
assert.match(contentLibraryCss, /\[data-blog-detail-body\][\s\S]*max-width:\s*none/, "blog detail body should use full content width");
assert.match(contentLibraryCss, /\[data-blog-detail-body\][\s\S]*grid-template-columns:\s*minmax\(0,\s*1fr\)/, "blog detail body should force a full-width single column track");
assert.match(contentLibraryCss, /\[data-blog-detail-body\]\s*>\s*div,\s*\n\[data-blog-detail-body\]\s*p[\s\S]*max-width:\s*none/, "blog detail locale wrappers and paragraphs should not apply narrow width caps");
assert.match(contentLibraryCss, /\[data-blog-detail-body\][\s\S]*margin-inline:\s*0/, "blog detail body should keep article copy left-aligned instead of centered");
assert.match(contentLibraryCss, /@media \(max-width: 430px\)[\s\S]*\[data-blog-detail-content\] \.content-library-entry-meta > span\[aria-hidden="true"\]/, "blog detail metadata separators should collapse on small screens");
assert.match(contentLibraryCss, /\[data-blog-detail-media\] \.content-library-entry-tag[\s\S]*box-shadow:\s*0 10px 24px/, "blog detail pages should style top-left media tags using shared overlay chip treatment");
assert.match(contentLibraryCss, /\[data-blog-detail-media\] \.content-library-entry-tag[\s\S]*max-width:\s*min\(72vw,\s*16rem\)/, "blog detail media tags should cap width to avoid overflow on small screens");
assert.equal(contentLibraryCss.includes('@media (max-width: 380px) {'), true, "shared entry styles should define a tiny-screen metadata separator fallback");
assert.equal(contentLibraryCss.includes('background-color: rgba(10, 10, 15, 0.68);'), true, "media surfaces should define explicit dark fallback color while images load");
assert.equal(contentLibraryCss.includes('image-rendering: crisp-edges;'), true, "media surfaces should include crisp-edges fallback before pixelated rendering");
assert.match(contentLibraryCss, /\.content-library-entry-media\[data-media-image\]::before[\s\S]*linear-gradient\(180deg,\s*rgba\(10,\s*10,\s*15,\s*0\.46\)/, "media surfaces should include a shared scrim overlay for chip readability");
assert.doesNotMatch(contentLibraryCss, /\.content-library-entry-media\[data-media-image\]\s*>\s*\*[\s\S]*position:\s*relative/, "media wrapper should not force relative positioning on direct children because it breaks absolute badge placement");
assert.match(contentLibraryCss, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.card-hover:hover[\s\S]*transform:\s*none/, "reduced-motion users should avoid hover lift transforms");
assert.match(
  contentLibraryCss,
  /\.light\s+\.content-library-filter-pill\.is-active[\s\S]*?color:\s*#ffffff;/,
  "light theme should keep active filter pills high-contrast and readable"
);

assert.equal((blogHtml.match(/href="#"/g) || []).length, 0, "blog cards should not use placeholder href=\"#\"");
assert.equal((blogHtml.match(/href="blog\/(?:evolution-phishing-ai|phishing-methods-2026|deepfake-guide|secure-home-office)\//g) || []).length >= 8, true, "blog cards should deep-link to blog detail routes");
assert.match(blogHtml, /data-blog-load-sentinel/, "blog page should expose a lazy-load sentinel element");
assert.match(blogHtml, /data-blog-load-more/, "blog page should expose a lazy-load fallback button");
assert.match(blogHtml, /data-blog-load-status-sr/, "blog page should expose a screen-reader lazy-load status region");
assert.match(blogHtml, /data-blog-load-status-sr[^>]*role="status"/, "blog lazy-load status region should expose status role semantics");
assert.match(blogHtml, /data-blog-load-status-sr[^>]*aria-live="polite"/, "blog lazy-load status region should announce updates politely");
assert.equal((blogHtml.match(/focus-visible:outline/g) || []).length >= 6, true, "blog page should expose visible focus styles on key links and controls");
assert.match(blogHtml, /data-newsletter-form/, "newsletter form should expose a stable selector");
assert.match(blogHtml, /data-newsletter-form[^>]*action="\/api\/newsletter"/, "newsletter form should define a concrete same-origin action");
assert.match(blogHtml, /data-newsletter-form[^>]*method="post"/, "newsletter form should submit via POST");
assert.match(blogHtml, /data-newsletter-submit/, "newsletter submit button should expose a stable selector");
assert.match(blogHtml, /data-newsletter-status/, "newsletter area should expose a live status region");
assert.match(blogHtml, /content-library-filter-shell[\s\S]*NEWSLETTER/, "newsletter bottom CTA should reuse the shared boxed CTA shell");
assert.match(blogHtml, /id="newsletter-email"/, "newsletter input should expose an explicit id");
assert.match(blogHtml, /<label[^>]*for="newsletter-email"/, "newsletter input should be associated with a label");

assert.equal(mainJs.includes('"blog.results.empty": "Keine Artikel in dieser Kategorie."'), true, "German locale messages should define the blog empty-state label");
assert.equal(mainJs.includes('"blog.results.empty": "No articles in this category."'), true, "English locale messages should define the blog empty-state label");
assert.equal(mainJs.includes('"blog.results.pending": "Weitere passende Artikel verfuegbar. Scrollen Sie weiter oder laden Sie mehr."'), true, "German locale messages should define the blog pending-results label");
assert.equal(mainJs.includes('"blog.results.pending": "More matching articles are available. Keep scrolling or load more."'), true, "English locale messages should define the blog pending-results label");
assert.match(mainJs, /function initBlogFilters\(\)/, "blog page should define a dedicated filter initializer");
assert.match(mainJs, /function initLegacyBlogAnchorRedirect\(\)/, "blog script should provide legacy blog-anchor redirect handling");
assert.match(mainJs, /function initBlogDetailCloseNavigation\(\)/, "blog script should provide blog-detail close navigation handling");
assert.match(mainJs, /function createLazyBatchRenderer\(/, "main script should define a reusable lazy-batch renderer helper");
assert.match(mainJs, /function initBlogLazyLoading\(\)/, "main script should define a blog lazy-loading initializer");
assert.match(mainJs, /data-lazy-pending/, "blog lazy-loading should mark unrevealed cards as lazy pending");
assert.match(mainJs, /'#blog-article-phishing-2026': 'phishing-methods-2026\/'/, "legacy blog phishing anchor should map to the new detail route");
assert.match(mainJs, /buttonSelector: '\[data-blog-filter\]'/, "blog filter initializer should target blog filter controls");
assert.match(mainJs, /emptyStateSelector: '\[data-blog-empty-state\]'/, "blog filter initializer should wire a blog empty-state selector");
assert.match(mainJs, /function initNewsletterForm\(\)/, "newsletter should define a dedicated form initializer");
assert.match(mainJs, /submitButton\.disabled = isPending/, "newsletter submit button should expose a disabled loading state");
assert.match(mainJs, /form\.setAttribute\('aria-busy', String\(isPending\)\)/, "newsletter form should expose aria-busy while loading");
assert.match(mainJs, /if \(endpoint\.origin !== window\.location\.origin\)/, "newsletter endpoint should be restricted to same-origin requests");
assert.match(mainJs, /method: 'POST'/, "newsletter requests should enforce POST");
assert.match(mainJs, /credentials: 'same-origin'/, "newsletter requests should include same-origin credentials");
assert.match(mainJs, /headers\['x-csrf-token'\] = csrfToken/, "newsletter requests should forward csrf token when available");
assert.match(mainJs, /function initFavorites\(\)/, "main script should define a favorites initializer");
assert.match(mainJs, /data-blog-detail-media/, "favorites initializer should support blog detail hero image placement");
assert.match(contentLibraryCss, /\.favorite-heart-button/, "content library should define a reusable favorites heart button component");

console.log("Blog page regression checks passed.");

