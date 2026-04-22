import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const aboutUsPagePath = path.join(rootDir, "site", "about-us", "index.html");
const footerPath = path.join(rootDir, "site", "components", "footer-standard.html");
const mainJsPath = path.join(rootDir, "site", "src", "js", "main.js");

const aboutUsHtml = fs.readFileSync(aboutUsPagePath, "utf8");
const footerHtml = fs.readFileSync(footerPath, "utf8");
const mainJs = fs.readFileSync(mainJsPath, "utf8");

assert.match(aboutUsHtml, /<h1[^>]*>\s*(?:Über|Ueber|Ãœber)\s+uns\s*<\/h1>/, "about-us page should expose a clear about-us heading");
assert.match(aboutUsHtml, /Toowoxx IT GmbH/, "about-us page should include concrete company information");
assert.match(aboutUsHtml, /<!--\s*@component:footer-standard\s*-->/, "about-us page should reuse the shared footer component");
assert.doesNotMatch(aboutUsHtml, /Nur Mockup/, "about-us page should no longer contain mockup-only copy");
assert.match(aboutUsHtml, /<main>/, "about-us page should align with legal/info pages main structure");
assert.doesNotMatch(aboutUsHtml, /content-library-page|content-library-hero/, "about-us page should align with legal/info page styling instead of content-library layout");
assert.match(aboutUsHtml, /id="mobile-menu-btn"[^>]*aria-controls="mobile-menu"/, "about-us mobile menu button should expose aria-controls");
assert.match(aboutUsHtml, /id="mobile-menu-btn"[^>]*aria-expanded="false"/, "about-us mobile menu button should expose collapsed aria-expanded state");
assert.match(aboutUsHtml, /id="mobile-menu-btn"[^>]*focus-visible:outline/, "about-us mobile menu button should expose keyboard-visible focus styling");
assert.equal((aboutUsHtml.match(/nav-link-fixed[^"]*focus-visible:outline/g) || []).length >= 4, true, "about-us desktop nav links should expose visible keyboard focus styles");
assert.equal((aboutUsHtml.match(/\bmin-h-11\b/g) || []).length >= 4, true, "about-us mobile menu links should keep touch-friendly target heights");
assert.match(aboutUsHtml, /list-disc pl-6/, "about-us page should provide structured bullet-list content");
assert.match(aboutUsHtml, /href="https:\/\/toowoxx\.de\/"/, "about-us page should link to the official toowoxx website");
assert.match(footerHtml, /<a href="about-us\/"[^>]*>/, "footer should point the About Us entry to the dedicated about-us route");
assert.match(mainJs, /KNOWN_ROUTE_SEGMENTS\s*=\s*new Set\(\[[^\]]*"about-us"/, "main route parsing should treat about-us as a known route segment");

console.log("About-us page regression checks passed.");
