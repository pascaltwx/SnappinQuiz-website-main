import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const rootDir = process.cwd();
const htmlFiles = ["site/index.html", "site/app/index.html", "site/business/index.html", "site/courses/index.html", "site/blog/index.html", "site/impressum/index.html", "site/datenschutzerklarung/index.html", "site/faq/index.html"];
const footerComponentFiles = ["site/index.html", "site/app/index.html", "site/business/index.html", "site/courses/index.html", "site/blog/index.html", "site/impressum/index.html", "site/datenschutzerklarung/index.html", "site/faq/index.html"];
const removedRootPageFiles = ["site/app.html", "site/business.html", "site/courses.html", "site/blog.html", "site/impressum.html", "site/datenschutzerklarung.html", "site/faq.html"];
const mojibakePattern = /\u00C3[\u00A4\u00B6\u00BC\u0178\u0153\u201E]|\u00C2\u00A9|\u00E2\u2020\u2019|\u00E2\u2020\u2018|\u00E2\u02DC\u2026|\u00E2\u20AC\u00A2/u;
const malformedGermanPattern = /\p{L}\?\p{L}/u;
const transliteratedGermanPattern = /\b(?:fuer|ueber|koennen|muessen|loesungen|schuetzen|haeufigsten|hintergruende|schutzmassnahmen|verfuegbar|verstaendliche|pruefen|spuerbar)\b/iu;

function extractLegalLinksSection(html) {
  const sectionMatch = html.match(/<h4 class="font-semibold text-white mb-4">Rechtliches<\/h4>\s*<ul class="space-y-2">([\s\S]*?)<\/ul>/u);
  assert.ok(sectionMatch, "missing legal links section");
  return sectionMatch[1];
}

function extractFooterLinksSection(html, headingLabel) {
  const escapedHeading = headingLabel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const sectionPattern = new RegExp(`<h4 class="font-semibold text-white mb-4">${escapedHeading}<\\/h4>\\s*<ul class="space-y-2">([\\s\\S]*?)<\\/ul>`, "u");
  const sectionMatch = html.match(sectionPattern);
  assert.ok(sectionMatch, `missing '${headingLabel}' links section`);
  return sectionMatch[1];
}

function countListEntries(sectionHtml) {
  return (sectionHtml.match(/<li>/g) || []).length;
}

for (const file of htmlFiles) {
  const html = fs.readFileSync(path.join(rootDir, file), "utf8");
  assert.match(html, /@component:profile-menu/, `${file} is missing @component:profile-menu placeholder`);
  assert.match(html, /src\/css\/spacing\.css/, `${file} is missing shared spacing stylesheet`);
  assert.match(html, /space-section-(hero|xs|sm|md|lg)/, `${file} is missing semantic section spacing classes`);
  assert.match(html, /href="blog\/"/, `${file} should link to canonical blog route`);
  assert.doesNotMatch(html, mojibakePattern, `${file} contains mojibake text`);
  assert.doesNotMatch(html, malformedGermanPattern, `${file} contains malformed German words with '?' placeholders`);
  assert.doesNotMatch(html, transliteratedGermanPattern, `${file} contains transliterated German words that should use umlauts`);
  assert.doesNotMatch(html, /Keine\s+Keine\b/u, `${file} contains duplicated CTA wording`);
  assert.doesNotMatch(
    html,
    /f\?r|Sch\?tzen|L\?sungen|Ger\?t|k\?nnen|h\?ufigsten|ge\?ffnet|Starten \?|\+\d+% \?|4\.9 \?|\? 2026|>\?<|Audio-Faelschungen schuetzen k\?nnen/u,
    `${file} contains placeholder ? corruption in user-facing text`
  );
}

for (const file of footerComponentFiles) {
  const html = fs.readFileSync(path.join(rootDir, file), "utf8");
  assert.match(html, /@component:footer-standard/, `${file} is missing @component:footer-standard placeholder`);
}

for (const file of removedRootPageFiles) {
  assert.equal(fs.existsSync(path.join(rootDir, file)), false, `${file} should not exist; use folder index.html as canonical page`);
}

const mainJs = fs.readFileSync(path.join(rootDir, "site/src/js/main.js"), "utf8");
assert.doesNotMatch(mainJs, mojibakePattern, "site/src/js/main.js contains mojibake text");
assert.doesNotMatch(mainJs, malformedGermanPattern, "site/src/js/main.js contains malformed German words with '?' placeholders");
assert.match(mainJs, /const SUPPORTED_LOCALES = \["de", "en"\];/, "LanguageManager should define supported locales");
assert.match(
  mainJs,
  /function buildLocalizedPath\(locale, pathname = window\.location\.pathname, search = window\.location\.search, hash = window\.location\.hash\)/,
  "Localized path builder should preserve query strings"
);
assert.match(mainJs, /function parsePathContext\(pathname = window\.location\.pathname\)/, "LanguageManager should parse path context");
assert.match(mainJs, /if \(!pathLang\) \{[\s\S]*this\.initToggle\(\);[\s\S]*return;\s*\}/s, "LanguageManager should avoid hard redirects on non-localized static paths");
assert.match(mainJs, /const currentPathWithQueryAndHash = `\$\{window\.location\.pathname\}\$\{window\.location\.search \|\| ""\}\$\{window\.location\.hash \|\| ""\}`;/, "Language navigation should compare full path including query and hash");
assert.match(mainJs, /window\.location\.assign\(targetPath\);/, "Language toggle should navigate to localized route");
assert.match(mainJs, /const ProfileMenu = \{/, "ProfileMenu object is missing in site/src/js/main.js");
assert.match(mainJs, /ProfileMenu\.init\(\);/, "ProfileMenu.init() is not called on DOMContentLoaded");
assert.match(mainJs, /isUiLoggedInHint\(\)/, "UI-only auth hint method is missing");
assert.match(mainJs, /UI hint only\. Never use this for authorization decisions\./, "Auth trust-boundary comment is missing");
assert.match(mainJs, /window\.addEventListener\('snappinquiz:auth-changed', \(\) => this\.updateAuthUI\(\)\)/, "Auth change listener is missing");
assert.match(mainJs, /trigger\.addEventListener\('click', \(event\) => \{\s*event\.stopPropagation\(\);\s*this\.updateAuthUI\(\);/s, "Profile trigger does not refresh auth UI state before opening");
assert.match(mainJs, /querySelectorAll\('\[data-auth-signup\]'\)/, "Profile auth UI update does not handle signup button visibility");

const syncScript = fs.readFileSync(path.join(rootDir, "scripts/sync-static-to-public.mjs"), "utf8");
assert.match(syncScript, /const LOCALES = \["de", "en"\];/, "sync script should define localized static builds");
assert.match(syncScript, /const siteDir = path\.join\(rootDir, "site"\);/, "sync script must source static files from site/");
assert.match(syncScript, /path\.join\(siteDir, item\)/, "sync script is not copying static items from site/");
assert.match(syncScript, /"impressum"/, "sync script should include impressum in static items");
assert.match(syncScript, /"datenschutzerklarung"/, "sync script should include datenschutzerklarung in static items");
assert.match(syncScript, /"faq"/, "sync script should include faq in static items");
assert.match(syncScript, /function escapeHtmlText\(value\)/, "sync script should escape translated text nodes");
assert.match(syncScript, /function escapeHtmlAttribute\(value\)/, "sync script should escape translated attribute values");
assert.match(syncScript, /escapeHtmlText\(translated\)/, "sync script should use escaped translated text output");
assert.match(syncScript, /escapeHtmlAttribute\(translated\)/, "sync script should use escaped translated attribute output");
assert.match(syncScript, /function copyLocalizedItem\(item, locale(?:,\s*targetRoot\s*=\s*publicDir)?\)/, "sync script should generate locale-specific static items");
assert.match(syncScript, /@component:profile-menu/, "sync script must render profile-menu component");
assert.match(syncScript, /@component:footer-standard/, "sync script must render footer-standard component");

const { syncStaticToPublic } = await import(pathToFileURL(path.join(rootDir, "scripts/sync-static-to-public.mjs")).href);
syncStaticToPublic();
const localizedStaticEn = fs.readFileSync(path.join(rootDir, "public/en/index.html"), "utf8");
const localizedStaticDe = fs.readFileSync(path.join(rootDir, "public/de/index.html"), "utf8");
const localizedImpressumEn = fs.readFileSync(path.join(rootDir, "public/en/impressum/index.html"), "utf8");
const localizedPrivacyEn = fs.readFileSync(path.join(rootDir, "public/en/datenschutzerklarung/index.html"), "utf8");
const localizedFaqEn = fs.readFileSync(path.join(rootDir, "public/en/faq/index.html"), "utf8");
assert.match(localizedStaticEn, /<html[^>]*lang="en"/i, "public/en/index.html should declare English locale");
assert.match(localizedStaticEn, /data-i18n="nav\.courses">Courses</, "public/en/index.html should include translated English navigation labels");
assert.match(localizedStaticDe, /<html[^>]*lang="de"/i, "public/de/index.html should declare German locale");
assert.match(localizedImpressumEn, /SnappinQuiz - Imprint/, "public/en/impressum/index.html should localize page title");
assert.match(localizedImpressumEn, /Represented by:/, "public/en/impressum/index.html should localize legal labels");
assert.match(localizedImpressumEn, /VAT ID:/, "public/en/impressum/index.html should localize tax identifier label");
assert.match(localizedImpressumEn, /Liability for Links:/, "public/en/impressum/index.html should localize legal section labels");
assert.doesNotMatch(localizedImpressumEn, /Vertreten durch:|Umsatzsteuer-ID:|Haftungsausschluss/u, "public/en/impressum/index.html should not keep untranslated German legal labels");
assert.match(localizedPrivacyEn, /SnappinQuiz - Privacy Policy/, "public/en/datenschutzerklarung/index.html should localize page title");
assert.match(localizedPrivacyEn, /Data Protection at a Glance/, "public/en/datenschutzerklarung/index.html should localize hero subtitle");
assert.match(localizedPrivacyEn, /The following information provides a simple overview/, "public/en/datenschutzerklarung/index.html should localize privacy intro text");
assert.match(localizedPrivacyEn, /General Information and Mandatory Information/, "public/en/datenschutzerklarung/index.html should localize major section headings");
assert.match(localizedPrivacyEn, /Google reCAPTCHA/, "public/en/datenschutzerklarung/index.html should keep plugin section available");
assert.match(localizedPrivacyEn, /We host the content of our website with the following provider:/, "public/en/datenschutzerklarung/index.html should localize hosting intro");
assert.match(localizedPrivacyEn, /The use of DomainFactory is based on Art\. 6\(1\)\(f\) GDPR\./, "public/en/datenschutzerklarung/index.html should localize DomainFactory legal basis");
assert.match(localizedPrivacyEn, /The use of Google Fonts is based on Art\. 6\(1\)\(f\) GDPR\./, "public/en/datenschutzerklarung/index.html should localize Google Fonts legal basis");
assert.match(localizedPrivacyEn, /The use of Google reCAPTCHA is based on Art\. 6\(1\)\(f\) GDPR\./, "public/en/datenschutzerklarung/index.html should localize reCAPTCHA legal basis");
assert.doesNotMatch(localizedPrivacyEn, /Datenschutz auf einen Blick/u, "public/en/datenschutzerklarung/index.html should not keep untranslated hero subtitle");
assert.doesNotMatch(localizedPrivacyEn, /Die folgenden Hinweise|Die Datenverarbeitung auf dieser Website/u, "public/en/datenschutzerklarung/index.html should not keep untranslated German body text");
assert.doesNotMatch(localizedPrivacyEn, /Wir hosten die Inhalte unserer Website bei folgendem Anbieter:/u, "public/en/datenschutzerklarung/index.html should not keep untranslated hosting intro");
assert.doesNotMatch(localizedPrivacyEn, /Die Verwendung von DomainFactory erfolgt auf Grundlage/u, "public/en/datenschutzerklarung/index.html should not keep untranslated DomainFactory legal basis");
assert.doesNotMatch(localizedPrivacyEn, /Die Nutzung von Google Fonts erfolgt auf Grundlage/u, "public/en/datenschutzerklarung/index.html should not keep untranslated Google Fonts legal basis");
assert.doesNotMatch(localizedPrivacyEn, /Die Nutzung von Google reCAPTCHA erfolgt auf Grundlage/u, "public/en/datenschutzerklarung/index.html should not keep untranslated reCAPTCHA legal basis");
assert.match(localizedFaqEn, /SnappinQuiz - FAQ/, "public/en/faq/index.html should localize page title");
assert.match(localizedFaqEn, /Frequently Asked Questions/, "public/en/faq/index.html should localize FAQ heading");
assert.match(localizedFaqEn, /What is the purpose of this app\?/, "public/en/faq/index.html should localize FAQ questions");
assert.match(localizedFaqEn, /Yes, the app is free\./, "public/en/faq/index.html should localize FAQ answers");
assert.doesNotMatch(localizedFaqEn, /Häufig gestellte Fragen|Was ist der Sinn dieser App\?/u, "public/en/faq/index.html should not keep untranslated German FAQ text");

const profileMenuComponent = fs.readFileSync(path.join(rootDir, "site/components/profile-menu.html"), "utf8");
assert.match(profileMenuComponent, /<div class="flex items-center(?:\s+gap-2)?">/, "profile-menu component should be always visible in header");
assert.match(profileMenuComponent, /data-profile-menu/, "profile-menu component is missing data-profile-menu");
assert.match(profileMenuComponent, /data-auth-profile-menu/, "profile-menu component should expose a dedicated logged-in wrapper hook");
assert.match(profileMenuComponent, /data-profile-trigger/, "profile-menu component is missing data-profile-trigger");
assert.match(profileMenuComponent, /data-profile-dropdown/, "profile-menu component is missing data-profile-dropdown");
assert.match(profileMenuComponent, /data-settings-dropdown-menu/, "profile-menu component is missing data-settings-dropdown-menu");
assert.match(profileMenuComponent, /data-settings-dropdown-trigger/, "profile-menu component is missing data-settings-dropdown-trigger");
assert.match(profileMenuComponent, /data-settings-dropdown-trigger[^>]*aria-labelledby="settings-trigger-label"/, "profile-menu settings trigger should expose an accessible icon-only label reference");
assert.match(profileMenuComponent, /id="settings-trigger-label"[^>]*data-i18n="profil-einstellungen"/, "profile-menu settings trigger label should be localizable");
assert.match(profileMenuComponent, /data-settings-dropdown-trigger[^>]*btn-neutral/, "profile-menu settings trigger should reuse shared neutral button styling");
assert.match(profileMenuComponent, /data-settings-dropdown/, "profile-menu component is missing data-settings-dropdown");
assert.match(profileMenuComponent, /data-settings-dropdown[^>]*w-\[calc\(100vw-1rem\)\][^>]*sm:w-80/, "profile-menu settings dropdown should support tiny screens and a readable panel width");
assert.match(profileMenuComponent, /data-i18n="profil-einstellungen"/, "profile-menu settings trigger should expose an i18n hook");
assert.match(profileMenuComponent, /data-i18n="alle einstellungen"/, "profile-menu settings heading should expose an i18n hook");
assert.match(profileMenuComponent, /data-theme-toggle/, "profile-menu component is missing data-theme-toggle");
assert.match(profileMenuComponent, /data-theme-toggle[^>]*aria-pressed="false"/, "profile-menu theme toggle should expose an initial accessibility state");
assert.match(profileMenuComponent, /data-theme-switch-track/, "profile-menu theme toggle should include a switch track");
assert.match(profileMenuComponent, /data-theme-switch-thumb/, "profile-menu theme toggle should include a switch thumb");
assert.match(profileMenuComponent, /data-theme-switch-icon="dark"/, "profile-menu theme toggle should include a dedicated dark moon icon");
assert.match(profileMenuComponent, /data-lang-toggle/, "profile-menu component is missing data-lang-toggle");
assert.match(profileMenuComponent, /data-settings-dropdown-trigger[^>]*min-h-\[44px\]/, "profile-menu settings trigger should preserve a 44px minimum touch target");
assert.match(profileMenuComponent, /data-settings-dropdown-trigger[^>]*min-w-\[44px\]/, "profile-menu settings trigger should preserve a 44px minimum touch target width");
assert.match(profileMenuComponent, /data-profile-trigger[^>]*min-h-\[44px\]/, "profile-menu profile trigger should preserve a 44px minimum touch target");
assert.match(profileMenuComponent, /data-auth-login/, "profile-menu component is missing data-auth-login");
assert.match(profileMenuComponent, /href="profile-mockup\/login\/"[^>]*btn-neutral/, "profile-menu login action should reuse shared neutral button styling");
assert.match(profileMenuComponent, /data-auth-profile/, "profile-menu component is missing data-auth-profile");
assert.match(profileMenuComponent, /data-auth-signup/, "profile-menu component is missing data-auth-signup");
assert.match(profileMenuComponent, /space-component-panel/, "profile-menu component should use shared panel spacing");
assert.match(profileMenuComponent, /space-component-item/, "profile-menu component should use shared item spacing");
assert.match(profileMenuComponent, /from-primary-500 to-accent-500/, "signup action should use shared gradient CTA styling");
assert.match(
  profileMenuComponent,
  /Alle Einstellungen[\s\S]*data-theme-toggle[\s\S]*data-lang-toggle/s,
  "settings dropdown order should be all settings, theme toggle, then language"
);
assert.doesNotMatch(profileMenuComponent, />Settings</, "profile-menu settings trigger should not render visible Settings text");

const footerStandardComponent = fs.readFileSync(path.join(rootDir, "site/components/footer-standard.html"), "utf8");
const footerLegalLinks = extractLegalLinksSection(footerStandardComponent);
const footerProductLinks = extractFooterLinksSection(footerStandardComponent, "Produkt");
const footerCompanyLinks = extractFooterLinksSection(footerStandardComponent, "Unternehmen");
assert.match(footerStandardComponent, /<footer class="bg-cyber-darker/, "footer-standard component markup is missing");
assert.match(footerStandardComponent, /&copy; 2026 SnappinQuiz\. Alle Rechte vorbehalten\./, "footer-standard component copyright text is invalid");
assert.match(footerStandardComponent, /space-section-sm/, "footer-standard component should use shared section spacing");
assert.equal(countListEntries(footerProductLinks), 3, "footer-standard product links should contain exactly 3 entries");
assert.equal(countListEntries(footerCompanyLinks), 3, "footer-standard company links should contain exactly 3 entries");
assert.equal(countListEntries(footerLegalLinks), 5, "footer-standard legal links should contain exactly 5 entries");
assert.match(footerProductLinks, /href="courses\/"[^>]*>Kurse</, "footer-standard product links should route Courses to courses/");
assert.match(footerProductLinks, /href="app\/"[^>]*>SnappinQuiz App</, "footer-standard product links should route SnappinQuiz App to app/");
assert.match(footerProductLinks, /href="pricing\/"[^>]*>Preise</, "footer-standard product links should route pricing to pricing/");
assert.doesNotMatch(footerProductLinks, /href="business\/"[^>]*>Business</, "footer-standard product links should not include Business");
assert.doesNotMatch(footerStandardComponent, /href="#"/, "footer-standard should not contain dead placeholder links");
assert.match(footerCompanyLinks, /href="about-us\/"[^>]*>Über uns</, "footer-standard company links should include About us");
assert.match(footerCompanyLinks, /href="blog\/"[^>]*>Blog</, "footer-standard company links should include blog");
assert.match(footerCompanyLinks, /href="business\/"[^>]*>Kontakt</, "footer-standard company links should route Contact to business/");
assert.doesNotMatch(footerCompanyLinks, />Karriere<|>Careers</u, "footer-standard company links should not include careers");
assert.match(footerLegalLinks, /href="datenschutzerklarung\/"/, "footer-standard legal links should contain privacy page");
assert.match(footerLegalLinks, /href="impressum\/"/, "footer-standard legal links should contain impressum page");
assert.match(footerLegalLinks, /href="widerrufsbelehrung\/"/, "footer-standard legal links should contain cancellation policy page");
assert.match(footerLegalLinks, /href="agb\/"/, "footer-standard legal links should contain AGB page");
assert.match(footerLegalLinks, /href="faq\/"/, "footer-standard legal links should contain FAQ page");
assert.doesNotMatch(footerLegalLinks, />Cookie-Einstellungen</u, "footer-standard legal links should not include placeholder pages");
assert.match(footerStandardComponent, /<span>\s*Ihr Partner:\s*<\/span>/, "footer-standard should include a non-clickable partner prefix");
const footerToowoxxAnchorMatch = footerStandardComponent.match(/<a[^>]*href="https:\/\/toowoxx\.de\/"[^>]*>\s*toowoxx\.de\s*<\/a>/);
assert.ok(footerToowoxxAnchorMatch, "footer-standard should include the external partner link");
const footerToowoxxAnchor = footerToowoxxAnchorMatch[0];
assert.match(footerToowoxxAnchor, /target="_blank"/, "footer-standard external partner link should open in new tab");
assert.match(footerToowoxxAnchor, /rel="noopener noreferrer"/, "footer-standard external partner link should include noopener noreferrer");
assert.match(footerStandardComponent, /rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2/, "footer-standard inline links should provide explicit keyboard focus styling");
assert.doesNotMatch(footerStandardComponent, /focus-visible:outline-primary-400/, "footer-standard should avoid hardcoded outline colors for high-contrast compatibility");

const indexHtml = fs.readFileSync(path.join(rootDir, "site/index.html"), "utf8");
assert.match(indexHtml, /@component:footer-standard/, "site/index.html should render the shared footer component placeholder");
assert.doesNotMatch(indexHtml, /Vertraut von führenden Unternehmen/u, "site/index.html should remove trust badge claims");
assert.doesNotMatch(indexHtml, /Nutzer weltweit|Erfolgsquote|App Store Rating/u, "site/index.html should remove top-level vanity metrics");
assert.doesNotMatch(indexHtml, /Was unsere Kunden sagen|TESTIMONIALS|TechCorp GmbH|SecureBank AG/u, "site/index.html should remove testimonial examples");
assert.doesNotMatch(indexHtml, /grid grid-cols-2 md:grid-cols-4 gap-8/u, "site/index.html should not render the removed top-level stats grid");
assert.doesNotMatch(indexHtml, /space-overline">TESTIMONIALS</u, "site/index.html should not render the removed testimonials section");

const localizedIndexLegalLinks = extractLegalLinksSection(localizedStaticDe);
const localizedIndexProductLinks = extractFooterLinksSection(localizedStaticDe, "Produkt");
const localizedIndexCompanyLinks = extractFooterLinksSection(localizedStaticDe, "Unternehmen");
assert.equal(countListEntries(localizedIndexProductLinks), 3, "public/de/index.html product footer should contain exactly 3 links");
assert.equal(countListEntries(localizedIndexCompanyLinks), 3, "public/de/index.html company footer should contain exactly 3 links");
assert.equal(countListEntries(localizedIndexLegalLinks), 5, "public/de/index.html legal footer should contain exactly 5 links");
assert.match(localizedIndexProductLinks, /href="courses\/"[^>]*>Kurse</, "public/de/index.html product footer should include courses");
assert.match(localizedIndexProductLinks, /href="app\/"[^>]*>SnappinQuiz App</, "public/de/index.html product footer should include SnappinQuiz App");
assert.match(localizedIndexProductLinks, /href="pricing\/"[^>]*>Preise</, "public/de/index.html product footer should include pricing");
assert.match(localizedIndexCompanyLinks, /href="about-us\/"[^>]*>Über uns</, "public/de/index.html company footer should include About us");
assert.match(localizedIndexCompanyLinks, /href="blog\/"[^>]*>Blog</, "public/de/index.html company footer should include blog");
assert.match(localizedIndexCompanyLinks, /href="business\/"[^>]*>Kontakt</, "public/de/index.html company footer should include contact");
assert.match(localizedIndexLegalLinks, /href="datenschutzerklarung\/"/, "public/de/index.html legal footer should contain privacy");
assert.match(localizedIndexLegalLinks, /href="impressum\/"/, "public/de/index.html legal footer should contain impressum");
assert.match(localizedIndexLegalLinks, /href="widerrufsbelehrung\/"/, "public/de/index.html legal footer should contain cancellation policy");
assert.match(localizedIndexLegalLinks, /href="agb\/"/, "public/de/index.html legal footer should contain AGB");
assert.match(localizedIndexLegalLinks, /href="faq\/"/, "public/de/index.html legal footer should contain FAQ");
const localizedIndexLegalLinksEn = extractFooterLinksSection(localizedStaticEn, "Legal");
const localizedIndexProductLinksEn = extractFooterLinksSection(localizedStaticEn, "Product");
const localizedIndexCompanyLinksEn = extractFooterLinksSection(localizedStaticEn, "Company");
assert.equal(countListEntries(localizedIndexProductLinksEn), 3, "public/en/index.html product footer should contain exactly 3 links");
assert.equal(countListEntries(localizedIndexCompanyLinksEn), 3, "public/en/index.html company footer should contain exactly 3 links");
assert.equal(countListEntries(localizedIndexLegalLinksEn), 5, "public/en/index.html legal footer should contain exactly 5 links");
assert.doesNotMatch(localizedStaticDe, /@component:footer-standard/u, "public/de/index.html should not contain unresolved footer component placeholder");
assert.doesNotMatch(localizedStaticEn, /@component:footer-standard/u, "public/en/index.html should not contain unresolved footer component placeholder");
const spacingCss = fs.readFileSync(path.join(rootDir, "site/src/css/spacing.css"), "utf8");
assert.match(spacingCss, /--space-section-lg/, "spacing token file is missing section spacing variables");
assert.match(spacingCss, /\.space-section-hero/, "spacing token file is missing hero spacing utility");

const packageJson = JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8"));
assert.match(packageJson.scripts["serve:static"], /sync-static-to-public\.mjs/, "serve:static must sync public files first");
assert.match(packageJson.scripts["serve:static"], /serve public/, "serve:static must serve from public/");

const dockerCompose = fs.readFileSync(path.join(rootDir, "docker-compose.yml"), "utf8");
assert.match(dockerCompose, /pnpm install --frozen-lockfile/, "docker-compose must use frozen lockfile installs");
assert.doesNotMatch(dockerCompose, /--no-frozen-lockfile/, "docker-compose must not disable frozen lockfile");

const deployWorkflow = fs.readFileSync(path.join(rootDir, ".github/workflows/deploy-public-pages.yml"), "utf8");
assert.match(deployWorkflow, /node scripts\/sync-static-to-public\.mjs/, "deploy workflow must render site components before publish");

const middleware = fs.readFileSync(path.join(rootDir, "middleware.js"), "utf8");
assert.match(middleware, /const locales = \["de", "en"\];/, "middleware should define de/en locales");
assert.match(middleware, /export function middleware\(request\)/, "middleware function is missing");
assert.match(middleware, /matcher:\s*\["\/\(\(\?!_next\|api\|\.\*\\\\\.\.\*\)\.\*\)"\]/, "middleware matcher should skip static assets and internal routes");

const dictionariesLoader = fs.readFileSync(path.join(rootDir, "app/[lang]/dictionaries.js"), "utf8");
assert.match(dictionariesLoader, /export const locales = \["de", "en"\];/, "dictionary loader should export supported locales");
assert.match(dictionariesLoader, /export async function getDictionary\(locale\)/, "dictionary loader must provide getDictionary");

const localizedRoute = fs.readFileSync(path.join(rootDir, "app/[lang]/[[...slug]]/route.js"), "utf8");
assert.match(localizedRoute, /export async function GET\(_request, \{ params \}\)/, "localized route handler is missing");
const publicRoutesMatch = localizedRoute.match(/const PUBLIC_ROUTES = new Set\(\[([^\]]+)\]\);/);
assert.ok(publicRoutesMatch, "localized route should declare a PUBLIC_ROUTES allowlist");
const declaredPublicRoutes = publicRoutesMatch[1].split(",").map((value) => value.trim().replace(/^"|"$/g, ""));
for (const expectedRoute of ["", "app", "business", "courses", "blog", "impressum", "datenschutzerklarung", "widerrufsbelehrung", "agb", "faq"]) {
  assert.equal(declaredPublicRoutes.includes(expectedRoute), true, `localized route allowlist should include '${expectedRoute}'`);
}
assert.match(localizedRoute, /function escapeHtmlText\(value\)/, "localized route should escape translated text nodes");
assert.match(localizedRoute, /function escapeHtmlAttribute\(value\)/, "localized route should escape translated attribute values");
assert.match(localizedRoute, /escapeHtmlText\(translated\)/, "localized route should use escaped translated text output");
assert.match(localizedRoute, /escapeHtmlAttribute\(translated\)/, "localized route should use escaped translated attribute output");
assert.match(localizedRoute, /renderComponents\(rawHtml\)/, "localized route should render shared components");
assert.match(localizedRoute, /localizeAndTranslateHtml\(htmlWithComponents, locale, dictionary\)/, "localized route should localize and translate HTML output");
assert.match(localizedRoute, /"x-content-type-options": "nosniff"/, "localized route should set nosniff header");
assert.match(localizedRoute, /"x-frame-options": "DENY"/, "localized route should set frame deny header");

const enDictionary = JSON.parse(fs.readFileSync(path.join(rootDir, "app/[lang]/dictionaries/en.json"), "utf8"));
assert.ok(enDictionary.phrases && Object.keys(enDictionary.phrases).length > 0, "English dictionary phrases should not be empty");
assert.equal(enDictionary.phrases["lerne cybersecurity einfach und flexibel"], "Learn cybersecurity easily and flexibly", "English dictionary should include app hero translation");

console.log("Profile menu checks passed.");

