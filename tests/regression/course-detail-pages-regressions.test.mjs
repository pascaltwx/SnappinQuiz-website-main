import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const rootDir = process.cwd();
const routeFilePath = path.join(rootDir, "app", "[lang]", "[[...slug]]", "route.js");
const routeFile = fs.readFileSync(routeFilePath, "utf8");
const coursesIndexPath = path.join(rootDir, "site", "courses", "index.html");
const coursesIndexHtml = fs.readFileSync(coursesIndexPath, "utf8");
const contentLibraryCssPath = path.join(rootDir, "site", "src", "css", "content-library.css");
const contentLibraryCss = fs.readFileSync(contentLibraryCssPath, "utf8");
const spacingCssPath = path.join(rootDir, "site", "src", "css", "spacing.css");
const spacingCss = fs.readFileSync(spacingCssPath, "utf8");
const enDictionaryPath = path.join(rootDir, "app", "[lang]", "dictionaries", "en.json");
const enDictionary = JSON.parse(fs.readFileSync(enDictionaryPath, "utf8"));
const enPhrases = enDictionary.phrases || {};
const chapterPagePath = path.join(rootDir, "site", "courses", "chapter", "index.html");
const quizPagePath = path.join(rootDir, "site", "courses", "quiz", "index.html");
const quizPlayPagePath = path.join(rootDir, "site", "courses", "quiz", "play", "index.html");
const quizReviewPagePath = path.join(rootDir, "site", "courses", "quiz", "review", "index.html");
const chapterScriptPath = path.join(rootDir, "site", "src", "js", "course-chapters.js");
const chapterScript = fs.readFileSync(chapterScriptPath, "utf8");
const syncScriptPath = path.join(rootDir, "scripts", "sync-static-to-public.mjs");
const syncScript = fs.readFileSync(syncScriptPath, "utf8");
const courseDetailHeroComponentPath = path.join(rootDir, "site", "components", "page-hero-centered.html");
const courseHeroTitlesPath = path.join(rootDir, "app", "shared", "course-detail-hero-titles.json");
const courseDetailQuizComponentPath = path.join(rootDir, "site", "components", "course-detail-quiz.html");
const courseQuizTitlesPath = path.join(rootDir, "app", "shared", "course-detail-quiz-titles.json");

function normalizeTranslationLookupKey(value) {
  return (value || "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss");
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const courseHeroImageBySlug = {
  "it-sicherheit-grundlagen": "course-it-security-basics.png",
  "phishing-awareness-pro": "course-phishing-awareness-pro.png",
  "dsgvo-compliance": "course-dsgvo-compliance.png",
  "social-engineering-abwehr": "course-social-engineering-defense.png",
  "sicheres-home-office": "course-secure-home-office.png",
  "ki-betrug-und-deepfakes": "course-ai-fraud-deepfakes.png",
};
const courseSlugs = fs
  .readdirSync(path.join(rootDir, "site", "courses"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !["chapter", "quiz"].includes(entry.name))
  .map((entry) => entry.name)
  .sort();
assert.equal(fs.existsSync(courseHeroTitlesPath), true, "shared course hero title map should exist");
const courseHeroFallbackTitles = JSON.parse(fs.readFileSync(courseHeroTitlesPath, "utf8"));

for (const slug of courseSlugs) {
  assert.equal(
    typeof courseHeroImageBySlug[slug],
    "string",
    `course hero image map should include ${slug}`
  );
  assert.equal(
    fs.existsSync(path.join(rootDir, "site", "assets", "images", "content", courseHeroImageBySlug[slug])),
    true,
    `course hero image asset should exist for ${slug}`
  );
  assert.match(
    routeFile,
    new RegExp(`"courses/${slug}"`),
    `public route allowlist should include course detail route courses/${slug}`
  );
}
assert.match(routeFile, /"courses\/chapter"/, "public route allowlist should include the shared chapter detail route");
assert.match(routeFile, /"courses\/quiz"/, "public route allowlist should include the shared quiz intro route");
assert.match(routeFile, /"courses\/quiz\/play"/, "public route allowlist should include the shared quiz play route");
assert.match(routeFile, /"courses\/quiz\/review"/, "public route allowlist should include the shared quiz review route");
assert.match(routeFile, /@component:page-hero-centered/, "localized route renderer should include the reusable course detail hero component");
assert.match(syncScript, /@component:page-hero-centered/, "static sync renderer should include the reusable course detail hero component");
assert.match(routeFile, /@component:course-detail-hero/, "localized route renderer should keep backward-compatible legacy course hero token support");
assert.match(syncScript, /@component:course-detail-hero/, "static sync renderer should keep backward-compatible legacy course hero token support");
assert.match(routeFile, /@component:course-detail-quiz/, "localized route renderer should include the reusable course detail quiz component");
assert.match(syncScript, /@component:course-detail-quiz/, "static sync renderer should include the reusable course detail quiz component");
assert.match(routeFile, /course-detail-hero-titles\.json/, "localized route renderer should load shared course hero title map");
assert.match(syncScript, /course-detail-hero-titles\.json/, "static sync renderer should load shared course hero title map");
assert.match(routeFile, /course-detail-quiz-titles\.json/, "localized route renderer should load shared course quiz title map");
assert.match(syncScript, /course-detail-quiz-titles\.json/, "static sync renderer should load shared course quiz title map");
for (const slug of courseSlugs) {
  assert.equal(typeof courseHeroFallbackTitles[slug], "string", `shared course hero title map should include ${slug}`);
  assert.ok(courseHeroFallbackTitles[slug].length > 0, `shared course hero title map should provide non-empty title for ${slug}`);
}
for (const [slug, fallbackTitle] of Object.entries(courseHeroFallbackTitles)) {
  assert.equal(typeof fallbackTitle, "string", `shared course hero title map should provide a title for ${slug}`);
  assert.ok(fallbackTitle.length > 0, `shared course hero title map should provide a non-empty title for ${slug}`);
}
assert.equal(fs.existsSync(courseDetailHeroComponentPath), true, "shared course detail hero component should exist");
const courseDetailHeroComponent = fs.readFileSync(courseDetailHeroComponentPath, "utf8");
assert.match(
  courseDetailHeroComponent,
  /\{\{HERO_TITLE_ATTRS\}\}/,
  "shared course detail hero component should allow runtime title attributes"
);
assert.match(
  courseDetailHeroComponent,
  /\{\{HERO_TITLE\}\}/,
  "shared course detail hero component should expose a title placeholder for page-specific fallback text"
);
assert.doesNotMatch(
  courseDetailHeroComponent,
  /<p class="text-xl text-gray-400 max-w-3xl mx-auto">/,
  "shared course detail hero component should not duplicate course descriptions"
);
assert.doesNotMatch(
  courseDetailHeroComponent,
  /\bpt-32\b|\bpb-14\b/,
  "shared course detail hero component should rely on spacing tokens without hardcoded hero padding overrides"
);
assert.equal(fs.existsSync(courseQuizTitlesPath), true, "shared course quiz title map should exist");
const courseQuizFallbackTitles = JSON.parse(fs.readFileSync(courseQuizTitlesPath, "utf8"));
for (const slug of courseSlugs) {
  assert.equal(typeof courseQuizFallbackTitles[slug], "string", `shared course quiz title map should include ${slug}`);
  assert.ok(courseQuizFallbackTitles[slug].length > 0, `shared course quiz title map should provide non-empty title for ${slug}`);
}
assert.equal(fs.existsSync(courseDetailQuizComponentPath), true, "shared course detail quiz component should exist");
const courseDetailQuizComponent = fs.readFileSync(courseDetailQuizComponentPath, "utf8");
assert.match(
  courseDetailQuizComponent,
  /data-course-quiz-title/,
  "shared course detail quiz component should include a quiz title hook"
);
assert.match(
  courseDetailQuizComponent,
  /\{\{QUIZ_TITLE\}\}/,
  "shared course detail quiz component should expose a title placeholder for course-specific fallback text"
);
assert.match(
  courseDetailQuizComponent,
  /class="flex flex-wrap items-start gap-3 sm:items-center sm:gap-4"/,
  "shared course detail quiz component should align title and cta cleanly across breakpoints"
);
assert.match(
  courseDetailQuizComponent,
  /data-course-quiz-section[^>]*\bspace-section-xs\b/,
  "shared course detail quiz component should use compact token spacing to keep quiz close to lesson content"
);
assert.doesNotMatch(
  courseDetailQuizComponent,
  /data-course-quiz-section[^>]*\bpb-12\b/,
  "shared course detail quiz component should avoid custom padding overrides when token spacing is used"
);
assert.match(
  courseDetailQuizComponent,
  /data-course-quiz-start[^>]*href="\{\{QUIZ_LINK\}\}"/,
  "shared course detail quiz component cta should expose a route placeholder for quiz intro navigation"
);
assert.match(
  courseDetailQuizComponent,
  /data-course-certificate-download/,
  "shared course detail quiz component should expose a certificate download button hook"
);
assert.match(
  courseDetailQuizComponent,
  /data-course-certificate-download[^>]*\bhidden\b/,
  "course detail certificate download button should start hidden until quiz is passed"
);
assert.doesNotMatch(courseDetailQuizComponent, /data-course-quiz-start[^>]*disabled/, "shared course detail quiz cta should be enabled");

const publicRoutesDeclarationMatch = routeFile.match(/const PUBLIC_ROUTES = new Set\(\[[\s\S]*?\]\);/);
const skipPrefixesDeclarationMatch = routeFile.match(/const SKIP_LOCALIZE_PREFIXES = \[[\s\S]*?\];/);
const localizeInternalUrlBlockMatch = routeFile.match(
  /function localizeInternalUrl\(value, locale\) \{[\s\S]*?\r?\n\}\r?\n\r?\nfunction localizeAndTranslateHtml/
);
assert.ok(publicRoutesDeclarationMatch, "route file should declare PUBLIC_ROUTES");
assert.ok(skipPrefixesDeclarationMatch, "route file should declare SKIP_LOCALIZE_PREFIXES");
assert.ok(localizeInternalUrlBlockMatch, "route file should define localizeInternalUrl helper");
const localizeInternalUrlSource = localizeInternalUrlBlockMatch[0].replace(/\r?\n\r?\nfunction localizeAndTranslateHtml$/, "");
const localizeInternalUrl = new Function(
  `${publicRoutesDeclarationMatch[0]}\n${skipPrefixesDeclarationMatch[0]}\n${localizeInternalUrlSource}\nreturn localizeInternalUrl;`
)();

assert.equal(
  localizeInternalUrl("courses/it-sicherheit-grundlagen/", "de"),
  "/de/courses/it-sicherheit-grundlagen",
  "relative course detail links should localize to locale-prefixed course detail routes"
);
assert.equal(
  localizeInternalUrl("courses/", "en"),
  "/en/courses",
  "relative course overview links should localize to locale-prefixed overview routes"
);
assert.equal(
  localizeInternalUrl("courses/chapter/?course=it-sicherheit-grundlagen&topic=password-sicherheit", "en"),
  "/en/courses/chapter?course=it-sicherheit-grundlagen&topic=password-sicherheit",
  "chapter detail links with query params should localize to locale-prefixed chapter routes"
);
assert.equal(
  localizeInternalUrl("courses/quiz/?course=it-sicherheit-grundlagen", "en"),
  "/en/courses/quiz?course=it-sicherheit-grundlagen",
  "quiz intro links with query params should localize to locale-prefixed quiz routes"
);
assert.equal(
  localizeInternalUrl("courses/quiz/play/?course=it-sicherheit-grundlagen&question=1", "en"),
  "/en/courses/quiz/play?course=it-sicherheit-grundlagen&question=1",
  "quiz play links with query params should localize to locale-prefixed quiz play routes"
);
assert.equal(
  localizeInternalUrl("courses/quiz/review/?course=it-sicherheit-grundlagen", "en"),
  "/en/courses/quiz/review?course=it-sicherheit-grundlagen",
  "quiz review links with query params should localize to locale-prefixed quiz review routes"
);

for (const slug of courseSlugs) {
  assert.match(
    coursesIndexHtml,
    new RegExp(`href="courses/${slug}/"`),
    `courses overview should link to courses/${slug}/`
  );

  const detailPath = path.join(rootDir, "site", "courses", slug, "index.html");
  assert.equal(fs.existsSync(detailPath), true, `detail page should exist for ${slug}`);
  const detailHtml = fs.readFileSync(detailPath, "utf8");

  assert.match(
    detailHtml,
    /<main[^>]*class="[^"]*\bcontent-library-page\b/,
    `detail page ${slug} should use shared content-library page styling`
  );
  assert.match(
    detailHtml,
    /data-course-detail-summary[^>]*content-library-entry-card[^>]*overflow-hidden/,
    `detail page ${slug} should expose a boxed summary area`
  );
  assert.match(
    detailHtml,
    /@component:page-hero-centered/,
    `detail page ${slug} should reuse the shared course detail hero component`
  );
  assert.match(
    detailHtml,
    /data-course-header-image/,
    `detail page ${slug} should expose a header image container`
  );
  assert.match(
    detailHtml,
    /data-course-detail-summary[\s\S]*grid gap-0 lg:grid-cols-2 items-stretch/,
    `detail page ${slug} should use the shared wide summary card layout`
  );
  assert.match(
    detailHtml,
    /content-library-entry-media min-h-\[220px\] sm:min-h-\[260px\] lg:min-h-full[\s\S]*data-course-header-image class="h-full min-h-\[220px\] sm:min-h-\[260px\]/,
    `detail page ${slug} should reduce header image height slightly on mobile while keeping the larger desktop treatment`
  );
  assert.match(
    detailHtml,
    /data-course-header-image[\s\S]*absolute top-4 left-4[\s\S]*content-library-entry-tag/,
    `detail page ${slug} should place the course tag in the image corner`
  );
  assert.doesNotMatch(
    detailHtml,
    /data-course-header-image[^"]*border-white\/10/,
    `detail page ${slug} should avoid the old hard image border utility`
  );
  assert.match(
    contentLibraryCss,
    new RegExp(`body\\[data-course-slug="${escapeRegExp(slug)}"\\]\\s+\\[data-course-header-image\\][\\s\\S]*${escapeRegExp(courseHeroImageBySlug[slug])}`),
    `detail page ${slug} should map the hero image container to a dedicated media asset`
  );
  assert.match(
    detailHtml,
    /data-course-topics/,
    `detail page ${slug} should expose a dynamic topic list container`
  );
  assert.match(
    detailHtml,
    new RegExp(`data-course-slug="${slug}"`),
    `detail page ${slug} should expose the course slug for chapter/topic hydration`
  );
  assert.match(
    detailHtml,
    /data-course-topics-count/,
    `detail page ${slug} should expose a topic count placeholder for dynamic hydration`
  );
  assert.match(
    detailHtml,
    /data-course-total-duration/,
    `detail page ${slug} should expose a duration placeholder for dynamic hydration`
  );
  assert.match(
    detailHtml,
    /data-course-expand-all/,
    `detail page ${slug} should expose an expand-all lessons control`
  );
  assert.match(
    detailHtml,
    /data-course-expand-all-chevron/,
    `detail page ${slug} expand-all control should expose a chevron indicator`
  );
  assert.match(
    detailHtml,
    /src\/js\/course-chapters\.js/,
    `detail page ${slug} should include shared chapter/topic behavior script`
  );
  assert.doesNotMatch(
    detailHtml,
    /<section[^>]*space-section-hero[\s\S]*?<p class="text-xl text-gray-400 max-w-3xl mx-auto">/,
    `detail page ${slug} hero should not duplicate the course description text`
  );
  assert.match(
    detailHtml,
    /data-course-noscript-fallback/,
    `detail page ${slug} should provide a no-script fallback topic entry`
  );
  assert.match(
    detailHtml,
    /@component:course-detail-quiz/,
    `detail page ${slug} should reuse the shared course detail quiz component`
  );
  assert.doesNotMatch(
    detailHtml,
    /space-section-sm py-10/,
    `detail page ${slug} summary section should avoid hardcoded vertical padding utilities`
  );
  assert.doesNotMatch(
    detailHtml,
    /space-section-sm py-8/,
    `detail page ${slug} lessons section should avoid hardcoded vertical padding utilities`
  );
}

assert.equal(fs.existsSync(chapterPagePath), true, "shared chapter detail page should exist under courses/chapter");
const chapterPageHtml = fs.readFileSync(chapterPagePath, "utf8");
assert.match(chapterPageHtml, /data-course-chapter-page/, "chapter detail page should expose a chapter page root");
assert.match(chapterPageHtml, /data-course-back-link/, "chapter detail page should expose a link back to course overview");
assert.match(chapterPageHtml, /data-course-prev-link/, "chapter detail page should expose a previous chapter control");
assert.match(chapterPageHtml, /data-course-next-link/, "chapter detail page should expose a next chapter control");
assert.match(
  chapterPageHtml,
  /data-course-prev-link[\s\S]*aria-disabled="true"/,
  "chapter detail page previous control should start disabled before chapter hydration"
);
assert.match(
  chapterPageHtml,
  /data-course-prev-link[^>]*tabindex="-1"/,
  "chapter detail page previous control should be removed from tab order while disabled"
);
assert.match(
  chapterPageHtml,
  /data-course-next-link[\s\S]*aria-disabled="true"/,
  "chapter detail page next control should start disabled before chapter hydration"
);
assert.match(
  chapterPageHtml,
  /data-course-next-link[^>]*tabindex="-1"/,
  "chapter detail page next control should be removed from tab order while disabled"
);
assert.doesNotMatch(
  chapterPageHtml,
  /data-course-prev-link[^>]*href="#"/,
  "chapter detail page previous control should not expose a placeholder href while disabled"
);
assert.doesNotMatch(
  chapterPageHtml,
  /data-course-next-link[^>]*href="#"/,
  "chapter detail page next control should not expose a placeholder href while disabled"
);
assert.match(
  chapterPageHtml,
  /data-course-prev-link[\s\S]*>\s*Zurück\s*<\/a>/,
  "chapter detail page previous control should expose fallback accessible text"
);
assert.match(
  chapterPageHtml,
  /data-course-next-link[\s\S]*>\s*Nächstes Kapitel\s*<\/a>/,
  "chapter detail page next control should expose fallback accessible text"
);
assert.doesNotMatch(chapterPageHtml, /data-course-chapter-success/, "chapter detail page should not render an unused completion bubble");
assert.match(chapterPageHtml, /src\/js\/course-chapters\.js/, "chapter detail page should include shared chapter/topic behavior script");
assert.match(chapterPageHtml, /<noscript>/, "chapter detail page should provide no-script fallback content");

assert.equal(fs.existsSync(quizPagePath), true, "shared quiz intro page should exist under courses/quiz");
const quizPageHtml = fs.readFileSync(quizPagePath, "utf8");
assert.match(quizPageHtml, /data-course-quiz-page/, "quiz intro page should expose a quiz page root");
assert.match(quizPageHtml, /data-course-quiz-title/, "quiz intro page should expose a quiz title hook");
assert.match(quizPageHtml, /data-course-quiz-eyebrow/, "quiz intro page should expose a quiz intro eyebrow hook");
assert.match(quizPageHtml, /data-course-quiz-highlights-title/, "quiz intro page should expose a quiz highlights title hook");
assert.match(quizPageHtml, /data-course-quiz-intro/, "quiz intro page should expose a quiz intro hook");
assert.match(quizPageHtml, /data-course-quiz-meta/, "quiz intro page should expose a quiz metadata list hook");
assert.match(quizPageHtml, /data-course-quiz-status/, "quiz intro page should expose quiz availability hint copy");
assert.match(quizPageHtml, /data-course-quiz-back-link/, "quiz intro page should expose a back control");
assert.match(
  quizPageHtml,
  /\.nav-blur\s*\{[^}]*padding-top:\s*env\(safe-area-inset-top,\s*0px\);/,
  "quiz intro page should include a safe-area top fallback in nav styles"
);
assert.match(
  quizPageHtml,
  /Pr&uuml;fe dein Wissen mit praxisnahen Fragen\./,
  "quiz intro page should provide meaningful non-JS fallback intro copy"
);
assert.match(quizPageHtml, /Anzahl Fragen/, "quiz intro page should provide fallback metadata for question count");
assert.match(quizPageHtml, /Gesch&auml;tzte Dauer/, "quiz intro page should provide fallback metadata for time limit");
assert.match(quizPageHtml, /Zum Bestehen/, "quiz intro page should provide fallback metadata for pass threshold");
assert.match(
  quizPageHtml,
  /data-course-quiz-start-button[^>]*href="courses\/quiz\/play\/"/,
  "quiz intro page should expose a start button control"
);
assert.doesNotMatch(quizPageHtml, /data-course-quiz-start-button[^>]*disabled/, "quiz intro start button should be enabled");
assert.doesNotMatch(quizPageHtml, /data-course-quiz-start-button[^>]*aria-disabled="true"/, "quiz intro start button should not expose disabled semantics");
assert.match(quizPageHtml, /src\/js\/course-chapters\.js/, "quiz intro page should include shared chapter/topic behavior script");

assert.equal(fs.existsSync(quizPlayPagePath), true, "shared quiz play page should exist under courses/quiz/play");
const quizPlayPageHtml = fs.readFileSync(quizPlayPagePath, "utf8");
assert.match(quizPlayPageHtml, /data-course-quiz-play-page/, "quiz play page should expose a quiz play root");
assert.match(quizPlayPageHtml, /data-course-quiz-play-title/, "quiz play page should expose a quiz play title hook");
assert.match(quizPlayPageHtml, /data-course-quiz-play-back-link/, "quiz play page should expose a back link to intro");
assert.match(quizPlayPageHtml, /id="mobile-menu-btn"/, "quiz play page should include mobile menu trigger for nav parity");
assert.match(quizPlayPageHtml, /id="mobile-menu"/, "quiz play page should include mobile menu container for nav parity");
assert.match(
  quizPlayPageHtml,
  /\.nav-blur\s*\{[^}]*padding-top:\s*env\(safe-area-inset-top,\s*0px\);/,
  "quiz play page should include a safe-area top fallback in nav styles"
);
assert.match(quizPlayPageHtml, /\.nav-login-fixed\s*\{/, "quiz play page should define login control width helper for header parity");
assert.match(quizPlayPageHtml, /\.nav-lang-fixed\s*\{/, "quiz play page should define language control width helper for header parity");
assert.match(quizPlayPageHtml, /data-course-quiz-question-tabs-nav/, "quiz play page should expose question tab navigation hook");
assert.match(quizPlayPageHtml, /data-course-quiz-question-tabs/, "quiz play page should expose question tab hooks");
assert.match(quizPlayPageHtml, /data-course-quiz-play-progress/, "quiz play page should expose integrated question progress text in the progress module");
assert.match(quizPlayPageHtml, /data-course-quiz-answer-divider/, "quiz play page should expose a divider between answer area and actions");
assert.match(
  quizPlayPageHtml,
  /data-course-quiz-question-tabs[^>]*class="(?=[^"]*\bflex\b)(?=[^"]*\bgap-1\b)[^"]*"/,
  "quiz play question tabs should use a full-width flex row layout"
);
assert.match(quizPlayPageHtml, /data-course-quiz-status-panel/, "quiz play page should expose a compact status panel hook");
assert.match(
  quizPlayPageHtml,
  /data-course-quiz-gamification-panel[^>]*class="(?=[^"]*-mx-6)(?=[^"]*-mt-6)(?=[^"]*\bborder-0\b)[^"]*"/,
  "quiz play progress panel should fill the top edge of the card without an extra boxed header row"
);
assert.doesNotMatch(quizPlayPageHtml, /data-course-quiz-close-button/, "quiz play page should not render a top-right close button");
assert.match(quizPlayPageHtml, /data-course-quiz-progress-percent-label/, "quiz play page should expose an answered-percent label hook");
assert.match(quizPlayPageHtml, /data-course-quiz-play-progress-percent/, "quiz play page should expose a progress percentage hook");
assert.match(quizPlayPageHtml, /data-course-quiz-play-progress-bar/, "quiz play page should expose a progress bar hook");
assert.match(quizPlayPageHtml, /data-course-quiz-play-progress-bar-fill/, "quiz play page should expose a progress bar fill hook");
assert.match(quizPlayPageHtml, /data-course-quiz-play-progress-bar-fill[^>]*data-progress-hydrated="false"/, "quiz play progress bar should disable width animation before initial hydration");
assert.match(quizPlayPageHtml, /data-course-quiz-gamification-panel/, "quiz play page should expose a gamification progress panel hook");
assert.match(quizPlayPageHtml, /data-course-quiz-remaining/, "quiz play page should expose remaining-question tension copy");
assert.match(quizPlayPageHtml, /data-course-quiz-milestone-text/, "quiz play page should expose milestone messaging hook");
assert.match(quizPlayPageHtml, /data-course-quiz-play-timer/, "quiz play page should expose a timer hook");
assert.match(quizPlayPageHtml, /data-course-quiz-question-title/, "quiz play page should expose a question title hook");
assert.match(quizPlayPageHtml, /data-course-quiz-answer-options/, "quiz play page should expose answer option hooks");
assert.match(quizPlayPageHtml, /data-course-quiz-answer-fieldset/, "quiz play page should group answers in a semantic fieldset");
assert.match(quizPlayPageHtml, /id="course-quiz-question-hint"/, "quiz play page should expose a stable question hint id for aria-describedby");
assert.match(quizPlayPageHtml, /data-course-quiz-next-question-link/, "quiz play page should expose next question navigation");
assert.match(quizPlayPageHtml, /data-course-quiz-prev-question-link/, "quiz play page should expose previous question navigation");
assert.match(quizPlayPageHtml, /data-course-quiz-result-button/, "quiz play page should expose a result button hook");
assert.match(quizPlayPageHtml, />Vorherige Frage<\/a>/, "quiz play page previous-question control should use explicit question-level wording");
assert.doesNotMatch(quizPlayPageHtml, /data-course-quiz-next-question-link[^>]*aria-disabled="true"/, "quiz play page should not hardcode next-question control as disabled");
assert.match(quizPlayPageHtml, /data-course-quiz-play-progress-percent[^>]*>\s*--%\s*<\/span>/, "quiz play page should keep progress-percentage fallback neutral until runtime hydration");
assert.match(quizPlayPageHtml, /data-course-quiz-play-progress-bar-fill[^>]*style="width: 0%;"/, "quiz play page should keep progress-bar fallback empty until runtime hydration");
assert.match(quizPlayPageHtml, /data-course-quiz-play-progress-bar-fill/, "quiz play page should expose a progress fill element for animated updates");
assert.match(
  quizPlayPageHtml,
  /<div[^>]*class="(?=[^"]*\bmt-6\b)(?=[^"]*\bgrid\b)(?=[^"]*\bgrid-cols-2\b)(?=[^"]*\bitems-center\b)(?=[^"]*\bgap-3\b)[^"]*">/,
  "quiz play navigation row should keep a two-column layout for balanced 50/50 controls"
);
assert.match(
  quizPlayPageHtml,
  /data-course-quiz-prev-question-link[^>]*class="(?=[^"]*\bw-full\b)(?=[^"]*\bjustify-center\b)[^"]*"/,
  "quiz play previous button should occupy full column width"
);
assert.match(
  quizPlayPageHtml,
  /data-course-quiz-result-button[^>]*class="(?=[^"]*\bw-full\b)(?=[^"]*\bjustify-center\b)[^"]*"/,
  "quiz play result button should occupy full column width when visible"
);
assert.match(
  quizPlayPageHtml,
  /data-course-quiz-next-question-link[^>]*class="(?=[^"]*\bw-full\b)(?=[^"]*\bjustify-center\b)[^"]*"/,
  "quiz play next button should occupy full column width"
);
assert.match(quizPlayPageHtml, /src\/js\/course-chapters\.js/, "quiz play page should include shared chapter/topic behavior script");

assert.equal(fs.existsSync(quizReviewPagePath), true, "shared quiz review page should exist under courses/quiz/review");
const quizReviewPageHtml = fs.readFileSync(quizReviewPagePath, "utf8");
assert.match(quizReviewPageHtml, /data-course-quiz-review-page/, "quiz review page should expose a quiz review root");
assert.match(quizReviewPageHtml, /data-course-quiz-review-title/, "quiz review page should expose a review title hook");
assert.match(quizReviewPageHtml, /data-course-quiz-review-hint/, "quiz review page should expose a review hint hook");
assert.match(quizReviewPageHtml, /data-course-quiz-review-time-value/, "quiz review page should expose a time invested value hook");
assert.match(quizReviewPageHtml, /data-course-quiz-review-score-value/, "quiz review page should expose a correct-answer value hook");
assert.match(quizReviewPageHtml, /data-course-quiz-review-xp-breakdown-list/, "quiz review page should expose an xp breakdown list hook");
assert.match(quizReviewPageHtml, /data-course-quiz-review-answer-breakdown-list/, "quiz review page should expose a per-question answer breakdown hook");
assert.match(quizReviewPageHtml, /data-course-quiz-review-xp-breakdown-list[\s\S]*Wird geladen\.\.\./, "quiz review xp breakdown should expose a non-empty fallback state before hydration");
assert.match(quizReviewPageHtml, /data-course-quiz-review-answer-breakdown-list[\s\S]*Wird geladen\.\.\./, "quiz review answer breakdown should expose a non-empty fallback state before hydration");
assert.match(quizReviewPageHtml, /data-course-quiz-review-retry-link/, "quiz review page should expose a replay call-to-action hook");
assert.match(
  quizReviewPageHtml,
  /data-course-quiz-review-level-progress-bar[^>]*aria-labelledby="course-quiz-review-level-progress-label"/,
  "quiz review progress bar should expose a static label binding for accessibility"
);
assert.match(quizReviewPageHtml, /data-course-quiz-review-status-value/, "quiz review page should expose a pass/fail value hook");
assert.match(quizReviewPageHtml, /data-course-quiz-review-back-link/, "quiz review page should expose a control back to course overview");
assert.match(
  quizReviewPageHtml,
  /data-course-quiz-review-back-link[\s\S]*motion-reduce:transition-none/,
  "quiz review page should disable back-button transitions when reduced motion is requested"
);
assert.match(quizReviewPageHtml, /<noscript>/, "quiz review page should provide no-script fallback content");
assert.match(
  quizReviewPageHtml,
  /data-course-quiz-review-status-value[^>]*>\s*--\s*<\/(span|p)>/,
  "quiz review page should keep status fallback neutral before runtime hydration"
);
assert.doesNotMatch(
  quizReviewPageHtml,
  /data-course-quiz-review-status-value[^>]*>\s*Nicht bestanden\s*<\/(span|p)>/,
  "quiz review page should not hardcode a failed status before runtime hydration"
);
assert.match(quizReviewPageHtml, /src\/js\/course-chapters\.js/, "quiz review page should include shared chapter/topic behavior script");

for (const slug of courseSlugs) {
  assert.match(chapterScript, new RegExp(`"${slug}"\\s*:\\s*\\{`), `chapter script should define content for course ${slug}`);
}
assert.match(chapterScript, /const CHAPTER_TEMPLATES = /, "chapter script should define reusable chapter templates");
assert.match(chapterScript, /const QUIZ_LIBRARY = /, "chapter script should define reusable quiz intro templates");
assert.match(
  chapterScript,
  /chapterProgress:\s*"\{current\}\s+(von|of)\s+\{total\}"/,
  "chapter progress copy should avoid repeating the chapter label"
);
assert.match(chapterScript, /Nächstes Kapitel/, "chapter script should use correct German umlaut spelling for the next label");
assert.match(
  chapterScript,
  /toLocalizedPath\("courses\/chapter", locale\)\}\//,
  "chapter script should build chapter URLs with a trailing slash for static deployments"
);
assert.match(
  chapterScript,
  /function renderQuizIntroPage\(\)/,
  "chapter script should expose quiz intro page rendering logic"
);
assert.match(
  chapterScript,
  /const isValidCourse = hasCourseParam && Boolean\(COURSE_LIBRARY\[requestedCourseSlug\] && QUIZ_LIBRARY\[requestedCourseSlug\]\);/,
  "quiz intro rendering should require a valid course query before loading quiz content"
);
assert.match(
  chapterScript,
  /backLink\.href = isValidCourse \? toCourseUrl\(locale, courseSlug\) : toLocalizedPath\("courses", locale\);/,
  "quiz intro back control should fall back to localized course overview when the query is invalid"
);
assert.match(
  chapterScript,
  /setLinkState\(startButton,\s*true,\s*copy\.quizStart,\s*toQuizPlayUrl\(locale,\s*courseSlug,\s*1,\s*true\)\);/,
  "quiz intro rendering should activate the start button and link to the first quiz question"
);
assert.match(chapterScript, /quizStartHint/, "chapter script should define quiz intro start helper copy");
assert.match(chapterScript, /quizErrorHint/, "chapter script should define quiz intro error-state helper copy");
assert.match(chapterScript, /function toQuizPlayUrl\(locale, courseSlug, questionNumber = 1, fresh = false\)/, "chapter script should build localized quiz play URLs");
assert.match(chapterScript, /function toQuizReviewUrl\(locale, courseSlug\)/, "chapter script should build localized quiz review URLs");
assert.match(chapterScript, /function buildQuizQuestions\(courseSlug, locale\)/, "chapter script should generate localized quiz questions");
assert.match(chapterScript, /function renderQuizPlayPage\(\)/, "chapter script should expose quiz play page rendering logic");
assert.match(chapterScript, /function renderQuizReviewPage\(\)/, "chapter script should expose quiz review page rendering logic");
assert.match(
  chapterScript,
  /function hasCompletedQuizSession\(quizSession\)/,
  "quiz review rendering should validate whether a quiz session was completed"
);
assert.match(
  chapterScript,
  /quizSession\.completionReason !== "submitted" && quizSession\.completionReason !== "timeout"/,
  "quiz review rendering should require a terminal completion reason"
);
assert.match(
  chapterScript,
  /if \(!hasCompletedQuizSession\(quizSession\)\)/,
  "quiz review rendering should guard against incomplete or missing quiz sessions"
);
assert.match(chapterScript, /window\.confirm\(copy\.quizLeaveConfirm\)/, "quiz play should ask for confirmation before leaving a running quiz");
assert.match(chapterScript, /window\.alert\(copy\.quizTimeOverAlert\)/, "quiz play should show a timeout alert before redirecting to review");
assert.match(chapterScript, /finishQuizAndGoToReview\("submitted"\)/, "quiz play should navigate to review from the result button");
assert.match(chapterScript, /finishQuizAndGoToReview\("timeout"\)/, "quiz play should navigate to review when time is over");
assert.match(
  chapterScript,
  /tabsNavNode\.setAttribute\("aria-label", copy\.quizQuestionTabsLabel\)/,
  "quiz play rendering should localize the question tab navigation label"
);
assert.match(chapterScript, /type:\s*"multiple"/, "quiz play rendering should include multiple-choice checkbox questions");
assert.match(chapterScript, /type:\s*"single"/, "quiz play rendering should include single-choice radio questions");
assert.match(chapterScript, /snappinquiz:quiz-session:/, "quiz play rendering should persist question progress in session storage");
assert.match(chapterScript, /formatCountdown\(/, "quiz play rendering should format the countdown timer");
assert.match(
  chapterScript,
  /function sanitizeQuizOptionImageUrl\(rawUrl\)/,
  "quiz play rendering should sanitize optional answer-image URLs before rendering"
);
assert.match(
  chapterScript,
  /const isSameOrigin = parsedUrl\.origin === \(window\?\.location\?\.origin \|\| ""\);\s*if \(!isSameOrigin\)/,
  "quiz play image sanitization should reject cross-origin image URLs"
);
assert.match(
  chapterScript,
  /const optionImage = sanitizeQuizOptionImageUrl\(option\.image\);/,
  "quiz play rendering should pass optional answer images through the sanitizer"
);
assert.match(
  chapterScript,
  /min-h-11 min-w-11/,
  "quiz play question tabs should provide 44px touch targets"
);
assert.match(
  chapterScript,
  /aria-describedby="course-quiz-question-hint"/,
  "quiz play rendering should connect answer inputs to the question hint description"
);
assert.match(
  chapterScript,
  /motion-reduce:transition-none/,
  "quiz play rendering should disable transitions when reduced motion is requested"
);
assert.match(
  chapterScript,
  /Number\.isFinite\(rawProgressPercent\)/,
  "quiz play rendering should guard progress percentage against non-finite values"
);
assert.match(
  chapterScript,
  /Math\.min\(100,\s*Math\.max\(0,\s*rawProgressPercent\)\)/,
  "quiz play rendering should clamp progress percentage to a valid 0-100 range"
);
assert.match(chapterScript, /quizBlindRunHint/, "quiz copy should expose blind-run evaluation timing hint");
assert.match(chapterScript, /quizRewardsDeferredHint/, "quiz copy should expose deferred rewards helper copy");
assert.match(chapterScript, /quizMilestoneFinalThree/, "quiz copy should expose non-evaluative milestone messaging");
assert.match(
  chapterScript,
  /if \(isFinishingQuiz\) \{\s*return;\s*\}\s*syncQuizProgressPercent\(\);/,
  "quiz play rendering should skip updates while finishing and keep progress updates non-evaluative"
);
assert.match(
  chapterScript,
  /window\.history\.length > 1 && referrerOrigin === window\.location\.origin[\s\S]*window\.history\.back\(\)/,
  "quiz intro back control should use history navigation only for same-origin referrers"
);
assert.match(
  chapterScript,
  /function resolveChapterIndex\(requestedChapterId, chapterList\)/,
  "chapter script should resolve chapter index robustly for navigation"
);
assert.match(
  chapterScript,
  /requestedChapterId\.match\(\s*\/\^chapter-\(\\d\+\)-\/i\s*\)/,
  "chapter script should support legacy chapter URL IDs by chapter number"
);
assert.match(
  chapterScript,
  /removeAttribute\("tabindex"\)/,
  "chapter script should restore keyboard focusability when chapter navigation links are enabled"
);
assert.match(
  chapterScript,
  /setAttribute\("tabindex", keepDisabledFocusable \? "0" : "-1"\)/,
  "chapter script should support disabled-link tabindex handling for both non-focusable and keyboard-discoverable states"
);
assert.match(
  chapterScript,
  /border-primary-400\/40 bg-primary-500\/10 text-primary-200/,
  "quiz play answered-tab state should use the refined completed-step treatment"
);
const supportedLocalesMatch = chapterScript.match(/const SUPPORTED_LOCALES = \[[^\]]+\];/);
const defaultLocaleMatch = chapterScript.match(/const DEFAULT_LOCALE = "[^"]+";/);
const knownRouteSegmentsMatch = chapterScript.match(/const KNOWN_ROUTE_SEGMENTS = new Set\(\[[\s\S]*?\]\);/);
const getLocalePositionMatch = chapterScript.match(
  /function getLocalePosition\(pathname = window\.location\.pathname\) \{[\s\S]*?\n  \}/
);
const detectLocaleMatch = chapterScript.match(/function detectLocale\(pathname = window\.location\.pathname\) \{[\s\S]*?\n  \}/);
const toLocalizedPathMatch = chapterScript.match(
  /function toLocalizedPath\(route, locale, pathname = window\.location\.pathname\) \{[\s\S]*?\n  \}/
);
assert.ok(supportedLocalesMatch, "chapter script should define supported locales");
assert.ok(defaultLocaleMatch, "chapter script should define a default locale");
assert.ok(knownRouteSegmentsMatch, "chapter script should define known route segment metadata");
assert.ok(getLocalePositionMatch, "chapter script should resolve locale position from pathname segments");
assert.ok(detectLocaleMatch, "chapter script should expose locale detection helper");
assert.ok(toLocalizedPathMatch, "chapter script should expose localized path helper with pathname override");

const chapterUrlHelpers = new Function(
  `${supportedLocalesMatch[0]}\n${defaultLocaleMatch[0]}\n${knownRouteSegmentsMatch[0]}\n${getLocalePositionMatch[0]}\n${detectLocaleMatch[0]}\n${toLocalizedPathMatch[0]}\nreturn { detectLocale, toLocalizedPath };`
)();
assert.equal(
  chapterUrlHelpers.detectLocale("/deploy/en/courses/it-sicherheit-grundlagen"),
  "en",
  "chapter script should detect locale even when deployed under a path prefix"
);
assert.equal(
  chapterUrlHelpers.toLocalizedPath("courses/chapter", "en", "/deploy/en/courses/it-sicherheit-grundlagen"),
  "/deploy/en/courses/chapter",
  "chapter script should preserve deployment path prefix when building localized chapter routes"
);
assert.equal(
  chapterUrlHelpers.toLocalizedPath("courses/chapter", "de", "/de/courses/it-sicherheit-grundlagen"),
  "/de/courses/chapter",
  "chapter script should still build root-based localized chapter routes when no deployment prefix exists"
);
assert.equal(
  chapterUrlHelpers.toLocalizedPath("courses/quiz", "en", "/deploy/en/courses/it-sicherheit-grundlagen"),
  "/deploy/en/courses/quiz",
  "chapter script should preserve deployment path prefix when building localized quiz routes"
);
assert.equal(
  chapterUrlHelpers.toLocalizedPath("courses/quiz/play", "en", "/deploy/en/courses/it-sicherheit-grundlagen"),
  "/deploy/en/courses/quiz/play",
  "chapter script should preserve deployment path prefix when building localized quiz play routes"
);
assert.equal(
  chapterUrlHelpers.toLocalizedPath("courses/quiz/review", "en", "/deploy/en/courses/it-sicherheit-grundlagen"),
  "/deploy/en/courses/quiz/review",
  "chapter script should preserve deployment path prefix when building localized quiz review routes"
);

const originalDocument = globalThis.document;
globalThis.document = { querySelector: (selector) => (selector === "base[href]" ? {} : null) };
assert.equal(
  chapterUrlHelpers.toLocalizedPath("courses/chapter", "de", "/courses/it-sicherheit-grundlagen"),
  "courses/chapter",
  "chapter script should build base-relative chapter routes when running without locale-prefixed paths"
);
if (typeof originalDocument === "undefined") {
  delete globalThis.document;
} else {
  globalThis.document = originalDocument;
}
assert.equal(
  chapterUrlHelpers.toLocalizedPath("courses/chapter", "de", "/deploy/courses/it-sicherheit-grundlagen"),
  "/deploy/courses/chapter",
  "chapter script should preserve deployment path prefixes when locale is absent and no base href is available"
);
assert.match(chapterScript, /const hasPrev = safeChapterIndex > 0;/, "chapter script should disable backward navigation on first chapter");
assert.match(chapterScript, /topicsLoading/, "chapter script should define a loading state for topics");
assert.match(chapterScript, /topicsEmpty/, "chapter script should define an empty state for topics");
assert.match(chapterScript, /chapterErrorTitle/, "chapter script should define an invalid chapter state");
assert.match(chapterScript, /topicsExpandAll/, "chapter script should define expand-all label copy for lesson topics");
assert.match(chapterScript, /topicsCollapseAll/, "chapter script should define collapse-all label copy for lesson topics");
assert.match(chapterScript, /quizStartRetake/, "chapter script should define retake quiz CTA copy for course detail state feedback");
assert.match(chapterScript, /quizStartPassed/, "chapter script should define passed quiz CTA copy for course detail state feedback");
assert.match(chapterScript, /courseCertificateDownload/, "chapter script should define certificate download copy for passed courses");
assert.match(chapterScript, /data-course-expand-all/, "chapter script should wire the expand-all control");
assert.match(chapterScript, /renderCourseDetailQuizSection/, "chapter script should render course detail quiz CTA state on course pages");
assert.match(chapterScript, /data-course-certificate-download/, "chapter script should manage the course detail certificate download control");
assert.match(
  chapterScript,
  /font-pixel text-micro[\s\S]*group-open:rotate-180[\s\S]*>V<\/span>/,
  "chapter script should render a pixel-styled lesson dropdown arrow in both open and closed states"
);
assert.doesNotMatch(
  chapterScript,
  /font-pixel text-micro[^"]*(border-primary-500\/30|bg-primary-500\/10)/,
  "chapter script should render the lesson dropdown arrow without a surrounding badge box"
);
assert.match(
  chapterScript,
  /group-open:rotate-180[^"]*self-center|self-center[^"]*group-open:rotate-180/,
  "chapter script should vertically center the lesson dropdown arrow"
);
assert.doesNotMatch(
  chapterScript,
  /font-pixel text-micro[^"]*(h-5|w-5|inline-flex|items-center|justify-center)/,
  "chapter script should avoid box-like sizing classes for the lesson dropdown arrow"
);
assert.doesNotMatch(
  chapterScript,
  /f\?r|Zur\?ck|Kurs\?bersicht|verf\?gbar|pr\?fen|best\?tigen|fr\?hzeitig|Gef\?lschte/,
  "chapter script should not contain mojibake placeholders in German copy"
);
assert.doesNotMatch(
  chapterScript,
  /Ã¼bertrÃ¤gt/,
  "chapter script should not contain mojibake in chapter body copy"
);
assert.doesNotMatch(
  chapterScript,
  /<summary[\s\S]*data-course-topic-start[\s\S]*<\/summary>/,
  "chapter script should avoid nested links inside topic summary controls"
);

const requiredGermanPhrasesForDetails = [
  "Kurs",
  "Lektionen",
  "Alle Kurse",
  "IT-Sicherheit Grundlagen",
  "Phishing Awareness Pro",
  "DSGVO Compliance",
  "Social Engineering Abwehr",
  "Sicheres Home-Office",
  "KI-Betrug und Deepfakes",
  "Passwort-Sicherheit",
  "Email-Betrug",
  "Phishing erkennen",
  "Sicheres Arbeiten im Home-Office",
  "Interaktive Lektionen",
  "Ist diese E-Mail legitim?",
  "Mehr Sicherheit durch Wiederholung",
  "Datenschutz",
  "Auftragsverarbeitung",
  "Offline-Modus",
  "Erkennen Sie Phishing-Angriffe zuverlässig. Mit echten Beispielen und interaktiven Übungen.",
  "VPN, WLAN-Sicherheit und Gerät-Schutz für verteilte Teams.",
  "Voice Cloning und Deepfake-Muster frühzeitig erkennen.",
  "Lernen durch aktivierende Inhalte macht Fortschritt spürbar.",
  "Mehr Wissen bedeutet weniger Risiko für Daten und Systeme.",
  "Interaktive Quizze mit sofortigem Feedback machen Lernfortschritt messbar.",
  "Fragen",
  "Zeitlimit",
  "Zum Bestehen",
  "richtige Antworten",
  "Quizstart bald aktiv.",
];

for (const phrase of requiredGermanPhrasesForDetails) {
  const normalized = normalizeTranslationLookupKey(phrase);
  assert.equal(
    Object.prototype.hasOwnProperty.call(enPhrases, normalized),
    true,
    `English dictionary should provide a translation for detail phrase: ${phrase}`
  );
}

assert.match(
  contentLibraryCss,
  /\.light\s+\[data-course-detail-summary\]\s+\.text-primary-300/,
  "light mode should provide a readable badge color override for course detail summaries"
);
assert.match(
  contentLibraryCss,
  /\.light\s+\[data-course-detail-summary\]\s+\.text-yellow-300/,
  "light mode should provide readable badge color overrides for warm category badges"
);
assert.match(
  contentLibraryCss,
  /\.light\s+\[data-course-topics\]\s+\.text-primary-300/,
  "light mode should provide readable accent text inside dynamic topic lists"
);
assert.match(
  contentLibraryCss,
  /\.light\s+\[data-course-quiz-section\]\s+\[data-course-quiz-start\]/,
  "light mode should provide readable quiz cta styling on course detail pages"
);
assert.match(
  contentLibraryCss,
  /\.light\s+\[data-course-quiz-page\]\s+\.text-primary-300/,
  "light mode should provide readable highlighted quiz metadata values"
);
assert.match(
  contentLibraryCss,
  /\.light\s+\[data-course-quiz-page\]\s+\[data-course-quiz-back-link\]/,
  "light mode should provide readable contrast for quiz intro back button"
);
assert.match(
  contentLibraryCss,
  /\.light\s+\[data-course-quiz-page\]\s+\[data-course-quiz-eyebrow\]/,
  "light mode should provide readable contrast for the quiz intro eyebrow chip"
);
assert.match(
  contentLibraryCss,
  /\.light\s+\[data-course-quiz-play-page\]\s+\[data-course-quiz-play-back-link\]/,
  "light mode should provide readable contrast for quiz play back button"
);
assert.match(
  contentLibraryCss,
  /\.light\s+\[data-course-quiz-play-page\]\s+\[data-course-quiz-play-progress\]/,
  "light mode should provide readable contrast for integrated quiz progress text"
);
assert.match(
  contentLibraryCss,
  /\.light\s+\[data-course-quiz-review-page\]\s+\[data-course-quiz-review-back-link\]/,
  "light mode should provide readable contrast for quiz review back button"
);
assert.match(
  contentLibraryCss,
  /\.light\s+\[data-course-quiz-play-page\]\s+\[data-course-quiz-question-tab\]\[data-course-quiz-tab-state="answered"\]/,
  "light mode should provide a dedicated answered-state style for quiz tabs"
);
assert.match(
  contentLibraryCss,
  /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*\[data-course-quiz-play-page\]\s+\[data-course-quiz-gamification-panel\][\s\S]*animation:\s*none;/,
  "quiz play should disable ambient gamification animation when reduced motion is requested"
);
assert.match(
  contentLibraryCss,
  /\[data-course-quiz-play-page\]\s+\[data-course-quiz-answer-options\]\s+\[data-course-quiz-option-text\]\s*\{[\s\S]*overflow-wrap:\s*anywhere;/,
  "quiz play answer text should force safe wrapping for long unbroken content"
);
assert.match(
  contentLibraryCss,
  /\.light\s+\[data-course-quiz-review-page\]\s+\.text-red-300/,
  "light mode should provide readable failed-state color for quiz review status"
);
assert.match(
  contentLibraryCss,
  /\[data-course-quiz-review-page\]\s+\[data-course-quiz-review-hint\]\s*\{[\s\S]*max-width:\s*72ch;/,
  "quiz review hint should constrain long line lengths on wide viewports"
);
assert.match(
  contentLibraryCss,
  /\[data-course-quiz-play-page\]\s+\[data-course-quiz-question-tab\]\[aria-current="page"\]/,
  "light mode should provide readable contrast for the current quiz question tab"
);
assert.match(
  contentLibraryCss,
  /\.light\s+\[data-course-quiz-section\]\s+\[data-course-quiz-start\][\s\S]*opacity:\s*1;/,
  "light mode quiz cta override should keep disabled cta text fully legible"
);
assert.match(
  contentLibraryCss,
  /\.light\s+\[data-course-quiz-section\]\s+\[data-course-quiz-start\][\s\S]*border-color:\s*rgba\(109,\s*40,\s*217,\s*0\.28\);/,
  "light mode quiz cta override should adjust border contrast for disabled readability"
);
assert.match(
  spacingCss,
  /\.nav-blur\s*\{[\s\S]*padding-top:\s*env\(safe-area-inset-top,\s*0px\);/,
  "shared nav blur style should include safe-area top inset compensation for iOS standalone devices"
);
assert.match(
  contentLibraryCss,
  /\[data-course-topic-item\]\s*>\s*details\s*>\s*summary::\-webkit-details-marker\s*\{\s*display:\s*none;/,
  "course topic summaries should hide native webkit disclosure markers when using a custom chevron"
);
assert.match(
  contentLibraryCss,
  /\[data-course-topic-item\]\s*>\s*details\s*>\s*summary::marker\s*\{\s*content:\s*\"\";/,
  "course topic summaries should hide default list markers when using a custom chevron"
);
assert.match(
  contentLibraryCss,
  /\[data-course-header-image\]::after[\s\S]*top left \/ 34% 26% no-repeat[\s\S]*top right \/ 34% 26% no-repeat[\s\S]*bottom center \/ 100% 24% no-repeat/,
  "course detail header images should render subtle top-corner and bottom glow accents"
);
assert.match(
  contentLibraryCss,
  /\[data-course-header-image\]\s+\.content-library-entry-tag[\s\S]*background-color:\s*rgba\(10,\s*10,\s*15,\s*0\.54\)/,
  "course detail header tags should use a darker backing for readability over imagery"
);
assert.match(
  contentLibraryCss,
  /\[data-course-topic-item\]\s*>\s*details\s*>\s*div[\s\S]*grid-template-rows:\s*0fr;[\s\S]*transition:\s*grid-template-rows/,
  "course detail topic panels should animate open and close states"
);
assert.match(
  contentLibraryCss,
  /\[data-course-expand-all\]:disabled[\s\S]*cursor:\s*not-allowed;[\s\S]*opacity:\s*0\.55;/,
  "course detail expand-all control should expose a clear disabled visual state"
);
assert.match(
  contentLibraryCss,
  /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*\[data-course-quiz-section\]\s+\.profile-fancy-cta[\s\S]*transition:\s*none;/,
  "course detail certificate cta should disable non-essential motion when reduced motion is requested"
);

const { syncStaticToPublic } = await import(pathToFileURL(syncScriptPath).href);
syncStaticToPublic();

for (const [slug, fallbackTitle] of Object.entries(courseHeroFallbackTitles)) {
  const renderedDePath = path.join(rootDir, "public", "de", "courses", slug, "index.html");
  const renderedEnPath = path.join(rootDir, "public", "en", "courses", slug, "index.html");
  assert.equal(fs.existsSync(renderedDePath), true, `rendered German course detail page should exist for ${slug}`);
  assert.equal(fs.existsSync(renderedEnPath), true, `rendered English course detail page should exist for ${slug}`);

  const renderedDeHtml = fs.readFileSync(renderedDePath, "utf8");
  const renderedEnHtml = fs.readFileSync(renderedEnPath, "utf8");

  assert.doesNotMatch(
    renderedDeHtml,
    /@component:page-hero-centered/,
    `rendered German course detail page should not contain unresolved hero component token for ${slug}`
  );
  assert.doesNotMatch(
    renderedEnHtml,
    /@component:page-hero-centered/,
    `rendered English course detail page should not contain unresolved hero component token for ${slug}`
  );
  assert.doesNotMatch(
    renderedDeHtml,
    /@component:course-detail-quiz/,
    `rendered German course detail page should not contain unresolved quiz component token for ${slug}`
  );
  assert.doesNotMatch(
    renderedEnHtml,
    /@component:course-detail-quiz/,
    `rendered English course detail page should not contain unresolved quiz component token for ${slug}`
  );
  assert.match(
    renderedDeHtml,
    new RegExp(`data-course-runtime-title[^>]*>${escapeRegExp(fallbackTitle)}<`),
    `rendered German course detail page should include a course-specific hero fallback title for ${slug}`
  );
  assert.match(
    renderedEnHtml,
    /data-course-runtime-title/,
    `rendered English course detail page should include the hero runtime title hook for ${slug}`
  );
  assert.doesNotMatch(renderedDeHtml, /\{\{HERO_/, `rendered German course detail page should not contain unresolved hero placeholders for ${slug}`);
  assert.doesNotMatch(renderedEnHtml, /\{\{HERO_/, `rendered English course detail page should not contain unresolved hero placeholders for ${slug}`);
  const quizFallbackTitle = courseQuizFallbackTitles[slug];
  assert.match(
    renderedDeHtml,
    new RegExp(`data-course-quiz-title[^>]*>${escapeRegExp(quizFallbackTitle)}<`),
    `rendered German course detail page should include a course-specific quiz fallback title for ${slug}`
  );
  assert.match(
    renderedEnHtml,
    /data-course-quiz-title/,
    `rendered English course detail page should include the quiz runtime title hook for ${slug}`
  );
  assert.match(
    renderedDeHtml,
    new RegExp(`data-course-quiz-start[^>]*href="(?:/de/courses/quiz\\?course=${escapeRegExp(slug)}|courses/quiz/\\?course=${escapeRegExp(slug)})"`),
    `rendered German course detail page should link quiz cta to the course-specific quiz intro route for ${slug}`
  );
  assert.match(
    renderedEnHtml,
    new RegExp(`data-course-quiz-start[^>]*href="(?:/en/courses/quiz\\?course=${escapeRegExp(slug)}|courses/quiz/\\?course=${escapeRegExp(slug)})"`),
    `rendered English course detail page should link quiz cta to the course-specific quiz intro route for ${slug}`
  );
  assert.doesNotMatch(renderedDeHtml, /data-course-quiz-start[^>]*disabled/, `rendered German course detail page should keep quiz cta enabled for ${slug}`);
}

const renderedQuizDePath = path.join(rootDir, "public", "de", "courses", "quiz", "index.html");
const renderedQuizEnPath = path.join(rootDir, "public", "en", "courses", "quiz", "index.html");
assert.equal(fs.existsSync(renderedQuizDePath), true, "rendered German quiz intro page should exist");
assert.equal(fs.existsSync(renderedQuizEnPath), true, "rendered English quiz intro page should exist");
const renderedQuizDeHtml = fs.readFileSync(renderedQuizDePath, "utf8");
const renderedQuizEnHtml = fs.readFileSync(renderedQuizEnPath, "utf8");
assert.match(renderedQuizDeHtml, /data-course-quiz-page/, "rendered German quiz intro page should expose quiz root");
assert.match(renderedQuizEnHtml, /data-course-quiz-page/, "rendered English quiz intro page should expose quiz root");
assert.match(renderedQuizDeHtml, /data-course-quiz-status/, "rendered German quiz intro page should expose quiz status helper text");
assert.match(
  renderedQuizDeHtml,
  /data-course-quiz-start-button[^>]*href="(?:\/de\/courses\/quiz\/play|courses\/quiz\/play\/)"/,
  "rendered German quiz intro page should link start button to the quiz play route"
);
assert.doesNotMatch(
  renderedQuizDeHtml,
  /data-course-quiz-start-button[^>]*disabled/,
  "rendered German quiz intro page should keep the start button enabled"
);
const renderedQuizPlayDePath = path.join(rootDir, "public", "de", "courses", "quiz", "play", "index.html");
const renderedQuizPlayEnPath = path.join(rootDir, "public", "en", "courses", "quiz", "play", "index.html");
assert.equal(fs.existsSync(renderedQuizPlayDePath), true, "rendered German quiz play page should exist");
assert.equal(fs.existsSync(renderedQuizPlayEnPath), true, "rendered English quiz play page should exist");
const renderedQuizPlayDeHtml = fs.readFileSync(renderedQuizPlayDePath, "utf8");
const renderedQuizPlayEnHtml = fs.readFileSync(renderedQuizPlayEnPath, "utf8");
assert.match(renderedQuizPlayDeHtml, /data-course-quiz-play-page/, "rendered German quiz play page should expose quiz play root");
assert.match(renderedQuizPlayEnHtml, /data-course-quiz-play-page/, "rendered English quiz play page should expose quiz play root");
const renderedQuizReviewDePath = path.join(rootDir, "public", "de", "courses", "quiz", "review", "index.html");
const renderedQuizReviewEnPath = path.join(rootDir, "public", "en", "courses", "quiz", "review", "index.html");
assert.equal(fs.existsSync(renderedQuizReviewDePath), true, "rendered German quiz review page should exist");
assert.equal(fs.existsSync(renderedQuizReviewEnPath), true, "rendered English quiz review page should exist");
const renderedQuizReviewDeHtml = fs.readFileSync(renderedQuizReviewDePath, "utf8");
const renderedQuizReviewEnHtml = fs.readFileSync(renderedQuizReviewEnPath, "utf8");
assert.match(renderedQuizReviewDeHtml, /data-course-quiz-review-page/, "rendered German quiz review page should expose quiz review root");
assert.match(renderedQuizReviewEnHtml, /data-course-quiz-review-page/, "rendered English quiz review page should expose quiz review root");
assert.match(renderedQuizReviewDeHtml, /data-course-quiz-review-summary-item/, "rendered German quiz review page should expose summary item hooks for result highlights");
assert.match(renderedQuizReviewDeHtml, /shared-fancy-metric-card/, "rendered German quiz review summary cards should reuse the shared fancy metric card style");
assert.match(renderedQuizReviewDeHtml, /shared-fancy-metric-value/, "rendered German quiz review summary values should reuse the shared pixel metric typography");

console.log("Course detail page regression checks passed.");
