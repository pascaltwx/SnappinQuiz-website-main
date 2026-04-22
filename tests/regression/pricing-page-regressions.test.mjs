import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const pricingPagePath = path.join(rootDir, "site", "pricing", "index.html");
const preisePagePath = path.join(rootDir, "site", "preise", "index.html");
const businessPagePath = path.join(rootDir, "site", "business", "index.html");
const loginMockupPath = path.join(rootDir, "site", "profile-mockup", "login", "index.html");
const signupMockupPath = path.join(rootDir, "site", "profile-mockup", "signup", "index.html");
const profileMockupPath = path.join(rootDir, "site", "profile-mockup", "profile", "index.html");
const routePath = path.join(rootDir, "app", "[lang]", "[[...slug]]", "route.js");
const mainScriptPath = path.join(rootDir, "site", "src", "js", "main.js");
const contentLibraryCssPath = path.join(rootDir, "site", "src", "css", "content-library.css");

const pricingHtml = fs.readFileSync(pricingPagePath, "utf8");
const preiseHtml = fs.readFileSync(preisePagePath, "utf8");
const businessHtml = fs.readFileSync(businessPagePath, "utf8");
const loginMockupHtml = fs.readFileSync(loginMockupPath, "utf8");
const signupMockupHtml = fs.readFileSync(signupMockupPath, "utf8");
const profileMockupHtml = fs.readFileSync(profileMockupPath, "utf8");
const routeSource = fs.readFileSync(routePath, "utf8");
const mainScript = fs.readFileSync(mainScriptPath, "utf8");
const contentLibraryCss = fs.readFileSync(contentLibraryCssPath, "utf8");
const pricingHeadingBlock = pricingHtml.match(/<header class="text-center max-w-3xl mx-auto">[\s\S]*?<\/header>/)?.[0] ?? "";
const preiseHeadingBlock = preiseHtml.match(/<header class="text-center max-w-3xl mx-auto">[\s\S]*?<\/header>/)?.[0] ?? "";
const pricingTopOfferHoverCount =
  (
    pricingHtml.match(
      /content-library-filter-shell rounded-2xl px-6 py-8 h-full flex flex-col gap-6(?: pricing-plan-featured)? card-hover/g
    ) || []
  ).length;
const preiseTopOfferHoverCount =
  (
    preiseHtml.match(
      /content-library-filter-shell rounded-2xl px-6 py-8 h-full flex flex-col gap-6(?: pricing-plan-featured)? card-hover/g
    ) || []
  ).length;

assert.match(pricingHtml, /Einfache, transparente Preise/, "pricing page should expose the pricing headline");
assert.match(pricingHtml, /W(?:ä|ae)hlen Sie den Plan, der zu Ihnen passt/, "pricing page should keep readable german copy");
assert.doesNotMatch(pricingHeadingBlock, /Quest/i, "pricing page should not expose quest language in the heading area");
assert.doesNotMatch(pricingHtml, /LEVEL UP/, "pricing page should not expose highlighted level callouts");
assert.match(pricingHtml, /content-library-filter-shell/g, "pricing cards should reuse shared gradient shell styling");
assert.match(pricingHtml, /content-library-cta-btn/g, "pricing page should keep the highlighted CTA button styling for the middle offer");
assert.match(pricingHtml, /Level 1/, "pricing cards should include the first level label");
assert.match(pricingHtml, /Level 2/, "pricing cards should include the second level label");
assert.match(pricingHtml, /Boss Level/, "pricing cards should include the boss level label");
assert.match(pricingHtml, /h-full flex flex-col/, "pricing cards should use a shared equal-height flex layout");
assert.match(pricingHtml, /rounded-2xl px-6 py-8 h-full flex flex-col gap-6/, "pricing cards should use increased vertical padding while keeping bottom-aligned CTA layout");
assert.match(pricingHtml, /inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-white\/15 bg-white\/5/, "non-featured pricing cards should use the secondary button style");
assert.match(pricingHtml, /content-library-cta-btn w-full text-center mt-auto/, "featured pricing card should keep the primary CTA style");
assert.match(pricingHtml, /h2 class="font-pixel text-base text-white leading-relaxed">Kostenlos</, "pricing card titles should use the pixel font style");
assert.match(pricingHtml, /inline-flex h-4 w-4 items-center justify-center text-primary-300 leading-none/, "pricing feature list bullets should be centered");
assert.match(pricingHtml, /inline-flex h-4 w-4 items-center justify-center text-primary-300 leading-none" aria-hidden="true">/, "pricing feature list bullets should be decorative only for assistive tech");
assert.match(pricingHtml, />0(?:€| EUR)\s*<span/, "pricing free tier should use euro amount");
assert.match(pricingHtml, />9(?:€| EUR)\s*<span/, "pricing pro tier should use euro amount");
assert.match(pricingHtml, /pricing-plan-featured/, "pricing page should visually highlight the middle offer as the best offer");
assert.match(pricingHtml, /pricing-plan-corner-badge[^>]*>Top</, "pricing page should place a top-right badge on the highlighted middle offer");
assert.match(pricingHtml, /card-hover/, "featured pricing card should include reusable hover glow styling");
assert.equal(pricingTopOfferHoverCount, 3, "all three pricing offer cards should include hover styling");
assert.match(pricingHtml, /id="pricing-compare-title"/, "pricing page should include a comparison section heading anchor");
assert.match(pricingHtml, /pricing-compare-table w-full text-sm/, "pricing page should include an offer comparison table");
assert.match(pricingHtml, /\.pricing-compare-table\s*\{\s*table-layout:\s*fixed;/, "pricing comparison table should keep a fixed layout to avoid width jumping");
assert.match(pricingHtml, /<th scope="col" class="font-pixel text-caption text-primary-300"><span data-locale-only="de">Kostenlos<\/span><span data-locale-only="en">Free<\/span><\/th>/, "pricing comparison table should provide localized plan headers");
assert.match(pricingHtml, /<caption class="sr-only">[\s\S]*Pricing plan comparison/, "pricing comparison table should include localized accessible captions");
assert.match(pricingHtml, /<details class="pricing-feature-detail">/, "pricing comparison table should offer expandable feature details");
assert.match(pricingHtml, /\.pricing-feature-toggle\s*\{[\s\S]*justify-content:\s*flex-start;/, "pricing feature toggle arrow should sit directly behind the feature text");
assert.match(pricingHtml, /\.pricing-feature-toggle:focus-visible/, "pricing feature toggles should provide keyboard-visible focus state");
assert.match(pricingHtml, /\.pricing-feature-description\s*\{[\s\S]*display:\s*none;[\s\S]*position:\s*absolute;/, "pricing feature explanation should open as overlay without changing table size");
assert.doesNotMatch(pricingHtml, /overflow-x-auto/, "pricing page should not enable horizontal scrolling on the comparison table");
assert.match(pricingHtml, /SCIM Benutzer-Provisioning/, "pricing comparison table should include additional business features");
assert.match(pricingHtml, /id="pricing-bottom-cta-title"/, "pricing page should include a boxed bottom CTA");
assert.match(pricingHtml, /\.pricing-compare-table td\s*\{\s*text-align:\s*center;/, "pricing comparison table markers should be centered under their headers");
assert.match(pricingHtml, /aria-label="Enthalten">\[x\]</, "pricing comparison table should use pixel-style include markers");
assert.match(pricingHtml, /aria-label="Nicht enthalten">\[ \]</, "pricing comparison table should use pixel-style exclude markers");
assert.doesNotMatch(pricingHtml, /(?:\u00c3|\u00e2|\u00c2)/, "pricing page should not expose mojibake artifacts");
assert.match(preiseHtml, /Einfache, transparente Preise/, "preise alias page should expose the pricing headline");
assert.doesNotMatch(preiseHeadingBlock, /Quest/i, "preise alias page should not expose quest language in the heading area");
assert.match(preiseHtml, /rounded-2xl px-6 py-8 h-full flex flex-col gap-6/, "preise alias page should keep the same increased pricing card padding and layout");
assert.match(preiseHtml, /inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-white\/15 bg-white\/5/, "preise alias page should use secondary buttons on non-featured cards");
assert.match(preiseHtml, /inline-flex h-4 w-4 items-center justify-center text-primary-300 leading-none" aria-hidden="true">/, "preise alias page bullets should remain decorative for assistive tech");
assert.match(preiseHtml, /pricing-plan-featured/, "preise alias page should highlight the middle offer");
assert.equal(preiseTopOfferHoverCount, 3, "all three preise offer cards should include hover styling");
assert.match(preiseHtml, /pricing-compare-table w-full text-sm/, "preise alias page should include the offer comparison table");
assert.match(preiseHtml, /<details class="pricing-feature-detail">/, "preise alias page comparison table should use expandable feature details");
assert.match(preiseHtml, /\.pricing-feature-toggle:focus-visible/, "preise alias page feature toggles should provide keyboard-visible focus state");

assert.match(contentLibraryCss, /\.content-library-cta-btn/, "shared pricing CTA button component should exist");
assert.match(routeSource, /"pricing"/, "localized route handler should allow the canonical pricing route");
assert.match(mainScript, /function initPricingNavLink\(/, "main script should inject pricing nav links on pages that do not define them");
assert.match(mainScript, /data-i18n="nav\.prices"|nav\.prices/, "main script should use a stable translation marker for pricing nav links");
assert.match(mainScript, /focus-visible:outline-primary-400/, "injected pricing nav links should include focus-visible styling");
assert.match(mainScript, /context\.locale === "en" \? "Pricing" : "Preise"/, "injected pricing nav links should use locale-aware fallback labels");
assert.match(mainScript, /: `\/\$\{\[\.\.\.context\.baseSegments, "pricing"\]\.join\("\/"\)\}\/`/, "injected pricing nav links should use an absolute fallback path on non-localized routes");
assert.match(mainScript, /"auth\.forgot_password": "Passwort vergessen\?"/, "main script should include german forgot-password copy");
assert.match(mainScript, /"auth\.forgot_password": "Forgot password\?"/, "main script should include english forgot-password copy");
assert.match(mainScript, /a\[data-i18n="nav\.business"\]\.nav-link-fixed/, "injected pricing nav links should align insertion with the business nav item");
assert.match(mainScript, /insertAdjacentElement\("afterend", desktopLink\)/, "desktop pricing nav link should be placed after the business nav item");
assert.match(mainScript, /insertAdjacentElement\("afterend", mobileLink\)/, "mobile pricing nav link should be placed after the business nav item");

assert.match(businessHtml, /Preise ansehen/, "business page should expose a single pricing CTA label");
assert.match(businessHtml, /data-i18n="nav\.business">Business<\/a>\s*<a href="pricing\/"[^>]*data-i18n="nav\.prices">Preise<\/a>\s*<a href="app\/"[^>]*data-i18n="nav\.app">SnappinQuiz App<\/a>/, "business desktop nav should place pricing between business and app");
assert.match(pricingHtml, /data-i18n="nav\.business">Business<\/a>\s*<a href="pricing\/"[^>]*data-i18n="nav\.prices">Preise<\/a>\s*<a href="app\/"[^>]*data-i18n="nav\.app">SnappinQuiz App<\/a>/, "pricing desktop nav should place pricing between business and app");
assert.match(preiseHtml, /data-i18n="nav\.business">Business<\/a>\s*<a href="pricing\/"[^>]*data-i18n="nav\.prices">Preise<\/a>\s*<a href="app\/"[^>]*data-i18n="nav\.app">SnappinQuiz App<\/a>/, "preise desktop nav should place pricing between business and app");
assert.match(businessHtml, /<form id="contact-form" class="space-y-4">/, "business contact form should use consistent vertical spacing");
assert.match(businessHtml, /mb-4">Jetzt Kontakt aufnehmen!/, "business contact form heading should align spacing with form fields");
assert.match(businessHtml, /F(?:\u00dc|UE)R UNTERNEHMEN/i, "business page should keep readable german umlauts");
assert.doesNotMatch(businessHtml, /(?:\u00c3|\u00e2|\u00c2)/, "business page should not expose mojibake artifacts");
assert.doesNotMatch(loginMockupHtml, /(?:\u00c3|\u00e2|\u00c2)/, "login mockup page should not expose mojibake artifacts");
assert.doesNotMatch(signupMockupHtml, /(?:\u00c3|\u00e2|\u00c2)/, "signup mockup page should not expose mojibake artifacts");
assert.doesNotMatch(profileMockupHtml, /(?:\u00c3|\u00e2|\u00c2)/, "profile mockup page should not expose mojibake artifacts");

assert.match(loginMockupHtml, /Passwort vergessen\?/, "login mockup should expose a professional forgot-password action");
assert.doesNotMatch(loginMockupHtml, /Test-Account zur.*cksetzen/, "login mockup should not expose the old reset-account wording");
assert.match(loginMockupHtml, /data-i18n="auth\.forgot_password"/, "login mockup forgot-password action should expose a translation key");
assert.match(loginMockupHtml, /data-mock-reset[^>]*class="[^"]*focus-visible:outline-primary-400/, "forgot-password action should keep keyboard focus visibility");
assert.match(loginMockupHtml, /<button type="submit" class="auth-mockup-btn-primary">\s*Login\s*<\/button>/, "login mockup primary submit label should be simplified to login");
assert.match(loginMockupHtml, /id="login-password"[\s\S]*?<\/p>\s*<div class="text-right mt-1">/, "login status message should sit directly beneath the password field");
assert.match(loginMockupHtml, /data-login-status[^>]*class="[^"]*empty:hidden[^"]*"/, "login status message should stay hidden when empty to avoid reserved whitespace");
assert.doesNotMatch(loginMockupHtml, /data-login-status[^>]*min-h-6/, "login status message should not reserve fixed minimum height when no error is shown");
assert.match(loginMockupHtml, /data-i18n="nav\.business">Business<\/a>\s*<a href="pricing\/"[^>]*data-i18n="nav\.prices">Preise<\/a>\s*<a href="app\/"[^>]*data-i18n="nav\.app">SnappinQuiz App<\/a>/, "login mockup desktop nav should place pricing between business and app");
assert.match(signupMockupHtml, /data-i18n="nav\.business">Business<\/a>\s*<a href="pricing\/"[^>]*data-i18n="nav\.prices">Preise<\/a>\s*<a href="app\/"[^>]*data-i18n="nav\.app">SnappinQuiz App<\/a>/, "signup mockup desktop nav should place pricing between business and app");
assert.match(profileMockupHtml, /data-i18n="nav\.business">Business<\/a>\s*<a href="pricing\/"[^>]*data-i18n="nav\.prices">Preise<\/a>\s*<a href="app\/"[^>]*data-i18n="nav\.app">SnappinQuiz App<\/a>/, "profile mockup desktop nav should place pricing between business and app");

console.log("Pricing page regression checks passed.");




