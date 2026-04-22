import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();

const detailPages = [
  { slug: "evolution-phishing-ai", media: "blog-phishing-ai-evolution" },
  { slug: "phishing-methods-2026", media: "blog-phishing-methods" },
  { slug: "deepfake-guide", media: "blog-deepfake-guide" },
  { slug: "secure-home-office", media: "blog-home-office-security" },
  { slug: "vendor-email-compromise-defense", media: "blog-phishing-methods" },
  { slug: "incident-response-first-hour", media: "blog-phishing-ai-evolution" },
  { slug: "deepfake-voice-fraud-defense", media: "blog-deepfake-guide" },
  { slug: "secure-ai-policy-company", media: "blog-deepfake-guide" },
  { slug: "zero-trust-homeoffice-checklist", media: "blog-home-office-security" },
  { slug: "secure-onboarding-offboarding-remote", media: "blog-home-office-security" },
  { slug: "phishing-playbook-sme", media: "blog-phishing-methods" },
  { slug: "business-email-compromise-signals", media: "blog-phishing-ai-evolution" },
  { slug: "ai-chatbot-data-leak-risks", media: "blog-deepfake-guide" },
  { slug: "prompt-injection-enterprise-defense", media: "blog-deepfake-guide" },
  { slug: "remote-device-hardening-baseline", media: "blog-home-office-security" },
  { slug: "secure-vpn-alternatives-sse", media: "blog-home-office-security" },
  { slug: "passwordless-rollout-guide", media: "blog-phishing-methods" },
  { slug: "shadow-it-risk-checklist", media: "blog-home-office-security" },
];

for (const page of detailPages) {
  const pagePath = path.join(rootDir, "site", "blog", page.slug, "index.html");
  assert.equal(fs.existsSync(pagePath), true, `blog detail page should exist: ${page.slug}`);

  const html = fs.readFileSync(pagePath, "utf8");
  assert.match(html, /<base href="\.\.\/\.\.\/">/, `${page.slug} should set a nested base href`);
  assert.match(html, /<nav class="fixed top-0 left-0 right-0 z-40/, `${page.slug} should include the shared fixed top navigation shell`);
  assert.match(html, /tailwind\.config = \{/, `${page.slug} should include the shared Tailwind theme config block`);
  assert.match(html, /data-blog-detail-box[\s\S]*content-library-card[\s\S]*rounded-3xl/, `${page.slug} should use a boxed content-library detail container`);
  assert.match(html, /data-blog-detail-media[^>]*data-media-image="[^"]+"/, `${page.slug} should render a top header media block`);
  assert.match(html, new RegExp(`data-media-image="${page.media}"`), `${page.slug} should use the expected media image key`);
  assert.doesNotMatch(html, /data-blog-detail-close/, `${page.slug} should not expose the legacy top-right close button`);
  assert.doesNotMatch(html, /data-blog-detail-back/, `${page.slug} should not expose the temporary back-to-blog link`);
  assert.match(html, /data-blog-detail-media[\s\S]*absolute top-4 left-4[\s\S]*content-library-entry-tag/, `${page.slug} should render the article tag in the media top-left corner`);
  assert.match(html, /content-library-entry-meta/, `${page.slug} should include a metadata row`);
  assert.match(html, /data-blog-detail-body/, `${page.slug} should include a rich article body container`);
  assert.match(html, /data-locale-only="de"/, `${page.slug} should include German content blocks`);
  assert.match(html, /data-locale-only="en"/, `${page.slug} should include English content blocks`);
}

const landingHtml = fs.readFileSync(path.join(rootDir, "site", "index.html"), "utf8");
assert.match(landingHtml, /href="blog\/phishing-methods-2026\/"/, "landing should link phishing card to its detail route");
assert.match(landingHtml, /href="blog\/deepfake-guide\/"/, "landing should link deepfake card to its detail route");
assert.match(landingHtml, /href="blog\/secure-home-office\/"/, "landing should link home-office card to its detail route");

const blogOverviewHtml = fs.readFileSync(path.join(rootDir, "site", "blog", "index.html"), "utf8");
assert.match(blogOverviewHtml, /href="blog\/evolution-phishing-ai\/"/, "blog overview should link featured card to its detail route");
assert.match(blogOverviewHtml, /href="blog\/phishing-methods-2026\/"/, "blog overview should link phishing card to its detail route");
assert.match(blogOverviewHtml, /href="blog\/deepfake-guide\/"/, "blog overview should link deepfake card to its detail route");
assert.match(blogOverviewHtml, /href="blog\/secure-home-office\/"/, "blog overview should link home-office card to its detail route");
assert.match(blogOverviewHtml, /href="blog\/vendor-email-compromise-defense\/"/, "blog overview should link vendor-email-compromise card to its detail route");
assert.match(blogOverviewHtml, /href="blog\/incident-response-first-hour\/"/, "blog overview should link incident-response card to its detail route");
assert.match(blogOverviewHtml, /href="blog\/deepfake-voice-fraud-defense\/"/, "blog overview should link deepfake-voice-fraud card to its detail route");
assert.match(blogOverviewHtml, /href="blog\/secure-ai-policy-company\/"/, "blog overview should link ai-policy card to its detail route");
assert.match(blogOverviewHtml, /href="blog\/zero-trust-homeoffice-checklist\/"/, "blog overview should link zero-trust card to its detail route");
assert.match(blogOverviewHtml, /href="blog\/secure-onboarding-offboarding-remote\/"/, "blog overview should link remote-onboarding card to its detail route");
assert.match(blogOverviewHtml, /href="blog\/phishing-playbook-sme\/"/, "blog overview should link phishing-playbook card to its detail route");
assert.match(blogOverviewHtml, /href="blog\/business-email-compromise-signals\/"/, "blog overview should link bec-signals card to its detail route");
assert.match(blogOverviewHtml, /href="blog\/ai-chatbot-data-leak-risks\/"/, "blog overview should link ai-data-leak card to its detail route");
assert.match(blogOverviewHtml, /href="blog\/prompt-injection-enterprise-defense\/"/, "blog overview should link prompt-injection card to its detail route");
assert.match(blogOverviewHtml, /href="blog\/remote-device-hardening-baseline\/"/, "blog overview should link remote-device card to its detail route");
assert.match(blogOverviewHtml, /href="blog\/secure-vpn-alternatives-sse\/"/, "blog overview should link sse-guide card to its detail route");
assert.match(blogOverviewHtml, /href="blog\/passwordless-rollout-guide\/"/, "blog overview should link passwordless card to its detail route");
assert.match(blogOverviewHtml, /href="blog\/shadow-it-risk-checklist\/"/, "blog overview should link shadow-it card to its detail route");

const incidentResponseDetailHtml = fs.readFileSync(path.join(rootDir, "site", "blog", "incident-response-first-hour", "index.html"), "utf8");
assert.equal(
  fs.existsSync(path.join(rootDir, "site", "assets", "images", "content", "blog-incident-response-timeline.png")),
  true,
  "incident-response inline blog image asset should exist"
);
assert.match(
  incidentResponseDetailHtml,
  /<div data-locale-only="de">[\s\S]*?<p>[\s\S]*?<\/p>[\s\S]*?<figure class="my-8">[\s\S]*?<img[^>]*src="assets\/images\/content\/blog-incident-response-timeline\.png"[\s\S]*?<\/figure>[\s\S]*?<h2>/,
  "incident-response German content should place the inline image between paragraph and section heading"
);
assert.match(
  incidentResponseDetailHtml,
  /<div data-locale-only="de">[\s\S]*?<img[^>]*src="assets\/images\/content\/blog-incident-response-timeline\.png"[^>]*alt="[^"]+"/,
  "incident-response German content image should include descriptive alt text"
);
assert.match(
  incidentResponseDetailHtml,
  /<div data-locale-only="de">[\s\S]*?<img[^>]*src="assets\/images\/content\/blog-incident-response-timeline\.png"[^>]*loading="lazy"/,
  "incident-response German content image should lazy load"
);
assert.match(
  incidentResponseDetailHtml,
  /<div data-locale-only="de">[\s\S]*?<img[^>]*src="assets\/images\/content\/blog-incident-response-timeline\.png"[^>]*width="1400"[^>]*height="900"/,
  "incident-response German content image should set intrinsic dimensions to reduce layout shift"
);
assert.match(
  incidentResponseDetailHtml,
  /<div data-locale-only="de">[\s\S]*?<figcaption[^>]*data-inline-image-fallback[^>]*\bhidden\b/,
  "incident-response German content should include a hidden inline-image fallback caption"
);
assert.match(
  incidentResponseDetailHtml,
  /<div data-locale-only="en">[\s\S]*?<p>[\s\S]*?<\/p>[\s\S]*?<figure class="my-8">[\s\S]*?<img[^>]*src="assets\/images\/content\/blog-incident-response-timeline\.png"[\s\S]*?<\/figure>[\s\S]*?<h2>/,
  "incident-response English content should place the inline image between paragraph and section heading"
);
assert.match(
  incidentResponseDetailHtml,
  /<div data-locale-only="en">[\s\S]*?<img[^>]*src="assets\/images\/content\/blog-incident-response-timeline\.png"[^>]*alt="[^"]+"/,
  "incident-response English content image should include descriptive alt text"
);
assert.match(
  incidentResponseDetailHtml,
  /<div data-locale-only="en">[\s\S]*?<img[^>]*src="assets\/images\/content\/blog-incident-response-timeline\.png"[^>]*loading="lazy"/,
  "incident-response English content image should lazy load"
);
assert.match(
  incidentResponseDetailHtml,
  /<div data-locale-only="en">[\s\S]*?<img[^>]*src="assets\/images\/content\/blog-incident-response-timeline\.png"[^>]*width="1400"[^>]*height="900"/,
  "incident-response English content image should set intrinsic dimensions to reduce layout shift"
);
assert.match(
  incidentResponseDetailHtml,
  /<div data-locale-only="en">[\s\S]*?<figcaption[^>]*data-inline-image-fallback[^>]*\bhidden\b/,
  "incident-response English content should include a hidden inline-image fallback caption"
);

console.log("Blog detail page regression checks passed.");
