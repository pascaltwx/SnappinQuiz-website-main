import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const businessPagePath = path.join(rootDir, "site", "business", "index.html");
const businessHtml = fs.readFileSync(businessPagePath, "utf8");
const mainScriptPath = path.join(rootDir, "site", "src", "js", "main.js");
const mainScript = fs.readFileSync(mainScriptPath, "utf8");
const spacingCssPath = path.join(rootDir, "site", "src", "css", "spacing.css");
const spacingCss = fs.readFileSync(spacingCssPath, "utf8");
const englishDictionaryPath = path.join(rootDir, "app", "[lang]", "dictionaries", "en.json");
const englishDictionary = JSON.parse(fs.readFileSync(englishDictionaryPath, "utf8"));
const bookingHrefPattern = /href="https:\/\/outlook\.office\.com\/book\/CybersecurityBeratung@toowoxx\.de\/\?ismsaljsauthenabled=true"/g;

assert.match(
  businessHtml,
  /<link rel="stylesheet" href="src\/css\/content-library\.css">/,
  "business page should load shared content-library styles for reusable gradient treatments"
);
assert.match(
  businessHtml,
  /<link rel="stylesheet" href="src\/css\/spacing\.css">/,
  "business page should load shared spacing styles for theme consistency"
);

assert.match(
  businessHtml,
  /href="https:\/\/outlook\.office\.com\/book\/CybersecurityBeratung@toowoxx\.de\/\?ismsaljsauthenabled=true"/,
  "business page should expose the requested Termin vereinbaren CTA link"
);
assert.ok(
  [...businessHtml.matchAll(bookingHrefPattern)].length >= 2,
  "business page should expose a repeated booking CTA at the bottom conversion section"
);
assert.match(
  businessHtml,
  /href="https:\/\/outlook\.office\.com\/book\/CybersecurityBeratung@toowoxx\.de\/\?ismsaljsauthenabled=true"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/,
  "business booking CTA should open safely in a new tab"
);
assert.match(
  businessHtml,
  />\s*Termin vereinbaren\s*</,
  "business page should label the booking CTA clearly"
);
assert.match(
  businessHtml,
  /<div class="w-full sm:w-auto">\s*<a/,
  "booking CTA wrapper should allow full-width behavior on mobile"
);
assert.match(
  businessHtml,
  /class="[^"]*\bw-full\b[^"]*\bsm:w-auto\b[^"]*"/,
  "booking CTA should stay full-width on mobile for better tap ergonomics"
);
assert.match(
  businessHtml,
  /class="[^"]*\bactive:opacity-80\b[^"]*"/,
  "booking CTA should provide touch feedback on active state"
);
assert.match(
  businessHtml,
  /\.card-hover:hover\s*\{\s*transform:\s*translateY\(-2px\);\s*box-shadow:\s*0 12px 24px rgba\(168,85,247,0.18\);/,
  "business page should use reduced hover motion for a calmer enterprise feel"
);

assert.doesNotMatch(businessHtml, />\s*500\+\s*</, "legacy 500+ statistic should be removed from the business hero");
assert.doesNotMatch(businessHtml, />\s*95%\s*</, "legacy 95% statistic should be removed from the business hero");
assert.doesNotMatch(businessHtml, />\s*Abschlussquote\s*</, "legacy Abschlussquote statistic label should be removed from the business hero");

assert.match(
  businessHtml,
  /class="[^"]*\bcontent-library-filter-shell\b[^"]*"/,
  "business contact form shell should reuse the shared gradient component styling"
);
assert.match(
  businessHtml,
  />\s*Jetzt Kontakt aufnehmen!\s*</,
  "business contact section should use the updated heading text"
);
assert.match(
  businessHtml,
  /<button type="submit"[^>]*>\s*Kontakt aufnehmen\s*<\/button>/,
  "business contact form should align submit copy with contact wording"
);
assert.doesNotMatch(
  businessHtml,
  />\s*Beratung anfragen\s*</,
  "legacy submit wording should be removed from the business contact form"
);
assert.match(
  businessHtml,
  /<p id="contact-form-status" data-contact-status[^>]*aria-live="polite"/,
  "business contact form should expose a live status region for submit feedback"
);
assert.match(
  businessHtml,
  /<p id="contact-form-status" data-contact-status[^>]*\bmin-h-5\b/,
  "business contact status row should reserve a compact but stable height to avoid oversized gaps under the submit button"
);
assert.match(
  businessHtml,
  /<button type="submit"[^>]*focus-visible:outline/,
  "business contact submit button should provide a focus-visible style"
);
assert.match(
  businessHtml,
  /<button type="submit"[^>]*disabled:opacity-60/,
  "business contact submit button should provide a disabled visual state"
);
assert.match(
  businessHtml,
  /<form id="contact-form"[^>]*\bspace-component-stack\b/,
  "business contact form should use shared component spacing tokens for consistent internal spacing"
);
assert.doesNotMatch(
  businessHtml,
  /<form id="contact-form"[^>]*\bspace-y-5\b/,
  "business contact form should avoid one-off spacing utilities once component spacing tokens are applied"
);
assert.match(
  mainScript,
  /contactForm\.querySelectorAll\('input, textarea'\)\.forEach\(\(field\) => \{/,
  "contact form should watch field edits to clear stale status feedback after user corrections"
);
assert.match(
  mainScript,
  /if \(state === 'error' \|\| state === 'success'\)\s*\{\s*clearStatus\(\);\s*\}/,
  "contact form should clear stale error and success states on input changes"
);
assert.match(
  businessHtml,
  /<div class="mt-6 flex flex-wrap gap-2">[\s\S]*DSGVO-konform[\s\S]*Berichte und Fortschritt[\s\S]*iOS, Android und Web[\s\S]*<\/div>/,
  "business hero should provide concise trust chips near the primary CTA"
);
assert.match(
  businessHtml,
  />\s*Einfache,\s*transparente Preise\s*</,
  "business page should include a dedicated pricing promo heading"
);
assert.match(
  businessHtml,
  /href="pricing\/"[^>]*>\s*Preise ansehen\s*</,
  "business pricing promo should provide a direct link to pricing"
);
assert.match(
  businessHtml,
  /href="pricing\/#team"[^>]*>\s*Team-Plan vergleichen\s*</,
  "business pricing promo should provide a direct link to the team plan section"
);
assert.match(
  businessHtml,
  />\s*Sprechen Sie mit uns\s*</,
  "business page should include a bottom conversion CTA section"
);
assert.doesNotMatch(
  businessHtml,
  /<section[^>]*\bspace-section-md\b[^>]*\bbg-cyber-darker\b/i,
  "business page should avoid a separate dark strip background for the feature section"
);
assert.doesNotMatch(
  businessHtml,
  /<section[^>]*\bcontent-library-surface-section\b/i,
  "business page should avoid an alternate surface background so lower sections blend with the page background"
);
assert.doesNotMatch(
  businessHtml,
  /<section[^>]*\bspace-section-lg\b[^>]*>[\s\S]*?<div class="absolute inset-0 bg-grid opacity-30"><\/div>/i,
  "business rollout section should avoid a full-surface grid overlay that creates a visible background band"
);
assert.match(
  spacingCss,
  /main,\s*[\s\S]*body\s*>\s*section:first-of-type\s*\{[\s\S]*background-image:\s*linear-gradient\(180deg,\s*rgba\(5,\s*5,\s*8,\s*0\.26\)\s*0%,\s*rgba\(5,\s*5,\s*8,\s*0\.12\)\s*32%,\s*rgba\(5,\s*5,\s*8,\s*0\)\s*68%\);[\s\S]*background-size:\s*100%\s*clamp\(18rem,\s*46vh,\s*33rem\);[\s\S]*background-position:\s*top;/,
  "shared spacing styles should define one global page-surface intro gradient for dark mode"
);
assert.match(
  spacingCss,
  /\.light main,[\s\S]*\.light body\s*>\s*section:first-of-type,[\s\S]*\[data-theme="light"\] main,[\s\S]*\[data-theme="light"\] body\s*>\s*section:first-of-type[\s\S]*background-image:\s*linear-gradient\(180deg,\s*rgba\(248,\s*250,\s*252,\s*0\.78\)\s*0%,\s*rgba\(248,\s*250,\s*252,\s*0\.46\)\s*34%,\s*rgba\(248,\s*250,\s*252,\s*0\)\s*70%\);[\s\S]*background-size:\s*100%\s*clamp\(18rem,\s*46vh,\s*33rem\);[\s\S]*background-position:\s*top;/,
  "shared spacing styles should define one global page-surface intro gradient for light mode"
);
assert.doesNotMatch(
  businessHtml,
  /business-hero-fade/,
  "business page should use the shared hero transition system instead of page-specific fade markup"
);
assert.match(
  businessHtml,
  /class="[^"]*\bcontent-library-filter-shell\b[^"]*\bbusiness-hero-form-shell\b[^"]*"/,
  "business hero form shell should use a softer page-specific shadow treatment"
);
assert.match(
  businessHtml,
  /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.card-hover,[\s\S]*\.card-hover:hover[\s\S]*transition:\s*none;[\s\S]*transform:\s*none;/,
  "business page should disable card-hover motion when reduced motion is requested"
);
assert.doesNotMatch(
  businessHtml,
  /to-cyber-dark\/90/,
  "business hero fade should not rely on a dark-only utility that causes visible cutoffs in light mode"
);

assert.equal(
  englishDictionary?.phrases?.["termin vereinbaren"],
  "Schedule an appointment",
  "english dictionary should include booking CTA translation"
);
assert.equal(
  englishDictionary?.phrases?.["jetzt kontakt aufnehmen!"],
  "Get in touch now!",
  "english dictionary should include business form heading translation"
);
assert.equal(
  englishDictionary?.phrases?.["klare dashboards zu teilnahme, fortschritt und sicherheitsniveau."],
  "Clear dashboards for participation, progress, and security level.",
  "english dictionary should include polished enterprise feature copy translation"
);
assert.equal(
  englishDictionary?.phrases?.["preise ansehen"],
  "View pricing",
  "english dictionary should include business pricing promo CTA translation"
);
assert.equal(
  englishDictionary?.phrases?.["team-plan vergleichen"],
  "Compare team plan",
  "english dictionary should include business team-plan deep-link CTA translation"
);

console.log("Business page regression checks passed.");
