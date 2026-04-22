import fs from "node:fs";
import path from "node:path";

import { getDictionary, hasLocale } from "../dictionaries";

const rootDir = process.cwd();
const siteDir = path.join(rootDir, "site");
const componentDir = path.join(siteDir, "components");
const courseDetailHeroTitlesPath = path.join(rootDir, "app", "shared", "course-detail-hero-titles.json");
const courseDetailQuizTitlesPath = path.join(rootDir, "app", "shared", "course-detail-quiz-titles.json");
const COMPONENTS = {
  "@component:profile-menu": readComponent("profile-menu.html"),
  "@component:footer-standard": readComponent("footer-standard.html"),
  "@component:page-heading-section": readComponent("page-heading-section.html"),
  "@component:course-detail-hero": readComponent("page-hero-centered.html"),
  "@component:page-hero-centered": readComponent("page-hero-centered.html"),
  "@component:course-detail-quiz": readComponent("course-detail-quiz.html"),
  "@component:tag-bar-landing-courses": readComponent("tag-bar-landing-courses.html"),
  "@component:tag-bar-courses": readComponent("tag-bar-courses.html"),
  "@component:tag-bar-blog": readComponent("tag-bar-blog.html"),
  "@component:store-badges": readComponent("store-badges.html"),
};
const COURSE_DETAIL_HERO_TITLES = JSON.parse(fs.readFileSync(courseDetailHeroTitlesPath, "utf8"));
const COURSE_DETAIL_QUIZ_TITLES = JSON.parse(fs.readFileSync(courseDetailQuizTitlesPath, "utf8"));
const PUBLIC_ROUTES = new Set([
  "",
  "app",
  "profile-mockup",
  "profile-mockup/login",
  "profile-mockup/signup",
  "profile-mockup/profile",
  "profile-mockup/settings",
  "profile-mockup/admin",
  "profile-mockup/organisation",
  "profile-mockup/teamleader",
  "business",
  "about-us",
  "pricing",
  "courses",
  "courses/chapter",
  "courses/quiz",
  "courses/quiz/play",
  "courses/quiz/review",
  "courses/it-sicherheit-grundlagen",
  "courses/phishing-awareness-pro",
  "courses/dsgvo-compliance",
  "courses/social-engineering-abwehr",
  "courses/sicheres-home-office",
  "courses/ki-betrug-und-deepfakes",
  "blog",
  "blog/deepfake-guide",
  "blog/secure-home-office",
  "blog/phishing-methods-2026",
  "blog/evolution-phishing-ai",
  "preise",
  "impressum",
  "datenschutzerklarung",
  "widerrufsbelehrung",
  "agb",
  "faq",
]);
const RESPONSE_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "public, max-age=0, s-maxage=600",
  "content-security-policy":
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https:; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
};

const HEADING_CONTENT_BY_SLUG = {
  "about-us": {
    kicker: "UNTERNEHMEN",
    title: "Über uns",
    subtitle: "Wir entwickeln digitale Produkte, die Lernen, Sicherheit und Kommunikation für Unternehmen verständlich machen.",
  },
  courses: {
    kicker: "KURSBIBLIOTHEK",
    title: "Alle Kurse",
    subtitle: "Umfassende Schulungen für IT-Sicherheit, Datenschutz und Cyber Awareness. Für Anfänger bis Experten.",
  },
  blog: {
    kicker: "BLOG",
    title: "Aktuelle Artikel",
    subtitle: "Neuigkeiten, Tipps und Einblicke rund um Cybersecurity und IT-Sicherheit.",
  },
  app: {
    kicker: "SNAPPINQUIZ APP",
    title: "Lerne Cybersecurity einfach und flexibel",
    subtitle: "Trainieren Sie IT-Sicherheit im Alltag mit kurzen Sessions, klaren Lernpfaden und Fortschritt auf jedem Gerät.",
    extraBlock: '<div class="flex flex-wrap justify-center gap-4 mt-8">\n          <!-- @component:store-badges -->\n        </div>',
  },
  faq: {
    kicker: "RECHTLICHES",
    title: "FAQ",
    subtitle: "Häufig gestellte Fragen.",
  },
  agb: {
    kicker: "RECHTLICHES",
    title: "AGB",
    subtitle: "Regelungen für Verträge, Nutzung und Leistungen.",
  },
  impressum: {
    kicker: "RECHTLICHES",
    title: "Impressum",
    subtitle: "Angaben gemäß § 5 TMG",
  },
  widerrufsbelehrung: {
    kicker: "RECHTLICHES",
    title: "Widerrufsbelehrung",
    subtitle: "Informationen zum Widerrufsrecht bei digitalen Leistungen.",
  },
  datenschutzerklarung: {
    kicker: "RECHTLICHES",
    title: "Datenschutzerklärung",
    subtitle: "Datenschutz auf einen Blick",
  },
  preise: {
    kicker: "PREISE",
    title: "Einfache, transparente Preise",
    subtitle: "Wählen Sie den Plan, der zu Ihnen passt. Keine versteckten Kosten.",
  },
  "blog/deepfake-guide": {
    kicker: "BLOG",
    titleDe: "Deepfakes sicher erkennen",
    titleEn: "Recognizing Deepfakes Safely",
    subtitleDe: "Ein praxisnaher Leitfaden für manipulierte Videos, Stimmen und KI-generierte Identitäten.",
    subtitleEn: "A practical guide to manipulated videos, voices, and AI-generated identities.",
  },
  "blog/secure-home-office": {
    kicker: "BLOG",
    titleDe: "Sicheres Arbeiten im Home-Office",
    titleEn: "Secure Working From Home",
    subtitleDe: "So wird der Heimarbeitsplatz zur sicheren Erweiterung der Unternehmens-IT.",
    subtitleEn: "How to turn a home workspace into a secure extension of corporate IT.",
  },
  "blog/phishing-methods-2026": {
    kicker: "BLOG",
    titleDe: "Phishing-Methoden 2026",
    titleEn: "Phishing Methods 2026",
    subtitleDe: "Diese fünf Angriffsmuster sehen wir derzeit am häufigsten in Unternehmen jeder Größe.",
    subtitleEn: "These are the five attack patterns we currently see most often across organizations.",
  },
  "blog/evolution-phishing-ai": {
    kicker: "BLOG",
    titleDe: "Die Evolution von Phishing",
    titleEn: "The Evolution of Phishing",
    subtitleDe: "Wie KI die Bedrohungslandschaft verändert und welche Schutzmaßnahmen heute wirklich helfen.",
    subtitleEn: "How AI is reshaping the threat landscape and which defenses actually work today.",
  },
  "courses/chapter": {
    kicker: "KURS",
    title: "",
    titleAttrs: " data-course-title",
    subtitle: "",
    subtitleAttrs: " data-course-description",
  },
  "courses/quiz": {
    kicker: "QUIZ",
    title: "Quiz",
    titleAttrs: " data-course-quiz-title",
  },
  "courses/quiz/play": {
    kicker: "QUIZ",
    title: "Quiz",
    titleAttrs: " data-course-quiz-play-title",
  },
  "courses/quiz/review": {
    kicker: "QUIZ",
    title: "Quiz abgeschlossen",
    titleAttrs: " data-course-quiz-review-title",
    subtitle: "Dein Quizbericht mit Auswertung und Belohnungen.",
    subtitleAttrs: " data-course-quiz-review-hint",
  },
};

const SKIP_LOCALIZE_PREFIXES = ["/src/", "/assets/", "/_next/", "/favicon", "/robots.txt", "/sitemap.xml"];

function readComponent(filename) {
  const componentPath = path.join(componentDir, filename);
  return fs.readFileSync(componentPath, "utf8");
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const HERO_CONTENT_BY_AUTH_SCREEN = {
  login: {
    kicker: "PROFILE MOCKUP",
    title: "Login",
    subtitle: "UI-Mockup für künftige Backend-Integration. Test-Account vorhanden, alle Aktionen laufen lokal im Browser.",
  },
  signup: {
    kicker: "PROFILE MOCKUP",
    title: "Sign-up",
    subtitle: "Mockup-Flow mit separaten Screens für Sign-up, Login und Profil.",
  },
  profile: {
    kicker: "PROFILE MOCKUP",
    title: "Mein Profil",
    subtitle: "Dein Lernfortschritt, Favoriten und Erfolge auf einen Blick.",
    kickerAttrs: ' data-profile-i18n="profile.kicker"',
    titleAttrs: ' data-profile-i18n="profile.title"',
    subtitleAttrs: ' data-profile-i18n="profile.subtitle"',
  },
  settings: {
    kicker: "EINSTELLUNGEN",
    title: "Alle Einstellungen",
    subtitle: "Verwalte Profil, Sicherheit und Benachrichtigungen an einem Ort.",
    kickerAttrs: ' data-profile-i18n="settings.kicker"',
    titleAttrs: ' data-profile-i18n="settings.title"',
    subtitleAttrs: ' data-profile-i18n="settings.subtitle"',
  },
  admin: {
    kicker: "ORGANISATION DASHBOARD",
    title: "Admin Dashboard",
    subtitle: "Überblick über aktive Nutzer, Quiz-Abschlüsse und Zertifikate in der eigenen Firma.",
  },
  organisation: {
    kicker: "ORGANISATION DASHBOARD",
    title: "Organisation Dashboard",
    subtitle: "Organisationweite Steuerung von Teams, Kursen und Reports.",
  },
  teamleader: {
    kicker: "TEAMLEADER DASHBOARD",
    title: "Teamleader Dashboard",
    subtitle: "Überblick über Teamfortschritt, Kurszuweisungen und Zertifikate im eigenen Team.",
  },
};

function resolvePageHeroContent(html, courseSlug, courseTitle) {
  if (courseSlug) {
    return {
      kicker: "KURS",
      title: courseTitle || "Kurs",
      subtitle: "",
      titleAttrs: " data-course-runtime-title",
      courseLayout: true,
    };
  }

  const authScreenMatch = html.match(/data-auth-screen="([^"]+)"/i);
  const authScreen = authScreenMatch ? authScreenMatch[1].trim().toLowerCase() : "";
  if (HERO_CONTENT_BY_AUTH_SCREEN[authScreen]) {
    return HERO_CONTENT_BY_AUTH_SCREEN[authScreen];
  }
  return {
    kicker: "SEITE",
    title: "SnappinQuiz",
    subtitle: "",
  };
}

function renderComponents(html, routeSlug) {
  let rendered = html;
  const courseSlugMatch = rendered.match(/<body[^>]*data-course-slug="([^"]+)"/i);
  const courseSlug = courseSlugMatch ? courseSlugMatch[1] : null;
  const courseTitle = courseSlug ? COURSE_DETAIL_HERO_TITLES[courseSlug] : null;
  const courseQuizTitle = courseSlug ? COURSE_DETAIL_QUIZ_TITLES[courseSlug] : null;
  const courseQuizLink = courseSlug ? `courses/quiz/?course=${courseSlug}` : "courses/quiz/";

  for (const [token, markup] of Object.entries(COMPONENTS)) {
    let resolvedMarkup = markup;
    if (token === "@component:page-hero-centered" || token === "@component:course-detail-hero") {
      const heroContent = resolvePageHeroContent(rendered, courseSlug, courseTitle);
      const subtitleBlock = heroContent.subtitle
        ? `<p class="text-xl text-gray-400 max-w-3xl mx-auto"${heroContent.subtitleAttrs || ""}>${escapeHtmlText(heroContent.subtitle)}</p>`
        : "";
      resolvedMarkup = resolvedMarkup
        .replace(/\{\{HERO_KICKER\}\}/g, escapeHtmlText(heroContent.kicker || ""))
        .replace(/\{\{HERO_TITLE\}\}/g, escapeHtmlText(heroContent.title || ""))
        .replace(/\{\{HERO_KICKER_ATTRS\}\}/g, heroContent.kickerAttrs || "")
        .replace(/\{\{HERO_TITLE_ATTRS\}\}/g, heroContent.titleAttrs || "")
        .replace(/\{\{HERO_SUBTITLE_BLOCK\}\}/g, subtitleBlock);
      if (heroContent.courseLayout) {
        resolvedMarkup = `<section class="relative space-section-hero overflow-hidden">
  <div class="absolute inset-0 bg-grid opacity-50"></div>
  <div class="absolute top-1/4 -left-32 w-96 h-96 bg-primary-500/20 rounded-full blur-3xl"></div>
  <div class="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div class="content-library-hero content-library-hero-plain">
      ${resolvedMarkup}
    </div>
  </div>
</section>`;
      }
    }
    if (token === "@component:page-heading-section") {
      let headingContent = HEADING_CONTENT_BY_SLUG[routeSlug];
      if (!headingContent && courseSlug && COURSE_DETAIL_HERO_TITLES[courseSlug]) {
        headingContent = {
          kicker: "KURS",
          title: COURSE_DETAIL_HERO_TITLES[courseSlug] || "Kurs",
          titleAttrs: " data-course-runtime-title",
        };
      }
      if (headingContent) {
        let titleBlock;
        let subtitleBlock;
        if (headingContent.titleDe) {
          titleBlock =
            `<h1 class="text-4xl sm:text-5xl font-bold text-white mb-4 space-title" data-locale-only="de">${escapeHtmlText(headingContent.titleDe)}</h1>\n` +
            `    <h1 class="text-4xl sm:text-5xl font-bold text-white mb-4 space-title" data-locale-only="en">${escapeHtmlText(headingContent.titleEn || "")}</h1>`;
          subtitleBlock =
            (headingContent.subtitleDe ? `<p class="text-lg text-gray-400 max-w-2xl mx-auto" data-locale-only="de">${escapeHtmlText(headingContent.subtitleDe)}</p>\n` : "") +
            (headingContent.subtitleEn ? `    <p class="text-lg text-gray-400 max-w-2xl mx-auto" data-locale-only="en">${escapeHtmlText(headingContent.subtitleEn)}</p>` : "");
          resolvedMarkup = resolvedMarkup
            .replace(/\{\{HEADING_KICKER\}\}/g, escapeHtmlText(headingContent.kicker || ""))
            .replace(/<h1[^>]*>{{HEADING_TITLE}}<\/h1>/, titleBlock)
            .replace(/\{\{HEADING_TITLE_ATTRS\}\}/g, "")
            .replace(/\{\{HEADING_SUBTITLE_BLOCK\}\}/g, subtitleBlock)
            .replace(/\{\{HEADING_EXTRA_BLOCK\}\}/g, headingContent.extraBlock || "");
        } else {
          subtitleBlock = headingContent.subtitle
            ? `<p class="text-lg text-gray-400 max-w-2xl mx-auto"${headingContent.subtitleAttrs || ""}>${escapeHtmlText(headingContent.subtitle)}</p>`
            : "";
          resolvedMarkup = resolvedMarkup
            .replace(/\{\{HEADING_KICKER\}\}/g, escapeHtmlText(headingContent.kicker || ""))
            .replace(/\{\{HEADING_TITLE\}\}/g, escapeHtmlText(headingContent.title || ""))
            .replace(/\{\{HEADING_TITLE_ATTRS\}\}/g, headingContent.titleAttrs || "")
            .replace(/\{\{HEADING_SUBTITLE_BLOCK\}\}/g, subtitleBlock)
            .replace(/\{\{HEADING_EXTRA_BLOCK\}\}/g, headingContent.extraBlock || "");
        }
      }
    }
    if (token === "@component:course-detail-quiz") {
      resolvedMarkup = resolvedMarkup.replace(/\{\{QUIZ_TITLE\}\}/g, courseQuizTitle || "Kursquiz");
      resolvedMarkup = resolvedMarkup.replace(/\{\{QUIZ_LINK\}\}/g, courseQuizLink);
    }
    const tokenPattern = new RegExp(`<!--\\s*${escapeRegExp(token)}\\s*-->`, "g");
    rendered = rendered.replace(tokenPattern, resolvedMarkup);
  }
  return rendered;
}

function normalizeTranslationLookupKey(value) {
  return (value || "")
    .replace(/\u00a0/g, " ")
    .replace(/â€¢/g, "•")
    .replace(/Ã¤/g, "ä")
    .replace(/Ã¶/g, "ö")
    .replace(/Ã¼/g, "ü")
    .replace(/Ã„/g, "Ä")
    .replace(/Ã–/g, "Ö")
    .replace(/Ãœ/g, "Ü")
    .replace(/ÃŸ/g, "ß")
    .replace(/Â©/g, "©")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss");
}

function translatePlainText(value, phrases) {
  if (!value) {
    return value;
  }

  const normalized = normalizeTranslationLookupKey(value);
  const mapped = phrases[normalized];
  if (mapped) {
    return mapped;
  }

  const participantsMatch = value.match(/^(\d+(?:[.,]\d+)?k?)\s+Teilnehmer$/iu);
  if (participantsMatch) {
    return `${participantsMatch[1]} participants`;
  }

  const lessonsMatch = value.match(/^(\d+)\s+Lektionen$/iu);
  if (lessonsMatch) {
    return `${lessonsMatch[1]} lessons`;
  }

  const minutesReadMatch = value.match(/^(\d+)\s+min\s+Lesezeit$/iu);
  if (minutesReadMatch) {
    return `${minutesReadMatch[1]} min read`;
  }

  const minutesMatch = value.match(/^(\d+)\s+Min$/iu);
  if (minutesMatch) {
    return `${minutesMatch[1]} min`;
  }

  const starsMatch = value.match(/^(\d+(?:[.,]\d+)?)\s+Sterne$/iu);
  if (starsMatch) {
    return `${starsMatch[1]} stars`;
  }

  const stepMatch = value.match(/^SCHRITT\s+(\d+)$/iu);
  if (stepMatch) {
    return `STEP ${stepMatch[1]}`;
  }

  return value;
}

function escapeHtmlText(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeHtmlAttribute(value) {
  return escapeHtmlText(value).replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function localizeInternalUrl(value, locale) {
  const raw = value.trim();
  if (!raw) {
    return raw;
  }

  if (/^(https?:|mailto:|tel:|javascript:)/i.test(raw) || raw.startsWith("#")) {
    return raw;
  }

  if (raw.startsWith("/")) {
    if (SKIP_LOCALIZE_PREFIXES.some((prefix) => raw.startsWith(prefix))) {
      return raw;
    }

    if (/^\/(de|en)(\/|$)/.test(raw)) {
      return raw;
    }

    return `/${locale}${raw === "/" ? "" : raw}`;
  }

  if (raw.startsWith("src/") || raw.startsWith("assets/")) {
    return `/${raw}`;
  }

  const indexRouteMatch = raw.match(/^index\.html(\?[^#]*)?(#[^?]*)?$/i);
  if (indexRouteMatch) {
    const [, query = "", hash = ""] = indexRouteMatch;
    return `/${locale}${query}${hash}`;
  }

  const htmlRouteMatch = raw.match(/^([a-z0-9-]+)\.html(\?[^#]*)?(#[^?]*)?$/i);
  if (htmlRouteMatch) {
    const [, route, query = "", hash = ""] = htmlRouteMatch;
    if (route === "index") {
      return `/${locale}${query}${hash}`;
    }
    return `/${locale}/${route}${query}${hash}`;
  }

  const relativeRouteMatch = raw.match(/^([a-z0-9-]+(?:\/[a-z0-9-]+)*)\/?(\?[^#]*)?(#[^?]*)?$/i);
  if (relativeRouteMatch) {
    const [, routePath, query = "", hash = ""] = relativeRouteMatch;
    const routeKey = routePath.toLowerCase();
    if (PUBLIC_ROUTES.has(routeKey)) {
      return `/${locale}/${routeKey}${query}${hash}`;
    }
  }

  return raw;
}

function localizeAndTranslateHtml(html, locale, dictionary) {
  let output = html;
  const placeholders = [];

  output = output.replace(/<base\b[^>]*>/gi, "");

  output = output.replace(/(href|src)=(["'])([^"']*)\2/gi, (full, attrName, quote, rawValue) => {
    const localizedValue = localizeInternalUrl(rawValue, locale);
    return `${attrName}=${quote}${localizedValue}${quote}`;
  });

  if (locale === "en") {
    output = output.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, (block) => {
      const token = `__SQ_BLOCK_${placeholders.length}__`;
      placeholders.push({ token, block });
      return token;
    });

    const phrases = dictionary?.phrases || {};

    output = output.replace(/>([^<>]+)</g, (full, textValue) => {
      const leadingWhitespace = textValue.match(/^\s*/u)?.[0] || "";
      const trailingWhitespace = textValue.match(/\s*$/u)?.[0] || "";
      const coreText = textValue.slice(leadingWhitespace.length, textValue.length - trailingWhitespace.length);
      if (!coreText || !/[A-Za-zÀ-ÿ]/u.test(coreText)) {
        return full;
      }
      const translated = translatePlainText(coreText, phrases);
      return `>${leadingWhitespace}${escapeHtmlText(translated)}${trailingWhitespace}<`;
    });

    output = output.replace(/(placeholder|title|aria-label|content)=(["'])([^"']*)\2/gi, (full, attrName, quote, rawValue) => {
      const translated = translatePlainText(rawValue, phrases);
      return `${attrName}=${quote}${escapeHtmlAttribute(translated)}${quote}`;
    });
  }

  if (/<html\b[^>]*\blang=["'][^"']*["'][^>]*>/i.test(output)) {
    output = output.replace(/(<html\b[^>]*\blang=)(["'])[^"']*\2/i, `$1"${locale}"`);
  } else {
    output = output.replace(/<html\b/i, `<html lang="${locale}"`);
  }

  for (const { token, block } of placeholders) {
    output = output.replace(token, block);
  }

  return output;
}

function resolveTemplatePath(slugSegments) {
  const normalizedSegments = slugSegments.map((segment) => segment.trim()).filter(Boolean);
  if (normalizedSegments.some((segment) => !/^[a-z0-9-]+$/i.test(segment))) {
    return null;
  }
  const routeKey = normalizedSegments.join("/");
  if (!PUBLIC_ROUTES.has(routeKey)) {
    return null;
  }

  const templatePath = normalizedSegments.length
    ? path.join(siteDir, ...normalizedSegments, "index.html")
    : path.join(siteDir, "index.html");

  if (!templatePath.startsWith(siteDir) || !fs.existsSync(templatePath)) {
    return null;
  }

  return templatePath;
}

export const runtime = "nodejs";

export async function GET(_request, context) {
  const { lang: locale, slug } = await context.params;
  if (!hasLocale(locale)) {
    return new Response("Not Found", { status: 404 });
  }

  const slugSegments = Array.isArray(slug) ? slug : [];
  const templatePath = resolveTemplatePath(slugSegments);
  if (!templatePath) {
    return new Response("Not Found", { status: 404 });
  }

  const dictionary = await getDictionary(locale);
  const rawHtml = fs.readFileSync(templatePath, "utf8");
  const routeSlug = slugSegments.join("/") || "";
  const htmlWithComponents = renderComponents(rawHtml, routeSlug);
  const localizedHtml = localizeAndTranslateHtml(htmlWithComponents, locale, dictionary);

  return new Response(localizedHtml, {
    status: 200,
    headers: RESPONSE_HEADERS,
  });
}
