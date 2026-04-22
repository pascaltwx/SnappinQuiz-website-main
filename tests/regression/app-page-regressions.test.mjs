import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const appPagePath = path.join(rootDir, "site", "app", "index.html");
const featureBoxesCssPath = path.join(rootDir, "site", "src", "css", "feature-boxes.css");
const baseCssPath = path.join(rootDir, "site", "src", "css", "input.css");
const appHtml = fs.readFileSync(appPagePath, "utf8");
const featureBoxesCss = fs.readFileSync(featureBoxesCssPath, "utf8");
const baseCss = fs.readFileSync(baseCssPath, "utf8");
const footerLinkedPagePaths = [
  path.join(rootDir, "site", "impressum", "index.html"),
  path.join(rootDir, "site", "datenschutzerklarung", "index.html"),
  path.join(rootDir, "site", "widerrufsbelehrung", "index.html"),
  path.join(rootDir, "site", "agb", "index.html"),
  path.join(rootDir, "site", "faq", "index.html"),
  path.join(rootDir, "site", "about-us", "index.html"),
];

assert.match(appHtml, /src\/css\/feature-boxes\.css/, "app page should include shared feature-box styles");
assert.match(appHtml, /Warum die SnappinQuiz App\?[\s\S]*sq-feature-box/, "app promo section should use shared reusable feature-box cards");
assert.equal((appHtml.match(/class="sq-feature-title"/g) || []).length >= 4, true, "app promo cards should use pixelated headline style");
assert.equal((appHtml.match(/sq-feature-icon[^>]*aria-hidden="true"[^>]*focusable="false"/g) || []).length >= 4, true, "app promo feature icons should be decorative and excluded from accessibility tree");
assert.match(featureBoxesCss, /@media \(hover: hover\) and \(pointer: fine\)[\s\S]*\.sq-feature-box:hover/, "feature box hover lift should be limited to fine-pointer hover devices");
assert.match(featureBoxesCss, /font-size:\s*clamp\(0\.72rem,\s*1\.15vw,\s*0\.75rem\)/, "feature box pixel heading should keep a readable minimum font-size");
assert.match(baseCss, /html[\s\S]*overflow-x:\s*hidden;/, "base html should prevent unintended horizontal page scrolling");
assert.match(baseCss, /body[\s\S]*overflow-x:\s*hidden;/, "base body should prevent unintended horizontal page scrolling");
for (const footerLinkedPagePath of footerLinkedPagePaths) {
  const footerLinkedPageHtml = fs.readFileSync(footerLinkedPagePath, "utf8");
  assert.match(
    footerLinkedPageHtml,
    /max-w-7xl mx-auto px-4 sm:px-6 lg:px-8/,
    `footer-linked page should use the same max-width as the header container: ${footerLinkedPagePath}`
  );
  assert.doesNotMatch(
    footerLinkedPageHtml,
    /max-w-(3xl|4xl|5xl|6xl) mx-auto px-4 sm:px-6 lg:px-8/,
    `footer-linked page should not keep a narrower top-level content container: ${footerLinkedPagePath}`
  );
}

console.log("App page regression checks passed.");
