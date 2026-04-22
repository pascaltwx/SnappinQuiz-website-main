import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { createServerContext, isRedirectStatus, toPathname, withNextDevServer } from "./support/next-dev-server.mjs";

const serverContext = createServerContext();
const unpublishedRoute = "internal-security-check";
const unpublishedDir = path.join(process.cwd(), "site", unpublishedRoute);
const unpublishedTemplatePath = path.join(unpublishedDir, "index.html");
const appTemplatePath = path.join(process.cwd(), "site", "app", "index.html");
const originalAppTemplate = fs.readFileSync(appTemplatePath, "utf8");
const localizedQueryFixture = `
<a data-security-query-localize href="blog.html?ref=security-test#top">fixture</a>
<a data-security-index-query-localize href="index.html?ref=security-test#hero">fixture</a>
`;

fs.mkdirSync(unpublishedDir, { recursive: true });
fs.writeFileSync(unpublishedTemplatePath, "<!doctype html><html><body><h1>should-not-be-public</h1></body></html>", "utf8");
fs.writeFileSync(appTemplatePath, `${originalAppTemplate}\n${localizedQueryFixture}\n`, "utf8");

try {
  await withNextDevServer(serverContext, async ({ baseUrl, request }) => {
    const rootRedirect = await request("/", {
      headers: {
        "accept-language": "en-US,en;q=0.9,de;q=0.8",
      },
    });
    assert.equal(isRedirectStatus(rootRedirect.status), true, "root request should redirect to detected locale");
    assert.equal(toPathname(baseUrl, rootRedirect.headers.get("location")), "/en", "root should redirect to /en for en-US header");

    const middlewareBypassPaths = ["/robots.txt", "/favicon.ico", "/_next/static/chunks/main.js", "/api/health"];
    for (const bypassPath of middlewareBypassPaths) {
      const response = await request(bypassPath);
      assert.equal(isRedirectStatus(response.status), false, `${bypassPath} should not be locale-redirected by middleware`);
    }

    const unsupportedLocale = await request("/fr", {
      headers: {
        "accept-language": "en-US,en;q=0.9",
      },
    });
    assert.equal(isRedirectStatus(unsupportedLocale.status), true, "unsupported locale path should be redirected");
    assert.match(
      toPathname(baseUrl, unsupportedLocale.headers.get("location")) || "",
      /^\/(de|en)\/fr$/,
      "unsupported locale should be prefixed with a supported locale"
    );

    const attackPaths = ["/en/%2e%2e", "/en/%2e%2e/%2e%2e", "/en/%2e%2e%2Fapp", "/en/%2e%2e%2fblog", "/en/%3Cscript%3Ealert(1)%3C/script%3E"];
    for (const attackPath of attackPaths) {
      const response = await request(attackPath);
      assert.notEqual(response.status, 200, `${attackPath} must not resolve to a successful page`);
      assert.equal(response.status < 500, true, `${attackPath} should not trigger a server error`);

      if (isRedirectStatus(response.status)) {
        const locationPath = toPathname(baseUrl, response.headers.get("location")) || "";
        assert.match(locationPath, /^\/(de|en)(\/|$)/, `${attackPath} redirect should remain inside localized routes`);
        assert.doesNotMatch(locationPath, /\.\./, `${attackPath} redirect should not preserve traversal tokens`);
        continue;
      }

      assert.equal(response.status, 404, `${attackPath} should be rejected with 404 when not redirected`);
      const body = await response.text();
      assert.equal(body.trim(), "Not Found", `${attackPath} should return generic 404 body`);
      assert.doesNotMatch(body, /C:\\|\/site\/|Error:|stack/i, `${attackPath} should not leak internals in error body`);
    }

    const xssQueryProbe = await request("/en?probe=%3Cscript%3Ealert(1)%3C/script%3E");
    assert.equal(xssQueryProbe.status, 200, "localized page should render successfully");
    const html = await xssQueryProbe.text();
    assert.match(html, /<html[^>]*lang="en"/i, "response HTML should set lang=en");
    assert.doesNotMatch(html, /__SQ_BLOCK_\d+__/, "internal script/style placeholder tokens should never leak");
    assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/i, "query-string XSS probe should not be reflected");

    const unpublishedRouteResponse = await request(`/en/${unpublishedRoute}`);
    assert.equal(unpublishedRouteResponse.status, 404, "existing but unpublished site routes should not be publicly served");

    const normalPage = await request("/en/app");
    assert.equal(normalPage.status, 200, "known localized page should render");
    assert.match(normalPage.headers.get("cache-control") || "", /s-maxage=600/, "localized route should keep cache header");
    assert.match(normalPage.headers.get("content-type") || "", /text\/html;\s*charset=utf-8/i, "localized route should return HTML");
    assert.equal(normalPage.headers.get("x-content-type-options"), "nosniff", "localized route should set nosniff header");
    assert.equal(normalPage.headers.get("x-frame-options"), "DENY", "localized route should deny framing");
    assert.match(
      normalPage.headers.get("content-security-policy") || "",
      /frame-ancestors 'none'/,
      "localized route should define frame-ancestors policy"
    );
    const normalPageBody = await normalPage.text();
    assert.match(normalPageBody, /href="\/en\/blog\?ref=security-test#top"/, "localized HTML links should preserve query+hash for route pages");
    assert.match(normalPageBody, /href="\/en\?ref=security-test#hero"/, "localized HTML links should preserve query+hash for index route");

    const chapterRoute = await request("/en/courses/chapter?course=it-sicherheit-grundlagen&topic=password-sicherheit&chapter=chapter-1-risiko");
    assert.equal(chapterRoute.status, 200, "chapter route should render as localized static page");
    assert.match(chapterRoute.headers.get("cache-control") || "", /s-maxage=600/, "chapter route should keep cache header");
    assert.match(chapterRoute.headers.get("content-type") || "", /text\/html;\s*charset=utf-8/i, "chapter route should return HTML");
    const chapterRouteBody = await chapterRoute.text();
    assert.match(chapterRouteBody, /data-course-chapter-page/, "chapter route should include the chapter page markup");

    const privacyPage = await request("/en/datenschutzerklarung");
    assert.equal(privacyPage.status, 200, "privacy policy route should render as localized static page");
    assert.match(privacyPage.headers.get("cache-control") || "", /s-maxage=600/, "privacy policy route should keep cache header");
    assert.match(privacyPage.headers.get("content-type") || "", /text\/html;\s*charset=utf-8/i, "privacy policy route should return HTML");
    assert.equal(privacyPage.headers.get("x-content-type-options"), "nosniff", "privacy policy route should set nosniff header");
    assert.equal(privacyPage.headers.get("x-frame-options"), "DENY", "privacy policy route should deny framing");
    assert.match(
      privacyPage.headers.get("content-security-policy") || "",
      /frame-ancestors 'none'/,
      "privacy policy route should define frame-ancestors policy"
    );
    const privacyPageBody = await privacyPage.text();
    assert.match(privacyPageBody, /<html[^>]*lang="en"/i, "privacy policy route should render with lang=en");
    assert.match(privacyPageBody, /Data Protection at a Glance/, "privacy policy route should include translated content");

    const faqPage = await request("/en/faq");
    assert.equal(faqPage.status, 200, "faq route should render as localized static page");
    assert.match(faqPage.headers.get("cache-control") || "", /s-maxage=600/, "faq route should keep cache header");
    assert.match(faqPage.headers.get("content-type") || "", /text\/html;\s*charset=utf-8/i, "faq route should return HTML");
    assert.equal(faqPage.headers.get("x-content-type-options"), "nosniff", "faq route should set nosniff header");
    assert.equal(faqPage.headers.get("x-frame-options"), "DENY", "faq route should deny framing");
    assert.match(
      faqPage.headers.get("content-security-policy") || "",
      /frame-ancestors 'none'/,
      "faq route should define frame-ancestors policy"
    );
    const faqPageBody = await faqPage.text();
    assert.match(faqPageBody, /<html[^>]*lang="en"/i, "faq route should render with lang=en");
    assert.match(faqPageBody, /Frequently Asked Questions/, "faq route should include translated content");

    const cancellationPage = await request("/en/widerrufsbelehrung");
    assert.equal(cancellationPage.status, 200, "cancellation policy route should render as localized static page");
    const cancellationPageBody = await cancellationPage.text();
    assert.match(cancellationPageBody, /<html[^>]*lang="en"/i, "cancellation policy route should render with lang=en");
    assert.match(cancellationPageBody, /Cancellation Policy/, "cancellation policy route should include translated content");

    const termsPage = await request("/en/agb");
    assert.equal(termsPage.status, 200, "AGB route should render as localized static page");
    const termsPageBody = await termsPage.text();
    assert.match(termsPageBody, /<html[^>]*lang="en"/i, "AGB route should render with lang=en");
    assert.match(termsPageBody, /Terms and Conditions/, "AGB route should include translated content");

    const aboutUsPage = await request("/en/about-us");
    assert.equal(aboutUsPage.status, 200, "about-us route should render as localized static page");
    assert.match(aboutUsPage.headers.get("cache-control") || "", /s-maxage=600/, "about-us route should keep cache header");
    assert.match(aboutUsPage.headers.get("content-type") || "", /text\/html;\s*charset=utf-8/i, "about-us route should return HTML");
    assert.equal(aboutUsPage.headers.get("x-content-type-options"), "nosniff", "about-us route should set nosniff header");
    assert.equal(aboutUsPage.headers.get("x-frame-options"), "DENY", "about-us route should deny framing");
    assert.match(
      aboutUsPage.headers.get("content-security-policy") || "",
      /frame-ancestors 'none'/,
      "about-us route should define frame-ancestors policy"
    );
    const aboutUsPageBody = await aboutUsPage.text();
    assert.match(aboutUsPageBody, /<html[^>]*lang="en"/i, "about-us route should render with lang=en");
    assert.match(aboutUsPageBody, /About Us/, "about-us route should include translated content");
    assert.match(aboutUsPageBody, /About Toowoxx IT GmbH/, "about-us route should include translated company context");
    assert.match(aboutUsPageBody, /href="https:\/\/toowoxx\.de\/"/, "about-us route should preserve external toowoxx links");

    const aboutUsGermanPage = await request("/de/about-us");
    assert.equal(aboutUsGermanPage.status, 200, "about-us German route should render as localized static page");
    assert.match(aboutUsGermanPage.headers.get("cache-control") || "", /s-maxage=600/, "about-us German route should keep cache header");
    assert.match(aboutUsGermanPage.headers.get("content-type") || "", /text\/html;\s*charset=utf-8/i, "about-us German route should return HTML");
    assert.equal(aboutUsGermanPage.headers.get("x-content-type-options"), "nosniff", "about-us German route should set nosniff header");
    assert.equal(aboutUsGermanPage.headers.get("x-frame-options"), "DENY", "about-us German route should deny framing");
    assert.match(
      aboutUsGermanPage.headers.get("content-security-policy") || "",
      /frame-ancestors 'none'/,
      "about-us German route should define frame-ancestors policy"
    );
    const aboutUsGermanPageBody = await aboutUsGermanPage.text();
    assert.match(aboutUsGermanPageBody, /<html[^>]*lang="de"/i, "about-us German route should render with lang=de");
    assert.match(aboutUsGermanPageBody, /(Über|Ueber) uns/, "about-us German route should include German source copy");

    const pricingPage = await request("/en/pricing");
    assert.equal(pricingPage.status, 200, "pricing route should render as localized static page");
    assert.match(pricingPage.headers.get("cache-control") || "", /s-maxage=600/, "pricing route should keep cache header");
    assert.match(pricingPage.headers.get("content-type") || "", /text\/html;\s*charset=utf-8/i, "pricing route should return HTML");
    assert.equal(pricingPage.headers.get("x-content-type-options"), "nosniff", "pricing route should set nosniff header");
    assert.equal(pricingPage.headers.get("x-frame-options"), "DENY", "pricing route should deny framing");
    assert.match(
      pricingPage.headers.get("content-security-policy") || "",
      /frame-ancestors 'none'/,
      "pricing route should define frame-ancestors policy"
    );
    const pricingPageBody = await pricingPage.text();
    assert.match(pricingPageBody, /<html[^>]*lang="en"/i, "pricing route should render with lang=en");
    assert.match(pricingPageBody, /SnappinQuiz - Pricing/, "pricing route should include translated title");
    assert.match(pricingPageBody, /Flexible pricing per level/, "pricing route should include translated hero heading");
    assert.match(pricingPageBody, /href="\/en\/pricing\/?"/, "localized footer should include pricing link");
  });
} finally {
  fs.writeFileSync(appTemplatePath, originalAppTemplate, "utf8");
  fs.rmSync(unpublishedDir, { recursive: true, force: true });
}

console.log("Security regression checks passed.");
