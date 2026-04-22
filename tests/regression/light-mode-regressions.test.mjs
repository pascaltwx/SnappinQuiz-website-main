import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const spacingCssPath = path.join(rootDir, "site", "src", "css", "spacing.css");
const contentLibraryCssPath = path.join(rootDir, "site", "src", "css", "content-library.css");
const mainJsPath = path.join(rootDir, "site", "src", "js", "main.js");
const profileMenuPath = path.join(rootDir, "site", "components", "profile-menu.html");
const storeBadgesPath = path.join(rootDir, "site", "components", "store-badges.html");
const indexPagePath = path.join(rootDir, "site", "index.html");
const businessPagePath = path.join(rootDir, "site", "business", "index.html");

const spacingCss = fs.readFileSync(spacingCssPath, "utf8");
const contentLibraryCss = fs.readFileSync(contentLibraryCssPath, "utf8");
const mainJs = fs.readFileSync(mainJsPath, "utf8");
const profileMenuHtml = fs.readFileSync(profileMenuPath, "utf8");
const storeBadgesHtml = fs.readFileSync(storeBadgesPath, "utf8");
const indexHtml = fs.readFileSync(indexPagePath, "utf8");
const businessHtml = fs.readFileSync(businessPagePath, "utf8");
const siteRootDir = path.join(rootDir, "site");

function collectIndexPages(startDir) {
  const indexPages = [];
  const entries = fs.readdirSync(startDir, { withFileTypes: true });
  for (const entry of entries) {
    const entryPath = path.join(startDir, entry.name);
    if (entry.isDirectory()) {
      indexPages.push(...collectIndexPages(entryPath));
      continue;
    }
    if (entry.isFile() && entry.name === "index.html") {
      indexPages.push(entryPath);
    }
  }
  return indexPages;
}

const publicIndexPages = Array
  .from(collectIndexPages(siteRootDir))
  .filter((pagePath) => !pagePath.endsWith(path.join("site", "profile-mockup", "index.html")));

assert.match(spacingCss, /--light-bubble-violet:\s*#a855f7;/, "light mode should define shared violet accent token");
assert.match(spacingCss, /--light-bubble-pink:\s*#ec4899;/, "light mode should define shared pink accent token");
assert.match(spacingCss, /\.dark body,[\s\S]*radial-gradient\(/, "dark mode should use a smooth gradient background");
assert.match(spacingCss, /main,\s*[\s\S]*body\s*>\s*section:first-of-type\s*\{[\s\S]*background-image:\s*linear-gradient\(/, "intro transition should be owned by one shared page-surface selector set");
assert.match(spacingCss, /section\.bg-cyber-darker[\s\S]*background-color:\s*transparent\s*!important;/, "sections should keep bg-cyber-darker transparent globally so background gradients flow through");
assert.match(spacingCss, /footer\.bg-cyber-darker[\s\S]*background-color:\s*transparent\s*!important;/, "footers should keep bg-cyber-darker transparent globally so gradients are not cut off");
assert.match(spacingCss, /footer\.border-t\.border-white\\\/10[\s\S]*border-color:\s*transparent\s*!important;/, "footer seam borders should stay transparent globally to avoid cutoff lines");
assert.match(spacingCss, /\.dark section\.bg-cyber-darker,[\s\S]*background-color:\s*transparent\s*!important;/, "dark mode should harmonize section backgrounds for seamless transitions");
assert.match(spacingCss, /\.dark section\.border-y\.border-white\\\/10,[\s\S]*border-color:\s*transparent\s*!important;/, "dark mode should remove section seam borders");
assert.match(spacingCss, /\.dark \.bg-grid,[\s\S]*background-image:\s*none\s*!important;/, "dark mode should disable tiled grid overlays");
assert.match(spacingCss, /\.dark \.scanline,[\s\S]*display:\s*none\s*!important;/, "dark mode should hide scanline overlays for a smooth background");
assert.match(spacingCss, /\.dark \.btn-neutral,[\s\S]*background:\s*#050508\s*!important;/, "dark mode neutral buttons should use a solid black surface");
assert.match(spacingCss, /\.light body,[\s\S]*radial-gradient\(/, "light mode should use a smooth gradient background");
assert.match(spacingCss, /\.light main,[\s\S]*\.light body\s*>\s*section:first-of-type,[\s\S]*\[data-theme="light"\] main,[\s\S]*\[data-theme="light"\] body\s*>\s*section:first-of-type/, "light mode intro transition should use the same shared page-surface selector set");
assert.match(contentLibraryCss, /\.content-library-page\s*\{[\s\S]*background:\s*transparent;/, "content library pages should inherit the shared body gradient instead of defining a second page background");
assert.match(contentLibraryCss, /\.light\s+\.content-library-page,[\s\S]*\[data-theme="light"\]\s+\.content-library-page\s*\{[\s\S]*background:\s*transparent;/, "light mode content library pages should keep transparent wrapper backgrounds for seamless hero transitions");
assert.match(spacingCss, /\.light section\.bg-cyber-darker,[\s\S]*background-color:\s*transparent\s*!important;/, "light mode should harmonize section backgrounds for seamless transitions");
assert.match(spacingCss, /\.light section\.border-y\.border-white\\\/10,[\s\S]*border-color:\s*transparent\s*!important;/, "light mode should remove section seam borders");
assert.match(spacingCss, /\.light \.bg-cyber-darker,[\s\S]*linear-gradient\(/, "light mode section surfaces should avoid flat strips");
assert.match(spacingCss, /\.light \.bg-grid,[\s\S]*background-image:\s*none\s*!important;/, "light mode should disable tiled grid overlays");
assert.match(spacingCss, /\.light \.scanline,[\s\S]*display:\s*none\s*!important;/, "light mode should hide scanline overlays");
assert.match(spacingCss, /\.light \.app-phone-frame,[\s\S]*linear-gradient\(/, "light mode should provide a dedicated phone frame style");
assert.match(spacingCss, /\.light \.app-phone-shell,[\s\S]*#f8fafc/, "light mode should provide a dedicated phone shell style");
assert.match(spacingCss, /\.light #contact-form input::placeholder,[\s\S]*#64748b/, "business form placeholders should be readable in light mode");
assert.match(spacingCss, /\.btn-store-badge:focus-visible[\s\S]*outline:/, "store badges should expose an explicit focus-visible state");
assert.match(spacingCss, /\.btn-store-badge:hover[\s\S]*opacity:\s*0\.96/, "store badges should provide subtle hover affordance without altering official artwork");
assert.match(spacingCss, /\.btn-store-badge:active[\s\S]*opacity:\s*0\.92/, "store badges should provide subtle active affordance without altering official artwork");
assert.match(spacingCss, /\.light \.btn-store-badge,[\s\S]*color:\s*#ffffff\s*!important;/, "store badges should keep official white text contrast in light mode");
assert.match(spacingCss, /\[data-contact-status\]\[data-state="error"\][\s\S]*color:/, "contact form status region should expose explicit error-state styling");
assert.match(spacingCss, /\[data-contact-status\]\[data-state="success"\][\s\S]*color:/, "contact form status region should expose explicit success-state styling");
assert.match(spacingCss, /\[data-contact-status\]\[data-state="loading"\][\s\S]*color:/, "contact form status region should expose explicit loading-state styling");
assert.match(spacingCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*\.btn-store-badge/, "store badge motion should respect reduced-motion preferences");
assert.match(spacingCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*\.card-hover,[\s\S]*\.card-hover:hover[\s\S]*transition:\s*none/, "card hover motion should respect reduced-motion preferences globally");
assert.match(spacingCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*\[data-theme-switch-thumb\][\s\S]*transition:\s*none/, "theme switch thumb motion should respect reduced-motion preferences");
assert.match(spacingCss, /\/\* Neutral buttons in light mode \*\//, "light mode should define dedicated neutral button styling");
assert.match(spacingCss, /\/\* CTA buttons in light mode \*\//, "light mode should define dedicated CTA button styling");
assert.match(spacingCss, /\.light \.btn-neutral:focus-visible,[\s\S]*outline:/, "neutral light-mode controls should expose keyboard focus");
assert.match(spacingCss, /\.light \.btn-neutral:disabled,[\s\S]*opacity:/, "neutral light-mode controls should expose disabled state");
assert.match(spacingCss, /\.btn-neutral\.btn-pixel:active[\s\S]*brightness/, "neutral pixel buttons should expose a visible active state for touch interaction");
assert.match(spacingCss, /\.light \[data-theme-switch-track\],[\s\S]*border-color:/, "light mode theme toggle switch track should expose a clearly visible border");
assert.match(spacingCss, /\.light \[data-theme-toggle\]\[aria-pressed="true"\] \[data-theme-switch-track\],[\s\S]*border-color:/, "light mode active theme toggle switch should expose a stronger selected border");
assert.doesNotMatch(spacingCss, /\.light a\.bg-white\\\/5/, "light mode should avoid broad utility-class selectors for neutral controls");
assert.match(spacingCss, /\[data-profile-dropdown\][\s\S]*box-shadow:/, "profile dropdown should receive a light mode surface treatment");
assert.match(profileMenuHtml, /data-profile-trigger/, "profile menu should keep a stable trigger selector");
assert.match(profileMenuHtml, /data-theme-toggle/, "profile menu should keep a stable theme toggle selector");
assert.match(spacingCss, /\[data-settings-trigger\]::-webkit-details-marker[\s\S]*display:\s*none/, "profile settings summaries should hide default disclosure markers");
assert.match(spacingCss, /\[data-settings-menu\]\[open\]\s+\[data-setting-chevron\][\s\S]*rotate\(90deg\)/, "profile settings chevrons should rotate when expanded");
assert.match(spacingCss, /\.light \[data-theme-option\],[\s\S]*\.light \[data-lang-option\]/, "profile option buttons should reuse the light mode surface treatment");
assert.match(spacingCss, /\[data-theme-option\]\[aria-pressed="true"\][\s\S]*box-shadow:/, "selected profile options should expose a stronger visual state");
assert.match(storeBadgesHtml, /btn-store-badge/, "store badges should expose a dedicated styling hook");
assert.match(storeBadgesHtml, /text-xs uppercase/, "store badges should keep readable microcopy sizing");
assert.match(storeBadgesHtml, /Download on the/, "store badges should expose App Store official wording");
assert.match(storeBadgesHtml, /Get it on/, "store badges should expose Google Play official wording");
assert.match(indexHtml, /\bapp-phone-frame\b/, "home page phone mockup should expose a frame theme hook");
assert.match(indexHtml, /\bapp-phone-shell\b/, "home page phone mockup should expose a shell theme hook");
assert.match(indexHtml, /\bapp-phone-screen\b/, "home page phone mockup should expose a screen theme hook");
assert.match(indexHtml, /<a[^>]*bg-gradient-to-r[^>]*from-primary-500[^>]*to-accent-500[^>]*>[\s\S]*?Kostenlos registrieren[\s\S]*?<\/a>/, "landing page bottom registration CTA should reuse the shared primary gradient button style");
assert.match(indexHtml, /<a[^>]*btn-neutral[^>]*focus-visible:outline[^>]*>\s*Kontakt aufnehmen\s*<\/a>/, "landing page bottom contact CTA should reuse neutral styling and keep an explicit keyboard focus ring");
assert.match(businessHtml, /id="contact-form"/, "business page should keep a stable contact form hook for light-mode placeholder styling");
assert.match(mainJs, /statusElement\.dataset\.state = state/, "contact form script should propagate explicit status states");
assert.match(mainJs, /statusElement\.dataset\.state = 'loading'/, "contact form script should expose a loading status state while pending");
for (const pagePath of publicIndexPages) {
  const pageHtml = fs.readFileSync(pagePath, "utf8");
  assert.match(pageHtml, /href="src\/css\/spacing\.css"/, `${path.relative(siteRootDir, pagePath)} should include shared spacing.css background system`);
}

console.log("Light-mode regression checks passed.");
